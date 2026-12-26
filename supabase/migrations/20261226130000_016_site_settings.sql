/*
  Site settings that apply to every visitor

  1. public.site_settings holds one row. Everyone can read it, only admins can
     write it. No row means nothing was saved yet, so the site uses its defaults.
  2. max_devices limits on how many devices one account can play at the same
     time (0 = no limit). touch_device() now answers 'ok', 'suspended' or
     'device_limit', and forgets that a device was watching once it stops.
     The player acts on the answer; the limit is not a lock on the video files.

  Maintenance mode and allow_signup are applied by the website. To refuse
  sign-ups on the server too, turn them off in the Supabase Auth settings.

  Requires 20261226110000_014_admin_users_and_wallets.sql.
*/

DO $$
BEGIN
  IF to_regclass('private.user_devices') IS NULL THEN
    RAISE EXCEPTION 'Apply 014_admin_users_and_wallets first.';
  END IF;
END;
$$;

-- 1. Settings -----------------------------------------------------------------

-- Everything here is public. Never add a secret to this table.
CREATE TABLE public.site_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  site_name text NOT NULL DEFAULT 'Chameli' CHECK (char_length(trim(site_name)) BETWEEN 1 AND 60),
  tagline text NOT NULL DEFAULT 'ফিল্ম, ফান, ফুর্তি' CHECK (char_length(tagline) <= 120),
  tagline_en text NOT NULL DEFAULT 'Film, Fun, Foorti' CHECK (char_length(tagline_en) <= 120),
  support_email text NOT NULL DEFAULT 'support@chameli.tv' CHECK (support_email = '' OR support_email ~ '^[^\s@?&]+@[^\s@?&]+$'),
  support_phone text NOT NULL DEFAULT '01608209669' CHECK (support_phone ~ '^[0-9+() -]{0,30}$'),
  -- These become links on the public site, so only web addresses are allowed
  facebook_url text NOT NULL DEFAULT '' CHECK (facebook_url ~* '^(https?://\S+)?$'),
  youtube_url text NOT NULL DEFAULT '' CHECK (youtube_url ~* '^(https?://\S+)?$'),
  instagram_url text NOT NULL DEFAULT '' CHECK (instagram_url ~* '^(https?://\S+)?$'),
  twitter_url text NOT NULL DEFAULT '' CHECK (twitter_url ~* '^(https?://\S+)?$'),
  tiktok_url text NOT NULL DEFAULT '' CHECK (tiktok_url ~* '^(https?://\S+)?$'),
  play_store_url text NOT NULL DEFAULT '' CHECK (play_store_url ~* '^(https?://\S+)?$'),
  app_store_url text NOT NULL DEFAULT '' CHECK (app_store_url ~* '^(https?://\S+)?$'),
  maintenance_mode boolean NOT NULL DEFAULT false,
  allow_signup boolean NOT NULL DEFAULT true,
  max_devices smallint NOT NULL DEFAULT 0 CHECK (max_devices BETWEEN 0 AND 10)
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_settings TO authenticated;

CREATE POLICY "read_site_settings" ON public.site_settings FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY "admin_insert_site_settings" ON public.site_settings FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_site_settings" ON public.site_settings FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

-- 2. Device limit -------------------------------------------------------------

-- The return type changes, so the old functions have to go first
DROP FUNCTION public.touch_device(uuid, text, boolean);
DROP FUNCTION private.touch_device(uuid, text, boolean);

-- p_watching: true = playing, false = stopped, null = only signed in here.
-- "Watching" lasts 3 minutes after the last report, as in the admin panel.
CREATE FUNCTION private.touch_device(p_device_id uuid, p_label text, p_watching boolean) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := (SELECT auth.uid());
  v_limit integer;
  v_allowed boolean := true;
BEGIN
  IF v_user IS NULL OR p_device_id IS NULL THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = '42501';
  END IF;
  IF (SELECT private.is_suspended()) THEN
    RETURN 'suspended';
  END IF;

  IF p_watching THEN
    SELECT s.max_devices INTO v_limit FROM public.site_settings s;
    IF v_limit > 0 THEN
      -- Two devices that start together must not both take the last place
      PERFORM pg_advisory_xact_lock(hashtextextended('touch_device:' || v_user, 0));
      v_allowed := EXISTS (
        SELECT 1 FROM private.user_devices d
        WHERE d.user_id = v_user AND d.device_id = p_device_id AND d.last_watched > now() - interval '3 minutes'
      ) OR v_limit > (
        SELECT count(*) FROM private.user_devices d
        WHERE d.user_id = v_user AND d.device_id <> p_device_id AND d.last_watched > now() - interval '3 minutes'
      );
    END IF;
  END IF;

  INSERT INTO private.user_devices AS d (user_id, device_id, label, last_watched)
  VALUES (v_user, p_device_id, left(p_label, 80), CASE WHEN p_watching AND v_allowed THEN now() END)
  ON CONFLICT (user_id, device_id) DO UPDATE SET
    label = EXCLUDED.label,
    last_seen = now(),
    last_watched = CASE WHEN p_watching IS NULL THEN d.last_watched ELSE EXCLUDED.last_watched END;

  -- The id comes from the browser, so stop one account from filling the table
  DELETE FROM private.user_devices WHERE user_id = v_user AND device_id IN (
    SELECT device_id FROM private.user_devices WHERE user_id = v_user
    ORDER BY last_seen DESC, device_id OFFSET 50
  );
  RETURN CASE WHEN v_allowed THEN 'ok' ELSE 'device_limit' END;
END;
$$;

CREATE FUNCTION public.touch_device(p_device_id uuid, p_label text, p_watching boolean DEFAULT NULL) RETURNS text
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$ SELECT private.touch_device(p_device_id, p_label, p_watching); $$;

REVOKE ALL ON FUNCTION private.touch_device(uuid, text, boolean), public.touch_device(uuid, text, boolean)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.touch_device(uuid, text, boolean), public.touch_device(uuid, text, boolean)
  TO authenticated;

NOTIFY pgrst, 'reload schema';
