-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Genres table
CREATE TABLE genres (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  icon VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content types
CREATE TYPE content_type AS ENUM ('movie', 'series', 'short', 'documentary');

-- Content table
CREATE TABLE content (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  content_type content_type NOT NULL,
  thumbnail_url TEXT,
  poster_url TEXT,
  video_url TEXT,
  trailer_url TEXT,
  duration_minutes INTEGER,
  release_year INTEGER,
  rating VARCHAR(10),
  imdb_rating DECIMAL(3,1),
  is_premium BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  is_trending BOOLEAN DEFAULT false,
  view_count INTEGER DEFAULT 0,
  genre_id UUID REFERENCES genres(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Series seasons
CREATE TABLE seasons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  season_number INTEGER NOT NULL,
  title VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Episodes
CREATE TABLE episodes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  season_id UUID REFERENCES seasons(id) ON DELETE CASCADE,
  episode_number INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  video_url TEXT,
  duration_minutes INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Cast members
CREATE TABLE cast_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  image_url TEXT,
  role VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content-Cast junction table
CREATE TABLE content_cast (
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  cast_id UUID REFERENCES cast_members(id) ON DELETE CASCADE,
  character_name VARCHAR(255),
  PRIMARY KEY (content_id, cast_id)
);

-- Directors
CREATE TABLE directors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  image_url TEXT,
  bio TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content-Director junction
CREATE TABLE content_directors (
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  director_id UUID REFERENCES directors(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, director_id)
);

-- User profiles
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  full_name VARCHAR(255),
  avatar_url TEXT,
  subscription_status VARCHAR(50) DEFAULT 'inactive',
  subscription_plan VARCHAR(50),
  subscription_start TIMESTAMP WITH TIME ZONE,
  subscription_end TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Watchlist
CREATE TABLE watchlist (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, content_id)
);

-- Watch history
CREATE TABLE watch_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  episode_id UUID REFERENCES episodes(id) ON DELETE CASCADE,
  progress_seconds INTEGER DEFAULT 0,
  completed BOOLEAN DEFAULT false,
  last_watched TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Reviews
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, content_id)
);

-- Subscription plans
CREATE TABLE subscription_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  price_monthly DECIMAL(10,2) NOT NULL,
  price_yearly DECIMAL(10,2),
  features JSONB,
  is_popular BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE content ENABLE ROW LEVEL SECURITY;
ALTER TABLE seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cast_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_cast ENABLE ROW LEVEL SECURITY;
ALTER TABLE directors ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_directors ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE watch_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;

-- Public read policies
CREATE POLICY "public_read_genres" ON genres FOR SELECT TO public USING (true);
CREATE POLICY "public_read_content" ON content FOR SELECT TO public USING (true);
CREATE POLICY "public_read_seasons" ON seasons FOR SELECT TO public USING (true);
CREATE POLICY "public_read_episodes" ON episodes FOR SELECT TO public USING (true);
CREATE POLICY "public_read_cast" ON cast_members FOR SELECT TO public USING (true);
CREATE POLICY "public_read_content_cast" ON content_cast FOR SELECT TO public USING (true);
CREATE POLICY "public_read_directors" ON directors FOR SELECT TO public USING (true);
CREATE POLICY "public_read_content_directors" ON content_directors FOR SELECT TO public USING (true);
CREATE POLICY "public_read_plans" ON subscription_plans FOR SELECT TO public USING (true);

-- Profile policies
CREATE POLICY "select_own_profile" ON profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Watchlist policies
CREATE POLICY "select_own_watchlist" ON watchlist FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_watchlist" ON watchlist FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_watchlist" ON watchlist FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Watch history policies
CREATE POLICY "select_own_history" ON watch_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_history" ON watch_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_history" ON watch_history FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Reviews policies
CREATE POLICY "select_reviews" ON reviews FOR SELECT TO public USING (true);
CREATE POLICY "insert_own_review" ON reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_review" ON reviews FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_review" ON reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Insert subscription plans
INSERT INTO subscription_plans (name, slug, description, price_monthly, price_yearly, is_popular, features) VALUES
('Basic', 'basic', 'Enjoy free content with ads', 0, 0, false, '["Watch free content", "Ad-supported", "SD quality", "Watch on 1 device"]'),
('Premium', 'premium', 'Watch all content in HD', 299, 2999, true, '["Unlimited content access", "Ad-free experience", "HD quality", "Watch on 2 devices", "Download for offline"]'),
('Premium Plus', 'premium-plus', 'The ultimate viewing experience', 499, 4999, false, '["Unlimited content access", "Ad-free experience", "4K Ultra HD quality", "Watch on 4 devices", "Download for offline", "Early access to originals"]');

-- Insert genres
INSERT INTO genres (name, slug, icon) VALUES
('Action & Thriller', 'action-thriller', 'sword'),
('Drama', 'drama', 'theater'),
('Romance', 'romance', 'heart'),
('Comedy', 'comedy', 'laugh'),
('Horror', 'horror', 'ghost'),
('Documentary', 'documentary', 'film'),
('Classic', 'classic', 'award'),
('Sci-Fi', 'sci-fi', 'rocket');