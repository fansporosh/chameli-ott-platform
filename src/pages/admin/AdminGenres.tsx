import { useState, useEffect } from 'react';
import { Edit2, Plus, Tag, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { bnNumber } from '../../lib/adminUsers';
import { CATEGORY_ICONS } from '../../lib/categoryIcons';
import type { Genre } from '../../types/database';
import AdminModal, { BTN_MAIN, BTN_PLAIN, INPUT, PANEL } from './AdminModal';
import { ConfirmDialog, Field, IconButton, IconPicker, PageHead } from './AdminUI';

const EMPTY: Partial<Genre> = { name: '', slug: '', icon: '' };

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export default function AdminGenres() {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Partial<Genre>>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => { fetchGenres(); }, []);

  const fetchGenres = async () => {
    setLoading(true);
    const { data } = await supabase.from('genres').select('*').order('name');
    setGenres((data as Genre[]) || []);
    setLoading(false);
  };

  const openEdit = (item: Genre) => { setEditItem({ ...item }); setShowModal(true); };
  const openAdd = () => { setEditItem({ ...EMPTY }); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditItem(EMPTY); };

  const handleSave = async () => {
    if (!editItem.name) return;
    setSaving(true);
    const payload = { ...editItem, slug: editItem.slug || slugify(editItem.name || '') };
    if (editItem.id) {
      await supabase.from('genres').update(payload).eq('id', editItem.id);
    } else {
      await supabase.from('genres').insert(payload);
    }
    setSaving(false);
    closeModal();
    fetchGenres();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('genres').delete().eq('id', id);
    setDeleteConfirm(null);
    fetchGenres();
  };

  return (
    <div className="space-y-6">
      <PageHead title="জেনরে" text={`মোট ${bnNumber(genres.length)}টি জেনরে`}>
        <button type="button" onClick={openAdd} className={BTN_MAIN}><Plus className="h-4 w-4" />নতুন জেনরে</button>
      </PageHead>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          [...Array(8)].map((_, i) => <div key={i} className="h-[4.5rem] skeleton" />)
        ) : genres.map((genre) => (
          <div key={genre.id} className={`${PANEL} flex items-center gap-4 py-3 pl-4 pr-2`}>
            <span className="flex w-7 flex-shrink-0 justify-center">
              <GenreIcon icon={genre.icon} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-surface-50">{genre.name}</p>
              <p className="truncate text-sm text-surface-400">/{genre.slug}</p>
            </div>
            <div className="flex">
              <IconButton label={`${genre.name} সম্পাদনা`} icon={Edit2} onClick={() => openEdit(genre)} />
              <IconButton label={`${genre.name} ডিলিট`} icon={Trash2} danger onClick={() => setDeleteConfirm(genre.id)} />
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <AdminModal title={editItem.id ? 'জেনরে সম্পাদনা' : 'নতুন জেনরে'} onClose={closeModal} footer={<>
          <button type="button" onClick={closeModal} className={BTN_PLAIN}>বাতিল</button>
          <button type="button" onClick={handleSave} disabled={saving || !editItem.name} className={BTN_MAIN}>{saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}</button>
        </>}>
          <div className="space-y-4">
            <Field label="নাম *">
              <input className={INPUT} value={editItem.name || ''} placeholder="Drama"
                onChange={(e) => setEditItem({ ...editItem, name: e.target.value, slug: slugify(e.target.value) })} />
            </Field>
            <Field label="লিংকের নাম">
              <input className={INPUT} value={editItem.slug || ''} placeholder="drama"
                onChange={(e) => setEditItem({ ...editItem, slug: e.target.value })} />
            </Field>
            <IconPicker value={editItem.icon} onChange={(icon) => setEditItem({ ...editItem, icon })} />
          </div>
        </AdminModal>
      )}

      {deleteConfirm && (
        <ConfirmDialog title="জেনরে ডিলিট করবেন?" text="এই জেনরে ব্যবহার করা কন্টেন্ট প্রভাবিত হবে।" action="ডিলিট করুন"
          onCancel={() => setDeleteConfirm(null)} onConfirm={() => handleDelete(deleteConfirm)} />
      )}
    </div>
  );
}

/** The column holds an icon name, or an emoji typed before the picker existed. */
function GenreIcon({ icon }: { icon: string | null }) {
  const Icon = CATEGORY_ICONS[icon ?? ''];
  if (!Icon && icon && /\p{Extended_Pictographic}/u.test(icon)) return <span className="text-xl">{icon}</span>;
  const Shown = Icon ?? Tag;
  return <Shown className="h-5 w-5 text-logo" />;
}
