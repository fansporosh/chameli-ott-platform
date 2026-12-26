-- TV Channel Categories
CREATE TABLE tv_channel_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  name_bn VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  icon VARCHAR(50),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- TV Channels
CREATE TABLE tv_channels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  name_bn VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  logo_url TEXT,
  stream_url TEXT,
  category_id UUID REFERENCES tv_channel_categories(id),
  is_premium BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  country VARCHAR(100) DEFAULT 'Bangladesh',
  language VARCHAR(50) DEFAULT 'Bengali',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content Categories (updated structure)
CREATE TABLE content_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  name_bn VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  description_bn TEXT,
  icon VARCHAR(50),
  image_url TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Junction table for content and categories
CREATE TABLE content_category_mapping (
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  category_id UUID REFERENCES content_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, category_id)
);

-- Enable RLS
ALTER TABLE tv_channel_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tv_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_category_mapping ENABLE ROW LEVEL SECURITY;

-- Public read policies
CREATE POLICY "public_read_tv_categories" ON tv_channel_categories FOR SELECT TO public USING (true);
CREATE POLICY "public_read_tv_channels" ON tv_channels FOR SELECT TO public USING (true);
CREATE POLICY "public_read_content_categories" ON content_categories FOR SELECT TO public USING (true);
CREATE POLICY "public_read_category_mapping" ON content_category_mapping FOR SELECT TO public USING (true);

-- Insert TV Channel Categories
INSERT INTO tv_channel_categories (name, name_bn, slug, icon, sort_order) VALUES
('Bangladeshi', 'বাংলাদেশি চ্যানেল', 'bangladeshi', 'flag', 1),
('Sports', 'স্পোর্টস', 'sports', 'trophy', 2),
('News', 'নিউজ', 'news', 'newspaper', 3),
('Entertainment', 'এন্টারটেইনমেন্ট', 'entertainment', 'music', 4),
('Movies', 'মুভি', 'movies', 'film', 5),
('Kids', 'কিডস', 'kids', 'sparkles', 6),
('International', 'আন্তর্জাতিক', 'international', 'globe', 7),
('Music', 'মিউজিক', 'music', 'music-2', 8),
('Religious', 'ধর্মীয়', 'religious', 'cross', 9);

-- Insert Content Categories (Following Toffee/Chorki structure)
INSERT INTO content_categories (name, name_bn, slug, description, description_bn, icon, sort_order) VALUES
('Chorki Originals', 'চর্কি অরিজিনালস', 'originals', 'Exclusive original content produced by StreamBD', 'স্ট্রিমবিডি প্রযোজিত এক্সক্লুসিভ অরিজিনাল কন্টেন্ট', 'star', 1),
('Web Series', 'ওয়েব সিরিজ', 'web-series', 'Binge-worthy web series from various genres', 'বিভিন্ন জনরার ওয়েব সিরিজ', 'tv', 2),
('Movies', 'মুভি', 'movies', 'Blockbuster movies from Bangladesh and around the world', 'বাংলাদেশ ও বিশ্বের সেরা মুভি', 'film', 3),
('Drama', 'নাটক', 'drama', 'Popular TV dramas and tele-fictions', 'জনপ্রিয় টিভি নাটক ও টেলি-ফিকশন', 'theater', 4),
('Music Videos', 'মিউজিক ভিডিও', 'music-videos', 'Latest music videos and songs', 'সর্বশেষ মিউজিক ভিডিও ও গান', 'music', 5),
('Documentary', 'ডকুমেন্টারি', 'documentary', 'Informative and educational documentaries', 'তথ্যপূর্ণ ও শিক্ষামূলক ডকুমেন্টারি', 'book-open', 6),
('Short Films', 'শর্ট ফিল্ম', 'short-films', 'Creative short films from talented filmmakers', 'প্রতিভাবান নির্মাতাদের সৃজনশীল শর্ট ফিল্ম', 'video', 7),
('Classic', 'ক্লাসিক', 'classic', 'Classic Bangla movies and timeless content', 'কালজয়ী বাংলা সিনেমা ও চিরায়ত কন্টেন্ট', 'award', 8),
('Dubbed Content', 'ডাব করা কন্টেন্ট', 'dubbed', 'International content dubbed in Bengali', 'বাংলায় ডাব করা আন্তর্জাতিক কন্টেন্ট', 'languages', 9),
('Kids', 'কিডস', 'kids', 'Fun and educational content for children', 'শিশুদের জন্য মজার ও শিক্ষামূলক কন্টেন্ট', 'sparkles', 10),
('Sports', 'স্পোর্টস', 'sports', 'Live sports and sports highlights', 'লাইভ স্পোর্টস ও হাইলাইটস', 'trophy', 11),
('TV Shows', 'টিভি শো', 'tv-shows', 'Popular TV shows and reality programs', 'জনপ্রিয় টিভি শো ও রিয়েলিটি শো', 'radio', 12);

