/*
  Paying for plans, with EPS (Easy Payment System) or the wallet

  - Admins enter the EPS merchant details in the admin panel. The password and
    hash key go to Supabase Vault and are never sent back to any browser.
  - Browsers can only start a payment. Marking one as paid needs the service
    role, which only the eps-verify Edge Function has, and it asks EPS first.
  - In test mode only admins can pay with EPS. A test payment moves no money, so
    otherwise anyone could get a free plan while the site is being tested.

  Requires 009 (subscription lock) and 014 (admin users and wallets).
*/

DO $$
BEGIN
  IF to_regclass('public.premium_sources') IS NULL THEN
    RAISE EXCEPTION 'Apply 009_subscription_lock first: without it users can activate their own plan.';
  END IF;
  IF to_regprocedure('private.wallet_post(uuid,numeric,text,text,text,uuid)') IS NULL THEN
    RAISE EXCEPTION 'Apply 014_admin_users_and_wallets first: private.wallet_post is missing.';
  END IF;
END;
$$;

-- Tables ----------------------------------------------------------------------

CREATE TABLE private.eps_settings (
  only_row BOOLEAN PRIMARY KEY DEFAULT true CHECK (only_row),
  enabled BOOLEAN NOT NULL DEFAULT false,
  mode TEXT NOT NULL DEFAULT 'sandbox' CHECK (mode IN ('sandbox', 'live')),
  merchant_id TEXT NOT NULL DEFAULT '',
  store_id TEXT NOT NULL DEFAULT '',
  username TEXT NOT NULL DEFAULT '',
  password_secret UUID,
  hash_key_secret UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID
);
ALTER TABLE private.eps_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.eps_settings FROM PUBLIC, anon, authenticated;
INSERT INTO private.eps_settings DEFAULT VALUES;

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  provider TEXT NOT NULL CHECK (provider IN ('eps', 'wallet')),
  mode TEXT CHECK (mode IN ('sandbox', 'live')),
  plan_slug TEXT NOT NULL,
  billing TEXT NOT NULL CHECK (billing IN ('monthly', 'yearly')),
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  -- review: EPS reported a smaller amount than the price, so a person must look.
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'cancelled', 'review')),
  merchant_transaction_id TEXT UNIQUE,
  gateway_transaction_id TEXT,
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);
CREATE INDEX payments_user_created ON payments (user_id, created_at DESC);
CREATE INDEX payments_created ON payments (created_at DESC);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON payments FROM anon, authenticated;
GRANT SELECT ON payments TO authenticated;
GRANT SELECT ON payments TO service_role;
CREATE POLICY "read_own_or_admin_payments" ON payments FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()));

-- Plans -----------------------------------------------------------------------

CREATE FUNCTION private.plan_price(p_plan TEXT, p_billing TEXT) RETURNS NUMERIC
LANGUAGE plpgsql STABLE SET search_path = '' AS $$
DECLARE
  price NUMERIC;
BEGIN
  SELECT CASE p_billing WHEN 'monthly' THEN price_monthly WHEN 'yearly' THEN price_yearly END
  INTO price FROM public.subscription_plans WHERE slug = p_plan;
  IF price IS NULL OR price <= 0 THEN
    RAISE EXCEPTION 'plan_not_for_sale';
  END IF;
  RETURN price;
END;
$$;

-- Buying the plan you already have adds to its end date. Buying a different one
-- starts it now, and converts the days left by the plans' monthly prices, so
-- nobody loses time they paid for.
CREATE FUNCTION private.activate_subscription(p_user_id UUID, p_plan TEXT, p_billing TEXT) RETURNS VOID
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  prof public.profiles;
  remaining INTERVAL := '0';
  old_price NUMERIC;
  new_price NUMERIC;
