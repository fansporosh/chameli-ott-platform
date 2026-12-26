import { useState, useEffect } from 'react';
import {
  Plus, Edit2, Trash2, Search, X, Save, Star, TrendingUp, Zap,
  ChevronLeft, ChevronRight, Drama, ListVideo
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Content, ContentCategory, Genre } from '../../types/database';
import ImageInput from '../../components/ImageInput';
import CreditsManager from './CreditsManager';
import EpisodeManager from './EpisodeManager';
import { ErrorNote } from './AdminModal';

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
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">কন্টেন্ট ম্যানেজমেন্ট</h2>
          <p className="text-surface-400 text-sm">মোট {total} টি কন্টেন্ট</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-xl transition-colors text-sm">
          <Plus className="w-4 h-4" />
          নতুন কন্টেন্ট
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
          <input type="text" placeholder="শিরোনাম দিয়ে খুঁজুন..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm" />
        </div>
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          className="px-3 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-brand-500">
          <option value="">সব ধরন</option>
          {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select value={premiumFilter} onChange={(e) => { setPremiumFilter(e.target.value); setPage(1); }}
          className="px-3 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white text-sm focus:outline-none focus:border-brand-500">
          <option value="">সব কন্টেন্ট</option>
          <option value="premium">প্রিমিয়াম</option>
          <option value="free">ফ্রি</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-surface-900 rounded-2xl border border-surface-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-800">
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3">কন্টেন্ট</th>
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden sm:table-cell">ধরন</th>
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden md:table-cell">জেনরে</th>
                <th className="text-center text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden lg:table-cell">ফ্ল্যাগ</th>
                <th className="text-right text-xs font-semibold text-surface-400 uppercase px-4 py-3">একশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-800">
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i}><td colSpan={5} className="px-4 py-3">
                    <div className="h-10 skeleton rounded-xl" />
                  </td></tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-surface-500">কোনো কন্টেন্ট পাওয়া যায়নি</td></tr>
              ) : filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-9 rounded-lg overflow-hidden bg-surface-800 flex-shrink-0">
                        {item.thumbnail_url
                          ? <img src={item.thumbnail_url} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full bg-surface-700" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate max-w-[180px]">{item.title}</p>
                        <p className="text-xs text-surface-500">{item.release_year || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className="text-xs px-2 py-0.5 bg-surface-800 rounded-lg text-surface-300 font-medium">
                      {TYPE_LABELS[item.content_type] || item.content_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="text-xs text-surface-400">{(item as any).genres?.name || '—'}</span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <div className="flex items-center justify-center gap-1.5">
                      <button onClick={() => toggleField(item.id, 'is_premium', item.is_premium)}
                        title="প্রিমিয়াম"
                        className={`p-1 rounded-lg transition-colors ${item.is_premium ? 'bg-yellow-500/20 text-yellow-400' : 'bg-surface-800 text-surface-600 hover:text-yellow-400'}`}>
                        <Star className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => toggleField(item.id, 'is_trending', item.is_trending)}
                        title="ট্রেন্ডিং"
                        className={`p-1 rounded-lg transition-colors ${item.is_trending ? 'bg-orange-500/20 text-orange-400' : 'bg-surface-800 text-surface-600 hover:text-orange-400'}`}>
                        <TrendingUp className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => toggleField(item.id, 'is_featured', item.is_featured)}
                        title="ফিচার্ড"
                        className={`p-1 rounded-lg transition-colors ${item.is_featured ? 'bg-blue-500/20 text-blue-400' : 'bg-surface-800 text-surface-600 hover:text-blue-400'}`}>
                        <Zap className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setCreditsFor(item)} title="শিল্পী ও কলাকুশলী"
                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-brand-400 hover:text-white hover:bg-surface-700 transition-colors">
                        <Drama className="w-4 h-4" />
                        শিল্পী
                      </button>
                      {item.content_type === 'series' && (
                        <button onClick={() => setEpisodesFor(item)} title="পর্বসমূহ"
                          className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-brand-400 hover:text-white hover:bg-surface-700 transition-colors">
                          <ListVideo className="w-4 h-4" />
                          পর্ব
                        </button>
                      )}
                      <button onClick={() => openEdit(item)}
                        className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteConfirm(item.id)}
                        className="p-1.5 rounded-lg text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-surface-800">
            <span className="text-xs text-surface-500">পৃষ্ঠা {page} / {totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 disabled:opacity-30 transition-colors">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 disabled:opacity-30 transition-colors">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-surface-900 rounded-2xl border border-surface-700 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-surface-800">
              <h3 className="font-semibold text-white">{editItem.id ? 'কন্টেন্ট সম্পাদনা' : 'নতুন কন্টেন্ট যোগ'}</h3>
              <button onClick={closeModal} className="text-surface-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 px-6 py-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">শিরোনাম *</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.title || ''}
                    onChange={(e) => set('title', e.target.value)}
                    placeholder="কন্টেন্টের শিরোনাম" />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ইংরেজি শিরোনাম</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.title_en || ''}
                    onChange={(e) => set('title_en', e.target.value)}
                    placeholder="English title" />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">স্লাগ</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.slug || ''}
                    onChange={(e) => set('slug', e.target.value)}
                    placeholder="auto-generated-from-title" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ধরন</label>
                  <select className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.content_type || 'movie'}
                    onChange={(e) => set('content_type', e.target.value as any)}>
                    {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">জেনরে</label>
                  <select className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.genre_id || ''}
                    onChange={(e) => set('genre_id', e.target.value || null)}>
                    <option value="">— বেছে নিন —</option>
                    {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>

                {categories.length > 0 && (
                  <fieldset className="col-span-2" disabled={!pickedCategories}>
                    <legend className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ক্যাটাগরি</legend>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((category) => {
                        const picked = !!pickedCategories?.includes(category.id);
                        return (
                          <button key={category.id} type="button" aria-pressed={picked}
                            onClick={() => setPickedCategories((ids) => picked ? ids!.filter((id) => id !== category.id) : [...ids!, category.id])}
                            className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${picked ? 'border-brand-500 bg-brand-500/15 text-brand-400' : 'border-surface-700 bg-surface-800 text-surface-300 hover:text-white'}`}>
                            {category.name_bn}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-xs text-surface-500">মুভি, নাটক, সিরিজের মতো ক্যাটাগরিতে ধরন অনুযায়ী এমনিতেই যোগ হয়। বাকিগুলো এখানে বেছে দিন।</p>
                  </fieldset>
                )}

                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">মুক্তির বছর</label>
                  <input type="number" min={1900} max={2099}
                    className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.release_year || ''}
                    onChange={(e) => set('release_year', e.target.value ? +e.target.value : null)} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">সময়কাল (মিনিট)</label>
                  <input type="number" min={1}
                    className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.duration_minutes || ''}
                    onChange={(e) => set('duration_minutes', e.target.value ? +e.target.value : null)} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">IMDB রেটিং</label>
                  <input type="number" min={0} max={10} step={0.1}
                    className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.imdb_rating || ''}
                    onChange={(e) => set('imdb_rating', e.target.value ? +e.target.value : null)} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">রেটিং</label>
                  <select className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.rating || ''}
                    onChange={(e) => set('rating', e.target.value)}>
                    <option value="">— বেছে নিন —</option>
                    {RATINGS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">বিবরণ</label>
                  <textarea rows={3}
                    className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm resize-none"
                    value={editItem.description || ''}
                    onChange={(e) => set('description', e.target.value)}
                    placeholder="কন্টেন্টের বিবরণ লিখুন..." />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ইংরেজি বিবরণ</label>
                  <textarea rows={3}
                    className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm resize-none"
                    value={editItem.description_en || ''}
                    onChange={(e) => set('description_en', e.target.value)}
                    placeholder="English description" />
                </div>

                <div className="col-span-2">
                  <ImageInput label="থাম্বনেইল" value={editItem.thumbnail_url || ''} onChange={(url) => set('thumbnail_url', url)} />
                </div>

                <div className="col-span-2">
                  <ImageInput label="পোস্টার" value={editItem.poster_url || ''} onChange={(url) => set('poster_url', url)} />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ভিডিও URL</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.video_url || ''}
                    onChange={(e) => set('video_url', e.target.value)}
                    placeholder="https://..." />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ট্রেইলার URL</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.trailer_url || ''}
                    onChange={(e) => set('trailer_url', e.target.value)}
                    placeholder="https://..." />
                </div>

                <div className="col-span-2 flex gap-6">
                  {[
                    { key: 'is_premium', label: 'প্রিমিয়াম' },
                    { key: 'is_featured', label: 'ফিচার্ড' },
                    { key: 'is_trending', label: 'ট্রেন্ডিং' },
                  ].map((f) => (
                    <label key={f.key} className="flex items-center gap-2.5 cursor-pointer">
                      <div
                        onClick={() => set(f.key as any, !(editItem as any)[f.key])}
                        className={`w-10 h-5.5 rounded-full transition-colors relative cursor-pointer ${(editItem as any)[f.key] ? 'bg-brand-500' : 'bg-surface-700'}`}
                        style={{ height: '1.375rem' }}>
                        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${(editItem as any)[f.key] ? 'left-[calc(100%-1.125rem)]' : 'left-0.5'}`} />
                      </div>
                      <span className="text-sm text-surface-300">{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {saveError && <div className="px-6 pb-4"><ErrorNote>{saveError}</ErrorNote></div>}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-surface-800">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm text-surface-400 hover:text-white rounded-xl hover:bg-surface-800 transition-colors">
                বাতিল
              </button>
              <button onClick={handleSave} disabled={saving || !editItem.title}
                className="flex items-center gap-2 px-5 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-colors">
                <Save className="w-4 h-4" />
                {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {creditsFor && <CreditsManager content={creditsFor} onClose={() => setCreditsFor(null)} />}
      {episodesFor && <EpisodeManager series={episodesFor} onClose={() => setEpisodesFor(null)} />}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-surface-900 rounded-2xl border border-surface-700 p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-center font-semibold text-white mb-2">কন্টেন্ট ডিলিট করবেন?</h3>
            <p className="text-center text-surface-400 text-sm mb-5">এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl bg-surface-800 text-white text-sm font-medium hover:bg-surface-700 transition-colors">
                বাতিল
              </button>
              <button onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-colors">
                ডিলিট করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
