/*
  Admin: users, admins, wallets, devices and categories

  1. Admins can give and take away admin rights.
  2. Admins can list users with their plan, devices and wallet balance.
  3. Admins can suspend users. A suspended user cannot sign in, and a session
     that is still open can no longer read or write their own data.
  4. Every user has a wallet. Money moves only through private.wallet_post(),
     which writes a ledger row for each change.
  5. Browsers report which device a signed-in user is on, so admins can see how
     many devices an account uses.
  6. Admins can add, edit and delete content categories.

  Everything an admin does to a user is written to private.admin_audit.

  Requires 20261226071500_008_admin_role_and_write_policies.sql.
*/

DO $$
BEGIN
  IF to_regprocedure('private.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Apply 008_admin_role_and_write_policies first.';
  END IF;
END;
$$;

-- 1. Audit log ----------------------------------------------------------------

-- Emails are copied in, and there are no foreign keys, so the log still makes
-- sense after an account is deleted.
CREATE TABLE private.admin_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  action text NOT NULL,
  actor_id uuid NOT NULL,
  actor_email text,
  target_id uuid NOT NULL,
  target_email text,
  details jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.admin_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.admin_audit FROM PUBLIC, anon, authenticated;

CREATE FUNCTION private.require_admin() RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT (SELECT private.is_admin()) THEN
    RAISE EXCEPTION 'admin_only' USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE FUNCTION private.log_admin_action(p_action text, p_target uuid, p_details jsonb DEFAULT '{}') RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO private.admin_audit (action, actor_id, actor_email, target_id, target_email, details)
  VALUES (
    p_action,
    (SELECT auth.uid()),
    (SELECT email FROM auth.users WHERE id = (SELECT auth.uid())),
    p_target,
    (SELECT email FROM auth.users WHERE id = p_target),
    p_details
  );
$$;

-- 2. Suspension ---------------------------------------------------------------

CREATE TABLE private.suspended_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text,
  suspended_by uuid,
  suspended_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.suspended_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.suspended_users FROM PUBLIC, anon, authenticated;

-- Only ever reports on the caller.
CREATE FUNCTION private.is_suspended() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM private.suspended_users WHERE user_id = (SELECT auth.uid()));
$$;

-- Banning stops new sign-ins, but an access token that was already issued stays
-- valid until it expires. These policies close that gap.
CREATE POLICY "not_suspended" ON profiles AS RESTRICTIVE FOR ALL TO authenticated
  USING (NOT (SELECT private.is_suspended())) WITH CHECK (NOT (SELECT private.is_suspended()));
CREATE POLICY "not_suspended" ON watchlist AS RESTRICTIVE FOR ALL TO authenticated
  USING (NOT (SELECT private.is_suspended())) WITH CHECK (NOT (SELECT private.is_suspended()));
CREATE POLICY "not_suspended" ON watch_history AS RESTRICTIVE FOR ALL TO authenticated
  USING (NOT (SELECT private.is_suspended())) WITH CHECK (NOT (SELECT private.is_suspended()));
CREATE POLICY "not_suspended" ON reviews AS RESTRICTIVE FOR ALL TO authenticated
  USING (NOT (SELECT private.is_suspended())) WITH CHECK (NOT (SELECT private.is_suspended()));

-- premium_sources comes from 009, which lives in a separate pull request.
DO $$
BEGIN
  IF to_regclass('public.premium_sources') IS NOT NULL THEN
    CREATE POLICY "not_suspended" ON public.premium_sources AS RESTRICTIVE FOR ALL TO authenticated
      USING (NOT (SELECT private.is_suspended())) WITH CHECK (NOT (SELECT private.is_suspended()));
  END IF;
END;
$$;

-- 3. Wallets ------------------------------------------------------------------

CREATE TABLE public.wallets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  balance numeric(12,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Rows stay when the account is deleted, because they are money records.
CREATE TABLE public.wallet_transactions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL CHECK (amount <> 0),
  balance_after numeric(12,2) NOT NULL,
  kind text NOT NULL CHECK (kind IN ('admin_credit', 'admin_debit', 'topup', 'purchase', 'refund')),
  reference text NOT NULL UNIQUE,
  note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind IN ('admin_debit', 'purchase')) = (amount < 0))
);
CREATE INDEX wallet_transactions_user_idx ON public.wallet_transactions (user_id, id DESC);

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wallets, public.wallet_transactions FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.wallets TO authenticated, service_role;
GRANT SELECT ON public.wallet_transactions TO service_role;
-- The note and the admin who wrote it are for admins only.
GRANT SELECT (id, user_id, amount, balance_after, kind, created_at) ON public.wallet_transactions TO authenticated;

