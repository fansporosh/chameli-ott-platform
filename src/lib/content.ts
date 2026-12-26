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
