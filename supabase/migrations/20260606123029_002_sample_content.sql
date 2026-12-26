-- Insert sample content
INSERT INTO content (title, slug, description, content_type, thumbnail_url, poster_url, trailer_url, duration_minutes, release_year, rating, imdb_rating, is_premium, is_featured, is_trending, genre_id) VALUES
('Mohanagar', 'mohanagar', 'A thrilling crime drama about an honest police officer who gets transferred to the corrupt city of Dhaka. As he fights against the system, he uncovers dark secrets that threaten everything he believes in.', 'series', 'https://images.pexels.com/photos/3314815/pexels-photo-3314815.jpeg?auto=compress&cs=tinysrgb&w=800', 'https://images.pexels.com/photos/3314815/pexels-photo-3314815.jpeg?auto=compress&cs=tinysrgb&w=1200', NULL, 45, 2021, '18+', 8.7, true, true, true, (SELECT id FROM genres WHERE slug = 'action-thriller')),
('Poran', 'poran', 'A gripping romantic drama that explores the complexities of modern relationships in urban Bangladesh. When two souls meet unexpectedly, they discover love in the most unlikely circumstances.', 'movie', 'https://images.pexels.com/photos/3059744/pexels-photo-3059744.jpeg?auto=compress&cs=tinysrgb&w=800', 'https://images.pexels.com/photos/3059744/pexels-photo-3059744.jpeg?auto=compress&cs=tinysrgb&w=1200', NULL, 145, 2022, '13+', 7.9, true, false, true, (SELECT id FROM genres WHERE slug = 'romance')),
('Bohubrihi', 'bohubrihi', 'A heartwarming comedy series following the hilarious misadventures of a quirky Bangladeshi family trying to navigate modern life while holding onto their traditional values.', 'series', 'https://images.pexels.com/photos/757855/pexels-photo-757855.jpeg?auto=compress&cs=tinysrgb&w=800', 'https://images.pexels.com/photos/757855/pexels-photo-757855.jpeg?auto=compress&cs=tinysrgb&w=1200', NULL, 30, 2020, 'G', 8.2, false, true, false, (SELECT id FROM genres WHERE slug = 'comedy')),
('Dushman', 'dushman', 'An intense psychological thriller about a man seeking revenge for his familys brutal murder. As he delves deeper into the criminal underworld, he becomes what he hates most.', 'movie', 'https://images.pexels.com/photos/3913025/pexels-photo-3913025.jpeg?auto=compress&cs=tinysrgb&w=800', 'https://images.pexels.com/photos/3913025/pexels-photo-3913025.jpeg?auto=compress&cs=tinysrgb&w=1200', NULL, 150, 2023, '18+', 8.1, true, true, true, (SELECT id FROM genres WHERE slug = 'horror')),
('Jibon Jemon', 'jibon-jemon', 'A thought-provoking documentary series exploring the diverse lives, struggles, and triumphs of ordinary Bangladeshis across the country.', 'documentary', 'https://images.pexels.com/photos/3581364/pexels-photo-3581364.jpeg?auto=compress&cs=tinysrgb&w=800', 'https://images.pexels.com/photos/3581364/pexels-photo-3581364.jpeg?auto=compress&cs=tinysrgb&w=1200', NULL, 55, 2021, 'G', 8.5, false, false, true, (SELECT id FROM genres WHERE slug = 'documentary')),
('Shopno', 'shopno', 'A classic tale of ambition and sacrifice set in 1970s Bangladesh. A young musician dreams of fame but must choose between his passion and family responsibilities.', 'movie', 'https://images.pexels.com/photos/436413/pexels-photo-436413.jpeg?auto=compress&cs=tinysrgb&w=800', 'https://images.pexels.com/photos/436413/pexels-photo-436413.jpeg?auto=compress&cs=tinysrgb&w=1200', NULL, 160, 2019, 'G', 8.9, true, false, false, (SELECT id FROM genres WHERE slug = 'classic')),
('Mission Extreme', 'mission-extreme', 'An elite anti-terrorist unit faces their most dangerous mission yet when a terrorist organization threatens national security. Action-packed from start to finish.', 'series', 'https://images.pexels.com/photos/1117210/pexels-photo-1117210.jpeg?auto=compress&cs=tinysrgb&w=800', 'https://images.pexels.com/photos/1117210/pexels-photo-1117210.jpeg?auto=compress&cs=tinysrgb&w=1200', NULL, 50, 2022, '18+', 8.4, true, true, true, (SELECT id FROM genres WHERE slug = 'action-thriller')),
('Bhalobasha', 'bhalobasha', 'Three interconnected love stories unfold against the backdrop of Dhakas bustling streets, exploring themes of sacrifice, destiny, and the enduring power of love.', 'movie', 'https://images.pexels.com/photos/1024966/pexels-photo-1024966.jpeg?auto=compress&cs=tinysrgb&w=800', 'https://images.pexels.com/photos/1024966/pexels-photo-1024966.jpeg?auto=compress&cs=tinysrgb&w=1200', NULL, 135, 2020, '13+', 7.6, false, false, true, (SELECT id FROM genres WHERE slug = 'romance'));