CREATE POLICY "select_own_wallet" ON public.wallets FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id AND NOT (SELECT private.is_suspended()));
CREATE POLICY "select_own_wallet_transactions" ON public.wallet_transactions FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id AND NOT (SELECT private.is_suspended()));

-- The only way to change a balance. Not callable by any API role: other
-- SECURITY DEFINER functions call it after their own checks. A reference that
-- was already used for the same movement changes nothing, so retries are safe.
CREATE FUNCTION private.wallet_post(
  p_user_id uuid, p_amount numeric, p_kind text, p_reference text,
  p_note text DEFAULT NULL, p_actor uuid DEFAULT NULL
) RETURNS numeric
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_balance numeric(12,2);
  v_done public.wallet_transactions;
BEGIN
  IF p_amount IS NULL OR p_amount = 0 OR p_amount <> round(p_amount, 2) THEN
    RAISE EXCEPTION 'invalid_amount' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.wallets (user_id) VALUES (p_user_id) ON CONFLICT DO NOTHING;
  -- Movements on one wallet run one after another
  SELECT balance INTO v_balance FROM public.wallets WHERE user_id = p_user_id FOR UPDATE;

  SELECT * INTO v_done FROM public.wallet_transactions WHERE reference = p_reference;
  IF FOUND THEN
    IF v_done.user_id IS DISTINCT FROM p_user_id OR v_done.amount <> p_amount OR v_done.kind <> p_kind THEN
      RAISE EXCEPTION 'reference_already_used' USING ERRCODE = '23505';
    END IF;
    RETURN v_balance;
  END IF;

  v_balance := v_balance + p_amount;
  IF v_balance < 0 THEN
    RAISE EXCEPTION 'insufficient_balance' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.wallets SET balance = v_balance, updated_at = now() WHERE user_id = p_user_id;
  INSERT INTO public.wallet_transactions (user_id, amount, balance_after, kind, reference, note, created_by)
  VALUES (p_user_id, p_amount, v_balance, p_kind, p_reference, p_note, p_actor);
  RETURN v_balance;
END;
$$;

-- 4. Devices ------------------------------------------------------------------

-- A device is one browser or app installation, known by a random id it keeps.
CREATE TABLE private.user_devices (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id uuid NOT NULL,
  label text,
  first_seen timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  last_watched timestamptz,
  PRIMARY KEY (user_id, device_id)
);

ALTER TABLE private.user_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.user_devices FROM PUBLIC, anon, authenticated;