BEGIN
  INSERT INTO public.profiles (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO prof FROM public.profiles WHERE user_id = p_user_id FOR UPDATE;

  IF prof.subscription_status = 'active' AND prof.subscription_end > now() THEN
    remaining := prof.subscription_end - now();
    IF prof.subscription_plan IS DISTINCT FROM p_plan THEN
      SELECT price_monthly INTO old_price FROM public.subscription_plans WHERE slug = prof.subscription_plan;
      SELECT price_monthly INTO new_price FROM public.subscription_plans WHERE slug = p_plan;
      remaining := remaining * (COALESCE(old_price, 0) / NULLIF(new_price, 0))::float8;
    END IF;
  END IF;

  UPDATE public.profiles SET
    subscription_status = 'active',
    subscription_plan = p_plan,
    subscription_start = CASE WHEN remaining > '0' AND prof.subscription_plan = p_plan
      THEN prof.subscription_start ELSE now() END,
    subscription_end = now() + COALESCE(remaining, '0')
      + CASE p_billing WHEN 'yearly' THEN INTERVAL '1 year' ELSE INTERVAL '1 month' END,
    updated_at = now()
  WHERE user_id = p_user_id;
END;
$$;

-- Browser-facing functions ----------------------------------------------------

CREATE FUNCTION private.eps_open() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT enabled AND (mode = 'live' OR private.is_admin()) FROM private.eps_settings
$$;

CREATE FUNCTION public.eps_available() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT private.eps_open()
$$;

CREATE FUNCTION public.start_eps_payment(p_plan TEXT, p_billing TEXT) RETURNS public.payments
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  uid UUID := auth.uid();
  result public.payments;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF private.is_suspended() THEN RAISE EXCEPTION 'suspended'; END IF;
  IF NOT private.eps_open() THEN RAISE EXCEPTION 'eps_unavailable'; END IF;
  IF (SELECT count(*) FROM public.payments
      WHERE user_id = uid AND provider = 'eps' AND created_at > now() - INTERVAL '1 hour') >= 20 THEN
    RAISE EXCEPTION 'too_many_attempts';
  END IF;

  INSERT INTO public.payments (user_id, provider, mode, plan_slug, billing, amount, merchant_transaction_id)
  VALUES (
    uid, 'eps', (SELECT mode FROM private.eps_settings), p_plan, p_billing,
    private.plan_price(p_plan, p_billing),
    -- Digits only: the time plus nine random digits.
    to_char(clock_timestamp(), 'YYYYMMDDHH24MISS') || lpad(floor(random() * 1e9)::bigint::text, 9, '0')
  )
  RETURNING * INTO result;
  RETURN result;
END;
$$;

-- The browser picks p_request_id, so pressing the button twice charges once.
CREATE FUNCTION public.pay_plan_with_wallet(p_plan TEXT, p_billing TEXT, p_request_id UUID) RETURNS public.payments
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  uid UUID := auth.uid();
  result public.payments;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF p_request_id IS NULL THEN RAISE EXCEPTION 'missing_request_id'; END IF;
  IF private.is_suspended() THEN RAISE EXCEPTION 'suspended'; END IF;

  INSERT INTO public.payments (id, user_id, provider, plan_slug, billing, amount, status, payment_method, paid_at)
  VALUES (p_request_id, uid, 'wallet', p_plan, p_billing, private.plan_price(p_plan, p_billing), 'paid', 'Wallet', now())
  ON CONFLICT (id) DO NOTHING
  RETURNING * INTO result;

  IF result.id IS NULL THEN
    SELECT * INTO result FROM public.payments WHERE id = p_request_id AND user_id = uid;
    IF result.id IS NULL THEN RAISE EXCEPTION 'request_id_in_use'; END IF;
    RETURN result;
  END IF;

  PERFORM private.wallet_post(uid, -result.amount, 'purchase', result.id::text, p_plan || ' ' || p_billing, uid);
  PERFORM private.activate_subscription(uid, p_plan, p_billing);
  RETURN result;
END;
$$;

-- Admin functions -------------------------------------------------------------

CREATE FUNCTION public.get_eps_settings() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT private.is_admin() THEN RAISE EXCEPTION 'not_admin' USING ERRCODE = '42501'; END IF;
  RETURN (
    SELECT jsonb_build_object(
      'enabled', enabled, 'mode', mode, 'merchant_id', merchant_id, 'store_id', store_id,
      'username', username, 'has_password', password_secret IS NOT NULL,
      'has_hash_key', hash_key_secret IS NOT NULL)
    FROM private.eps_settings
  );
END;
$$;

CREATE FUNCTION public.admin_list_payments(p_limit INTEGER DEFAULT 100) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT private.is_admin() THEN RAISE EXCEPTION 'not_admin' USING ERRCODE = '42501'; END IF;
  RETURN COALESCE((
    SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM (
      SELECT p.*, u.email, pr.full_name
      FROM public.payments p
      LEFT JOIN auth.users u ON u.id = p.user_id
      LEFT JOIN public.profiles pr ON pr.user_id = p.user_id
      ORDER BY p.created_at DESC LIMIT least(greatest(p_limit, 1), 500)
    ) t), '[]');
END;
$$;

-- An empty password or hash key keeps the saved one.
CREATE FUNCTION public.save_eps_settings(
  p_enabled BOOLEAN, p_mode TEXT, p_merchant_id TEXT, p_store_id TEXT, p_username TEXT,
  p_password TEXT DEFAULT NULL, p_hash_key TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  s private.eps_settings;
BEGIN
  IF NOT private.is_admin() THEN RAISE EXCEPTION 'not_admin' USING ERRCODE = '42501'; END IF;
  SELECT * INTO s FROM private.eps_settings FOR UPDATE;

  IF COALESCE(p_password, '') <> '' THEN
    IF s.password_secret IS NULL THEN
      s.password_secret := vault.create_secret(p_password, 'eps_password', 'EPS merchant password');
    ELSE
      PERFORM vault.update_secret(s.password_secret, p_password);
    END IF;
  END IF;
  IF COALESCE(p_hash_key, '') <> '' THEN
    IF s.hash_key_secret IS NULL THEN
      s.hash_key_secret := vault.create_secret(p_hash_key, 'eps_hash_key', 'EPS hash key');
    ELSE
      PERFORM vault.update_secret(s.hash_key_secret, p_hash_key);
    END IF;
  END IF;

  IF p_enabled AND (
    COALESCE(trim(p_merchant_id), '') = '' OR COALESCE(trim(p_store_id), '') = ''
    OR COALESCE(trim(p_username), '') = '' OR s.password_secret IS NULL OR s.hash_key_secret IS NULL
  ) THEN
    RAISE EXCEPTION 'eps_details_missing';
  END IF;

  UPDATE private.eps_settings SET
    enabled = p_enabled, mode = p_mode,
    merchant_id = trim(COALESCE(p_merchant_id, '')), store_id = trim(COALESCE(p_store_id, '')),
    username = trim(COALESCE(p_username, '')),
    password_secret = s.password_secret, hash_key_secret = s.hash_key_secret,
    updated_at = now(), updated_by = auth.uid()
  WHERE only_row;

  RETURN public.get_eps_settings();
END;
$$;

-- Service role only: called by the Edge Functions -----------------------------

CREATE FUNCTION public.eps_credentials() RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'enabled', s.enabled, 'mode', s.mode, 'merchant_id', s.merchant_id, 'store_id', s.store_id,
    'username', s.username,
    'password', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE id = s.password_secret),
    'hash_key', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE id = s.hash_key_secret))
  FROM private.eps_settings s
