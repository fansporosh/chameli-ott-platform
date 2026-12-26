import { useState, useEffect } from 'react';
import { Save, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface LegalPage {
  id?: string;
  page_type: string;
  title: string;
  content: string;
}

const PAGE_TYPES = [
  { key: 'terms', label: 'সেবার শর্তাবলী' },
  { key: 'privacy', label: 'গোপনীয়তা নীতি' },
  { key: 'cookies', label: 'কুকি নীতি' },
  { key: 'content-guide', label: 'কন্টেন্ট গাইডলাইন' },
];

export default function AdminLegalPages() {
  const [pages, setPages] = useState<Record<string, LegalPage>>({});
  const [activeType, setActiveType] = useState('terms');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    setLoading(true);
    const { data } = await supabase.from('legal_pages').select('*');
    if (data) {
      const map: Record<string, LegalPage> = {};
      (data as LegalPage[]).forEach((p) => { map[p.page_type] = p; });
      setPages(map);
    }
    setLoading(false);
  };

  const current = pages[activeType] || { page_type: activeType, title: PAGE_TYPES.find((p) => p.key === activeType)?.label || '', content: '' };

  const setField = (field: 'title' | 'content', val: string) => {
    setPages((prev) => ({
      ...prev,
      [activeType]: { ...current, [field]: val },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    const page = pages[activeType] || current;
    if (page.id) {
      await supabase.from('legal_pages').update({ title: page.title, content: page.content, updated_at: new Date().toISOString() }).eq('id', page.id);
    } else {
      const { data } = await supabase.from('legal_pages').insert({ page_type: activeType, title: page.title, content: page.content }).select().single();
      if (data) setPages((prev) => ({ ...prev, [activeType]: data as LegalPage }));
    }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">আইনি পেজ ম্যানেজমেন্ট</h2>
          <p className="text-surface-400 text-sm">শর্তাবলী, গোপনীয়তা ও অন্যান্য পেজের কন্টেন্ট সম্পাদনা করুন</p>
        </div>
        <button onClick={handleSave} disabled={saving || loading}
          className={`flex items-center gap-2 px-5 py-2.5 font-semibold text-sm rounded-xl transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-brand-500 hover:bg-brand-600 text-white'} disabled:opacity-50`}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saving ? 'সেভ হচ্ছে...' : saved ? 'সেভ হয়েছে!' : 'সেভ করুন'}
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Page type tabs */}
        <div className="lg:w-52 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible flex-shrink-0">
          {PAGE_TYPES.map((pt) => (
            <button key={pt.key} onClick={() => setActiveType(pt.key)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${activeType === pt.key ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20' : 'text-surface-400 hover:text-white hover:bg-surface-800'}`}>
              <FileText className="w-4 h-4 flex-shrink-0" />
              {pt.label}
            </button>
          ))}
        </div>

        {/* Editor */}
        <div className="flex-1 bg-surface-900 rounded-2xl border border-surface-800 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
            </div>
          ) : (
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">পেজ শিরোনাম</label>
                <input
                  className="w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
                  value={current.title}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder="পেজের শিরোনাম" />
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide">কন্টেন্ট (Markdown সাপোর্টেড)</label>
                  <span className="text-xs text-surface-500">## শিরোনাম, **বোল্ড**, - তালিকা</span>
                </div>
                <textarea
                  rows={20}
                  className="w-full px-3.5 py-3 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm font-mono resize-none"
                  value={current.content}
                  onChange={(e) => setField('content', e.target.value)}
                  placeholder="এখানে পেজের কন্টেন্ট লিখুন..." />
              </div>

              <div className="text-xs text-surface-500 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                পরিবর্তন করার পর অবশ্যই উপরে &ldquo;সেভ করুন&rdquo; বোতামে ক্লিক করুন
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
