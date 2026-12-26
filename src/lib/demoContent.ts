import { supabase } from './supabase';

/**
 * Placeholder titles an admin can add from the admin panel and take away again.
 * Everything here is either made up (artwork and clips drawn for this project)
 * or a freely licensed Blender open movie; see public/demo/CREDITS.md.
 *
 * A row counts as demo content when its slug starts with DEMO_PREFIX. Removing
 * skips rows whose title or image was changed, so a demo title that was turned
 * into a real one is never deleted.
 */
export const DEMO_PREFIX = 'demo-';

interface DemoTitle {
  key: string;
  title: string;
  type: string;
  genre: string;
  description: string;
  minutes?: number;
  year: number;
  rating?: string;
  premium?: boolean;
  featured?: boolean;
  trending?: boolean;
  /** Slugs in content_categories that no content type stands for. */
  categories?: string[];
  episodes?: string[];
}

const TITLES: DemoTitle[] = [
  // Movies
  { key: 'shesh-kheya', title: 'শেষ খেয়া', type: 'movie', genre: 'drama', minutes: 124, year: 2026, rating: 'PG', featured: true, trending: true, categories: ['originals'],
    description: 'নদীতে সেতু হচ্ছে, খেয়াঘাটের দিন ফুরিয়ে আসছে। শেষ যাত্রায় বৃদ্ধ মাঝি রহমত আলীর নৌকায় ওঠে এমন একজন, যাকে সে ত্রিশ বছর আগে হারিয়েছিল।' },
  { key: 'kuashar-shohor', title: 'কুয়াশার শহর', type: 'movie', genre: 'action-thriller', minutes: 138, year: 2026, rating: 'PG-13', premium: true, featured: true, trending: true,
    description: 'শীতের রাতে শহর থেকে একে একে উধাও হচ্ছে রাতের পাহারাদারেরা। চাকরি হারানো এক গোয়েন্দা কুয়াশার ভেতরে খুঁজতে নামে শেষ সাক্ষীকে।' },
  { key: 'nil-jonaki', title: 'নীল জোনাকি', type: 'movie', genre: 'romance', minutes: 117, year: 2025, rating: 'PG', featured: true, trending: true,
    description: 'বিদ্যুৎহীন এক গ্রামে জোনাকি নিয়ে গবেষণা করতে আসে তিথি। আলো নিভলেই যে গ্রাম জেগে ওঠে, সেখানেই তার পথ আটকায় এক অচেনা সুর।' },
  { key: 'purono-shohor', title: 'পুরোনো শহরের প্রেম', type: 'movie', genre: 'classic', minutes: 109, year: 1968, rating: 'G',
    description: 'টাউন হলের ঘড়ি যেদিন থেমে যায়, সেদিনই প্রথম দেখা। পুরোনো দিনের আদলে সাজানো এক শান্ত শহরের প্রেমের গল্প।' },
  { key: 'lal-groher-chithi', title: 'লাল গ্রহের চিঠি', type: 'movie', genre: 'sci-fi', minutes: 131, year: 2026, rating: 'PG', premium: true, trending: true,
    description: 'মঙ্গলে একা আটকে পড়া নভোচারী নীলা প্রতিদিন একটি করে চিঠি লেখে। একদিন সেই চিঠির উত্তর আসে, তবে পৃথিবী থেকে নয়।' },
  { key: 'hashir-haat', title: 'হাসির হাট', type: 'movie', genre: 'comedy', minutes: 112, year: 2025, rating: 'G',
    description: 'গ্রামের মেলায় একই দিনে তিন বিয়ের বরযাত্রী হাজির, অথচ কনে একজন। এক রাতের তুমুল হট্টগোলের গল্প।' },
  { key: 'tushar', title: 'তুষার রাজ্যের পথে', type: 'movie', genre: 'action-thriller', minutes: 98, year: 2024, rating: 'PG', categories: ['dubbed', 'kids'],
    description: 'সাদা নেকড়ে আর লাল চাদরের কিশোরী একসঙ্গে পাড়ি দেয় বরফের রাজ্য, উত্তরের আলো নিভে যাওয়ার আগেই পৌঁছাতে হবে শেষ চূড়ায়।' },
  { key: 'sintel', title: 'Sintel', type: 'movie', genre: 'action-thriller', minutes: 15, year: 2010, rating: 'PG-13',
    description: 'হারিয়ে যাওয়া ছোট্ট ড্রাগনকে খুঁজতে একা পথে নামে এক তরুণী। ব্লেন্ডার ফাউন্ডেশনের উন্মুক্ত চলচ্চিত্র, এখানে ৪৫ সেকেন্ডের অংশ। © Blender Foundation, durian.blender.org, CC BY 3.0।' },
  { key: 'tears-of-steel', title: 'Tears of Steel', type: 'movie', genre: 'sci-fi', minutes: 12, year: 2012, rating: 'PG-13',
    description: 'ভবিষ্যতের আমস্টারডামে রোবটের হাত থেকে পৃথিবী বাঁচাতে একদল মানুষ ফিরে যায় পুরোনো এক সম্পর্কের কাছে। উন্মুক্ত চলচ্চিত্রের ৪৫ সেকেন্ডের অংশ। © Blender Foundation, mango.blender.org, CC BY 3.0।' },
  { key: 'big-buck-bunny', title: 'Big Buck Bunny', type: 'movie', genre: 'comedy', minutes: 10, year: 2008, rating: 'G', categories: ['kids'],
    description: 'শান্ত স্বভাবের বিশাল এক খরগোশ আর তিন দুষ্টু প্রাণীর মজার লড়াই। উন্মুক্ত অ্যানিমেশনের ৬০ সেকেন্ডের অংশ। © 2008 Blender Foundation, bigbuckbunny.org, CC BY 3.0।' },

  // Series
  { key: 'rat-barotar-train', title: 'রাত বারোটার ট্রেন', type: 'series', genre: 'action-thriller', year: 2026, rating: 'PG-13', premium: true, featured: true, trending: true, categories: ['originals'],
    description: 'প্রতি অমাবস্যায় রাত বারোটার ট্রেন থেকে একজন যাত্রী কমে যায়, অথচ টিকিটের হিসাব মেলে। নতুন গার্ড সাদিক সেই হিসাব মানতে রাজি নয়।',
    episodes: ['শেষ বগি', 'টিকিট নম্বর ৩১৩', 'সেতুর ওপর', 'যে স্টেশন ম্যাপে নেই'] },
  { key: 'lalkuthi', title: 'লালকুঠির রহস্য', type: 'series', genre: 'horror', year: 2025, rating: '18+', premium: true, trending: true,
    description: 'নিলামে কেনা পুরোনো কুঠিবাড়িতে প্রতি রাতে একটি করে জানালা আলোকিত হয়। আলো যেদিন শেষ জানালায় পৌঁছাবে, সেদিন কী হবে?',
    episodes: ['প্রথম জানালা', 'সিঁড়ির নিচে', 'আয়নার ঘর'] },
  { key: 'mess-number-tero', title: 'মেস নম্বর তেরো', type: 'series', genre: 'comedy', year: 2026, rating: 'PG', trending: true,
    description: 'চার ব্যাচেলর, একটি বাথরুম আর একজন কড়া বাড়িওয়ালা। মাসের শেষ সপ্তাহ এলেই তেরো নম্বর মেসে শুরু হয় টিকে থাকার যুদ্ধ।',
    episodes: ['বুয়া আসেনি', 'ভাড়ার দিন', 'ছাদে নিষেধ', 'নতুন মেম্বার'] },
  { key: 'chorer-manush', title: 'চরের মানুষ', type: 'series', genre: 'drama', year: 2025, rating: 'PG', categories: ['originals'],
    description: 'নদী ঘর ভাঙে, আবার নতুন চর জাগায়। জেগে ওঠা এক চরে নতুন করে জীবন সাজাতে আসা তিন পরিবারের গল্প।',
    episodes: ['জেগে ওঠা মাটি', 'কাশফুলের দিন', 'ভাঙন'] },
  { key: 'tuntuni', title: 'টুনটুনির পাঠশালা', type: 'series', genre: 'comedy', year: 2026, rating: 'G', categories: ['kids'],
    description: 'টুনটুনি আপার গাছের ডালের স্কুলে রোজ নতুন কিছু শেখে দুই ছানা। গল্প, ছড়া আর গুনতে শেখার মজার আসর।',
    episodes: ['এক দুই তিন', 'রঙের খেলা', 'বৃষ্টি কেন পড়ে'] },
  { key: 'rannaghor', title: 'রান্নাঘরের আড্ডা', type: 'series', genre: 'documentary', year: 2026, rating: 'G', categories: ['tv-shows'],
    description: 'প্রতি পর্বে একটি জেলার একটি রান্না, সঙ্গে সেই রান্নার পেছনের গল্প আর জমজমাট আড্ডা।',
    episodes: ['খুলনার চুইঝাল', 'চাটগাঁর মেজবান', 'নকশি পিঠার বিকেল'] },
  { key: 'rater-adda', title: 'রাতের আড্ডা', type: 'series', genre: 'comedy', year: 2026, rating: 'PG', trending: true, categories: ['tv-shows'],
    description: 'দিন শেষে দুই সোফা, এক টেবিল আর এক কাপ চা। হালকা মেজাজের টক শো, যেখানে অতিথিরা বলেন না-বলা গল্প।',
    episodes: ['প্রথম অতিথি', 'মাইকের ওপাশে'] },

  // Natok
  { key: 'ek-cup-cha', title: 'এক কাপ চা', type: 'natok', genre: 'romance', minutes: 42, year: 2026, rating: 'G', trending: true,
    description: 'বৃষ্টির রাতে টংয়ের দোকানে আটকে পড়ে দুই অপরিচিত মানুষ। এক কাপ চা ফুরানোর আগেই বদলে যায় দুজনের গন্তব্য।' },
  { key: 'janalar-opashe', title: 'জানালার ওপাশে', type: 'natok', genre: 'drama', minutes: 46, year: 2025, rating: 'PG',
    description: 'রোজ সন্ধ্যায় উল্টো দিকের জানালায় একটি আলো জ্বলে। আলোটা যেদিন জ্বলল না, মিতু সেদিন প্রথম ঘর ছেড়ে বের হলো।' },
  { key: 'bharate-jamai', title: 'ভাড়াটে জামাই', type: 'natok', genre: 'comedy', minutes: 48, year: 2026, rating: 'PG',
    description: 'ব্যাচেলর ভাড়া দেওয়া হয় না, তাই এক দিনের জন্য জামাই সাজতে হয় রাজুকে। মুশকিল হলো, শ্বশুরবাড়ির সবাই তাকে পছন্দ করে ফেলে।' },

  // Telefilms
  { key: 'megher-bari', title: 'মেঘের বাড়ি', type: 'telefilm', genre: 'romance', minutes: 78, year: 2026, rating: 'PG', featured: true,
    description: 'পাহাড়চূড়ার মাচাঘরে সকাল হলে মেঘ এসে দরজায় কড়া নাড়ে। শহর থেকে পালিয়ে আসা এক শিল্পীর ফিরে পাওয়ার গল্প।' },
  { key: 'shiuli-tola', title: 'শিউলিতলা', type: 'telefilm', genre: 'drama', minutes: 72, year: 2025, rating: 'G',
    description: 'শরৎ এলেই উঠানের শিউলিগাছটা সাদা হয়ে যায়, আর মা অপেক্ষা করেন একটি চিঠির। এবার চিঠির বদলে মানুষটাই ফিরল।' },
  { key: 'ferar-pothe', title: 'ফেরার পথে', type: 'telefilm', genre: 'drama', minutes: 81, year: 2024, rating: 'PG',
    description: 'ঈদের আগের বিকেলে বাড়ি ফেরার শেষ বাস। এগারোজন যাত্রী, এগারোটি অপেক্ষা আর একটি দীর্ঘ রাস্তা।' },

  // Short films
  { key: 'shesh-rickshaw', title: 'শেষ রিকশা', type: 'short', genre: 'drama', minutes: 14, year: 2026, rating: 'PG',
    description: 'রাতের শেষ ভাড়ায় এক বৃদ্ধ যাত্রীকে তুলে নেয় রিকশাচালক। ঠিকানাটা তার খুব চেনা।' },
  { key: 'chhatar-golpo', title: 'একটি ছাতার গল্প', type: 'short', genre: 'romance', minutes: 9, year: 2025, rating: 'G',
    description: 'ধূসর শহরে একটি লাল ছাতা হাতবদল হতে থাকে। যার হাতে যায়, তার দিনটা একটু বদলে যায়।' },
  { key: 'kagojer-nouka', title: 'কাগজের নৌকা', type: 'short', genre: 'drama', minutes: 11, year: 2026, rating: 'G',
    description: 'স্কুলের খাতার পাতায় বানানো একটি নৌকা বৃষ্টির পানিতে ভেসে চলে, আর পৌঁছে যায় ঠিক যেখানে দরকার ছিল।' },

  // Documentaries
  { key: 'sundarban', title: 'বাদাবনের ভোর', type: 'documentary', genre: 'documentary', minutes: 52, year: 2026, rating: 'G', featured: true, trending: true,
    description: 'জোয়ার-ভাটার সঙ্গে বদলে যায় যে বন, তার এক দিনের গল্প। শ্বাসমূল, হরিণের দল আর নদীর সঙ্গে বেঁচে থাকা মানুষ।' },
  { key: 'jamdani', title: 'জামদানির নকশা', type: 'documentary', genre: 'documentary', minutes: 38, year: 2025, rating: 'G',
    description: 'কাগজে কোনো নকশা নেই, সবটাই তাঁতির মনে। শীতলক্ষ্যার পাড়ে সুতায় সুতায় গড়ে ওঠা এক শিল্পের কথা।' },
  { key: 'chayer-deshe', title: 'চায়ের দেশে', type: 'documentary', genre: 'documentary', minutes: 44, year: 2024, rating: 'G',
    description: 'দুটি পাতা, একটি কুঁড়ি। সবুজ টিলার ঢালে ভোর থেকে সন্ধ্যা, এক কাপ চায়ের পেছনের মানুষেরা।' },

  // Music
  { key: 'borshar-sur', title: 'বর্ষার সুর', type: 'music', genre: 'romance', minutes: 5, year: 2026, rating: 'G',
    description: 'একতারার সুরে বৃষ্টির গান। মিউজিক ভিডিওর নমুনা।' },
  { key: 'fagun-hawa', title: 'ফাগুনের গান', type: 'music', genre: 'romance', minutes: 4, year: 2026, rating: 'G',
    description: 'কৃষ্ণচূড়ার লাল আর বসন্তের প্রথম বিকেল। মিউজিক ভিডিওর নমুনা।' },
  { key: 'nodir-gaan', title: 'নদীর গান', type: 'music', genre: 'classic', minutes: 6, year: 2025, rating: 'G',
    description: 'ভাসমান প্রদীপের মাঝে দোতারার ভাটিয়ালি সন্ধ্যা। মিউজিক ভিডিওর নমুনা।' },

  // Sports
  { key: 'golir-cricket', title: 'গলির ক্রিকেট', type: 'sports', genre: 'documentary', minutes: 24, year: 2026, rating: 'G',
    description: 'ছয় মারলে আউট, জানালা ভাঙলে খেলা শেষ। পাড়ার গলির সেই চেনা ফাইনাল।' },
  { key: 'nouka-baich', title: 'নৌকাবাইচ', type: 'sports', genre: 'documentary', minutes: 32, year: 2025, rating: 'G',
    description: 'ঢোলের তালে তালে বৈঠা, দুই পাড়ে হাজারো দর্শক। ভরা নদীতে বছরের সবচেয়ে বড় দৌড়।' },
  { key: 'footballer-bikel', title: 'ফুটবলের রাত', type: 'sports', genre: 'documentary', minutes: 28, year: 2026, rating: 'G',
    description: 'শেষ মিনিটের পেনাল্টি, গ্যালারি নিঃশ্বাস আটকে আছে। ফ্লাডলাইটের নিচে জেলা দলের স্বপ্নের রাত।' },
];

