import { useState, useEffect, useCallback } from 'react';
import { Edit2, Lock, Plus, Radio, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { BUILT_IN_CATEGORIES, CATEGORY_FIELDS, isInCategory } from '../../lib/categories';
import { CATEGORY_ICONS, categoryIcon } from '../../lib/categoryIcons';
import { bnNumber } from '../../lib/adminUsers';
import type { ContentCategory } from '../../types/database';
import AdminModal, { BTN_DANGER, BTN_MAIN, BTN_PLAIN, ErrorNote, INPUT, LABEL } from './AdminModal';

type Kind = 'content' | 'tv';
type Category = Pick<ContentCategory, 'id' | 'name' | 'name_bn' | 'slug' | 'icon' | 'sort_order'>
  & Partial<Pick<ContentCategory, 'description' | 'description_bn'>>;

const KINDS: Record<Kind, { label: string; table: string; unit: string }> = {
  content: { label: 'কন্টেন্ট', table: 'content_categories', unit: 'কন্টেন্ট' },
  tv: { label: 'লাইভ টিভি', table: 'tv_channel_categories', unit: 'চ্যানেল' },
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

/** Row level security hides rows instead of failing, so a change that touched nothing means no permission. */
const NO_PERMISSION = 'অনুমতি নেই। মাইগ্রেশন ০১৪ চালানো হয়েছে কি না দেখুন এবং অ্যাডমিন হিসেবে আবার লগইন করুন।';

export default function AdminCategories() {
  const [kind, setKind] = useState<Kind>('content');
  const [items, setItems] = useState<Category[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [categories, members] = await Promise.all([
      supabase.from(KINDS[kind].table).select('*').order('sort_order'),
      kind === 'content'
        ? supabase.from('content').select(CATEGORY_FIELDS)
        : supabase.from('tv_channels').select('category_id'),
    ]);
    return { kind, categories, members };
  }, [kind]);

  const show = useCallback(({ kind, categories, members }: Awaited<ReturnType<typeof load>>) => {
    setListError(categories.error ? `তালিকা আনা যায়নি: ${categories.error.message}` : null);
    const rows = (categories.data ?? []) as Category[];
    setItems(rows);
    const all = (members.data ?? []) as unknown[];
    setCounts(Object.fromEntries(rows.map((row) => [row.id, all.filter((member) => kind === 'content'
      ? isInCategory(member as Parameters<typeof isInCategory>[0], row)
      : (member as { category_id: string }).category_id === row.id).length])));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    load().then((result) => { if (!cancelled) show(result); });
    return () => { cancelled = true; };
  }, [load, show]);

  const locked = (item: Partial<Category>) => kind === 'content' && !!item.id && BUILT_IN_CATEGORIES.includes(item.slug ?? '');
  const set = (changes: Partial<Category>) => setEditing((item) => ({ ...item, ...changes }));
  const close = useCallback(() => { setEditing(null); setDeleting(null); setError(null); }, []);
  const add = () => setEditing({
    name: '', name_bn: '', slug: '', icon: 'clapperboard',
    sort_order: Math.max(0, ...(items ?? []).map((item) => item.sort_order)) + 1,
  });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const slug = locked(editing) ? editing.slug! : slugify(editing.slug || editing.name || '');
    if (!slug) { setError('লিংকের নাম ইংরেজি অক্ষরে দিন, যেমন travel-shows'); return; }
    setSaving(true);
    setError(null);
    const payload = {
      name: editing.name!.trim(),
      name_bn: editing.name_bn!.trim(),
      slug,
      sort_order: Number(editing.sort_order) || 0,
      ...(kind === 'content' && {
        icon: editing.icon || null,
        description: editing.description?.trim() || null,
        description_bn: editing.description_bn?.trim() || null,
      }),
    };
    const table = supabase.from(KINDS[kind].table);
    const { data, error: failed } = await (editing.id
      ? table.update(payload).eq('id', editing.id)
      : table.insert(payload)).select('id');
    setSaving(false);
    if (failed) {
      setError(failed.code === '23505' ? 'এই নামে বা লিংকে আরেকটি ক্যাটাগরি আছে।'
        : failed.code === '42501' ? NO_PERMISSION : `সেভ করা যায়নি: ${failed.message}`);
      return;
    }
    if (data.length === 0) { setError(NO_PERMISSION); return; }
    close();
    show(await load());
  };

  const remove = async () => {
    if (!deleting) return;
    setSaving(true);
    setError(null);
    const { data, error: failed } = await supabase.from(KINDS[kind].table).delete().eq('id', deleting.id).select('id');
    setSaving(false);
    if (failed) {
      setError(failed.code === '23503' ? 'এই ক্যাটাগরিতে চ্যানেল আছে। আগে চ্যানেলগুলো অন্য ক্যাটাগরিতে নিন।' : `ডিলিট করা যায়নি: ${failed.message}`);
      return;
    }
    if (data.length === 0) { setError(NO_PERMISSION); return; }
    close();
    show(await load());
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">ক্যাটাগরি ম্যানেজমেন্ট</h2>
          <p className="text-surface-400 text-sm">
            {kind === 'content' ? 'কোন কন্টেন্ট কোন ক্যাটাগরিতে যাবে, তা কন্টেন্ট সম্পাদনার ফর্মে বেছে দিন' : 'কোন চ্যানেল কোন ক্যাটাগরিতে যাবে, তা লাইভ টিভি পেজে বেছে দিন'}
          </p>
        </div>
        <button type="button" onClick={add} disabled={!items} className={BTN_MAIN}><Plus className="w-4 h-4" />নতুন ক্যাটাগরি</button>
      </div>

      <div className="flex gap-2">
        {(Object.keys(KINDS) as Kind[]).map((key) => (
          <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium border ${kind === key ? 'bg-brand-500/15 text-brand-400 border-brand-500/20' : 'border-transparent text-surface-400 hover:text-white hover:bg-surface-800'}`}>
            {KINDS[key].label}
          </button>
        ))}
      </div>

      <ErrorNote>{listError}</ErrorNote>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {!items ? [...Array(9)].map((_, i) => <div key={i} className="h-20 skeleton rounded-2xl" />) : items.map((item) => {
          const Icon = kind === 'content' ? categoryIcon(item.icon) : Radio;
          return (
            <div key={item.id} className="flex items-center justify-between gap-3 p-4 bg-surface-900 rounded-2xl border border-surface-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-brand-400" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-white text-sm truncate">{item.name_bn}</p>
                  <p className="text-xs text-surface-500 truncate">{item.name}, {bnNumber(counts[item.id] ?? 0)}টি {KINDS[kind].unit}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button type="button" aria-label={`${item.name_bn} সম্পাদনা`} onClick={() => setEditing({ ...item })}
                  className="p-2 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 transition-colors"><Edit2 className="w-4 h-4" /></button>
                {locked(item)
                  ? <span title="সাইটের মূল ক্যাটাগরি, ডিলিট করা যায় না" className="p-2 text-surface-600"><Lock className="w-4 h-4" /></span>
                  : <button type="button" aria-label={`${item.name_bn} ডিলিট`} onClick={() => setDeleting(item)}
                      className="p-2 rounded-lg text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"><Trash2 className="w-4 h-4" /></button>}
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <AdminModal title={editing.id ? 'ক্যাটাগরি সম্পাদনা' : 'নতুন ক্যাটাগরি'} onClose={close}
          footer={<>
            <button type="button" onClick={close} className={BTN_PLAIN}>বাতিল</button>
            <button type="submit" form="category-form" disabled={saving || !editing.name?.trim() || !editing.name_bn?.trim()} className={BTN_MAIN}>
              {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
          </>}>
          <form id="category-form" onSubmit={save} className="space-y-4">
            <label className="block"><span className={LABEL}>বাংলা নাম *</span>
              <input autoFocus maxLength={100} className={INPUT} value={editing.name_bn} onChange={(e) => set({ name_bn: e.target.value })} placeholder="ভ্রমণ" /></label>
            <label className="block"><span className={LABEL}>ইংরেজি নাম *</span>
              <input maxLength={100} className={INPUT} value={editing.name} placeholder="Travel"
                onChange={(e) => set(editing.id ? { name: e.target.value } : { name: e.target.value, slug: slugify(e.target.value) })} /></label>
            <div className="grid grid-cols-2 gap-4">
              <label className="block"><span className={LABEL}>লিংকের নাম</span>
                <input maxLength={100} className={`${INPUT} disabled:opacity-50`} disabled={locked(editing)} value={editing.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="travel" /></label>
              <label className="block"><span className={LABEL}>ক্রম</span>
                <input type="number" className={INPUT} value={editing.sort_order} onChange={(e) => set({ sort_order: e.target.value as unknown as number })} /></label>
            </div>
            {kind === 'content' && <>
              <fieldset>
                <legend className={LABEL}>আইকন</legend>
                <div className="grid grid-cols-8 gap-1.5">
                  {Object.entries(CATEGORY_ICONS).map(([key, Icon]) => (
                    <button key={key} type="button" aria-label={key} aria-pressed={editing.icon === key} onClick={() => set({ icon: key })}
                      className={`h-10 rounded-lg flex items-center justify-center border ${editing.icon === key ? 'border-brand-500 bg-brand-500/15 text-brand-400' : 'border-transparent bg-surface-800 text-surface-400 hover:text-white'}`}>
                      <Icon className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="block"><span className={LABEL}>বাংলা বিবরণ</span>
                <textarea rows={2} className={`${INPUT} resize-none`} value={editing.description_bn ?? ''} onChange={(e) => set({ description_bn: e.target.value })} /></label>
              <label className="block"><span className={LABEL}>ইংরেজি বিবরণ</span>
                <textarea rows={2} className={`${INPUT} resize-none`} value={editing.description ?? ''} onChange={(e) => set({ description: e.target.value })} /></label>
            </>}
            <ErrorNote>{error}</ErrorNote>
          </form>
        </AdminModal>
      )}

      {deleting && (
        <AdminModal title="ক্যাটাগরি ডিলিট করবেন?" onClose={close}
          footer={<>
            <button type="button" onClick={close} className={BTN_PLAIN}>বাতিল</button>
            <button type="button" onClick={remove} disabled={saving} className={BTN_DANGER}>{saving ? 'হচ্ছে...' : 'ডিলিট করুন'}</button>
          </>}>
          <p className="text-sm text-surface-300 mb-3">
            “{deleting.name_bn}” মুছে যাবে।{kind === 'content' && ' এর ভেতরের কন্টেন্ট মুছবে না, শুধু এই ক্যাটাগরি থেকে সরবে।'}
          </p>
          <ErrorNote>{error}</ErrorNote>
        </AdminModal>
      )}
    </div>
  );
}
