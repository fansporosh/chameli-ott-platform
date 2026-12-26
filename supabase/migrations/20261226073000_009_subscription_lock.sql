/*
  Subscription lock

  1. Users can no longer activate their own subscription.
     The 001 policies checked who owns a profile row, but not which columns
     changed, so any signed-in user could set subscription_status = 'active'.
     Subscription columns can now be written only by the service role (the
     future payment webhook) or from the Supabase dashboard.

  2. Premium video URLs are readable by active subscribers only.
     content and episodes are publicly readable, so hiding the player in the app
     would still leave the URL one API call away. For premium titles, triggers
     move the URL into premium_sources and leave video_url NULL. Making a title
     free again moves the URL back.

  Requires 20261226071500_008_admin_role_and_write_policies.sql. Before that
  migration anyone can write to content, so anyone could mark a title free.
*/

DO $$
BEGIN
  IF to_regprocedure('private.is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Apply 008_admin_role_and_write_policies first: without it anyone can mark a premium title as free.';
  END IF;
END;
$$;

-- 1. Profiles -----------------------------------------------------------------

REVOKE INSERT, UPDATE ON profiles FROM anon, authenticated;

GRANT UPDATE (full_name, avatar_url, phone, updated_at) ON profiles TO authenticated;

-- subscription_status is insertable because sign-up sends 'inactive'.
-- The policy below rejects any other value.
GRANT INSERT (user_id, full_name, avatar_url, phone, subscription_status) ON profiles TO authenticated;

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND subscription_status = 'inactive'
    AND subscription_plan IS NULL
    AND subscription_start IS NULL
    AND subscription_end IS NULL
  );

-- 2. Premium sources ----------------------------------------------------------

CREATE TABLE premium_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID UNIQUE REFERENCES content(id) ON DELETE CASCADE,
  episode_id UUID UNIQUE REFERENCES episodes(id) ON DELETE CASCADE,
  video_url TEXT NOT NULL,
  CHECK (num_nonnulls(content_id, episode_id) = 1)
);

ALTER TABLE premium_sources ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON premium_sources FROM anon, authenticated;
GRANT SELECT ON premium_sources TO authenticated;
GRANT ALL ON premium_sources TO service_role;

-- Active means: status is active, the end date is in the future, and the plan
-- is a paid one. A missing end date does not count as active.
CREATE POLICY "subscribers_read_premium_sources" ON premium_sources FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM profiles p
      JOIN subscription_plans sp ON sp.slug = p.subscription_plan
      WHERE p.user_id = (SELECT auth.uid())
        AND p.subscription_status = 'active'
        AND p.subscription_end > now()
        AND sp.price_monthly > 0
    )
  );

-- Admins see the stored URL in the content form.
CREATE POLICY "admins_read_premium_sources" ON premium_sources FOR SELECT TO authenticated
  USING ((SELECT private.is_admin()));

-- Trigger functions run as their owner because no client role may write to
-- premium_sources. They live outside the exposed schema.

CREATE FUNCTION private.guard_content_source() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.is_premium THEN
    -- A NULL video_url keeps the stored URL, so saving the admin form without
    -- touching the video does not lose it.
    IF NULLIF(NEW.video_url, '') IS NOT NULL THEN
      INSERT INTO public.premium_sources (content_id, video_url)
      VALUES (NEW.id, NEW.video_url)
      ON CONFLICT (content_id) DO UPDATE SET video_url = EXCLUDED.video_url;
    END IF;
    UPDATE public.content SET video_url = NULL
    WHERE id = NEW.id AND video_url IS NOT NULL;
  ELSIF TG_OP = 'UPDATE' AND OLD.is_premium THEN
    UPDATE public.content c SET video_url = s.video_url
    FROM public.premium_sources s
    WHERE c.id = NEW.id AND s.content_id = NEW.id
      AND NULLIF(c.video_url, '') IS NULL;
    DELETE FROM public.premium_sources WHERE content_id = NEW.id;
  END IF;

  -- Episodes follow the title they belong to.
  IF TG_OP = 'UPDATE' AND NEW.is_premium IS DISTINCT FROM OLD.is_premium THEN
    UPDATE public.episodes e SET video_url = e.video_url
    FROM public.seasons s
    WHERE s.id = e.season_id AND s.content_id = NEW.id;
  END IF;

  RETURN NULL;
END;
$$;

CREATE FUNCTION private.guard_episode_source() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  premium BOOLEAN;
BEGIN
  SELECT c.is_premium INTO premium
  FROM public.seasons s JOIN public.content c ON c.id = s.content_id
  WHERE s.id = NEW.season_id;

  IF premium THEN
    IF NULLIF(NEW.video_url, '') IS NOT NULL THEN
      INSERT INTO public.premium_sources (episode_id, video_url)
      VALUES (NEW.id, NEW.video_url)
      ON CONFLICT (episode_id) DO UPDATE SET video_url = EXCLUDED.video_url;
    END IF;
    UPDATE public.episodes SET video_url = NULL
    WHERE id = NEW.id AND video_url IS NOT NULL;
  ELSIF EXISTS (SELECT 1 FROM public.premium_sources WHERE episode_id = NEW.id) THEN
    UPDATE public.episodes e SET video_url = s.video_url
    FROM public.premium_sources s
    WHERE e.id = NEW.id AND s.episode_id = NEW.id
      AND NULLIF(e.video_url, '') IS NULL;
    DELETE FROM public.premium_sources WHERE episode_id = NEW.id;
  END IF;

  RETURN NULL;
END;
$$;

-- Moving a season to another title can change whether its episodes are premium.
CREATE FUNCTION private.guard_season_sources() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.episodes SET video_url = video_url WHERE season_id = NEW.id;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION private.guard_content_source() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.guard_episode_source() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.guard_season_sources() FROM PUBLIC;

CREATE TRIGGER guard_content_source
  AFTER INSERT OR UPDATE OF is_premium, video_url ON content
  FOR EACH ROW EXECUTE FUNCTION private.guard_content_source();

CREATE TRIGGER guard_episode_source
  AFTER INSERT OR UPDATE OF season_id, video_url ON episodes
  FOR EACH ROW EXECUTE FUNCTION private.guard_episode_source();

CREATE TRIGGER guard_season_sources
  AFTER UPDATE OF content_id ON seasons
  FOR EACH ROW EXECUTE FUNCTION private.guard_season_sources();

-- Move the URLs that are public today.
UPDATE content SET video_url = video_url WHERE is_premium;
UPDATE episodes e SET video_url = e.video_url
FROM seasons s JOIN content c ON c.id = s.content_id
WHERE s.id = e.season_id AND c.is_premium;
