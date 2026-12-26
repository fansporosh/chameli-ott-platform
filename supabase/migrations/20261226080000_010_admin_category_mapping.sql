-- Let admins put titles into categories.
--
-- content_category_mapping only had a public read policy, so nothing in the app
-- could fill it and Originals, Dubbed, Kids and TV Shows stayed empty.
--
-- Requires 20261226071500_008_admin_role_and_write_policies.sql.

DO $$
BEGIN
  IF to_regprocedure('private.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Apply 008_admin_role_and_write_policies first.';
  END IF;
END;
$$;

CREATE POLICY "admin_insert_category_mapping" ON content_category_mapping
  FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_category_mapping" ON content_category_mapping
  FOR DELETE TO authenticated USING ((SELECT private.is_admin()));