$$;

-- Records what EPS said about a payment. Safe to repeat: a paid payment never
-- changes again. A failed one can still become paid, because EPS is the authority.
CREATE FUNCTION public.settle_eps_payment(
  p_payment_id UUID, p_status TEXT, p_amount NUMERIC, p_gateway_id TEXT, p_method TEXT
) RETURNS public.payments
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  pay public.payments;
  new_status TEXT;
BEGIN
  SELECT * INTO pay FROM public.payments WHERE id = p_payment_id AND provider = 'eps' FOR UPDATE;
  IF pay.id IS NULL THEN RAISE EXCEPTION 'payment_not_found'; END IF;
  IF pay.status IN ('paid', 'review') THEN RETURN pay; END IF;
  IF p_status NOT IN ('paid', 'failed', 'cancelled') THEN RAISE EXCEPTION 'bad_status'; END IF;

  new_status := p_status;
  IF p_status = 'paid' AND (p_amount IS NULL OR p_amount < pay.amount) THEN
    new_status := 'review';
  END IF;

  UPDATE public.payments SET
    status = new_status,
    gateway_transaction_id = COALESCE(NULLIF(p_gateway_id, ''), gateway_transaction_id),
    payment_method = COALESCE(NULLIF(p_method, ''), payment_method),
    paid_at = CASE WHEN new_status = 'paid' THEN now() END
  WHERE id = pay.id
  RETURNING * INTO pay;

  IF pay.status = 'paid' AND pay.user_id IS NOT NULL THEN
    PERFORM private.activate_subscription(pay.user_id, pay.plan_slug, pay.billing);
  END IF;
  RETURN pay;
END;
$$;

-- Permissions -----------------------------------------------------------------
-- Supabase lets every role run new public functions, so take that away first.

REVOKE ALL ON FUNCTION private.plan_price(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.activate_subscription(UUID, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.eps_open() FROM PUBLIC;
REVOKE ALL ON FUNCTION
  public.eps_available(),
  public.start_eps_payment(TEXT, TEXT),
  public.pay_plan_with_wallet(TEXT, TEXT, UUID),
  public.get_eps_settings(),
  public.admin_list_payments(INTEGER),
  public.save_eps_settings(BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT),
  public.eps_credentials(),
  public.settle_eps_payment(UUID, TEXT, NUMERIC, TEXT, TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.eps_available(),
  public.start_eps_payment(TEXT, TEXT),
  public.pay_plan_with_wallet(TEXT, TEXT, UUID),
  public.get_eps_settings(),
  public.admin_list_payments(INTEGER),
  public.save_eps_settings(BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT)
TO authenticated;

GRANT EXECUTE ON FUNCTION
  public.eps_credentials(),
  public.settle_eps_payment(UUID, TEXT, NUMERIC, TEXT, TEXT)
TO service_role;
