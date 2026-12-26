import { useState, useEffect, type ReactNode } from 'react';
import { Crown, Drama, Edit2, ListVideo, Plus, Star, Trash2, TrendingUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Content, ContentCategory, Genre } from '../../types/database';
import ImageInput from '../../components/ImageInput';
import CreditsManager from './CreditsManager';
import EpisodeManager from './EpisodeManager';
import { bnNumber } from '../../lib/adminUsers';
import { formatNumber, genreName } from '../../lib/content';
import AdminModal, { BTN_MAIN, BTN_PLAIN, ErrorNote, INPUT, LABEL, PANEL } from './AdminModal';
import { ConfirmDialog, Field, IconButton, PageHead, Pager, SearchBox, Toggle } from './AdminUI';

const TYPES = [
  { value: 'movie', label: 'মুভি' },
  { value: 'series', label: 'সিরিজ' },
  { value: 'short', label: 'শর্ট ফিল্ম' },
  { value: 'documentary', label: 'ডকুমেন্টারি' },
  { value: 'natok', label: 'নাটক' },
  { value: 'telefilm', label: 'টেলিফিল্ম' },
  { value: 'music', label: 'গান' },
  { value: 'sports', label: 'স্পোর্টস' },
  { value: 'reels', label: 'রিলস' },
];

const TYPE_LABELS: Record<string, string> = Object.fromEntries(TYPES.map((t) => [t.value, t.label]));
const RATINGS = ['G', 'PG', 'PG-13', 'R', 'NC-17', '18+'];
const PER_PAGE = 15;

const FLAGS = [
  { key: 'is_premium', label: 'প্রিমিয়াম', icon: Crown },
  { key: 'is_trending', label: 'ট্রেন্ডিং', icon: TrendingUp },
  { key: 'is_featured', label: 'ফিচার্ড', icon: Star },
] as const;

const ROW_BUTTON = 'inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-surface-100 transition-colors hover:bg-surface-700';

const EMPTY: Partial<Content> = {
  title: '', slug: '', description: '', content_type: 'movie',
  thumbnail_url: '', poster_url: '', video_url: '', trailer_url: '',
  duration_minutes: null, release_year: new Date().getFullYear(),
  rating: '', imdb_rating: null, is_premium: false, is_featured: false, is_trending: false,
  genre_id: '',
};

