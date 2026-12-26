import { useCallback, useEffect, useState } from 'react';
import { Edit2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { artistPath } from '../../lib/artists';
import type { Artist } from '../../types/database';
import ArtistPortrait from '../../components/ArtistPortrait';
import ImageInput from '../../components/ImageInput';
import AdminModal, { BTN_MAIN, BTN_PLAIN, ErrorNote, INPUT, LABEL, PANEL } from './AdminModal';
import { ConfirmDialog, IconButton, PageHead, SearchBox } from './AdminUI';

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
    <div className="space-y-6">
      <PageHead title="শিল্পী"
        text={`মোট ${bn(artists.length)} জন। কে কোন টাইটেলে কাজ করেছেন, তা কন্টেন্ট পেজের “শিল্পী” বাটন থেকে ঠিক করুন।`}>
        <button type="button" onClick={() => open()} className={BTN_MAIN}><Plus className="h-4 w-4" />নতুন শিল্পী</button>
      </PageHead>

      <SearchBox label="নাম দিয়ে খুঁজুন" className="max-w-md" value={search} onChange={(e) => setSearch(e.target.value)} />

      {!form && <ErrorNote>{error}</ErrorNote>}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...Array(6)].map((_, i) => <div key={i} className="h-24 skeleton" />)}
        </div>
      ) : shown.length === 0 ? (
        <p className="py-14 text-center text-surface-400">{term ? 'এই নামে কোনো শিল্পী নেই' : 'এখনো কোনো শিল্পী যোগ করা হয়নি'}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((artist) => (
            <li key={artist.id} className={`${PANEL} flex items-center gap-4 p-3 pr-1.5`}>
              <div className="h-20 w-16 flex-shrink-0 overflow-hidden rounded-lg">
                <ArtistPortrait name={artist.name} imageUrl={artist.image_url} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-surface-50">{artist.name}</p>
                {artist.name_en && <p className="truncate text-sm text-surface-400">{artist.name_en}</p>}
                <p className="text-sm text-surface-300">
                  {titleCount(artist) > 0 ? `${bn(titleCount(artist))}টি টাইটেল` : 'কোনো টাইটেলে নেই'}
                </p>
              </div>
              <div className="flex flex-shrink-0 flex-wrap justify-end self-start">
                {artist.slug && (
                  <a href={artistPath(artist)} target="_blank" rel="noreferrer" title="পেজ দেখুন" aria-label={`${artist.name}, পেজ দেখুন`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-logo transition-colors hover:bg-surface-700"><ExternalLink className="h-4 w-4" /></a>
                )}
                <IconButton label={`${artist.name} সম্পাদনা`} icon={Edit2} onClick={() => open(artist)} />
                <IconButton label={`${artist.name} মুছুন`} icon={Trash2} danger onClick={() => setDeleting(artist)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {form && (
        <AdminModal wide title={form.id ? 'শিল্পী সম্পাদনা' : 'নতুন শিল্পী'} subtitle={form.id && form.name} onClose={() => setForm(null)} footer={<>
          <button type="button" onClick={() => setForm(null)} className={BTN_PLAIN}>বাতিল</button>
          <button type="button" onClick={handleSave} disabled={saving} className={BTN_MAIN}>{saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}</button>
        </>}>
            <div className="grid gap-4 sm:grid-cols-2">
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
            <div className="mt-4 empty:hidden"><ErrorNote>{error}</ErrorNote></div>
        </AdminModal>
      )}

      {deleting && (
        <ConfirmDialog title={`${deleting.name}-কে মুছবেন?`} action="মুছে ফেলুন"
          text={titleCount(deleting) > 0
            ? `${bn(titleCount(deleting))}টি টাইটেল থেকে নামটি চলে যাবে। টাইটেলগুলো থাকবে।`
            : 'শিল্পীর পেজটি আর থাকবে না।'}
          onCancel={() => setDeleting(null)} onConfirm={() => handleDelete(deleting)} />
      )}
    </div>
  );
}
