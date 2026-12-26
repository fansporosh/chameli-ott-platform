-- Update content with demo video URLs
UPDATE content SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  trailer_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
WHERE slug = 'mohanagar';

UPDATE content SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  trailer_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4'
WHERE slug = 'poran';

UPDATE content SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  trailer_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
WHERE slug = 'bohubrihi';

UPDATE content SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  trailer_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4'
WHERE slug = 'dushman';

UPDATE content SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  trailer_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4'
WHERE slug = 'jibon-jemon';

UPDATE content SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  trailer_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4'
WHERE slug = 'shopno';

UPDATE content SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  trailer_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4'
WHERE slug = 'mission-extreme';

UPDATE content SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  trailer_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4'
WHERE slug = 'bhalobasha';

-- Update episodes with demo video URLs
UPDATE episodes SET video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' WHERE id IN (
  SELECT e.id FROM episodes e
  JOIN seasons s ON e.season_id = s.id
  JOIN content c ON s.content_id = c.id
  WHERE c.slug = 'mohanagar' AND s.season_number = 1 AND e.episode_number IN (1, 2, 3)
);

UPDATE episodes SET video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4' WHERE id IN (
  SELECT e.id FROM episodes e
  JOIN seasons s ON e.season_id = s.id
  JOIN content c ON s.content_id = c.id
  WHERE c.slug = 'mohanagar' AND s.season_number = 2 AND e.episode_number = 1
);

UPDATE episodes SET video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' WHERE id IN (
  SELECT e.id FROM episodes e
  JOIN seasons s ON e.season_id = s.id
  JOIN content c ON s.content_id = c.id
  WHERE c.slug = 'bohubrihi' AND s.season_number = 1 AND e.episode_number IN (1, 2)
);

UPDATE episodes SET video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4' WHERE id IN (
  SELECT e.id FROM episodes e
  JOIN seasons s ON e.season_id = s.id
  JOIN content c ON s.content_id = c.id
  WHERE c.slug = 'mission-extreme' AND s.season_number = 1 AND e.episode_number IN (1, 2)
);

-- Update TV channels with demo stream URLs
UPDATE tv_channels SET stream_url = 'https://cph-p2p-msl.akamaized.net/hls/live/2000341/test/master.m3u8' WHERE is_featured = true;
UPDATE tv_channels SET stream_url = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' WHERE stream_url IS NULL;