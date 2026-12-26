-- Fix content_type: change from ENUM to TEXT for flexibility
ALTER TABLE content ALTER COLUMN content_type TYPE TEXT;
DROP TYPE IF EXISTS content_type;

-- Admin write policies: content
CREATE POLICY "admin_insert_content" ON content FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "admin_update_content" ON content FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_content" ON content FOR DELETE TO public USING (true);

-- Admin write policies: genres
CREATE POLICY "admin_insert_genres" ON genres FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "admin_update_genres" ON genres FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_genres" ON genres FOR DELETE TO public USING (true);

-- Admin write policies: tv_channels
CREATE POLICY "admin_insert_tv_channels" ON tv_channels FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "admin_update_tv_channels" ON tv_channels FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_tv_channels" ON tv_channels FOR DELETE TO public USING (true);

-- Admin write policies: tv_channel_categories
CREATE POLICY "admin_insert_tv_cats" ON tv_channel_categories FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "admin_update_tv_cats" ON tv_channel_categories FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_tv_cats" ON tv_channel_categories FOR DELETE TO public USING (true);

-- Admin write policies: subscription_plans
CREATE POLICY "admin_insert_plans" ON subscription_plans FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "admin_update_plans" ON subscription_plans FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_plans" ON subscription_plans FOR DELETE TO public USING (true);

-- Admin write policies: legal_pages
CREATE POLICY "admin_insert_legal" ON legal_pages FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "admin_update_legal" ON legal_pages FOR UPDATE TO public USING (true) WITH CHECK (true);

-- Admin write policies: seasons & episodes
CREATE POLICY "admin_insert_seasons" ON seasons FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "admin_update_seasons" ON seasons FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_seasons" ON seasons FOR DELETE TO public USING (true);
CREATE POLICY "admin_insert_episodes" ON episodes FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "admin_update_episodes" ON episodes FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "admin_delete_episodes" ON episodes FOR DELETE TO public USING (true);

-- Storage buckets for image uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('thumbnails', 'thumbnails', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif','image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 10485760;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('channel-logos', 'channel-logos', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif','image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 5242880;

-- Storage policies: thumbnails bucket
CREATE POLICY "public_select_thumbnails" ON storage.objects FOR SELECT TO public USING (bucket_id = 'thumbnails');
CREATE POLICY "public_insert_thumbnails" ON storage.objects FOR INSERT TO public WITH CHECK (bucket_id = 'thumbnails');
CREATE POLICY "public_update_thumbnails" ON storage.objects FOR UPDATE TO public USING (bucket_id = 'thumbnails') WITH CHECK (bucket_id = 'thumbnails');
CREATE POLICY "public_delete_thumbnails" ON storage.objects FOR DELETE TO public USING (bucket_id = 'thumbnails');

-- Storage policies: channel-logos bucket
CREATE POLICY "public_select_channel_logos" ON storage.objects FOR SELECT TO public USING (bucket_id = 'channel-logos');
CREATE POLICY "public_insert_channel_logos" ON storage.objects FOR INSERT TO public WITH CHECK (bucket_id = 'channel-logos');
CREATE POLICY "public_update_channel_logos" ON storage.objects FOR UPDATE TO public USING (bucket_id = 'channel-logos') WITH CHECK (bucket_id = 'channel-logos');
CREATE POLICY "public_delete_channel_logos" ON storage.objects FOR DELETE TO public USING (bucket_id = 'channel-logos');
