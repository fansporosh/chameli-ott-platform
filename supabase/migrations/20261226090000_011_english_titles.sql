/*
  # English names and descriptions

  `title` and `description` hold the Bangla text. These optional columns hold the
  English text the site and the apps show in English mode. Rows without it keep
  showing `title` and `description`, so no existing row has to change.
*/

ALTER TABLE content ADD COLUMN IF NOT EXISTS title_en text;
ALTER TABLE content ADD COLUMN IF NOT EXISTS description_en text;
ALTER TABLE episodes ADD COLUMN IF NOT EXISTS title_en text;
ALTER TABLE episodes ADD COLUMN IF NOT EXISTS description_en text;
