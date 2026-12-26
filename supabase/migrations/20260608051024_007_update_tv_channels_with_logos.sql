-- Remove all existing channels (no logos)
DELETE FROM tv_channels;

-- Insert channels with logos from public folder
INSERT INTO tv_channels (name, name_bn, slug, logo_url, stream_url, category_id, is_featured, is_premium, sort_order, country, language)
VALUES
-- Bangladeshi Channels
('Channel 9',      'চ্যানেল নাইন',          'channel-9',       '/ch9-150x150.jpg',       null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), true,  false, 1,  'Bangladesh', 'Bengali'),
('Channel i',      'চ্যানেল আই',            'channel-i',       '/chi-150x150.jpg',       null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), true,  false, 2,  'Bangladesh', 'Bengali'),
('Desh TV',        'দেশ টিভি',              'desh-tv',         '/DESH-TV1.png',           null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), true,  false, 3,  'Bangladesh', 'Bengali'),
('Ekhon TV',       'এখন টিভি',              'ekhon-tv',        '/ekhontv.jpg',            null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 4,  'Bangladesh', 'Bengali'),
('Ekushey TV',     'একুশে টিভি',            'ekushey-tv',      '/ekusheytv.jpg',          null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), true,  false, 5,  'Bangladesh', 'Bengali'),
('Global TV',      'গ্লোবাল টিভি',           'global-tv',       '/globaltv.jpg',           null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 6,  'Bangladesh', 'Bengali'),
('Green TV',       'গ্রীন টিভি',             'green-tv',        '/green-tv.jpg',           null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 7,  'Bangladesh', 'Bengali'),
('Independent TV', 'ইনডিপেন্ডেন্ট টিভি',     'independent-tv',  '/inds.png',               null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 8,  'Bangladesh', 'Bengali'),
('Mohona TV',      'মোহনা টিভি',             'mohona-tv',       '/mohona.jpg',             null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 9,  'Bangladesh', 'Bengali'),
('My TV',          'মাই টিভি',               'my-tv',           '/mytv.jpg',               null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 10, 'Bangladesh', 'Bengali'),
('SA TV',          'এসএ টিভি',               'sa-tv',           '/satvs.jpg',              null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 11, 'Bangladesh', 'Bengali'),
('Channel S',      'চ্যানেল এস',             'channel-s',       '/channelsukup.jpg',       null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 12, 'Bangladesh', 'Bengali'),
('Channel S BD',   'চ্যানেল এস বিডি',        'channel-s-bd',    '/chsbd.jpg',              null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 13, 'Bangladesh', 'Bengali'),
('Sangshad TV',    'সংসদ টেলিভিশন',          'sangshad-tv',     '/songsodtv.jpg',          null, (SELECT id FROM tv_channel_categories WHERE slug='bangladeshi'), false, false, 14, 'Bangladesh', 'Bengali'),

-- News Channels
('DBC News',       'ডিবিসি নিউজ',            'dbc-news',        '/dbc-news.jpg',           null, (SELECT id FROM tv_channel_categories WHERE slug='news'),        true,  false, 15, 'Bangladesh', 'Bengali'),
('Ekattor TV',     'একাত্তর টিভি',           'ekattor-tv',      '/ekattors-150x150.jpg',   null, (SELECT id FROM tv_channel_categories WHERE slug='news'),        true,  false, 16, 'Bangladesh', 'Bengali'),
('News 24',        'নিউজ ২৪',                'news-24',         '/news24.jpg',             null, (SELECT id FROM tv_channel_categories WHERE slug='news'),        true,  false, 17, 'Bangladesh', 'Bengali'),
('Somoy TV',       'সময় টিভি',               'somoy-tv',        '/somoynews.jpg',          null, (SELECT id FROM tv_channel_categories WHERE slug='news'),        true,  false, 18, 'Bangladesh', 'Bengali'),

-- Sports Channels
('GTV',            'গাজী টিভি',              'gtv',             '/gtv.jpg',                null, (SELECT id FROM tv_channel_categories WHERE slug='sports'),      true,  false, 19, 'Bangladesh', 'Bengali');
