import { useState, useEffect } from 'react';
import { Crown, Edit2, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { TVChannel, TVChannelCategory } from '../../types/database';
import { bnNumber } from '../../lib/adminUsers';
import ChannelLogo from '../../components/ChannelLogo';
import ImageInput from '../../components/ImageInput';
import AdminModal, { BTN_MAIN, BTN_PLAIN, ErrorNote, INPUT, PANEL } from './AdminModal';
import { ConfirmDialog, Field, IconButton, PageHead, SearchBox, Toggle } from './AdminUI';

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
    <div className="space-y-6">
      <PageHead title="লাইভ টিভি" text={`মোট ${bnNumber(channels.length)}টি চ্যানেল`}>
        <button type="button" onClick={openAdd} className={BTN_MAIN}><Plus className="h-4 w-4" />নতুন চ্যানেল</button>
      </PageHead>

      <SearchBox label="চ্যানেল খুঁজুন" className="max-w-md" value={search} onChange={(e) => setSearch(e.target.value)} />

      <ul className={`${PANEL} divide-y divide-surface-800`}>
        {loading ? (
          [...Array(6)].map((_, i) => <li key={i} className="px-4 py-3 sm:px-5"><div className="h-12 skeleton" /></li>)
        ) : filtered.length === 0 ? (
          <li className="py-14 text-center text-surface-400">কোনো চ্যানেল পাওয়া যায়নি</li>
        ) : filtered.map((ch) => (
          <li key={ch.id} className="flex items-center gap-4 py-3 pl-4 pr-2 sm:pl-5 sm:pr-3">
            <ChannelLogo channel={ch} className="h-12 w-12 flex-shrink-0" />
            <div className="min-w-0 flex-1 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-center md:gap-6">
              <div className="min-w-0">
                <p className="truncate font-semibold text-surface-50">{ch.name_bn || ch.name}</p>
                <p className="flex flex-wrap gap-x-3 text-sm text-surface-400">
                  <span>{ch.name}</span>
                  {ch.category?.name_bn && <span>{ch.category.name_bn}</span>}
                  {ch.is_premium && <span className="inline-flex items-center gap-1 text-logo"><Crown className="h-3.5 w-3.5" />প্রিমিয়াম</span>}
                </p>
              </div>
              <p className="truncate text-sm text-surface-400" title={ch.stream_url || undefined}>{ch.stream_url || 'স্ট্রিম লিংক দেওয়া হয়নি'}</p>
            </div>
            <div className="flex">
              <IconButton label={`${ch.name} সম্পাদনা`} icon={Edit2} onClick={() => openEdit(ch)} />
              <IconButton label={`${ch.name} ডিলিট`} icon={Trash2} danger onClick={() => setDeleteConfirm(ch.id)} />
            </div>
          </li>
        ))}
      </ul>

      {showModal && (
        <AdminModal wide title={editItem.id ? 'চ্যানেল সম্পাদনা' : 'নতুন চ্যানেল'} subtitle={editItem.id && editItem.name} onClose={closeModal}
        footer={<>
          <button type="button" onClick={closeModal} className={BTN_PLAIN}>বাতিল</button>
          <button type="button" onClick={handleSave} disabled={saving || !editItem.name} className={BTN_MAIN}>
            {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
          </button>
        </>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ইংরেজি নাম *">
              <input className={INPUT} value={editItem.name || ''} placeholder="BTV"
                onChange={(e) => setEditItem({ ...editItem, name: e.target.value, slug: slugify(e.target.value) })} />
            </Field>
            <Field label="বাংলা নাম">
              <input className={INPUT} value={editItem.name_bn || ''} placeholder="বিটিভি" onChange={(e) => set('name_bn', e.target.value)} />
            </Field>
            <Field label="স্ট্রিম URL *" className="sm:col-span-2">
              <input className={INPUT} value={editItem.stream_url || ''} placeholder="https://..." onChange={(e) => set('stream_url', e.target.value)} />
            </Field>
            <Field label="ক্যাটাগরি">
              <select className={INPUT} value={editItem.category_id || ''} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">বেছে নিন</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name_bn || c.name}</option>)}
              </select>
            </Field>
            <Field label="দেশ">
              <input className={INPUT} value={editItem.country || ''} placeholder="Bangladesh" onChange={(e) => set('country', e.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <ImageInput label="চ্যানেল লোগো" value={editItem.logo_url || ''} onChange={(url) => set('logo_url', url)} bucket="channel-logos" />
            </div>
            <Field label="ক্রম নম্বর">
              <input type="number" className={INPUT} value={editItem.sort_order || 0} onChange={(e) => set('sort_order', +e.target.value)} />
            </Field>
            <div className="flex flex-wrap items-end gap-x-8 gap-y-4 sm:pb-2.5">
              {([{ key: 'is_premium', label: 'প্রিমিয়াম' }, { key: 'is_featured', label: 'ফিচার্ড' }] as const).map(({ key, label }) => (
                <div key={key} className="flex items-center gap-3">
                  <Toggle label={label} value={!!editItem[key]} onChange={(value) => set(key, value)} />
                  <span className="text-sm font-medium text-surface-100">{label}</span>
                </div>
              ))}
            </div>
            <div className="sm:col-span-2"><ErrorNote>{saveError}</ErrorNote></div>
          </div>
        </AdminModal>
      )}

      {deleteConfirm && (
        <ConfirmDialog title="চ্যানেল ডিলিট করবেন?" text="এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।" action="ডিলিট করুন"
          onCancel={() => setDeleteConfirm(null)} onConfirm={() => handleDelete(deleteConfirm)} />
      )}
    </div>
  );
}
