import type { Content, Genre } from '../types/database';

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

// Genres are stored with English names only
const GENRE_NAMES_BN: Record<string, string> = {
  'action-thriller': 'অ্যাকশন ও থ্রিলার',
  drama: 'ড্রামা',
  romance: 'রোমান্স',
  comedy: 'কমেডি',
  horror: 'হরর',
  documentary: 'ডকুমেন্টারি',
  classic: 'ক্লাসিক',
  'sci-fi': 'সায়েন্স ফিকশন',
};

export function genreName(genre: Pick<Genre, 'name' | 'slug'>, isBangla: boolean): string {
  return (isBangla && GENRE_NAMES_BN[genre.slug]) || genre.name;
}
