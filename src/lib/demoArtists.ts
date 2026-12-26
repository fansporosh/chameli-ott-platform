import { supabase } from './supabase';
import { fetchDemoRows } from './demoContent';
import type { ArtistJob } from '../types/database';

/**
 * Made-up artists for the demo titles in demoContent.ts. The names and faces
 * belong to nobody; keep it that way when adding more.
 *
 * As with the titles, nothing a visitor can see may call them demos. An artist
 * whose name or photo an admin changed is no longer treated as a demo.
 */

interface DemoArtist {
  name: string;
  nameEn: string;
  bio: string;
  bioEn: string;
}

/** By slug, which is also the name of the portrait in public/artists. */
const ARTISTS: Record<string, DemoArtist> = {
  'haidar-munshi': { name: 'হায়দার মুনশি', nameEn: 'Haidar Munshi',
    bio: 'চার দশক মঞ্চে কাটিয়ে পর্দায় এসেছেন। গ্রামের মাঝি থেকে শহরের জমিদার, সব চরিত্রেই তাঁর কণ্ঠ আলাদা করে চেনা যায়।',
    bioEn: 'He came to the screen after four decades on stage. From village boatman to city landlord, his voice is unmistakable in every role.' },
  'nowshin-ariba': { name: 'নওশীন আরিবা', nameEn: 'Nowshin Ariba',
    bio: 'নাটক দিয়ে শুরু, এখন বড় পর্দার নিয়মিত মুখ। কম কথার, গভীর অনুভূতির চরিত্রে তিনি সবচেয়ে স্বচ্ছন্দ।',
    bioEn: 'She started in natok and is now a regular on the big screen, most at home in quiet roles with deep feeling.' },
  'rudra-mahtab': { name: 'রুদ্র মাহতাব', nameEn: 'Rudra Mahtab',
    bio: 'থ্রিলার আর রহস্যগল্পের চেনা মুখ। চরিত্রের জন্য রাতের ট্রেনে টানা এক মাস যাতায়াত করেছিলেন।',
    bioEn: 'A familiar face in thrillers and mysteries. He once rode the night train for a month to prepare for a role.' },
  'israk-roddur': { name: 'ইশরাক রোদ্দুর', nameEn: 'Israk Roddur',
    bio: 'রোমান্টিক নাটক ও টেলিফিল্মের জনপ্রিয় অভিনেতা। অভিনয়ের ফাঁকে নিজের গানও করেন।',
    bioEn: 'A popular lead in romantic natok and telefilms. Between shoots he sings his own songs.' },
  'mehrin-kajori': { name: 'মেহরীন কাজরী', nameEn: 'Mehrin Kajori',
    bio: 'শাস্ত্রীয় নাচ থেকে অভিনয়ে। ভয়ের গল্প হোক বা হাসির, দৃশ্যের কেন্দ্রে থাকেন তিনিই।',
    bioEn: 'She came to acting from classical dance. In horror or comedy, the scene always turns around her.' },
  'shafqat-dipon': { name: 'শাফকাত দীপন', nameEn: 'Shafqat Dipon',
    bio: 'কমেডিতে তাঁর সময়জ্ঞান নিখুঁত। মেসবাড়ির ভাড়াটে থেকে ভাড়াটে জামাই, সব চরিত্রেই দর্শক তাঁকে আপন করে নেয়।',
    bioEn: 'His comic timing is flawless. Whether he plays the broke tenant or the rented groom, audiences take him in as their own.' },
  'gulzar-patwary': { name: 'গুলজার পাটোয়ারী', nameEn: 'Gulzar Patwary',
    bio: 'কড়া বাড়িওয়ালা, চতুর ঘটক, স্নেহময় বাবা। পার্শ্বচরিত্রকে মনে রাখার মতো করে তোলাই তাঁর কাজ।',
    bioEn: 'The strict landlord, the sly matchmaker, the gentle father. He makes supporting roles the ones you remember.' },
  'sufia-dilruba': { name: 'সুফিয়া দিলরুবা', nameEn: 'Sufia Dilruba',
    bio: 'বেতার নাটক থেকে পর্দায়, পঞ্চাশ বছরের পথচলা। মায়ের চরিত্রে তাঁর নীরবতাও সংলাপ হয়ে ওঠে।',
    bioEn: 'Fifty years of work, from radio drama to the screen. When she plays a mother, even her silence speaks.' },
  'arunima-joarder': { name: 'অরুণিমা জোয়ার্দার', nameEn: 'Arunima Joarder',
    bio: 'চরাঞ্চল আর গ্রামবাংলার গল্পে তাঁর অভিনয় প্রশংসিত। প্রামাণ্যচিত্রেও কণ্ঠ দেন নিয়মিত।',
    bioEn: 'Praised for her roles in stories of the river islands and rural Bengal. She also narrates documentaries.' },
  'faiza-rupkotha': { name: 'ফাইজা রূপকথা', nameEn: 'Faiza Rupkotha',
    bio: 'নতুন প্রজন্মের অভিনেত্রী ও কণ্ঠশিল্পী। ছোটদের অনুষ্ঠানে তাঁর কণ্ঠ শিশুদের খুব চেনা।',
    bioEn: 'An actor and voice artist of the new generation. Children know her voice well from their favourite shows.' },
  'junaid-prohor': { name: 'জুনায়েদ প্রহর', nameEn: 'Junaid Prohor',
    bio: 'আড্ডার মেজাজে অনুষ্ঠান জমিয়ে তোলেন। উপস্থাপনার পাশাপাশি অভিনয় ও খেলার ধারাভাষ্যেও আছেন।',
    bioEn: 'He runs a show the way friends run an evening. He hosts, acts and provides sports commentary.' },
  'senjuti-mehnaz': { name: 'সেঁজুতি মেহনাজ', nameEn: 'Senjuti Mehnaz',
    bio: 'লোকগান আর আধুনিক গানের মাঝখানে নিজের একটি জায়গা করে নিয়েছেন। অভিনয়েও তাঁকে দেখা যায়।',
    bioEn: 'She has made her own place between folk and modern song, and appears on screen as well.' },
  'orko-dihan': { name: 'অর্ক দিহান', nameEn: 'Orko Dihan',
    bio: 'একতারা, দোতারা আর বৃষ্টির শব্দ মিলিয়ে সুর করেন। সিনেমা ও প্রামাণ্যচিত্রের আবহসংগীতে তাঁর কাজ আলাদা করে চেনা যায়।',
    bioEn: 'He composes with the ektara, the dotara and the sound of rain. His scores for film and documentary are easy to recognise.' },
  'nafisa-irtiza': { name: 'নাফিসা ইরতিজা', nameEn: 'Nafisa Irtiza',
    bio: 'সম্পর্ক আর স্মৃতির গল্প বলেন ধীর লয়ে। নিজের বেশির ভাগ কাজের চিত্রনাট্যও তাঁরই লেখা।',
    bioEn: 'She tells unhurried stories of memory and relationships, and writes most of her own screenplays.' },
  'sadman-turjo': { name: 'সাদমান তূর্য', nameEn: 'Sadman Turjo',
    bio: 'রহস্য, গতি আর রাতের শহর তাঁর প্রিয় বিষয়। বিজ্ঞাপন থেকে সিনেমায় এসে দ্রুত নিজের ভাষা তৈরি করেছেন।',
    bioEn: 'Mystery, speed and the city at night are his favourite subjects. He moved from commercials to film and quickly found his own style.' },
  'tasnuva-raida': { name: 'তাসনুভা রাইদা', nameEn: 'Tasnuva Raida',
    bio: 'ক্যামেরা কাঁধে ঘুরেছেন বাদাবন থেকে চা-বাগান। প্রামাণ্যচিত্র পরিচালনা করেন, ছবিও তোলেন নিজে।',
    bioEn: 'She has carried her camera from the mangroves to the tea gardens. She directs documentaries and shoots them herself.' },
};