-- Returns false when the account is suspended, so the app can sign out.
CREATE FUNCTION private.touch_device(p_device_id uuid, p_label text, p_watching boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := (SELECT auth.uid());
BEGIN
  IF v_user IS NULL OR p_device_id IS NULL THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = '42501';
  END IF;
  IF (SELECT private.is_suspended()) THEN
    RETURN false;
  END IF;

  INSERT INTO private.user_devices AS d (user_id, device_id, label, last_watched)
  VALUES (v_user, p_device_id, left(p_label, 80), CASE WHEN p_watching THEN now() END)
  ON CONFLICT (user_id, device_id) DO UPDATE SET
    label = EXCLUDED.label,
    last_seen = now(),
    last_watched = COALESCE(EXCLUDED.last_watched, d.last_watched);

  -- The id comes from the browser, so stop one account from filling the table
  DELETE FROM private.user_devices WHERE user_id = v_user AND device_id IN (
    SELECT device_id FROM private.user_devices WHERE user_id = v_user
    ORDER BY last_seen DESC, device_id OFFSET 50
  );
  RETURN true;
END;
$$;

-- 5. What admins can see ------------------------------------------------------

-- "Watching now" is playback reported in the last 3 minutes (the player reports
-- every minute). "Devices" are those seen in the last 30 days.
CREATE FUNCTION private.admin_list_users(p_search text, p_filter text, p_limit integer, p_offset integer)
RETURNS TABLE (
  user_id uuid, email text, full_name text, phone text, avatar_url text,
  created_at timestamptz, last_sign_in_at timestamptz,
  plan_slug text, plan_name text, subscribed boolean, subscription_end timestamptz,
  balance numeric, devices integer, watching_now integer,
  suspended boolean, suspended_reason text, suspended_at timestamptz,
  is_admin boolean, total bigint
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_search text := nullif(trim(p_search), '');
BEGIN
  PERFORM private.require_admin();

  RETURN QUERY
  WITH matching AS (
    SELECT u.id, u.email::text AS email, u.created_at AS joined, u.last_sign_in_at AS last_sign_in,
      p.full_name::text AS full_name, p.phone::text AS phone, p.avatar_url AS avatar_url,
      p.subscription_plan::text AS plan, p.subscription_end AS sub_end,
      COALESCE(p.subscription_status = 'active' AND p.subscription_end > now(), false) AS is_subscribed,
      s.user_id IS NOT NULL AS is_suspended, s.reason, s.suspended_at AS since,
      a.user_id IS NOT NULL AS has_admin
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.user_id = u.id
    LEFT JOIN private.suspended_users s ON s.user_id = u.id
    LEFT JOIN private.admins a ON a.user_id = u.id
    WHERE v_search IS NULL
      OR strpos(lower(concat_ws(' ', u.email, p.full_name, p.phone)), lower(v_search)) > 0
  ), chosen AS (
    SELECT m.*, count(*) OVER () AS full_count
    FROM matching m
    WHERE CASE COALESCE(p_filter, '')
      WHEN '' THEN true
      WHEN 'subscribed' THEN m.is_subscribed
      WHEN 'free' THEN NOT m.is_subscribed
      WHEN 'suspended' THEN m.is_suspended
      WHEN 'admins' THEN m.has_admin
      WHEN 'watching' THEN EXISTS (
        SELECT 1 FROM private.user_devices d
        WHERE d.user_id = m.id AND d.last_watched > now() - interval '3 minutes')
      ELSE false
    END
    ORDER BY m.joined DESC NULLS LAST, m.id
    LIMIT least(greatest(COALESCE(p_limit, 20), 1), 100) OFFSET greatest(COALESCE(p_offset, 0), 0)
  )
  SELECT c.id, c.email, c.full_name, c.phone, c.avatar_url, c.joined, c.last_sign_in,
    c.plan, sp.name::text, c.is_subscribed, c.sub_end,
    COALESCE(w.balance, 0::numeric), dev.seen, dev.watching,
    c.is_suspended, c.reason, c.since, c.has_admin, c.full_count
  FROM chosen c
  LEFT JOIN public.subscription_plans sp ON sp.slug = c.plan
  LEFT JOIN public.wallets w ON w.user_id = c.id
  CROSS JOIN LATERAL (
    SELECT (count(*) FILTER (WHERE d.last_seen > now() - interval '30 days'))::integer AS seen,
      (count(*) FILTER (WHERE d.last_watched > now() - interval '3 minutes'))::integer AS watching
    FROM private.user_devices d WHERE d.user_id = c.id
  ) dev
  ORDER BY c.joined DESC NULLS LAST, c.id;
END;
$$;

CREATE FUNCTION private.admin_user_stats() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM private.require_admin();
  RETURN jsonb_build_object(
    'total', (SELECT count(*) FROM auth.users),
    'subscribed', (SELECT count(*) FROM public.profiles
      WHERE subscription_status = 'active' AND subscription_end > now()),
    'watching_devices', (SELECT count(*) FROM private.user_devices
      WHERE last_watched > now() - interval '3 minutes'),
    'suspended', (SELECT count(*) FROM private.suspended_users)
  );
END;
$$;

CREATE FUNCTION private.admin_user_details(p_user_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM private.require_admin();
  RETURN jsonb_build_object(
    'devices', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'label', d.label, 'last_seen', d.last_seen, 'last_watched', d.last_watched,
        'watching', COALESCE(d.last_watched > now() - interval '3 minutes', false)
      ) ORDER BY d.last_seen DESC)
      FROM private.user_devices d
      WHERE d.user_id = p_user_id AND d.last_seen > now() - interval '30 days'), '[]'),
    'transactions', COALESCE((
      SELECT jsonb_agg(to_jsonb(t) ORDER BY t.id DESC) FROM (
        SELECT w.id, w.amount, w.balance_after, w.kind, w.note, w.created_at, u.email AS created_by
        FROM public.wallet_transactions w
        LEFT JOIN auth.users u ON u.id = w.created_by
        WHERE w.user_id = p_user_id ORDER BY w.id DESC LIMIT 20
      ) t), '[]')
  );