export const DEMO_TOTAL = TITLES.length;

export interface DemoRow {
  id: string;
  title: string;
  slug: string;
  content_type: string;
  thumbnail_url: string | null;
  /** The title or image was changed since it was added, so removing skips it. */
  edited: boolean;
}

const slugOf = (key: string) => DEMO_PREFIX + key;

/** Full addresses, because the mobile and TV apps read them from the database too. */
const mediaUrl = (file: string) => `${window.location.origin}/demo/${file}`;

export async function fetchDemoRows(): Promise<DemoRow[]> {
  const { data, error } = await supabase
    .from('content')
    .select('id, title, slug, content_type, thumbnail_url')
    .like('slug', `${DEMO_PREFIX}%`)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return (data || []).map((row) => {
    const original = TITLES.find((t) => slugOf(t.key) === row.slug);
    const edited = !original
      || row.title !== original.title
      || !row.thumbnail_url?.endsWith(`/demo/${original.key}.webp`);
    return { ...row, edited };
  });
}

/**
 * Adds the demo titles that are not there yet. Resolves with whether the
 * category links could be saved, which needs migration 010.
 */
export async function addDemoContent(): Promise<{ added: number; categoriesLinked: boolean }> {
  const existing = new Set((await fetchDemoRows()).map((row) => row.slug));
  const missing = TITLES.filter((t) => !existing.has(slugOf(t.key)));
  if (missing.length === 0) return { added: 0, categoriesLinked: true };

  const [genres, categories] = await Promise.all([
    supabase.from('genres').select('id, slug'),
    supabase.from('content_categories').select('id, slug'),
  ]);
  if (genres.error) throw new Error(genres.error.message);
  const genreId = (slug: string) => genres.data.find((g) => g.slug === slug)?.id ?? null;

  const now = Date.now();
  const { data: rows, error } = await supabase
    .from('content')
    .insert(missing.map((t, i) => ({
      title: t.title,
      slug: slugOf(t.key),
      description: `${t.description} (ডেমো)`,
      content_type: t.type,
      thumbnail_url: mediaUrl(`${t.key}.webp`),
      poster_url: mediaUrl(`${t.key}-wide.webp`),
      video_url: mediaUrl(`${t.key}.mp4`),
      trailer_url: mediaUrl(`${t.key}.mp4`),
      duration_minutes: t.minutes ?? null,
      release_year: t.year,
      rating: t.rating ?? null,
      is_premium: !!t.premium,
      is_featured: !!t.featured,
      is_trending: !!t.trending,
      genre_id: genreId(t.genre),
      // Lists sort by this, so keep the order above instead of a 35-way tie
      created_at: new Date(now - i * 1000).toISOString(),
    })))
    .select('id, slug');
  if (error) throw new Error(error.message);

  const idOf = (key: string) => rows.find((row) => row.slug === slugOf(key))?.id;

  try {
    const series = missing.filter((t) => t.episodes);
    if (series.length > 0) {
      const { data: seasons, error: seasonError } = await supabase
        .from('seasons')
        .insert(series.map((t) => ({ content_id: idOf(t.key), season_number: 1, title: 'সিজন ১' })))
        .select('id, content_id');
      if (seasonError) throw seasonError;

      const { error: episodeError } = await supabase.from('episodes').insert(series.flatMap((t) => {
        const seasonId = seasons.find((s) => s.content_id === idOf(t.key))?.id;
        return t.episodes!.map((title, i) => ({
          season_id: seasonId,
          episode_number: i + 1,
          title,
          description: null,
          thumbnail_url: mediaUrl(`${t.key}.webp`),
          video_url: mediaUrl(`${t.key}.mp4`),
          duration_minutes: 24 + ((i * 7) % 12),
        }));
      }));
      if (episodeError) throw episodeError;
    }
  } catch (err) {
    // Don't leave series without episodes behind
    await supabase.from('content').delete().in('id', rows.map((row) => row.id));
    throw new Error((err as { message: string }).message);
  }

  const links = missing.flatMap((t) => (t.categories || []).flatMap((slug) => {
    const category = categories.data?.find((c) => c.slug === slug);
    return category ? [{ content_id: idOf(t.key), category_id: category.id }] : [];
  }));
  const { error: linkError } = links.length > 0
    ? await supabase.from('content_category_mapping').insert(links)
    : { error: categories.error };

  return { added: rows.length, categoriesLinked: !linkError };
}

/** Deletes unedited demo titles with their episodes and category links. Resolves with how many went. */
export async function removeDemoContent(): Promise<number> {
  const removable = (await fetchDemoRows()).filter((row) => !row.edited);
  if (removable.length === 0) return 0;

  const { data, error } = await supabase
    .from('content')
    .delete()
    .in('id', removable.map((row) => row.id))
    .select('id');
  if (error) throw new Error(error.message);
  // Row level security hides rows instead of failing, so an empty result means no permission
  if (data.length === 0) throw new Error('মুছে ফেলার অনুমতি নেই। অ্যাডমিন হিসেবে আবার লগইন করুন।');
  return data.length;
}
