import { useState, useEffect } from 'react';
import { Cookie, FileText, ListChecks, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { INPUT, PANEL } from './AdminModal';
import { Field, PageHead, SaveButton, SideTabs } from './AdminUI';

interface LegalPage {
  id?: string;
  page_type: string;
  title: string;
  content: string;
}

const PAGE_TYPES = [
  { key: 'terms', label: 'সেবার শর্তাবলী', icon: FileText },
  { key: 'privacy', label: 'গোপনীয়তা নীতি', icon: ShieldCheck },
  { key: 'cookies', label: 'কুকি নীতি', icon: Cookie },
  { key: 'content-guide', label: 'কন্টেন্ট গাইডলাইন', icon: ListChecks },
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
    <div className="space-y-6">
      <PageHead title="আইনি পেজ" text="শর্তাবলী, গোপনীয়তা ও অন্যান্য পেজের লেখা বদলান। বদলানোর পর সেভ করুন।">
        <SaveButton saving={saving} saved={saved} disabled={saving || loading} onClick={handleSave} />
      </PageHead>

      <div className="flex flex-col gap-5 lg:flex-row lg:gap-8">
        <SideTabs tabs={PAGE_TYPES} active={activeType} onChange={setActiveType} />

        <div className={`${PANEL} min-w-0 flex-1 p-5 sm:p-6`}>
          {loading ? (
            <div className="space-y-5"><div className="h-11 skeleton" /><div className="h-96 skeleton" /></div>
          ) : (
            <div className="space-y-5">
              <Field label="পেজের শিরোনাম">
                <input className={INPUT} value={current.title} onChange={(e) => setField('title', e.target.value)} />
              </Field>
              <Field label="লেখা" hint="বড় শিরোনামের আগে ##, মোটা লেখার দুই পাশে ** আর তালিকার প্রতিটি লাইনের আগে - দিন।">
                <textarea rows={20} className={`${INPUT} resize-y leading-relaxed`} value={current.content}
                  onChange={(e) => setField('content', e.target.value)} placeholder="এখানে পেজের লেখা দিন" />
              </Field>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