-- Insert cast members
INSERT INTO cast_members (name, image_url, role) VALUES
('Afran Nisho', 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=400', 'Actor'),
('Mehazabien Chowdhury', 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=400', 'Actress'),
('Chanchal Chowdhury', 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400', 'Actor'),
('Jaya Ahsan', 'https://images.pexels.com/photos/3756679/pexels-photo-3756679.jpeg?auto=compress&cs=tinysrgb&w=400', 'Actress'),
('Shakib Khan', 'https://images.pexels.com/photos/1222272/pexels-photo-1222272.jpeg?auto=compress&cs=tinysrgb&w=400', 'Actor'),
('Misha Sawdagor', 'https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=400', 'Actor'),
('Mahiya Mahi', 'https://images.pexels.com/photos/3764119/pexels-photo-3764119.jpeg?auto=compress&cs=tinysrgb&w=400', 'Actress');

-- Link cast to content
INSERT INTO content_cast (content_id, cast_id, character_name) VALUES
((SELECT id FROM content WHERE slug = 'mohanagar'), (SELECT id FROM cast_members WHERE name = 'Afran Nisho'), 'OC Harun'),
((SELECT id FROM content WHERE slug = 'mohanagar'), (SELECT id FROM cast_members WHERE name = 'Mehazabien Chowdhury'), 'Sabrina'),
((SELECT id FROM content WHERE slug = 'poran'), (SELECT id FROM cast_members WHERE name = 'Jaya Ahsan'), 'Poran'),
((SELECT id FROM content WHERE slug = 'poran'), (SELECT id FROM cast_members WHERE name = 'Shakib Khan'), 'Rahim'),
((SELECT id FROM content WHERE slug = 'dushman'), (SELECT id FROM cast_members WHERE name = 'Chanchal Chowdhury'), 'Ruhul'),
((SELECT id FROM content WHERE slug = 'mission-extreme'), (SELECT id FROM cast_members WHERE name = 'Misha Sawdagor'), 'Commander'),
((SELECT id FROM content WHERE slug = 'bhalobasha'), (SELECT id FROM cast_members WHERE name = 'Mahiya Mahi'), 'Priya');

-- Insert directors
INSERT INTO directors (name, image_url, bio) VALUES
('Ashraf Shishir', NULL, 'Known for socially conscious storytelling'),
('Mizanur Rahman Aryan', NULL, 'Master of psychological thrillers'),
('Anonno Mamun', NULL, 'Commercial cinema pioneer'),
('Redoan Rony', 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400', 'Versatile filmmaker');

-- Link directors to content
INSERT INTO content_directors (content_id, director_id) VALUES
((SELECT id FROM content WHERE slug = 'mohanagar'), (SELECT id FROM directors WHERE name = 'Ashraf Shishir')),
((SELECT id FROM content WHERE slug = 'poran'), (SELECT id FROM directors WHERE name = 'Anonno Mamun')),
((SELECT id FROM content WHERE slug = 'dushman'), (SELECT id FROM directors WHERE name = 'Mizanur Rahman Aryan')),
((SELECT id FROM content WHERE slug = 'mission-extreme'), (SELECT id FROM directors WHERE name = 'Redoan Rony'));

-- Add seasons and episodes for series
INSERT INTO seasons (content_id, season_number, title) VALUES
((SELECT id FROM content WHERE slug = 'mohanagar'), 1, 'Season 1'),
((SELECT id FROM content WHERE slug = 'mohanagar'), 2, 'Season 2'),
((SELECT id FROM content WHERE slug = 'bohubrihi'), 1, 'Season 1'),
((SELECT id FROM content WHERE slug = 'mission-extreme'), 1, 'Season 1');

INSERT INTO episodes (season_id, episode_number, title, description, duration_minutes) VALUES
((SELECT id FROM seasons WHERE season_number = 1 AND content_id = (SELECT id FROM content WHERE slug = 'mohanagar')), 1, 'The Arrival', 'Officer Harun arrives in Dhaka and immediately faces corruption within the system.', 45),
((SELECT id FROM seasons WHERE season_number = 1 AND content_id = (SELECT id FROM content WHERE slug = 'mohanagar')), 2, 'First Blood', 'Harun makes his first move against the local crime syndicate.', 48),
((SELECT id FROM seasons WHERE season_number = 1 AND content_id = (SELECT id FROM content WHERE slug = 'mohanagar')), 3, 'Enemies Within', 'Internal politics threaten Haruns investigation.', 44),
((SELECT id FROM seasons WHERE season_number = 2 AND content_id = (SELECT id FROM content WHERE slug = 'mohanagar')), 1, 'The Return', 'Harun returns with a new mission and greater challenges.', 50),
((SELECT id FROM seasons WHERE season_number = 1 AND content_id = (SELECT id FROM content WHERE slug = 'bohubrihi')), 1, 'Pilot', 'Meet the family as they prepare for a chaotic wedding.', 30),
((SELECT id FROM seasons WHERE season_number = 1 AND content_id = (SELECT id FROM content WHERE slug = 'bohubrihi')), 2, 'The Interview', 'The eldest son faces an unexpected job interview.', 28),
((SELECT id FROM seasons WHERE season_number = 1 AND content_id = (SELECT id FROM content WHERE slug = 'mission-extreme')), 1, 'Operation Begin', 'The elite unit is formed for a critical mission.', 50),
((SELECT id FROM seasons WHERE season_number = 1 AND content_id = (SELECT id FROM content WHERE slug = 'mission-extreme')), 2, 'Infiltration', 'The team goes deep undercover.', 52);