-- Insert TV Channels
INSERT INTO tv_channels (name, name_bn, slug, category_id, is_featured, sort_order, country, language) VALUES
-- Bangladeshi Channels
('NTV', 'এনটিভি', 'ntv', (SELECT id FROM tv_channel_categories WHERE slug = 'bangladeshi'), true, 1, 'Bangladesh', 'Bengali'),
('Somoy TV', 'সময় টিভি', 'somoy-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'bangladeshi'), true, 2, 'Bangladesh', 'Bengali'),
('Jamuna TV', 'যমুনা টিভি', 'jamuna-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'bangladeshi'), true, 3, 'Bangladesh', 'Bengali'),
('Channel i', 'চ্যানেল আই', 'channel-i', (SELECT id FROM tv_channel_categories WHERE slug = 'bangladeshi'), true, 4, 'Bangladesh', 'Bengali'),
('Ekattor TV', 'একাত্তর টিভি', 'ekattor-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'bangladeshi'), false, 5, 'Bangladesh', 'Bengali'),
('Independent TV', 'ইনডিপেন্ডেন্ট টিভি', 'independent-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'bangladeshi'), false, 6, 'Bangladesh', 'Bengali'),
('ATN Bangla', 'এটিএন বাংলা', 'atn-bangla', (SELECT id FROM tv_channel_categories WHERE slug = 'bangladeshi'), false, 7, 'Bangladesh', 'Bengali'),
('ATN News', 'এটিএন নিউজ', 'atn-news', (SELECT id FROM tv_channel_categories WHERE slug = 'news'), false, 8, 'Bangladesh', 'Bengali'),
('DBC News', 'ডিবিসি নিউজ', 'dbc-news', (SELECT id FROM tv_channel_categories WHERE slug = 'news'), false, 9, 'Bangladesh', 'Bengali'),
('RTV', 'আরটিভি', 'rtv', (SELECT id FROM tv_channel_categories WHERE slug = 'bangladeshi'), false, 10, 'Bangladesh', 'Bengali'),

-- Sports Channels
('Sony Ten 1', 'সনি টেন ১', 'sony-ten-1', (SELECT id FROM tv_channel_categories WHERE slug = 'sports'), true, 11, 'International', 'English'),
('Sony Ten 2', 'সনি টেন ২', 'sony-ten-2', (SELECT id FROM tv_channel_categories WHERE slug = 'sports'), false, 12, 'International', 'English'),
('Sony Ten 3', 'সনি টেন ৩', 'sony-ten-3', (SELECT id FROM tv_channel_categories WHERE slug = 'sports'), false, 13, 'International', 'Hindi'),
('Sony Six', 'সনি সিক্স', 'sony-six', (SELECT id FROM tv_channel_categories WHERE slug = 'sports'), false, 14, 'International', 'English'),

-- Entertainment Channels
('Zee TV', 'জি টিভি', 'zee-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'entertainment'), true, 15, 'India', 'Hindi'),
('Sony TV', 'সনি টিভি', 'sony-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'entertainment'), true, 16, 'India', 'Hindi'),
('Star Plus', 'স্টার প্লাস', 'star-plus', (SELECT id FROM tv_channel_categories WHERE slug = 'entertainment'), false, 17, 'India', 'Hindi'),
('Colors TV', 'কালার্স টিভি', 'colors-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'entertainment'), false, 18, 'India', 'Hindi'),
('Star Jalsha', 'স্টার জলসা', 'star-jalsha', (SELECT id FROM tv_channel_categories WHERE slug = 'entertainment'), true, 19, 'India', 'Bengali'),
('Zee Bangla', 'জি বাংলা', 'zee-bangla', (SELECT id FROM tv_channel_categories WHERE slug = 'entertainment'), false, 20, 'India', 'Bengali'),

-- Movie Channels
('Sony Max', 'সনি ম্যাক্স', 'sony-max', (SELECT id FROM tv_channel_categories WHERE slug = 'movies'), true, 21, 'India', 'Hindi'),
('Zee Cinema', 'জি সিনেমা', 'zee-cinema', (SELECT id FROM tv_channel_categories WHERE slug = 'movies'), false, 22, 'India', 'Hindi'),
('Star Gold', 'স্টার গোল্ড', 'star-gold', (SELECT id FROM tv_channel_categories WHERE slug = 'movies'), false, 23, 'India', 'Hindi'),
('HBO', 'এইচবিও', 'hbo', (SELECT id FROM tv_channel_categories WHERE slug = 'movies'), true, 24, 'International', 'English'),

-- Kids Channels
('Cartoon Network', 'কার্টুন নেটওয়ার্ক', 'cartoon-network', (SELECT id FROM tv_channel_categories WHERE slug = 'kids'), true, 25, 'International', 'English'),
('Discovery Kids', 'ডিসকভারি কিডস', 'discovery-kids', (SELECT id FROM tv_channel_categories WHERE slug = 'kids'), false, 26, 'International', 'English'),
('Nickelodeon', 'নিকেলোডিয়ন', 'nickelodeon', (SELECT id FROM tv_channel_categories WHERE slug = 'kids'), false, 27, 'International', 'English'),

-- International Channels
('BBC World News', 'বিবিসি ওয়ার্ল্ড নিউজ', 'bbc-world', (SELECT id FROM tv_channel_categories WHERE slug = 'international'), true, 28, 'UK', 'English'),
('CNN', 'সিএনএন', 'cnn', (SELECT id FROM tv_channel_categories WHERE slug = 'international'), false, 29, 'USA', 'English'),
('Al Jazeera', 'আল জাজিরা', 'al-jazeera', (SELECT id FROM tv_channel_categories WHERE slug = 'international'), false, 30, 'Qatar', 'English'),

-- Music Channels
('MTV India', 'এমটিভি ইন্ডিয়া', 'mtv-india', (SELECT id FROM tv_channel_categories WHERE slug = 'music'), true, 31, 'India', 'Hindi'),
('Zee Music', 'জি মিউজিক', 'zee-music', (SELECT id FROM tv_channel_categories WHERE slug = 'music'), false, 32, 'India', 'Hindi'),

-- Religious Channels
('Islamic TV', 'ইসলামিক টিভি', 'islamic-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'religious'), true, 33, 'Bangladesh', 'Bengali'),
('Peace TV', 'পিস টিভি', 'peace-tv', (SELECT id FROM tv_channel_categories WHERE slug = 'religious'), false, 34, 'International', 'English');