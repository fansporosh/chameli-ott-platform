import { supabase } from './supabase';
import type { Artist, ArtistJob, Content, Credit, Director } from '../types/database';

export const JOBS: Record<ArtistJob, { bn: string; en: string }> = {
  actor: { bn: 'অভিনয়শিল্পী', en: 'Actor' },
  voice: { bn: 'কণ্ঠ অভিনয়', en: 'Voice actor' },
  host: { bn: 'উপস্থাপক', en: 'Host' },
  narrator: { bn: 'ধারাভাষ্য', en: 'Narrator' },
  singer: { bn: 'কণ্ঠশিল্পী', en: 'Singer' },
  composer: { bn: 'সুরকার', en: 'Composer' },
  director: { bn: 'পরিচালক', en: 'Director' },
  writer: { bn: 'চিত্রনাট্যকার', en: 'Writer' },
  cinematographer: { bn: 'চিত্রগ্রাহক', en: 'Cinematographer' },
  producer: { bn: 'প্রযোজক', en: 'Producer' },
};

export const JOB_KEYS = Object.keys(JOBS) as ArtistJob[];

export function jobLabel(job: ArtistJob | undefined, isBangla: boolean): string {
  return JOBS[job ?? 'actor'][isBangla ? 'bn' : 'en'];
}

export function artistPath(artist: Pick<Artist, 'slug'>): string {
  return `/artist/${artist.slug}`;
}

export function artistName(artist: Pick<Artist, 'name' | 'name_en'>, isBangla: boolean): string {
  return (!isBangla && artist.name_en) || artist.name;
}

export function artistBio(artist: Pick<Artist, 'bio' | 'bio_en'>, isBangla: boolean): string | null {
  return (!isBangla && artist.bio_en) || artist.bio || null;
}

/** What someone did on one title, such as "রহমত আলী চরিত্রে" or "Director, as Nila". */
export function creditText(credits: Credit[], isBangla: boolean): string {
  return credits.map((credit) => {
    const character = (!isBangla && credit.character_name_en) || credit.character_name;
    if (!character) return jobLabel(credit.job, isBangla);
    return isBangla ? `${character} চরিত্রে` : `as ${character}`;
  }).join(', ');
}

export interface CreditedArtist {
  artist: Artist;
  credits: Credit[];
}

/** Everyone who worked on a title, in the order the admin chose. */
export async function fetchContentArtists(contentId: string): Promise<CreditedArtist[]> {
  const [cast, directors] = await Promise.all([
    supabase.from('content_cast').select('*, cast_members(*)').eq('content_id', contentId),
    supabase.from('content_directors').select('directors(*)').eq('content_id', contentId),
  ]);
  if (cast.error) throw new Error(cast.error.message);

  const people = new Map<string, CreditedArtist>();
  const rows = (cast.data as (Credit & { cast_members: Artist })[])
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  for (const { cast_members: artist, ...credit } of rows) {
    const person = people.get(artist.id);
    if (person) person.credits.push(credit);
    else people.set(artist.id, { artist, credits: [credit] });
  }

  // Before migration 013 directors are only in their own table
  const legacy = ((directors.data || []) as unknown as { directors: Director }[]).map((row) => row.directors);
  for (const director of legacy) {
    if ([...people.values()].some(({ artist }) => artist.name === director.name)) continue;
    people.set(director.id, {
      artist: { id: director.id, name: director.name, image_url: director.image_url, role: null },
      credits: [{ content_id: contentId, cast_id: director.id, character_name: null, job: 'director' }],
    });
  }
  return [...people.values()];
}

export interface ArtistWork {
  content: Content;
  credits: Credit[];
}

export interface ArtistProfile {
  artist: Artist;
  /** Newest first */
  works: ArtistWork[];
  /** People from the same titles, those with the most in common first */
  partners: { artist: Artist; shared: number }[];
}

/** An artist with everything they worked on. Null when there is no such artist. */
export async function fetchArtistProfile(slug: string): Promise<ArtistProfile | null> {
  const { data: artist, error } = await supabase.from('cast_members').select('*').eq('slug', slug).maybeSingle();
  if (error) throw new Error(error.message);
  if (!artist) return null;

  const { data: creditRows, error: creditError } = await supabase
    .from('content_cast')
    .select('*, content(*, genres(*))')
    .eq('cast_id', artist.id)
    .order('sort_order');
  if (creditError) throw new Error(creditError.message);

  const byContent = new Map<string, ArtistWork>();
  for (const { content, ...credit } of creditRows as (Credit & { content: Content })[]) {
    const work = byContent.get(content.id);
    if (work) work.credits.push(credit);
    else byContent.set(content.id, { content, credits: [credit] });
  }
  const works = [...byContent.values()].sort((a, b) =>
    (b.content.release_year ?? 0) - (a.content.release_year ?? 0)
    || (b.content.created_at ?? '').localeCompare(a.content.created_at ?? ''));
  if (works.length === 0) return { artist, works, partners: [] };

  const { data: partnerRows } = await supabase
    .from('content_cast')
    .select('content_id, cast_members(*)')
    .in('content_id', works.map((work) => work.content.id))
    .neq('cast_id', artist.id);
  const partners = new Map<string, { artist: Artist; titles: Set<string> }>();
  for (const row of (partnerRows || []) as unknown as { content_id: string; cast_members: Artist }[]) {
    const partner = partners.get(row.cast_members.id) ?? { artist: row.cast_members, titles: new Set<string>() };
    partner.titles.add(row.content_id);
    partners.set(row.cast_members.id, partner);
  }

  return {
    artist,
    works,
    partners: [...partners.values()]
      .map((partner) => ({ artist: partner.artist, shared: partner.titles.size }))
      .sort((a, b) => b.shared - a.shared || a.artist.name.localeCompare(b.artist.name, 'bn'))
      .slice(0, 12),
  };
}

/** Artists with at least one title whose Bangla or English name matches. */
export async function searchArtists(query: string): Promise<Artist[]> {
  // Commas, brackets and quotes have a meaning of their own in the filter
  const term = query.replace(/[,()"\\%*]/g, ' ').trim();
  if (!term) return [];
  const { data, error } = await supabase
    .from('cast_members')
    .select('*, content_cast!inner(content_id)')
    .or(`name.ilike.%${term}%,name_en.ilike.%${term}%`)
    .order('name')
    .limit(6);
  // name_en is missing until migration 013 has run, and there are no artist pages before that
  return error ? [] : data;
}
