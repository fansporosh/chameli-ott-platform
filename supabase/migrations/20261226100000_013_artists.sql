/*
  # Artists

  Gives every artist one page that lists all their work.

  `cast_members` becomes the table of artists, whatever they do, and `content_cast`
  records each thing they did on a title. Someone who directs and acts in the same
  title has two rows there, told apart by `job`. Both tables keep the columns they
  had, so existing queries still work.

  Directors used to live in `directors` and `content_directors`. Those with a title
  are copied over. The old tables stay, but the site no longer writes to them.

  Requires 20261226071500_008_admin_role_and_write_policies.sql.
*/

DO $$
BEGIN
  IF to_regprocedure('private.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Apply 008_admin_role_and_write_policies first.';
  END IF;
END;
$$;

-- As with titles, the plain columns hold the Bangla text
ALTER TABLE cast_members
  ADD COLUMN slug text NOT NULL DEFAULT gen_random_uuid()::text,
  ADD COLUMN name_en text,
  ADD COLUMN bio text,
  ADD COLUMN bio_en text;

ALTER TABLE content_cast
  ADD COLUMN job text NOT NULL DEFAULT 'actor' CHECK (job IN (
    'actor', 'voice', 'host', 'narrator', 'singer', 'composer',
    'director', 'writer', 'cinematographer', 'producer')),
  ADD COLUMN character_name_en text,
  ADD COLUMN sort_order integer NOT NULL DEFAULT 0;

ALTER TABLE content_cast DROP CONSTRAINT content_cast_pkey;
ALTER TABLE content_cast ADD PRIMARY KEY (content_id, cast_id, job);
CREATE INDEX content_cast_cast_id_idx ON content_cast (cast_id);

-- One artist per director name, joined to the cast member of that name if there is one
INSERT INTO cast_members (name, image_url, bio)
SELECT DISTINCT ON (d.name) d.name, d.image_url, d.bio
FROM directors d
JOIN content_directors cd ON cd.director_id = d.id
WHERE NOT EXISTS (SELECT 1 FROM cast_members c WHERE c.name = d.name)
ORDER BY d.name, d.created_at;

INSERT INTO content_cast (content_id, cast_id, job)
SELECT DISTINCT cd.content_id,
  (SELECT c.id FROM cast_members c WHERE c.name = d.name ORDER BY c.created_at, c.id LIMIT 1),
  'director'
FROM content_directors cd
JOIN directors d ON d.id = cd.director_id;

-- Readable addresses for names in Latin letters. The rest keep the random one
-- until an admin sets it.
UPDATE cast_members c
SET slug = s.slug || CASE WHEN s.n > 1 THEN '-' || s.n ELSE '' END
FROM (
  SELECT id, slug, row_number() OVER (PARTITION BY slug ORDER BY created_at, id) AS n
  FROM (
    SELECT id, created_at,
      trim(BOTH '-' FROM regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g')) AS slug
    FROM cast_members
  ) names
  WHERE slug <> ''
) s
WHERE s.id = c.id;

ALTER TABLE cast_members ADD CONSTRAINT cast_members_slug_key UNIQUE (slug);

CREATE POLICY "admin_insert_cast" ON cast_members FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_cast" ON cast_members FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_cast" ON cast_members FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

CREATE POLICY "admin_insert_content_cast" ON content_cast FOR INSERT TO authenticated WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_update_content_cast" ON content_cast FOR UPDATE TO authenticated USING ((SELECT private.is_admin())) WITH CHECK ((SELECT private.is_admin()));
CREATE POLICY "admin_delete_content_cast" ON content_cast FOR DELETE TO authenticated USING ((SELECT private.is_admin()));

-- Replaces everyone credited on a title, all or nothing. Runs as the caller, so
-- the policies above still decide who may write.
CREATE FUNCTION public.set_content_credits(p_content_id uuid, p_credits jsonb) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
BEGIN
  IF NOT (SELECT private.is_admin()) THEN
    RAISE EXCEPTION 'Only admins can change credits' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.content_cast WHERE content_id = p_content_id;

  INSERT INTO public.content_cast (content_id, cast_id, job, character_name, character_name_en, sort_order)
  SELECT p_content_id, (c.value->>'cast_id')::uuid, c.value->>'job',
    nullif(trim(c.value->>'character_name'), ''),
    nullif(trim(c.value->>'character_name_en'), ''),
    c.position
  FROM jsonb_array_elements(p_credits) WITH ORDINALITY AS c(value, position);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_content_credits(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_content_credits(uuid, jsonb) TO authenticated;
