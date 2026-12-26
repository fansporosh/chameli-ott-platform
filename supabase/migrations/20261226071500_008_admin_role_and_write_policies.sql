-- Restrict content writes to real, signed-in admins.
--
-- Migration 006 created "admin" policies with TO public USING (true), so anyone
-- holding the public anon key could change or delete content without logging in.
-- Migration 005 also let every signed-in user edit the legal pages.
--
-- An admin is a Supabase Auth user whose id is listed in private.admins. No API
-- role can read or write that table, so add admins from the SQL editor:
--   INSERT INTO private.admins (user_id) VALUES ('<auth user id>');

CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE private.admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE private.admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.admins FROM PUBLIC, anon, authenticated;

-- SECURITY DEFINER because callers cannot read private.admins themselves. It
-- only ever reports on the caller.
CREATE FUNCTION private.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM private.admins WHERE user_id = (SELECT auth.uid()));
$$;

-- Lets the frontend ask "am I an admin?" through the Data API.
CREATE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.is_admin(); $$;

REVOKE EXECUTE ON FUNCTION private.is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Visitors used to bump view_count through the open content update policy. This
-- keeps the counter working while exposing nothing but "+1".
DROP FUNCTION IF EXISTS public.increment_view_count(uuid);

CREATE FUNCTION private.increment_view_count(content_id uuid) RETURNS void
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
  UPDATE public.content SET view_count = COALESCE(view_count, 0) + 1
  WHERE id = increment_view_count.content_id;
$$;

CREATE FUNCTION public.increment_view_count(content_id uuid) RETURNS void
LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path = ''
AS $$ SELECT private.increment_view_count(increment_view_count.content_id); $$;

REVOKE EXECUTE ON FUNCTION private.increment_view_count(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.increment_view_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.increment_view_count(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_view_count(uuid) TO anon, authenticated;

-- content
DROP POLICY IF EXISTS "admin_insert_content" ON content;
DROP POLICY IF EXISTS "admin_update_content" ON content;
DROP POLICY IF EXISTS "admin_delete_content" ON content;
CREATE POLICY "admin_insert_content" ON content FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_content" ON content FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_content" ON content FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

-- genres
DROP POLICY IF EXISTS "admin_insert_genres" ON genres;
DROP POLICY IF EXISTS "admin_update_genres" ON genres;
DROP POLICY IF EXISTS "admin_delete_genres" ON genres;
CREATE POLICY "admin_insert_genres" ON genres FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_genres" ON genres FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_genres" ON genres FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

-- tv_channels
DROP POLICY IF EXISTS "admin_insert_tv_channels" ON tv_channels;
DROP POLICY IF EXISTS "admin_update_tv_channels" ON tv_channels;
DROP POLICY IF EXISTS "admin_delete_tv_channels" ON tv_channels;
CREATE POLICY "admin_insert_tv_channels" ON tv_channels FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_tv_channels" ON tv_channels FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_tv_channels" ON tv_channels FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

-- tv_channel_categories
DROP POLICY IF EXISTS "admin_insert_tv_cats" ON tv_channel_categories;
DROP POLICY IF EXISTS "admin_update_tv_cats" ON tv_channel_categories;
DROP POLICY IF EXISTS "admin_delete_tv_cats" ON tv_channel_categories;
CREATE POLICY "admin_insert_tv_cats" ON tv_channel_categories FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_tv_cats" ON tv_channel_categories FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_tv_cats" ON tv_channel_categories FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

-- subscription_plans
DROP POLICY IF EXISTS "admin_insert_plans" ON subscription_plans;
DROP POLICY IF EXISTS "admin_update_plans" ON subscription_plans;
DROP POLICY IF EXISTS "admin_delete_plans" ON subscription_plans;
CREATE POLICY "admin_insert_plans" ON subscription_plans FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_plans" ON subscription_plans FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_plans" ON subscription_plans FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

-- legal_pages
DROP POLICY IF EXISTS "legal_pages_insert_auth" ON legal_pages;
DROP POLICY IF EXISTS "legal_pages_update_auth" ON legal_pages;
DROP POLICY IF EXISTS "admin_insert_legal" ON legal_pages;
DROP POLICY IF EXISTS "admin_update_legal" ON legal_pages;
CREATE POLICY "admin_insert_legal" ON legal_pages FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_legal" ON legal_pages FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));

-- seasons
DROP POLICY IF EXISTS "admin_insert_seasons" ON seasons;
DROP POLICY IF EXISTS "admin_update_seasons" ON seasons;
DROP POLICY IF EXISTS "admin_delete_seasons" ON seasons;
CREATE POLICY "admin_insert_seasons" ON seasons FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_seasons" ON seasons FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_seasons" ON seasons FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

-- episodes
DROP POLICY IF EXISTS "admin_insert_episodes" ON episodes;
DROP POLICY IF EXISTS "admin_update_episodes" ON episodes;
DROP POLICY IF EXISTS "admin_delete_episodes" ON episodes;
CREATE POLICY "admin_insert_episodes" ON episodes FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_episodes" ON episodes FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_episodes" ON episodes FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

-- Image uploads. The public read policies from 006 stay as they are.
DROP POLICY IF EXISTS "public_insert_thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "public_update_thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "public_delete_thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "public_insert_channel_logos" ON storage.objects;
DROP POLICY IF EXISTS "public_update_channel_logos" ON storage.objects;
DROP POLICY IF EXISTS "public_delete_channel_logos" ON storage.objects;
CREATE POLICY "admin_insert_images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('thumbnails', 'channel-logos') AND (SELECT private.is_admin()));
CREATE POLICY "admin_update_images" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id IN ('thumbnails', 'channel-logos') AND (SELECT private.is_admin()))
  WITH CHECK (bucket_id IN ('thumbnails', 'channel-logos') AND (SELECT private.is_admin()));
CREATE POLICY "admin_delete_images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN ('thumbnails', 'channel-logos') AND (SELECT private.is_admin()));
