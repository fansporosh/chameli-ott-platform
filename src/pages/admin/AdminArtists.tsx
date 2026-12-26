import { useCallback, useEffect, useState } from 'react';
import { Edit2, ExternalLink, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { artistPath } from '../../lib/artists';
import type { Artist } from '../../types/database';
import ArtistPortrait from '../../components/ArtistPortrait';
import ImageInput from '../../components/ImageInput';

const LABEL = 'block text-xs font-semibold text-surface-400 mb-1.5';
const INPUT = 'w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm';
const ICON_BUTTON = 'p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 transition-colors';

type ArtistRow = Artist & { content_cast: { content_id: string }[] };
type Form = Record<'name' | 'name_en' | 'slug' | 'image_url' | 'bio' | 'bio_en', string> & { id?: string };

const EMPTY: Form = { name: '', name_en: '', slug: '', image_url: '', bio: '', bio_en: '' };

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const titleCount = (artist: ArtistRow) => new Set(artist.content_cast.map((credit) => credit.content_id)).size;
const bn = (n: number) => n.toLocaleString('bn-BD');

export default function AdminArtists() {
  const [artists, setArtists] = useState<ArtistRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<ArtistRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data, error: err } = await supabase.from('cast_members').select('*, content_cast(content_id)').order('name');
    if (err) setError(`শিল্পীদের তালিকা আনা যায়নি: ${err.message}`);
    else setArtists(data as ArtistRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const open = (artist?: ArtistRow) => {
    setError(null);
    setForm(artist ? {
      id: artist.id,
      name: artist.name,
      name_en: artist.name_en || '',
      slug: artist.slug || '',
      image_url: artist.image_url || '',
      bio: artist.bio || '',
      bio_en: artist.bio_en || '',
    } : { ...EMPTY });
  };

  const set = (key: keyof Form, value: string) => setForm((f) => f && { ...f, [key]: value });

  const handleSave = async () => {
    if (!form) return;
    if (!form.name.trim()) return setError('শিল্পীর নাম দিন।');
    // ImageInput falls back to a preview that only exists in this browser tab
    if (form.image_url.startsWith('blob:')) return setError('ছবিটি আপলোড হয়নি। আবার আপলোড করুন, অথবা ছবির লিংক দিন।');

    const slug = slugify(form.slug) || slugify(form.name_en) || slugify(form.name);
    const payload = {
      name: form.name.trim(),
      name_en: form.name_en.trim() || null,
      image_url: form.image_url.trim() || null,
      bio: form.bio.trim() || null,
      bio_en: form.bio_en.trim() || null,
      // With no Latin letters to use, the database gives a new artist an address
      ...(slug && { slug }),
    };
    setSaving(true);
    setError(null);
    // .single() makes a write that row level security blocked come back as an error
    const { error: err } = form.id
      ? await supabase.from('cast_members').update(payload).eq('id', form.id).select('id').single()
      : await supabase.from('cast_members').insert(payload).select('id').single();
    setSaving(false);
    if (err) {
      setError(err.code === '23505'
        ? `“${slug}” ঠিকানাটি অন্য শিল্পীর পেজে ব্যবহার হচ্ছে। পেজের ঠিকানা বদলে দিন।`
        : `সেভ করা যায়নি: ${err.message}`);
      return;
    }
    setForm(null);
    refresh();
  };

  const handleDelete = async (artist: ArtistRow) => {
    const { error: err } = await supabase.from('cast_members').delete().eq('id', artist.id).select('id').single();
    setError(err ? `মুছে ফেলা যায়নি: ${err.message}` : null);
    setDeleting(null);
    refresh();
  };

  const term = search.trim().toLowerCase();
  const shown = artists.filter((artist) =>
    !term || [artist.name, artist.name_en].some((name) => name?.toLowerCase().includes(term)));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">শিল্পী</h2>
          <p className="text-sm text-surface-400">
            মোট {bn(artists.length)} জন। কে কোন টাইটেলে কাজ করেছেন, তা কন্টেন্ট পেজের “শিল্পী” বাটন থেকে ঠিক করুন।
          </p>
        </div>
        <button onClick={() => open()}
          className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-xl transition-colors text-sm">
          <Plus className="w-4 h-4" />নতুন শিল্পী
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
        <input type="search" aria-label="শিল্পী খুঁজুন" placeholder="নাম দিয়ে খুঁজুন" value={search}
          onChange={(e) => setSearch(e.target.value)} className={`${INPUT} pl-9`} />
      </div>

      {error && !form && (
        <p role="alert" className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</p>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-24 skeleton rounded-2xl" />)}
        </div>
      ) : shown.length === 0 ? (
        <p className="py-12 text-center text-surface-500">{term ? 'এই নামে কোনো শিল্পী নেই' : 'এখনো কোনো শিল্পী যোগ করা হয়নি'}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((artist) => (
            <li key={artist.id} className="flex items-center gap-3 p-3 bg-surface-900 rounded-2xl border border-surface-800">
              <div className="h-[4.5rem] w-14 flex-shrink-0 overflow-hidden rounded-lg">
                <ArtistPortrait name={artist.name} imageUrl={artist.image_url} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{artist.name}</p>
                {artist.name_en && <p className="truncate text-xs text-surface-400">{artist.name_en}</p>}
                <p className="mt-1 text-xs text-surface-400">
                  {titleCount(artist) > 0 ? `${bn(titleCount(artist))}টি টাইটেল` : 'কোনো টাইটেলে নেই'}
                </p>
              </div>
              <div className="flex">
                {artist.slug && (
                  <a href={artistPath(artist)} target="_blank" rel="noreferrer" title="পেজ দেখুন" className={ICON_BUTTON}><ExternalLink className="w-4 h-4" /></a>
                )}
                <button onClick={() => open(artist)} title="সম্পাদনা" className={ICON_BUTTON}><Edit2 className="w-4 h-4" /></button>
                <button onClick={() => setDeleting(artist)} title="মুছুন" className={`${ICON_BUTTON} hover:text-red-400`}><Trash2 className="w-4 h-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div role="dialog" aria-labelledby="artist-form" className="bg-surface-900 rounded-2xl border border-surface-700 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-surface-800">
              <h3 id="artist-form" className="font-semibold text-white">{form.id ? 'শিল্পী সম্পাদনা' : 'নতুন শিল্পী'}</h3>
              <button onClick={() => setForm(null)} aria-label="বন্ধ করুন" className="text-surface-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            {error && (
              <p role="alert" className="mx-6 mt-4 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</p>
            )}
            <div className="grid flex-1 gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
              <div>
                <label htmlFor="artist-name" className={LABEL}>নাম *</label>
                <input id="artist-name" className={INPUT} value={form.name} onChange={(e) => set('name', e.target.value)} />
              </div>
              <div>
                <label htmlFor="artist-name-en" className={LABEL}>ইংরেজি নাম</label>
                <input id="artist-name-en" className={INPUT} value={form.name_en} onChange={(e) => set('name_en', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="artist-slug" className={LABEL}>পেজের ঠিকানা (খালি রাখলে ইংরেজি নাম থেকে হবে)</label>
                <input id="artist-slug" className={INPUT} value={form.slug} placeholder={slugify(form.name_en)} onChange={(e) => set('slug', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="artist-bio" className={LABEL}>পরিচিতি</label>
                <textarea id="artist-bio" rows={3} className={`${INPUT} resize-none`} value={form.bio} onChange={(e) => set('bio', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="artist-bio-en" className={LABEL}>ইংরেজি পরিচিতি</label>
                <textarea id="artist-bio-en" rows={3} className={`${INPUT} resize-none`} value={form.bio_en} onChange={(e) => set('bio_en', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <ImageInput label="ছবি (লম্বা, ৪:৫ মাপে সবচেয়ে ভালো দেখায়)" value={form.image_url} onChange={(url) => set('image_url', url)} />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-surface-800">
              <button onClick={() => setForm(null)}
                className="px-4 py-2 text-sm text-surface-400 hover:text-white rounded-xl hover:bg-surface-800 transition-colors">বাতিল</button>
              <button onClick={handleSave} disabled={saving}
                className="flex items-center gap-2 px-5 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-colors">
                <Save className="w-4 h-4" />{saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div role="alertdialog" aria-labelledby="artist-delete" className="bg-surface-900 rounded-2xl border border-surface-700 p-6 w-full max-w-sm shadow-2xl">
            <h3 id="artist-delete" className="text-center font-semibold text-white mb-2">{deleting.name}-কে মুছবেন?</h3>
            <p className="text-center text-surface-400 text-sm mb-5">
              {titleCount(deleting) > 0
                ? `${bn(titleCount(deleting))}টি টাইটেল থেকে নামটি চলে যাবে। টাইটেলগুলো থাকবে।`
                : 'শিল্পীর পেজটি আর থাকবে না।'}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleting(null)}
                className="flex-1 py-2.5 rounded-xl bg-surface-800 text-white text-sm font-medium hover:bg-surface-700 transition-colors">বাতিল</button>
              <button onClick={() => handleDelete(deleting)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-colors">মুছে ফেলুন</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