/** Artist, job, and the character in Bangla and English. The English follows the word "as". */
type DemoCredit = [artist: string, job: ArtistJob, character?: string, characterEn?: string];

/** By title slug, in the order they are listed. The Blender films have none. */
const CREDITS: Record<string, DemoCredit[]> = {
  // Movies
  'shesh-kheya': [['haidar-munshi', 'actor', 'রহমত আলী', 'Rahmat Ali'], ['sufia-dilruba', 'actor', 'জোহরা', 'Zohra'], ['nowshin-ariba', 'actor', 'পারুল', 'Parul'], ['nafisa-irtiza', 'director'], ['nafisa-irtiza', 'writer'], ['orko-dihan', 'composer']],
  'kuashar-shohor': [['rudra-mahtab', 'actor', 'আসিফ', 'Asif'], ['mehrin-kajori', 'actor', 'লীনা', 'Leena'], ['gulzar-patwary', 'actor', 'ওসি বরকত', 'OC Barkat'], ['junaid-prohor', 'actor', 'মিন্টু', 'Mintu'], ['sadman-turjo', 'director'], ['tasnuva-raida', 'cinematographer']],
  'nil-jonaki': [['nowshin-ariba', 'actor', 'তিথি', 'Tithi'], ['israk-roddur', 'actor', 'সৌরভ', 'Sourav'], ['sufia-dilruba', 'actor', 'দাদি', 'the grandmother'], ['nafisa-irtiza', 'director'], ['senjuti-mehnaz', 'singer'], ['orko-dihan', 'composer']],
  'purono-shohor': [['haidar-munshi', 'actor', 'আমজাদ সাহেব', 'Mr Amzad'], ['sufia-dilruba', 'actor', 'নীলুফার', 'Nilufar'], ['gulzar-patwary', 'director']],
  'lal-groher-chithi': [['mehrin-kajori', 'actor', 'নীলা', 'Nila'], ['rudra-mahtab', 'actor', 'কমান্ডার আদিব', 'Commander Adib'], ['sadman-turjo', 'director'], ['sadman-turjo', 'writer'], ['orko-dihan', 'composer']],
  'hashir-haat': [['shafqat-dipon', 'actor', 'বর নম্বর এক', 'Groom No. 1'], ['junaid-prohor', 'actor', 'বর নম্বর দুই', 'Groom No. 2'], ['faiza-rupkotha', 'actor', 'কনে ময়না', 'Moyna, the bride'], ['gulzar-patwary', 'actor', 'ঘটক কাশেম', 'Kashem the matchmaker'], ['sadman-turjo', 'director']],
  'tushar': [['faiza-rupkotha', 'voice', 'লাল চাদরের কিশোরী', 'the girl in the red cloak'], ['haidar-munshi', 'narrator'], ['orko-dihan', 'composer']],

  // Series
  'rat-barotar-train': [['rudra-mahtab', 'actor', 'সাদিক', 'Sadik'], ['arunima-joarder', 'actor', 'মায়া', 'Maya'], ['haidar-munshi', 'actor', 'স্টেশনমাস্টার', 'the stationmaster'], ['sadman-turjo', 'director'], ['tasnuva-raida', 'cinematographer']],
  'lalkuthi': [['mehrin-kajori', 'actor', 'ইরা', 'Ira'], ['israk-roddur', 'actor', 'নাবিল', 'Nabil'], ['sufia-dilruba', 'actor', 'কুঠির বৃদ্ধা', 'the old woman of the manor'], ['sadman-turjo', 'director'], ['orko-dihan', 'composer']],
  'mess-number-tero': [['shafqat-dipon', 'actor', 'বাবলু', 'Bablu'], ['junaid-prohor', 'actor', 'তুহিন', 'Tuhin'], ['israk-roddur', 'actor', 'রনি', 'Rony'], ['gulzar-patwary', 'actor', 'বাড়িওয়ালা', 'the landlord'], ['nafisa-irtiza', 'director']],
  'chorer-manush': [['arunima-joarder', 'actor', 'জরিনা', 'Jorina'], ['haidar-munshi', 'actor', 'মোল্লা চাচা', 'Uncle Molla'], ['rudra-mahtab', 'actor', 'করিম', 'Karim'], ['nafisa-irtiza', 'director'], ['tasnuva-raida', 'cinematographer']],
  'tuntuni': [['faiza-rupkotha', 'voice', 'টুনটুনি আপা', 'Miss Tuntuni'], ['shafqat-dipon', 'voice', 'কাঠবিড়ালি', 'the squirrel'], ['senjuti-mehnaz', 'singer']],
  'rannaghor': [['arunima-joarder', 'host'], ['tasnuva-raida', 'director']],
  'rater-adda': [['junaid-prohor', 'host'], ['orko-dihan', 'composer']],

  // Natok
  'ek-cup-cha': [['israk-roddur', 'actor', 'অয়ন', 'Ayon'], ['nowshin-ariba', 'actor', 'শ্রাবণী', 'Shraboni'], ['gulzar-patwary', 'actor', 'চায়ের দোকানি', 'the tea seller'], ['nafisa-irtiza', 'director']],
  'janalar-opashe': [['nowshin-ariba', 'actor', 'মিতু', 'Mitu'], ['sufia-dilruba', 'actor', 'মা', 'the mother'], ['nafisa-irtiza', 'director'], ['nafisa-irtiza', 'writer']],
  'bharate-jamai': [['shafqat-dipon', 'actor', 'রাজু', 'Raju'], ['mehrin-kajori', 'actor', 'সুমি', 'Sumi'], ['gulzar-patwary', 'actor', 'শ্বশুর', 'the father-in-law'], ['sadman-turjo', 'director']],

  // Telefilms
  'megher-bari': [['israk-roddur', 'actor', 'অনিক', 'Anik'], ['arunima-joarder', 'actor', 'মেঘলা', 'Meghla'], ['nafisa-irtiza', 'director'], ['senjuti-mehnaz', 'singer']],
  'shiuli-tola': [['sufia-dilruba', 'actor', 'মা', 'the mother'], ['rudra-mahtab', 'actor', 'ফিরে আসা ছেলে', 'the son who returns'], ['senjuti-mehnaz', 'actor', 'শিউলি', 'Shiuli'], ['gulzar-patwary', 'director']],
  'ferar-pothe': [['haidar-munshi', 'actor', 'বাসচালক', 'the bus driver'], ['nowshin-ariba', 'actor', 'রেখা', 'Rekha'], ['shafqat-dipon', 'actor', 'হেলপার', 'the conductor'], ['sadman-turjo', 'director']],

  // Short films
  'shesh-rickshaw': [['rudra-mahtab', 'actor', 'রিকশাচালক', 'the rickshaw driver'], ['haidar-munshi', 'actor', 'বৃদ্ধ যাত্রী', 'the elderly passenger'], ['tasnuva-raida', 'director']],
  'chhatar-golpo': [['faiza-rupkotha', 'actor', 'ছাতার মেয়েটি', 'the girl with the umbrella'], ['israk-roddur', 'actor', 'পথচারী', 'the passer-by'], ['nafisa-irtiza', 'director']],
  'kagojer-nouka': [['arunima-joarder', 'actor', 'স্কুলশিক্ষিকা', 'the schoolteacher'], ['tasnuva-raida', 'director'], ['orko-dihan', 'composer']],

  // Documentaries
  'sundarban': [['tasnuva-raida', 'director'], ['tasnuva-raida', 'cinematographer'], ['haidar-munshi', 'narrator'], ['orko-dihan', 'composer']],
  'jamdani': [['arunima-joarder', 'narrator'], ['tasnuva-raida', 'director']],
  'chayer-deshe': [['sufia-dilruba', 'narrator'], ['tasnuva-raida', 'director']],

  // Music
  'borshar-sur': [['senjuti-mehnaz', 'singer'], ['orko-dihan', 'composer']],
  'fagun-hawa': [['israk-roddur', 'singer'], ['senjuti-mehnaz', 'singer'], ['orko-dihan', 'composer']],
  'nodir-gaan': [['senjuti-mehnaz', 'singer'], ['haidar-munshi', 'singer'], ['orko-dihan', 'composer']],

  // Sports
  'golir-cricket': [['junaid-prohor', 'narrator'], ['shafqat-dipon', 'host']],
  'nouka-baich': [['junaid-prohor', 'narrator'], ['tasnuva-raida', 'cinematographer']],
  'footballer-bikel': [['junaid-prohor', 'narrator'], ['sadman-turjo', 'director']],
};

