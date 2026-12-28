/*
  Lets people delete their own account

  Google Play and the App Store both require this. Deleting the auth.users row
  also removes the profile, list, history, reviews, devices and wallet. Wallet
  movements and payments stay as money records, without the user. The admin log
  keeps what was done to the account, without its email address.

  Admins cannot delete themselves, so one admin always remains: another admin
  removes their rights first. A suspended account cannot erase itself either.

  Requires 20261226110000_014_admin_users_and_wallets.sql.
*/

DO $$
BEGIN
  IF to_regprocedure('private.is_suspended()') IS NULL THEN
    RAISE EXCEPTION 'Apply 014_admin_users_and_wallets first.';
  END IF;
END;
$$;

CREATE FUNCTION private.delete_own_account() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user uuid := (SELECT auth.uid());
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = '42501';
  END IF;
  -- The same lock as admin_set_admin and admin_set_suspended take
  PERFORM 1 FROM auth.users WHERE id = v_user FOR UPDATE;
  IF (SELECT private.is_suspended()) THEN
    RAISE EXCEPTION 'suspended' USING ERRCODE = 'P0001';
  END IF;
  IF (SELECT private.is_admin()) THEN
    RAISE EXCEPTION 'admin_account' USING ERRCODE = 'P0001';
  END IF;
  -- Only as the account acted on: what a former admin did stays on record
  UPDATE private.admin_audit SET target_email = NULL WHERE target_id = v_user;
  DELETE FROM auth.users WHERE id = v_user;
END;
$$;

CREATE FUNCTION public.delete_own_account() RETURNS void
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$ SELECT private.delete_own_account(); $$;

REVOKE ALL ON FUNCTION private.delete_own_account(), public.delete_own_account()
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.delete_own_account(), public.delete_own_account() TO authenticated;

NOTIFY pgrst, 'reload schema';
