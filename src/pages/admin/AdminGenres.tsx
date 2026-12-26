import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Save, Tag } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Genre } from '../../types/database';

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
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">জেনরে ম্যানেজমেন্ট</h2>
          <p className="text-surface-400 text-sm">{genres.length} টি জেনরে</p>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-xl transition-colors text-sm">
          <Plus className="w-4 h-4" />
          নতুন জেনরে
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {loading ? (
          [...Array(8)].map((_, i) => <div key={i} className="h-20 skeleton rounded-2xl" />)
        ) : genres.map((genre) => (
          <div key={genre.id}
            className="flex items-center justify-between p-4 bg-surface-900 rounded-2xl border border-surface-800 hover:border-surface-700 transition-colors group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center flex-shrink-0">
                {genre.icon ? <span className="text-lg">{genre.icon}</span> : <Tag className="w-5 h-5 text-brand-400" />}
              </div>
              <div>
                <p className="font-semibold text-white text-sm">{genre.name}</p>
                <p className="text-xs text-surface-500">/{genre.slug}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => openEdit(genre)}
                className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 transition-colors">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setDeleteConfirm(genre.id)}
                className="p-1.5 rounded-lg text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-surface-900 rounded-2xl border border-surface-700 w-full max-w-sm shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-surface-800">
              <h3 className="font-semibold text-white">{editItem.id ? 'জেনরে সম্পাদনা' : 'নতুন জেনরে'}</h3>
              <button onClick={closeModal} className="text-surface-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">নাম *</label>
                <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                  value={editItem.name || ''}
                  onChange={(e) => setEditItem({ ...editItem, name: e.target.value, slug: slugify(e.target.value) })}
                  placeholder="Drama" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">স্লাগ</label>
                <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                  value={editItem.slug || ''}
                  onChange={(e) => setEditItem({ ...editItem, slug: e.target.value })}
                  placeholder="drama" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">আইকন (emoji)</label>
                <input className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                  value={editItem.icon || ''}
                  onChange={(e) => setEditItem({ ...editItem, icon: e.target.value })}
                  placeholder="🎭" />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-surface-800">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm text-surface-400 hover:text-white rounded-xl hover:bg-surface-800 transition-colors">বাতিল</button>
              <button onClick={handleSave} disabled={saving || !editItem.name}
                className="flex items-center gap-2 px-5 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-colors">
                <Save className="w-4 h-4" />
                {saving ? 'সেভ...' : 'সেভ করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-surface-900 rounded-2xl border border-surface-700 p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-center font-semibold text-white mb-2">জেনরে ডিলিট করবেন?</h3>
            <p className="text-center text-surface-400 text-sm mb-5">এই জেনরে ব্যবহার করা কন্টেন্ট প্রভাবিত হবে।</p>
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