const SLUGS = Object.keys(ARTISTS);
export const DEMO_ARTIST_TOTAL = SLUGS.length;

const fileName = (slug: string) => `/artists/${slug}.webp`;

/** The demo titles that are on the site, unedited and without anyone credited. */
async function titlesWithoutCredits(): Promise<{ id: string; slug: string }[]> {
  const titles = (await fetchDemoRows()).filter((row) => !row.edited && CREDITS[row.slug]);
  if (titles.length === 0) return [];
  const { data, error } = await supabase.from('content_cast').select('content_id').in('content_id', titles.map((row) => row.id));
  if (error) throw new Error(error.message);
  const credited = new Set(data.map((row) => row.content_id));
  return titles.filter((row) => !credited.has(row.id));
}

/** How many demo titles are waiting for their artists. */
export async function countTitlesWithoutArtists(): Promise<number> {
  return (await titlesWithoutCredits()).length;
}

/**
 * Credits the demo artists on demo titles that have nobody yet, adding the
 * artists that are missing. Needs migration 013. Safe to run again.
 */
export async function addDemoArtists(): Promise<void> {
  const titles = await titlesWithoutCredits();
  if (titles.length === 0) return;

  const { error: artistError } = await supabase.from('cast_members').upsert(
    SLUGS.map((slug) => ({
      slug,
      name: ARTISTS[slug].name,
      name_en: ARTISTS[slug].nameEn,
      bio: ARTISTS[slug].bio,
      bio_en: ARTISTS[slug].bioEn,
      // A full address, because the mobile and TV apps read it from the database too
      image_url: window.location.origin + fileName(slug),
    })),
    { onConflict: 'slug', ignoreDuplicates: true },
  );
  if (artistError) throw new Error(artistError.message);

  const { data: artists, error } = await supabase.from('cast_members').select('id, slug').in('slug', SLUGS);
  if (error) throw new Error(error.message);
  const artistId = new Map(artists.map((artist) => [artist.slug, artist.id]));

  const { error: creditError } = await supabase.from('content_cast').insert(titles.flatMap((title) =>
    CREDITS[title.slug].map(([artist, job, character, characterEn], i) => ({
      content_id: title.id,
      cast_id: artistId.get(artist),
      job,
      character_name: character ?? null,
      character_name_en: characterEn ?? null,
      sort_order: i + 1,
    }))));
  if (creditError) throw new Error(creditError.message);
}

/** Deletes the demo artists that are unedited and no longer credited on anything. */
export async function removeDemoArtists(): Promise<void> {
  const { data, error } = await supabase
    .from('cast_members')
    .select('id, name, slug, image_url, content_cast(content_id)')
    .in('slug', SLUGS);
  // Without migration 013 there is no slug column, and no demo artists either
  if (error) return;

  const removable = data.filter((row) => row.content_cast.length === 0
    && row.name === ARTISTS[row.slug].name
    && row.image_url?.endsWith(fileName(row.slug)));
  if (removable.length === 0) return;
  const { error: deleteError } = await supabase.from('cast_members').delete().in('id', removable.map((row) => row.id));
  if (deleteError) throw new Error(deleteError.message);
}
