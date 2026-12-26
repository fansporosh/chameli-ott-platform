import type { Content } from '../types/database';

export const FALLBACK_IMAGE = 'https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=600';

/** Address of a title's detail page. */
export function contentPath(content: Pick<Content, 'content_type' | 'slug'>): string {
  return `/${content.content_type === 'series' ? 'series' : 'movie'}/${content.slug}`;
}

const TYPE_LABELS: Record<string, { bn: string; en: string }> = {
  movie: { bn: 'মুভি', en: 'Movie' },
  series: { bn: 'সিরিজ', en: 'Series' },
  short: { bn: 'শর্ট ফিল্ম', en: 'Short film' },
  documentary: { bn: 'ডকুমেন্টারি', en: 'Documentary' },
  natok: { bn: 'নাটক', en: 'Natok' },
  telefilm: { bn: 'টেলিফিল্ম', en: 'Telefilm' },
  music: { bn: 'গান', en: 'Music' },
  sports: { bn: 'স্পোর্টস', en: 'Sports' },
  reels: { bn: 'রিলস', en: 'Reels' },
};

export function contentTypeLabel(type: string, isBangla: boolean): string {
  const label = TYPE_LABELS[type];
  if (!label) return type;
  return isBangla ? label.bn : label.en;
}

/** Name of a title or episode in the visitor's language. */
export function contentTitle(item: { title: string; title_en?: string | null }, isBangla: boolean): string {
  return (!isBangla && item.title_en) || item.title;
}

/** Description of a title or episode in the visitor's language. */
export function contentDescription(
  item: { description: string | null; description_en?: string | null },
  isBangla: boolean,
): string | null {
  return (!isBangla && item.description_en) || item.description;
}

/** The same title or episode with its name and description in the visitor's language. */
export function localized<T extends {
  title: string;
  title_en?: string | null;
  description: string | null;
  description_en?: string | null;
}>(item: T, isBangla: boolean): T {
  return { ...item, title: contentTitle(item, isBangla), description: contentDescription(item, isBangla) };
}

// Genre and plan text is stored in English only, so known values are translated here.
// Anything added later in the admin panel shows as typed.
const GENRES_BN: Record<string, string> = {
  'action-thriller': 'অ্যাকশন ও থ্রিলার',
  'drama': 'ড্রামা',
  'romance': 'রোমান্স',
  'comedy': 'কমেডি',
  'horror': 'হরর',
  'documentary': 'ডকুমেন্টারি',
  'classic': 'ক্লাসিক',
  'sci-fi': 'সায়েন্স ফিকশন',
};

export function genreName(genre: { name: string; slug: string }, isBangla: boolean): string {
  return (isBangla && GENRES_BN[genre.slug]) || genre.name;
}

const PLAN_TEXT_BN: Record<string, string> = {
  'Basic': 'বেসিক',
  'Premium': 'প্রিমিয়াম',
  'Premium Plus': 'প্রিমিয়াম প্লাস',
  'Enjoy free content with ads': 'বিজ্ঞাপনসহ ফ্রি কন্টেন্ট দেখুন',
  'Watch all content in HD': 'সব কন্টেন্ট এইচডিতে দেখুন',
  'The ultimate viewing experience': 'দেখার সেরা অভিজ্ঞতা',
  'Watch free content': 'ফ্রি কন্টেন্ট দেখুন',
  'Ad-supported': 'বিজ্ঞাপনসহ',
  'SD quality': 'এসডি মান',
  'Watch on 1 device': '১টি ডিভাইসে দেখুন',
  'Unlimited content access': 'সব কন্টেন্ট দেখার সুবিধা',
  'Ad-free experience': 'বিজ্ঞাপন ছাড়া',
  'HD quality': 'এইচডি মান',
  'Watch on 2 devices': '২টি ডিভাইসে দেখুন',
  'Download for offline': 'অফলাইনে দেখতে ডাউনলোড',
  '4K Ultra HD quality': 'ফোর-কে আল্ট্রা এইচডি মান',
  'Watch on 4 devices': '৪টি ডিভাইসে দেখুন',
  'Early access to originals': 'অরিজিনাল সবার আগে দেখুন',
};

// Profiles may store a plan by slug instead of by name
const PLAN_SLUGS: Record<string, string> = { 'basic': 'Basic', 'premium': 'Premium', 'premium-plus': 'Premium Plus' };

export function planText(value: string, isBangla: boolean): string {
  const text = PLAN_SLUGS[value] || value;
  return (isBangla && PLAN_TEXT_BN[text]) || text;
}

export function formatNumber(value: number, isBangla: boolean): string {
  return value.toLocaleString(isBangla ? 'bn-BD' : 'en-US', { useGrouping: false });
}

export function durationLabel(totalMinutes: number, isBangla: boolean): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const parts = isBangla
    ? [hours && `${formatNumber(hours, true)} ঘণ্টা`, minutes && `${formatNumber(minutes, true)} মিনিট`]
    : [hours && `${hours}h`, minutes && `${minutes}m`];
  return parts.filter(Boolean).join(' ');
}
