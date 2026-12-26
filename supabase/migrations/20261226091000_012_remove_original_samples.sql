/*
  # Remove the 8 original sample titles

  Migration 002 added 8 titles named after real shows and real artists, with stock
  photos and videos that no longer play. The site owner asked for them to go.
  Sample titles added from the admin panel replace them.

  1. Titles are deleted with their seasons, episodes, cast links, watchlist and
     history rows (ON DELETE CASCADE).
  2. Artists and directors from the same migration are deleted unless a
     remaining title uses them.

  A title is only deleted while it still has its original name and stock photo,
  so one that was turned into a real title is kept.
*/

DELETE FROM content
WHERE (slug, title) IN (
  ('mohanagar', 'Mohanagar'),
  ('poran', 'Poran'),
  ('bohubrihi', 'Bohubrihi'),
  ('dushman', 'Dushman'),
  ('jibon-jemon', 'Jibon Jemon'),
  ('shopno', 'Shopno'),
  ('mission-extreme', 'Mission Extreme'),
  ('bhalobasha', 'Bhalobasha')
)
AND thumbnail_url LIKE 'https://images.pexels.com/%';

DELETE FROM cast_members c
WHERE c.name IN (
  'Afran Nisho', 'Mehazabien Chowdhury', 'Chanchal Chowdhury', 'Jaya Ahsan',
  'Shakib Khan', 'Misha Sawdagor', 'Mahiya Mahi'
)
AND c.image_url LIKE 'https://images.pexels.com/%'
AND NOT EXISTS (SELECT 1 FROM content_cast l WHERE l.cast_id = c.id);

DELETE FROM directors d
WHERE (d.name, d.bio) IN (
  ('Ashraf Shishir', 'Known for socially conscious storytelling'),
  ('Mizanur Rahman Aryan', 'Master of psychological thrillers'),
  ('Anonno Mamun', 'Commercial cinema pioneer'),
  ('Redoan Rony', 'Versatile filmmaker')
)
AND NOT EXISTS (SELECT 1 FROM content_directors l WHERE l.director_id = d.id);
