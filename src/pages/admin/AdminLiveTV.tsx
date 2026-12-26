import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, X, Save, Radio } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { TVChannel, TVChannelCategory } from '../../types/database';
import ImageInput from '../../components/ImageInput';

const EMPTY: Partial<TVChannel> = {
  name: '', name_bn: '', slug: '', logo_url: '', stream_url: '',
  category_id: '', is_premium: false, is_featured: false,
  sort_order: 0, country: 'Bangladesh', language: 'Bengali',
};

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export default function AdminLiveTV() {
  const [channels, setChannels] = useState<TVChannel[]>([]);
  const [categories, setCategories] = useState<TVChannelCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Partial<TVChannel>>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('tv_channel_categories').select('*').order('sort_order').then(({ data }) => {
      if (data) setCategories(data as TVChannelCategory[]);
    });
    fetchChannels();
  }, []);

  const fetchChannels = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('tv_channels')
      .select('*, category:tv_channel_categories(*)')
      .order('sort_order')
      .limit(100);
    setChannels((data as TVChannel[]) || []);
    setLoading(false);
  };

  const filtered = channels.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.name_bn.includes(search)
  );

  const openEdit = (item: TVChannel) => { setEditItem({ ...item }); setSaveError(null); setShowModal(true); };
  const openAdd = () => { setEditItem({ ...EMPTY }); setSaveError(null); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditItem(EMPTY); };

  const set = (key: keyof TVChannel, val: any) => setEditItem((s) => ({ ...s, [key]: val }));

  const handleSave = async () => {
    if (!editItem.name) return;
    setSaving(true);
    const { category: _cat, ...rest } = editItem as any;
    const payload = {
      ...rest,
      slug: rest.slug || slugify(rest.name || ''),
      stream_url: rest.stream_url?.trim() || null,
      category_id: rest.category_id || null,
    };
    const { error } = rest.id
      ? await supabase.from('tv_channels').update(payload).eq('id', rest.id)
      : await supabase.from('tv_channels').insert(payload);
    setSaving(false);
    if (error) {
      setSaveError(`সেভ করা যায়নি: ${error.message}`);
      return;
    }
    closeModal();
    fetchChannels();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('tv_channels').delete().eq('id', id);
    setDeleteConfirm(null);
    fetchChannels();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-xl font-bold text-white">লাইভ টিভি চ্যানেল</h2>
          <p className="text-surface-400 text-sm">{channels.length} টি চ্যানেল</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-xl transition-colors text-sm">
          <Plus className="w-4 h-4" />
          নতুন চ্যানেল
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
        <input type="text" placeholder="চ্যানেল খুঁজুন..." value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm" />
      </div>

      <div className="bg-surface-900 rounded-2xl border border-surface-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-800">
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3">চ্যানেল</th>
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden sm:table-cell">ক্যাটাগরি</th>
                <th className="text-left text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden md:table-cell">স্ট্রিম URL</th>
                <th className="text-center text-xs font-semibold text-surface-400 uppercase px-4 py-3 hidden lg:table-cell">প্রিমিয়াম</th>
                <th className="text-right text-xs font-semibold text-surface-400 uppercase px-4 py-3">একশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-800">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i}><td colSpan={5} className="px-4 py-3">
                    <div className="h-10 skeleton rounded-xl" />
                  </td></tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-surface-500">কোনো চ্যানেল পাওয়া যায়নি</td></tr>
              ) : filtered.map((ch) => (
                <tr key={ch.id} className="hover:bg-surface-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-surface-800 flex-shrink-0 flex items-center justify-center">
                        {ch.logo_url
                          ? <img src={ch.logo_url} alt={ch.name} className="w-full h-full object-cover" />
                          : <Radio className="w-5 h-5 text-surface-600" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{ch.name}</p>
                        <p className="text-xs text-surface-500">{ch.name_bn}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className="text-xs text-surface-400">{(ch as any).category?.name || '—'}</span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="text-xs text-surface-500 truncate max-w-[200px] block">{ch.stream_url || '—'}</span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-center">
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${ch.is_premium ? 'bg-yellow-500/20 text-yellow-400' : 'bg-surface-800 text-surface-500'}`}>
                      {ch.is_premium ? 'হ্যাঁ' : 'না'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(ch)}
                        className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteConfirm(ch.id)}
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
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-surface-900 rounded-2xl border border-surface-700 w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-surface-800">
              <h3 className="font-semibold text-white">{editItem.id ? 'চ্যানেল সম্পাদনা' : 'নতুন চ্যানেল'}</h3>
              <button onClick={closeModal} className="text-surface-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            {saveError && (
              <p role="alert" className="mx-6 mt-4 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {saveError}
              </p>
            )}
            <div className="overflow-y-auto flex-1 px-6 py-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">নাম (EN) *</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.name || ''}
                    onChange={(e) => setEditItem({ ...editItem, name: e.target.value, slug: slugify(e.target.value) })}
                    placeholder="BTV" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">নাম (বাংলা)</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.name_bn || ''}
                    onChange={(e) => set('name_bn', e.target.value)}
                    placeholder="বিটিভি" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ক্যাটাগরি</label>
                  <select className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.category_id || ''}
                    onChange={(e) => set('category_id', e.target.value)}>
                    <option value="">— বেছে নিন —</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">দেশ</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.country || ''}
                    onChange={(e) => set('country', e.target.value)}
                    placeholder="Bangladesh" />
                </div>
                <div className="col-span-2">
                  <ImageInput label="চ্যানেল লোগো" value={editItem.logo_url || ''} onChange={(url) => set('logo_url', url)} bucket="channel-logos" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">স্ট্রিম URL *</label>
                  <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.stream_url || ''}
                    onChange={(e) => set('stream_url', e.target.value)}
                    placeholder="https://..." />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ক্রম নম্বর</label>
                  <input type="number"
                    className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                    value={editItem.sort_order || 0}
                    onChange={(e) => set('sort_order', +e.target.value)} />
                </div>
                <div className="flex items-end gap-5 pb-1">
                  {[{ key: 'is_premium', label: 'প্রিমিয়াম' }, { key: 'is_featured', label: 'ফিচার্ড' }].map((f) => (
                    <label key={f.key} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox"
                        checked={!!(editItem as any)[f.key]}
                        onChange={(e) => set(f.key as any, e.target.checked)}
                        className="w-4 h-4 accent-brand-500" />
                      <span className="text-sm text-surface-300">{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-surface-800">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm text-surface-400 hover:text-white rounded-xl hover:bg-surface-800 transition-colors">বাতিল</button>
              <button onClick={handleSave} disabled={saving || !editItem.name}
                className="flex items-center gap-2 px-5 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-colors">
                <Save className="w-4 h-4" />
                {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-surface-900 rounded-2xl border border-surface-700 p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-center font-semibold text-white mb-2">চ্যানেল ডিলিট করবেন?</h3>
            <p className="text-center text-surface-400 text-sm mb-5">এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl bg-surface-800 text-white text-sm font-medium hover:bg-surface-700 transition-colors">বাতিল</button>
              <button onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-colors">ডিলিট করুন</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