END;
$$;

CREATE FUNCTION private.admin_recent_actions(p_limit integer)
RETURNS TABLE (id bigint, action text, actor_email text, target_email text, details jsonb, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM private.require_admin();
  RETURN QUERY
  SELECT a.id, a.action, a.actor_email, a.target_email, a.details, a.created_at
  FROM private.admin_audit a ORDER BY a.id DESC LIMIT least(greatest(COALESCE(p_limit, 20), 1), 100);
END;
$$;

-- 6. What admins can change ---------------------------------------------------

-- Nobody can remove themselves, so at least one admin always remains.
CREATE FUNCTION private.admin_set_admin(p_user_id uuid, p_admin boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  -- One change at a time, checked after the lock: otherwise two admins could
  -- remove each other at once and leave nobody.
  LOCK TABLE private.admins IN SHARE ROW EXCLUSIVE MODE;
  PERFORM private.require_admin();

  IF p_admin THEN
    -- Locks the account against a suspension running at the same time
    PERFORM 1 FROM auth.users WHERE id = p_user_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'user_not_found' USING ERRCODE = 'P0002';
    END IF;
    IF EXISTS (SELECT 1 FROM private.suspended_users WHERE user_id = p_user_id) THEN
      RAISE EXCEPTION 'user_suspended' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO private.admins (user_id) VALUES (p_user_id) ON CONFLICT DO NOTHING;
  ELSE
    IF p_user_id = (SELECT auth.uid()) THEN
      RAISE EXCEPTION 'cannot_remove_self' USING ERRCODE = 'P0001';
    END IF;
    DELETE FROM private.admins WHERE user_id = p_user_id;
  END IF;

  IF FOUND THEN
    PERFORM private.log_admin_action(CASE WHEN p_admin THEN 'admin_added' ELSE 'admin_removed' END, p_user_id);
  END IF;
END;
$$;

CREATE FUNCTION private.admin_set_suspended(p_user_id uuid, p_suspended boolean, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_reason text := nullif(left(trim(p_reason), 300), '');
  v_changed boolean;
BEGIN
  PERFORM private.require_admin();
  PERFORM 1 FROM auth.users WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'user_not_found' USING ERRCODE = 'P0002';
  END IF;

  IF p_suspended THEN
    IF EXISTS (SELECT 1 FROM private.admins WHERE user_id = p_user_id) THEN
      RAISE EXCEPTION 'cannot_suspend_admin' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO private.suspended_users (user_id, reason, suspended_by)
    VALUES (p_user_id, v_reason, (SELECT auth.uid())) ON CONFLICT DO NOTHING;
    v_changed := FOUND;
    -- Supabase Auth refuses sign-in and token refresh until this date
    UPDATE auth.users SET banned_until = now() + interval '100 years' WHERE id = p_user_id;
    DELETE FROM auth.sessions WHERE user_id = p_user_id;
  ELSE
    DELETE FROM private.suspended_users WHERE user_id = p_user_id;
    v_changed := FOUND;
    IF v_changed THEN
      UPDATE auth.users SET banned_until = NULL WHERE id = p_user_id;
    END IF;
  END IF;

  IF v_changed THEN
    PERFORM private.log_admin_action(
      CASE WHEN p_suspended THEN 'user_suspended' ELSE 'user_unsuspended' END,
      p_user_id, jsonb_strip_nulls(jsonb_build_object('reason', v_reason)));
  END IF;
END;
$$;

-- p_request_id is made once per form, so a double click or a retry pays once.
CREATE FUNCTION private.admin_adjust_wallet(p_user_id uuid, p_amount numeric, p_note text, p_request_id uuid) RETURNS numeric
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_note text := nullif(left(trim(p_note), 300), '');
  v_reference text := 'admin:' || p_request_id;
  v_balance numeric;
  v_repeat boolean;
BEGIN
  PERFORM private.require_admin();
  IF p_request_id IS NULL OR p_amount IS NULL OR p_amount = 0 OR abs(p_amount) > 100000 THEN
    RAISE EXCEPTION 'invalid_amount' USING ERRCODE = '22023';
  END IF;
  IF p_amount < 0 AND v_note IS NULL THEN
    RAISE EXCEPTION 'note_required' USING ERRCODE = '22023';
  END IF;
  -- Waits for a repeat of the same request, so it is seen below
  PERFORM 1 FROM auth.users WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'user_not_found' USING ERRCODE = 'P0002';
  END IF;

  v_repeat := EXISTS (SELECT 1 FROM public.wallet_transactions WHERE reference = v_reference);
  v_balance := private.wallet_post(p_user_id, p_amount,
    CASE WHEN p_amount > 0 THEN 'admin_credit' ELSE 'admin_debit' END,
    v_reference, v_note, (SELECT auth.uid()));
  IF NOT v_repeat THEN
    PERFORM private.log_admin_action('wallet_adjusted', p_user_id,
      jsonb_strip_nulls(jsonb_build_object('amount', p_amount, 'balance', v_balance, 'note', v_note)));
  END IF;
  RETURN v_balance;
END;
$$;

-- 7. Data API -----------------------------------------------------------------

-- As in 008: thin wrappers in public, privileged code in private.
CREATE FUNCTION public.touch_device(p_device_id uuid, p_label text, p_watching boolean DEFAULT false) RETURNS boolean
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$ SELECT private.touch_device(p_device_id, p_label, p_watching); $$;

CREATE FUNCTION public.admin_list_users(p_search text DEFAULT NULL, p_filter text DEFAULT NULL, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
RETURNS TABLE (
  user_id uuid, email text, full_name text, phone text, avatar_url text,
  created_at timestamptz, last_sign_in_at timestamptz,
  plan_slug text, plan_name text, subscribed boolean, subscription_end timestamptz,
  balance numeric, devices integer, watching_now integer,
  suspended boolean, suspended_reason text, suspended_at timestamptz,
  is_admin boolean, total bigint
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$ SELECT * FROM private.admin_list_users(p_search, p_filter, p_limit, p_offset); $$;

CREATE FUNCTION public.admin_user_stats() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$ SELECT private.admin_user_stats(); $$;

CREATE FUNCTION public.admin_user_details(p_user_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$ SELECT private.admin_user_details(p_user_id); $$;

CREATE FUNCTION public.admin_recent_actions(p_limit integer DEFAULT 20)
RETURNS TABLE (id bigint, action text, actor_email text, target_email text, details jsonb, created_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$ SELECT * FROM private.admin_recent_actions(p_limit); $$;

CREATE FUNCTION public.admin_set_admin(p_user_id uuid, p_admin boolean) RETURNS void
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$ SELECT private.admin_set_admin(p_user_id, p_admin); $$;

CREATE FUNCTION public.admin_set_suspended(p_user_id uuid, p_suspended boolean, p_reason text DEFAULT NULL) RETURNS void
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$ SELECT private.admin_set_suspended(p_user_id, p_suspended, p_reason); $$;

CREATE FUNCTION public.admin_adjust_wallet(p_user_id uuid, p_amount numeric, p_note text, p_request_id uuid) RETURNS numeric
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$ SELECT private.admin_adjust_wallet(p_user_id, p_amount, p_note, p_request_id); $$;

-- New functions are executable by everyone until this is revoked. Supabase also
-- grants the API roles by name.
DO $$
DECLARE
  v_function regprocedure;
BEGIN
  FOR v_function IN
    SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE (n.nspname IN ('public', 'private') AND p.proname IN (
        'touch_device', 'admin_list_users', 'admin_user_stats', 'admin_user_details',
        'admin_recent_actions', 'admin_set_admin', 'admin_set_suspended', 'admin_adjust_wallet'))
      OR (n.nspname = 'private' AND p.proname = 'is_suspended')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated, service_role', v_function);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', v_function);
  END LOOP;
  -- Internal: called by the functions above only
  FOR v_function IN
    SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'private' AND p.proname IN ('require_admin', 'log_admin_action', 'wallet_post')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated, service_role', v_function);
  END LOOP;
END;
$$;

-- 8. Content categories -------------------------------------------------------

-- The policies for live TV categories are in 008, for category links in 010.
CREATE POLICY "admin_insert_content_categories" ON content_categories FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_content_categories" ON content_categories FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_content_categories" ON content_categories FOR DELETE TO authenticated
  USING ((SELECT private.is_admin()));