function slugify(s: string) {
  return s.toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export default function AdminContent() {
  const [items, setItems] = useState<Content[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [premiumFilter, setPremiumFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Partial<Content>>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [categories, setCategories] = useState<ContentCategory[]>([]);
  // Categories ticked in the form; null until the ones already saved are known
  const [pickedCategories, setPickedCategories] = useState<string[] | null>(null);
  const [creditsFor, setCreditsFor] = useState<Content | null>(null);
  const [episodesFor, setEpisodesFor] = useState<Content | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('genres').select('*').order('name').then(({ data }) => setGenres((data as Genre[]) || []));
    supabase.from('content_categories').select('*').order('sort_order').then(({ data }) => setCategories((data as ContentCategory[]) || []));
  }, []);

  useEffect(() => {
    fetchItems();
  }, [page, typeFilter, premiumFilter]);

  const editId = editItem.id;
  useEffect(() => {
    setPickedCategories(null);
    if (!showModal) return;
    if (!editId) { setPickedCategories([]); return; }
    let cancelled = false;
    supabase.from('content_category_mapping').select('category_id').eq('content_id', editId).then(({ data }) => {
      if (!cancelled && data) setPickedCategories(data.map((row) => row.category_id));
    });
    return () => { cancelled = true; };
  }, [showModal, editId]);

  /** Makes the saved category links match the form. Resolves with an error message, or null. */
  const saveCategories = async (contentId: string): Promise<string | null> => {
    if (!pickedCategories) return null;
    const { data, error } = await supabase.from('content_category_mapping').select('category_id').eq('content_id', contentId);
    if (error) return error.message;
    const saved = data.map((row) => row.category_id as string);
    const added = pickedCategories.filter((id) => !saved.includes(id));
    const removed = saved.filter((id) => !pickedCategories.includes(id));
    if (added.length > 0) {
      const { error } = await supabase.from('content_category_mapping').insert(added.map((id) => ({ content_id: contentId, category_id: id })));
      if (error) return error.message;
    }
    if (removed.length > 0) {
      const { error } = await supabase.from('content_category_mapping').delete().eq('content_id', contentId).in('category_id', removed);
      if (error) return error.message;
    }
    return null;
  };

  const fetchItems = async () => {
    setLoading(true);
    let q = supabase.from('content').select('*, genres(*)', { count: 'exact' });
    if (typeFilter) q = q.eq('content_type', typeFilter);
    if (premiumFilter === 'premium') q = q.eq('is_premium', true);
    if (premiumFilter === 'free') q = q.eq('is_premium', false);
    const from = (page - 1) * PER_PAGE;
    const { data, count } = await q.order('created_at', { ascending: false }).range(from, from + PER_PAGE - 1);
    setItems((data as Content[]) || []);
    setTotal(count || 0);
    setLoading(false);
  };

  const filtered = items.filter((item) =>
    !search || [item.title, item.title_en].some((title) => title?.toLowerCase().includes(search.toLowerCase()))
  );

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  const openAdd = () => { setEditItem({ ...EMPTY }); setShowModal(true); };
  const openEdit = async (item: Content) => {
    let videoUrl = item.video_url;
    if (item.is_premium && !videoUrl) {
      // Premium URLs are stored apart from the public content row.
      const { data } = await supabase.from('premium_sources').select('video_url').eq('content_id', item.id).maybeSingle();
      videoUrl = data?.video_url ?? null;
    }
    setEditItem({ ...item, video_url: videoUrl });
    setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditItem(EMPTY); setSaveError(null); };

  const set = (key: keyof Content, val: any) => setEditItem((s) => ({ ...s, [key]: val }));

  const handleSave = async () => {
    if (!editItem.title) return;
    setSaving(true);
    setSaveError(null);
    const { genres: _g, ...rest } = editItem as any;
    const payload = {
      ...rest,
      slug: rest.slug || slugify(rest.title || ''),
      duration_minutes: rest.duration_minutes ? +rest.duration_minutes : null,
      release_year: rest.release_year ? +rest.release_year : null,
      imdb_rating: rest.imdb_rating ? +rest.imdb_rating : null,
      genre_id: rest.genre_id || null,
    };
    const { data: saved, error: err } = rest.id
      ? await supabase.from('content').update(payload).eq('id', rest.id).select('id')
      : await supabase.from('content').insert(payload).select('id');
    // Row level security hides rows instead of failing, so no row means no permission
    const contentId = saved?.[0]?.id as string | undefined;
    if (err || !contentId) {
      setSaving(false);
      setSaveError(err?.code === '23505' ? 'এই স্লাগে আরেকটি কন্টেন্ট আছে। স্লাগ বদলে দিন।'
        : `সেভ করা যায়নি: ${err?.message ?? 'অনুমতি নেই, আবার লগইন করুন'}`);
      return;
    }
    const categoryError = await saveCategories(contentId);
    setSaving(false);
    if (categoryError) {
      // The title is saved, so saving again must update it instead of adding a second one
      setEditItem((item) => ({ ...item, id: contentId }));
      setSaveError(`কন্টেন্ট সেভ হয়েছে, কিন্তু ক্যাটাগরি সেভ হয়নি: ${categoryError}`);
      fetchItems();
      return;
    }
    closeModal();
    fetchItems();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('content').delete().eq('id', id);
    setDeleteConfirm(null);
    fetchItems();
  };

  const toggleField = async (id: string, field: 'is_premium' | 'is_featured' | 'is_trending', current: boolean) => {
    await supabase.from('content').update({ [field]: !current }).eq('id', id);
    setItems((prev) => prev.map((c) => c.id === id ? { ...c, [field]: !current } : c));
  };

  return (
    <div className="space-y-6">
      <PageHead title="কন্টেন্ট" text={`মোট ${bnNumber(total)}টি কন্টেন্ট`}>
        <button type="button" onClick={openAdd} className={BTN_MAIN}><Plus className="h-4 w-4" />নতুন কন্টেন্ট</button>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 md:flex">
        <SearchBox label="শিরোনাম দিয়ে খুঁজুন" className="col-span-2 md:flex-1" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="ধরন" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className={`${INPUT} md:w-44`}>
          <option value="">সব ধরন</option>
          {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select aria-label="প্রিমিয়াম বা ফ্রি" value={premiumFilter} onChange={(e) => { setPremiumFilter(e.target.value); setPage(1); }} className={`${INPUT} md:w-44`}>
          <option value="">সব কন্টেন্ট</option>
          <option value="premium">প্রিমিয়াম</option>
          <option value="free">ফ্রি</option>
        </select>
      </div>

      <div className={PANEL}>
        <ul className="divide-y divide-surface-800">
          {loading ? (
            [...Array(8)].map((_, i) => <li key={i} className="px-4 py-3 sm:px-5"><div className="h-14 skeleton" /></li>)
          ) : filtered.length === 0 ? (
            <li className="py-14 text-center text-surface-400">কোনো কন্টেন্ট পাওয়া যায়নি</li>
          ) : filtered.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 flex-[1_1_100%] items-center xl:flex-[1_1_16rem] gap-4">
                <div className="aspect-video w-24 flex-shrink-0 overflow-hidden rounded-lg bg-surface-800">
                  {item.thumbnail_url && <img src={item.thumbnail_url} alt="" loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-surface-50">{item.title}</p>
                  <p className="flex flex-wrap gap-x-3 text-sm text-surface-400">
                    <span>{TYPE_LABELS[item.content_type] || item.content_type}</span>
                    {item.genres?.name && <span>{genreName(item.genres, true)}</span>}
                    {item.release_year && <span>{formatNumber(item.release_year, true)}</span>}
                  </p>
                </div>
              </div>

              <div className="flex gap-1.5">
                {FLAGS.map(({ key, label, icon: Icon }) => (
                  <button key={key} type="button" aria-pressed={item[key]} onClick={() => toggleField(item.id, key, item[key])}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors ${item[key] ? 'bg-logo/15 text-logo' : 'text-surface-400 hover:bg-surface-800 hover:text-surface-50'}`}>
                    <Icon className={`h-4 w-4 ${item[key] ? 'fill-current' : ''}`} />{label}
                  </button>
                ))}
              </div>

              <div className="ml-auto flex items-center">
                {item.content_type === 'series' && (
                  <button type="button" onClick={() => setEpisodesFor(item)} title="পর্বসমূহ" className={ROW_BUTTON}>
                    <ListVideo className="h-4 w-4 text-logo" />পর্ব
                  </button>
                )}
                <button type="button" onClick={() => setCreditsFor(item)} title="শিল্পী ও কলাকুশলী" className={ROW_BUTTON}>
                  <Drama className="h-4 w-4 text-logo" />শিল্পী
                </button>
                <IconButton label={`${item.title} সম্পাদনা`} icon={Edit2} onClick={() => openEdit(item)} />
                <IconButton label={`${item.title} ডিলিট`} icon={Trash2} danger onClick={() => setDeleteConfirm(item.id)} />
              </div>
            </li>
          ))}
        </ul>
        <Pager page={page} pages={totalPages} total={`মোট ${bnNumber(total)}টি`} onChange={setPage} />
      </div>

      {showModal && (
        <AdminModal wide title={editItem.id ? 'কন্টেন্ট সম্পাদনা' : 'নতুন কন্টেন্ট'} subtitle={editItem.id && editItem.title} onClose={closeModal}
        footer={<>
          <button type="button" onClick={closeModal} className={BTN_PLAIN}>বাতিল</button>
          <button type="button" onClick={handleSave} disabled={saving || !editItem.title} className={BTN_MAIN}>
            {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
          </button>
        </>}>
          <div className="space-y-8">
            <FormSection title="নাম ও বিবরণ">
              <Field label="শিরোনাম *">
                <input className={INPUT} value={editItem.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="কন্টেন্টের শিরোনাম" />
              </Field>
              <Field label="ইংরেজি শিরোনাম">
                <input className={INPUT} value={editItem.title_en || ''} onChange={(e) => set('title_en', e.target.value)} placeholder="English title" />
              </Field>
              <Field label="বিবরণ">
                <textarea rows={4} className={`${INPUT} resize-none`} value={editItem.description || ''} onChange={(e) => set('description', e.target.value)} placeholder="কন্টেন্টের বিবরণ লিখুন" />
              </Field>
              <Field label="ইংরেজি বিবরণ">
                <textarea rows={4} className={`${INPUT} resize-none`} value={editItem.description_en || ''} onChange={(e) => set('description_en', e.target.value)} placeholder="English description" />
              </Field>
              <Field label="লিংকের নাম (স্লাগ)" hint="খালি রাখলে শিরোনাম থেকে তৈরি হবে" className="sm:col-span-2">
                <input className={INPUT} value={editItem.slug || ''} onChange={(e) => set('slug', e.target.value)} />
              </Field>
            </FormSection>

            <FormSection title="ধরন ও তথ্য">
              <Field label="ধরন">
                <select className={INPUT} value={editItem.content_type || 'movie'} onChange={(e) => set('content_type', e.target.value as any)}>
                  {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="জেনরে">
                <select className={INPUT} value={editItem.genre_id || ''} onChange={(e) => set('genre_id', e.target.value || null)}>
                  <option value="">বেছে নিন</option>
                  {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </Field>
              <Field label="মুক্তির বছর">
                <input type="number" min={1900} max={2099} className={INPUT} value={editItem.release_year || ''}
                  onChange={(e) => set('release_year', e.target.value ? +e.target.value : null)} />
              </Field>
              <Field label="সময়কাল (মিনিট)">
                <input type="number" min={1} className={INPUT} value={editItem.duration_minutes || ''}
                  onChange={(e) => set('duration_minutes', e.target.value ? +e.target.value : null)} />
              </Field>
              <Field label="IMDB রেটিং">
                <input type="number" min={0} max={10} step={0.1} className={INPUT} value={editItem.imdb_rating || ''}
                  onChange={(e) => set('imdb_rating', e.target.value ? +e.target.value : null)} />
              </Field>
              <Field label="বয়সের রেটিং">
                <select className={INPUT} value={editItem.rating || ''} onChange={(e) => set('rating', e.target.value)}>
                  <option value="">বেছে নিন</option>
                  {RATINGS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </Field>
              {categories.length > 0 && (
                <fieldset className="sm:col-span-2" disabled={!pickedCategories}>
                  <legend className={LABEL}>ক্যাটাগরি</legend>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((category) => {
                      const picked = !!pickedCategories?.includes(category.id);
                      return (
                        <button key={category.id} type="button" aria-pressed={picked}
                          onClick={() => setPickedCategories((ids) => picked ? ids!.filter((id) => id !== category.id) : [...ids!, category.id])}
                          className={`chip !px-3 !py-1.5 ${picked ? 'chip-active' : ''}`}>
                          {category.name_bn}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-sm text-surface-400">মুভি, নাটক, সিরিজের মতো ক্যাটাগরিতে ধরন অনুযায়ী এমনিতেই যোগ হয়। বাকিগুলো এখানে বেছে দিন।</p>
                </fieldset>
              )}
            </FormSection>

            <FormSection title="ছবি ও ভিডিও">
              <ImageInput label="থাম্বনেইল" value={editItem.thumbnail_url || ''} onChange={(url) => set('thumbnail_url', url)} />
              <ImageInput label="পোস্টার" value={editItem.poster_url || ''} onChange={(url) => set('poster_url', url)} />
              <Field label="ভিডিও URL">
                <input className={INPUT} value={editItem.video_url || ''} onChange={(e) => set('video_url', e.target.value)} placeholder="https://..." />
              </Field>
              <Field label="ট্রেইলার URL">
                <input className={INPUT} value={editItem.trailer_url || ''} onChange={(e) => set('trailer_url', e.target.value)} placeholder="https://..." />
              </Field>
            </FormSection>

            <div className="flex flex-wrap gap-x-8 gap-y-4">
              {FLAGS.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-3">
                  <Toggle label={label} value={!!editItem[key]} onChange={(value) => set(key, value)} />
                  <span className="text-sm font-medium text-surface-100">{label}</span>
                </div>
              ))}
            </div>

            <ErrorNote>{saveError}</ErrorNote>
          </div>
        </AdminModal>
      )}

      {creditsFor && <CreditsManager content={creditsFor} onClose={() => setCreditsFor(null)} />}
      {episodesFor && <EpisodeManager series={episodesFor} onClose={() => setEpisodesFor(null)} />}

      {deleteConfirm && (
        <ConfirmDialog title="কন্টেন্ট ডিলিট করবেন?" text="এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।" action="ডিলিট করুন"
          onCancel={() => setDeleteConfirm(null)} onConfirm={() => handleDelete(deleteConfirm)} />
      )}
    </div>
  );
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h4 className="mb-3 text-lg font-semibold text-surface-50">{title}</h4>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}
