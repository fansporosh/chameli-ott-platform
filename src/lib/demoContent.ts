import { supabase } from './supabase';

/**
 * Placeholder titles an admin can add from the admin panel and take away again.
 * Everything here is either made up (artwork and clips drawn for this project)
 * or a freely licensed Blender open movie; see public/titles/CREDITS.md.
 *
 * The site is shown to clients with these in place, so nothing a visitor can
 * see (text, clips, addresses) may call them demos. Only the admin panel does.
 *
 * A row counts as demo content when its slug is one of the keys below. Removing
 * skips rows whose title or image is not the original, so a demo title that was
 * turned into a real one, or an unrelated title with the same slug, is kept.
 */

interface DemoTitle {
  key: string;
  title: string;
  titleEn: string;
  type: string;
  genre: string;
  description: string;
  descriptionEn: string;
  minutes?: number;
  year: number;
  rating?: string;
  premium?: boolean;
  featured?: boolean;
  trending?: boolean;
  /** Slugs in content_categories that no content type stands for. */
  categories?: string[];
  /** Bangla and English names */
  episodes?: [string, string][];
}

const TITLES: DemoTitle[] = [
  // Movies
  { key: 'shesh-kheya', title: 'শেষ খেয়া', titleEn: 'The Last Ferry', type: 'movie', genre: 'drama', minutes: 124, year: 2026, rating: 'PG', featured: true, trending: true, categories: ['originals'],
    description: 'নদীতে সেতু হচ্ছে, খেয়াঘাটের দিন ফুরিয়ে আসছে। শেষ যাত্রায় বৃদ্ধ মাঝি রহমত আলীর নৌকায় ওঠে এমন একজন, যাকে সে ত্রিশ বছর আগে হারিয়েছিল।',
    descriptionEn: 'A bridge is rising over the river and the ferry\'s days are numbered. On his last crossing, the old boatman Rahmat Ali takes aboard someone he lost thirty years ago.' },
  { key: 'kuashar-shohor', title: 'কুয়াশার শহর', titleEn: 'City of Fog', type: 'movie', genre: 'action-thriller', minutes: 138, year: 2026, rating: 'PG-13', premium: true, featured: true, trending: true,
    description: 'শীতের রাতে শহর থেকে একে একে উধাও হচ্ছে রাতের পাহারাদারেরা। চাকরি হারানো এক গোয়েন্দা কুয়াশার ভেতরে খুঁজতে নামে শেষ সাক্ষীকে।',
    descriptionEn: 'On winter nights, the city\'s night watchmen are vanishing one by one. A detective who has lost his badge walks into the fog to find the last witness.' },
  { key: 'nil-jonaki', title: 'নীল জোনাকি', titleEn: 'Blue Firefly', type: 'movie', genre: 'romance', minutes: 117, year: 2025, rating: 'PG', featured: true, trending: true,
    description: 'বিদ্যুৎহীন এক গ্রামে জোনাকি নিয়ে গবেষণা করতে আসে তিথি। আলো নিভলেই যে গ্রাম জেগে ওঠে, সেখানেই তার পথ আটকায় এক অচেনা সুর।',
    descriptionEn: 'Tithi comes to a village without electricity to study fireflies. In a place that wakes only when the lights go out, an unknown melody stops her in her tracks.' },
  { key: 'purono-shohor', title: 'পুরোনো শহরের প্রেম', titleEn: 'Old Town Romance', type: 'movie', genre: 'classic', minutes: 109, year: 1968, rating: 'G',
    description: 'টাউন হলের ঘড়ি যেদিন থেমে যায়, সেদিনই প্রথম দেখা। পুরোনো দিনের আদলে সাজানো এক শান্ত শহরের প্রেমের গল্প।',
    descriptionEn: 'They first met on the day the town hall clock stopped. A love story from a quiet town, told in the style of the old days.' },
  { key: 'lal-groher-chithi', title: 'লাল গ্রহের চিঠি', titleEn: 'Letters from the Red Planet', type: 'movie', genre: 'sci-fi', minutes: 131, year: 2026, rating: 'PG', premium: true, trending: true,
    description: 'মঙ্গলে একা আটকে পড়া নভোচারী নীলা প্রতিদিন একটি করে চিঠি লেখে। একদিন সেই চিঠির উত্তর আসে, তবে পৃথিবী থেকে নয়।',
    descriptionEn: 'Stranded alone on Mars, astronaut Nila writes a letter every day. One day a reply arrives, but not from Earth.' },
  { key: 'hashir-haat', title: 'হাসির হাট', titleEn: 'The Laughing Fair', type: 'movie', genre: 'comedy', minutes: 112, year: 2025, rating: 'G',
    description: 'গ্রামের মেলায় একই দিনে তিন বিয়ের বরযাত্রী হাজির, অথচ কনে একজন। এক রাতের তুমুল হট্টগোলের গল্প।',
    descriptionEn: 'Three wedding parties turn up at the village fair on the same day, and there is only one bride. The story of one gloriously chaotic night.' },
  { key: 'tushar', title: 'তুষার রাজ্যের পথে', titleEn: 'Into the Snow Kingdom', type: 'movie', genre: 'action-thriller', minutes: 98, year: 2024, rating: 'PG', categories: ['dubbed', 'kids'],
    description: 'সাদা নেকড়ে আর লাল চাদরের কিশোরী একসঙ্গে পাড়ি দেয় বরফের রাজ্য, উত্তরের আলো নিভে যাওয়ার আগেই পৌঁছাতে হবে শেষ চূড়ায়।',
    descriptionEn: 'A white wolf and a girl in a red cloak cross a kingdom of ice together. They must reach the last peak before the northern lights go out.' },
  { key: 'sintel', title: 'সিন্টেল', titleEn: 'Sintel', type: 'movie', genre: 'action-thriller', minutes: 15, year: 2010, rating: 'PG-13',
    description: 'হারিয়ে যাওয়া ছোট্ট ড্রাগনকে খুঁজতে একা পথে নামে এক তরুণী। ব্লেন্ডার ফাউন্ডেশনের অ্যানিমেশন চলচ্চিত্র। © Blender Foundation, durian.blender.org, CC BY 3.0।',
    descriptionEn: 'A young woman sets out alone to find the little dragon she lost. An animated film by the Blender Foundation. © Blender Foundation, durian.blender.org, CC BY 3.0.' },
  { key: 'tears-of-steel', title: 'টিয়ার্স অব স্টিল', titleEn: 'Tears of Steel', type: 'movie', genre: 'sci-fi', minutes: 12, year: 2012, rating: 'PG-13',
    description: 'ভবিষ্যতের আমস্টারডামে রোবটের হাত থেকে পৃথিবী বাঁচাতে একদল মানুষ ফিরে যায় পুরোনো এক সম্পর্কের কাছে। © Blender Foundation, mango.blender.org, CC BY 3.0।',
    descriptionEn: 'In a future Amsterdam, a group of people return to an old relationship to save the world from robots. © Blender Foundation, mango.blender.org, CC BY 3.0.' },
  { key: 'big-buck-bunny', title: 'বিগ বাক বানি', titleEn: 'Big Buck Bunny', type: 'movie', genre: 'comedy', minutes: 10, year: 2008, rating: 'G', categories: ['kids'],
    description: 'শান্ত স্বভাবের বিশাল এক খরগোশ আর তিন দুষ্টু প্রাণীর মজার লড়াই। © 2008 Blender Foundation, bigbuckbunny.org, CC BY 3.0।',
    descriptionEn: 'A giant, gentle rabbit takes on three mischievous creatures. © 2008 Blender Foundation, bigbuckbunny.org, CC BY 3.0.' },

  // Series
  { key: 'rat-barotar-train', title: 'রাত বারোটার ট্রেন', titleEn: 'The Midnight Train', type: 'series', genre: 'action-thriller', year: 2026, rating: 'PG-13', premium: true, featured: true, trending: true, categories: ['originals'],
    description: 'প্রতি পূর্ণিমায় রাত বারোটার ট্রেন থেকে একজন যাত্রী কমে যায়, অথচ টিকিটের হিসাব মেলে। নতুন গার্ড সাদিক সেই হিসাব মানতে রাজি নয়।',
    descriptionEn: 'Every full moon, the midnight train arrives one passenger short, yet the ticket count is always right. Sadik, the new guard, refuses to accept the numbers.',
    episodes: [['শেষ বগি', 'The Last Carriage'], ['টিকিট নম্বর ৩১৩', 'Ticket No. 313'], ['সেতুর ওপর', 'On the Bridge'], ['যে স্টেশন ম্যাপে নেই', 'The Station Not on the Map']] },
  { key: 'lalkuthi', title: 'লালকুঠির রহস্য', titleEn: 'Secrets of the Red Manor', type: 'series', genre: 'horror', year: 2025, rating: '18+', premium: true, trending: true,
    description: 'নিলামে কেনা পুরোনো কুঠিবাড়িতে প্রতি রাতে একটি করে জানালা আলোকিত হয়। আলো যেদিন শেষ জানালায় পৌঁছাবে, সেদিন কী হবে?',
    descriptionEn: 'In an old manor bought at auction, one more window lights up every night. What happens when the light reaches the last one?',
    episodes: [['প্রথম জানালা', 'The First Window'], ['সিঁড়ির নিচে', 'Under the Stairs'], ['আয়নার ঘর', 'The Room of Mirrors']] },
  { key: 'mess-number-tero', title: 'মেস নম্বর তেরো', titleEn: 'Bachelor House No. 13', type: 'series', genre: 'comedy', year: 2026, rating: 'PG', trending: true,
    description: 'চার ব্যাচেলর, একটি বাথরুম আর একজন কড়া বাড়িওয়ালা। মাসের শেষ সপ্তাহ এলেই তেরো নম্বর মেসে শুরু হয় টিকে থাকার যুদ্ধ।',
    descriptionEn: 'Four bachelors, one bathroom and a very strict landlord. When the last week of the month arrives, the battle for survival begins at number thirteen.',
    episodes: [['বুয়া আসেনি', 'The Cook Didn\'t Come'], ['ভাড়ার দিন', 'Rent Day'], ['ছাদে নিষেধ', 'No Entry to the Roof'], ['নতুন মেম্বার', 'The New Member']] },
  { key: 'chorer-manush', title: 'চরের মানুষ', titleEn: 'People of the River Isle', type: 'series', genre: 'drama', year: 2025, rating: 'PG', categories: ['originals'],
    description: 'নদী ঘর ভাঙে, আবার নতুন চর জাগায়। জেগে ওঠা এক চরে নতুন করে জীবন সাজাতে আসা তিন পরিবারের গল্প।',
    descriptionEn: 'The river takes homes away, then raises new land. Three families start their lives again on an island that has only just surfaced.',
    episodes: [['জেগে ওঠা মাটি', 'New Land'], ['কাশফুলের দিন', 'Days of Kash Flowers'], ['ভাঙন', 'Erosion']] },
  { key: 'tuntuni', title: 'টুনটুনির পাঠশালা', titleEn: 'Tuntuni\'s Treetop School', type: 'series', genre: 'comedy', year: 2026, rating: 'G', categories: ['kids'],
    description: 'টুনটুনি আপার গাছের ডালের স্কুলে রোজ নতুন কিছু শেখে দুই ছানা। গল্প, ছড়া আর গুনতে শেখার মজার আসর।',
    descriptionEn: 'Two little chicks learn something new every day at Miss Tuntuni\'s school up in the branches. A cheerful mix of stories, rhymes and counting.',
    episodes: [['এক দুই তিন', 'One, Two, Three'], ['রঙের খেলা', 'A Game of Colours'], ['বৃষ্টি কেন পড়ে', 'Why Does It Rain?']] },
  { key: 'rannaghor', title: 'রান্নাঘরের আড্ডা', titleEn: 'Kitchen Tales', type: 'series', genre: 'documentary', year: 2026, rating: 'G', categories: ['tv-shows'],
    description: 'প্রতি পর্বে একটি জেলার একটি রান্না, সঙ্গে সেই রান্নার পেছনের গল্প আর জমজমাট আড্ডা।',
    descriptionEn: 'One district and one dish in every episode, with the story behind the recipe and plenty of good conversation.',
    episodes: [['খুলনার চুইঝাল', 'Chui Jhal from Khulna'], ['চাটগাঁর মেজবান', 'The Mezban of Chattogram'], ['নকশি পিঠার বিকেল', 'An Afternoon of Nakshi Pitha']] },
  { key: 'rater-adda', title: 'রাতের আড্ডা', titleEn: 'The Late Night Adda', type: 'series', genre: 'comedy', year: 2026, rating: 'PG', trending: true, categories: ['tv-shows'],
    description: 'দিন শেষে দুই সোফা, এক টেবিল আর এক কাপ চা। হালকা মেজাজের টক শো, যেখানে অতিথিরা বলেন না-বলা গল্প।',
    descriptionEn: 'Two sofas, one table and a cup of tea at the end of the day. A light-hearted talk show where guests tell the stories they have never told.',
    episodes: [['প্রথম অতিথি', 'The First Guest'], ['মাইকের ওপাশে', 'Behind the Microphone']] },

  // Natok
  { key: 'ek-cup-cha', title: 'এক কাপ চা', titleEn: 'One Cup of Tea', type: 'natok', genre: 'romance', minutes: 42, year: 2026, rating: 'G', trending: true,
    description: 'বৃষ্টির রাতে টংয়ের দোকানে আটকে পড়ে দুই অপরিচিত মানুষ। এক কাপ চা ফুরানোর আগেই বদলে যায় দুজনের গন্তব্য।',
    descriptionEn: 'Two strangers are stranded at a roadside tea stall on a rainy night. Before the cup is empty, both of them have a new destination.' },
  { key: 'janalar-opashe', title: 'জানালার ওপাশে', titleEn: 'Across the Window', type: 'natok', genre: 'drama', minutes: 46, year: 2025, rating: 'PG',
    description: 'রোজ সন্ধ্যায় উল্টো দিকের জানালায় একটি আলো জ্বলে। আলোটা যেদিন জ্বলল না, মিতু সেদিন প্রথম ঘর ছেড়ে বের হলো।',
    descriptionEn: 'Every evening a light comes on in the window across the way. The day it stays dark, Mitu leaves her room for the first time.' },
  { key: 'bharate-jamai', title: 'ভাড়াটে জামাই', titleEn: 'Groom for Rent', type: 'natok', genre: 'comedy', minutes: 48, year: 2026, rating: 'PG',
    description: 'ব্যাচেলর ভাড়া দেওয়া হয় না, তাই এক দিনের জন্য জামাই সাজতে হয় রাজুকে। মুশকিল হলো, শ্বশুরবাড়ির সবাই তাকে পছন্দ করে ফেলে।',
    descriptionEn: 'Nobody rents to bachelors, so Raju has to play the son-in-law for a day. The trouble is that the whole family takes a liking to him.' },

  // Telefilms
  { key: 'megher-bari', title: 'মেঘের বাড়ি', titleEn: 'House in the Clouds', type: 'telefilm', genre: 'romance', minutes: 78, year: 2026, rating: 'PG', featured: true,
    description: 'পাহাড়চূড়ার মাচাঘরে সকাল হলে মেঘ এসে দরজায় কড়া নাড়ে। শহর থেকে পালিয়ে আসা এক শিল্পীর ফিরে পাওয়ার গল্প।',
    descriptionEn: 'In a cabin on a hilltop, the clouds knock on the door every morning. An artist who fled the city finds what was lost.' },
  { key: 'shiuli-tola', title: 'শিউলিতলা', titleEn: 'Under the Shiuli Tree', type: 'telefilm', genre: 'drama', minutes: 72, year: 2025, rating: 'G',
    description: 'শরৎ এলেই উঠানের শিউলিগাছটা সাদা হয়ে যায়, আর মা অপেক্ষা করেন একটি চিঠির। এবার চিঠির বদলে মানুষটাই ফিরল।',
    descriptionEn: 'Every autumn the shiuli tree in the courtyard turns white, and a mother waits for a letter. This year, the person comes home instead.' },
  { key: 'ferar-pothe', title: 'ফেরার পথে', titleEn: 'The Road Home', type: 'telefilm', genre: 'drama', minutes: 81, year: 2024, rating: 'PG',
    description: 'ঈদের আগের বিকেলে বাড়ি ফেরার শেষ বাস। এগারোজন যাত্রী, এগারোটি অপেক্ষা আর একটি দীর্ঘ রাস্তা।',
    descriptionEn: 'The last bus home on the afternoon before Eid. Eleven passengers, eleven people waiting and one long road.' },

  // Short films
  { key: 'shesh-rickshaw', title: 'শেষ রিকশা', titleEn: 'Last Rickshaw', type: 'short', genre: 'drama', minutes: 14, year: 2026, rating: 'PG',
    description: 'রাতের শেষ ভাড়ায় এক বৃদ্ধ যাত্রীকে তুলে নেয় রিকশাচালক। ঠিকানাটা তার খুব চেনা।',
    descriptionEn: 'For his last fare of the night, a rickshaw driver picks up an elderly passenger. He knows the address only too well.' },
  { key: 'chhatar-golpo', title: 'একটি ছাতার গল্প', titleEn: 'The Red Umbrella', type: 'short', genre: 'romance', minutes: 9, year: 2025, rating: 'G',
    description: 'ধূসর শহরে একটি লাল ছাতা হাতবদল হতে থাকে। যার হাতে যায়, তার দিনটা একটু বদলে যায়।',
    descriptionEn: 'In a grey city, a red umbrella keeps changing hands. Whoever holds it finds their day a little different.' },
  { key: 'kagojer-nouka', title: 'কাগজের নৌকা', titleEn: 'Paper Boat', type: 'short', genre: 'drama', minutes: 11, year: 2026, rating: 'G',
    description: 'স্কুলের খাতার পাতায় বানানো একটি নৌকা বৃষ্টির পানিতে ভেসে চলে, আর পৌঁছে যায় ঠিক যেখানে দরকার ছিল।',
    descriptionEn: 'A boat folded from a page of a school notebook drifts away on the rainwater, and arrives exactly where it was needed.' },

  // Documentaries
  { key: 'sundarban', title: 'বাদাবনের ভোর', titleEn: 'Dawn in the Mangroves', type: 'documentary', genre: 'documentary', minutes: 52, year: 2026, rating: 'G', featured: true, trending: true,
    description: 'জোয়ার-ভাটার সঙ্গে বদলে যায় যে বন, তার এক দিনের গল্প। শ্বাসমূল, হরিণের দল আর নদীর সঙ্গে বেঁচে থাকা মানুষ।',
    descriptionEn: 'One day in a forest that changes with the tide. Breathing roots, herds of deer, and the people who live by the river.' },
  { key: 'jamdani', title: 'জামদানির নকশা', titleEn: 'Threads of Jamdani', type: 'documentary', genre: 'documentary', minutes: 38, year: 2025, rating: 'G',
    description: 'কাগজে কোনো নকশা নেই, সবটাই তাঁতির মনে। শীতলক্ষ্যার পাড়ে সুতায় সুতায় গড়ে ওঠা এক শিল্পের কথা।',
    descriptionEn: 'There is no pattern on paper; it all lives in the weaver\'s mind. The story of an art made thread by thread on the banks of the Shitalakshya.' },
  { key: 'chayer-deshe', title: 'চায়ের দেশে', titleEn: 'Tea Country', type: 'documentary', genre: 'documentary', minutes: 44, year: 2024, rating: 'G',
    description: 'দুটি পাতা, একটি কুঁড়ি। সবুজ টিলার ঢালে ভোর থেকে সন্ধ্যা, এক কাপ চায়ের পেছনের মানুষেরা।',
    descriptionEn: 'Two leaves and a bud. From dawn to dusk on the green slopes, with the people behind every cup of tea.' },

  // Music
  { key: 'borshar-sur', title: 'বর্ষার সুর', titleEn: 'Song of the Rains', type: 'music', genre: 'romance', minutes: 5, year: 2026, rating: 'G',
    description: 'একতারার সুরে বৃষ্টিভেজা সন্ধ্যার গান।',
    descriptionEn: 'A song for a rain-soaked evening, played on the ektara.' },
  { key: 'fagun-hawa', title: 'ফাগুনের গান', titleEn: 'Song of Spring', type: 'music', genre: 'romance', minutes: 4, year: 2026, rating: 'G',
    description: 'কৃষ্ণচূড়ার লাল আর বসন্তের প্রথম বিকেল নিয়ে একটি প্রাণখোলা গান।',
    descriptionEn: 'An open-hearted song about red krishnachura blossoms and the first afternoon of spring.' },
  { key: 'nodir-gaan', title: 'নদীর গান', titleEn: 'Song of the River', type: 'music', genre: 'classic', minutes: 6, year: 2025, rating: 'G',
    description: 'ভাসমান প্রদীপের মাঝে দোতারায় এক ভাটিয়ালি সন্ধ্যা।',
    descriptionEn: 'A bhatiyali evening on the dotara, among floating lamps.' },

  // Sports
  { key: 'golir-cricket', title: 'গলির ক্রিকেট', titleEn: 'Alley Cricket', type: 'sports', genre: 'documentary', minutes: 24, year: 2026, rating: 'G',
    description: 'ছয় মারলে আউট, জানালা ভাঙলে খেলা শেষ। পাড়ার গলির সেই চেনা ফাইনাল।',
    descriptionEn: 'Hit a six and you\'re out; break a window and the match is over. The neighbourhood alley final everyone remembers.' },
  { key: 'nouka-baich', title: 'নৌকাবাইচ', titleEn: 'The Great Boat Race', type: 'sports', genre: 'documentary', minutes: 32, year: 2025, rating: 'G',
    description: 'ঢোলের তালে তালে বৈঠা, দুই পাড়ে হাজারো দর্শক। ভরা নদীতে বছরের সবচেয়ে বড় দৌড়।',
    descriptionEn: 'Oars in time with the drums and thousands watching from both banks. The biggest race of the year on a river in full flood.' },
  { key: 'footballer-bikel', title: 'ফুটবলের রাত', titleEn: 'Football Night', type: 'sports', genre: 'documentary', minutes: 28, year: 2026, rating: 'G',
    description: 'শেষ মিনিটের পেনাল্টি, গ্যালারি নিঃশ্বাস আটকে আছে। ফ্লাডলাইটের নিচে জেলা দলের স্বপ্নের রাত।',
    descriptionEn: 'A last-minute penalty and a stadium holding its breath. The district team\'s dream night under the floodlights.' },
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

/** Full addresses, because the mobile and TV apps read them from the database too. */
const mediaUrl = (file: string) => `${window.location.origin}/titles/${file}`;

export async function fetchDemoRows(): Promise<DemoRow[]> {
  const { data, error } = await supabase
    .from('content')
    .select('id, title, slug, content_type, thumbnail_url')
    .in('slug', TITLES.map((t) => t.key))
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return (data || []).map((row) => {
    const original = TITLES.find((t) => t.key === row.slug);
    const edited = row.title !== original?.title
      || !row.thumbnail_url?.endsWith(`/titles/${row.slug}.webp`);
    return { ...row, edited };
  });
}

/**
 * Adds the demo titles that are not there yet. Resolves with whether the English
 * text (needs migration 011) and the category links (needs 010) could be saved.
 */
export async function addDemoContent(): Promise<{ added: number; englishSaved: boolean; categoriesLinked: boolean }> {
  const existing = new Set((await fetchDemoRows()).map((row) => row.slug));
  const missing = TITLES.filter((t) => !existing.has(t.key));
  if (missing.length === 0) return { added: 0, englishSaved: true, categoriesLinked: true };

  const [genres, categories, englishColumns] = await Promise.all([
    supabase.from('genres').select('id, slug'),
    supabase.from('content_categories').select('id, slug'),
    supabase.from('content').select('title_en').limit(1),
  ]);
  const englishSaved = !englishColumns.error;
  if (genres.error) throw new Error(genres.error.message);
  const genreId = (slug: string) => genres.data.find((g) => g.slug === slug)?.id ?? null;

  const now = Date.now();
  const { data: rows, error } = await supabase
    .from('content')
    .insert(missing.map((t, i) => ({
      title: t.title,
      slug: t.key,
      description: t.description,
      ...(englishSaved && { title_en: t.titleEn, description_en: t.descriptionEn }),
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

  const idOf = (key: string) => rows.find((row) => row.slug === key)?.id;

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
        return t.episodes!.map(([title, titleEn], i) => ({
          season_id: seasonId,
          episode_number: i + 1,
          title,
          ...(englishSaved && { title_en: titleEn }),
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

  return { added: rows.length, englishSaved, categoriesLinked: !linkError };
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
