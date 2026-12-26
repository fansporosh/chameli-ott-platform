import { useState, useEffect, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import { legalToEnglish } from '../lib/legalEnglish';

interface Props {
  pageType: string;
  title: { bn: string; en: string };
}

interface LegalPage {
  title: string;
  content: string;
  updated_at: string;
}

function withBold(text: string): ReactNode[] {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? <strong key={i} className="font-semibold text-surface-50">{part}</strong> : part
  );
}

/** Handles what the admin editor offers: ## and ### headings, - lists, **bold**. */
function LegalText({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((raw, i) => {
        const line = raw.trim();
        if (!line) return null;
        if (line.startsWith('### ')) return <h3 key={i} className="pt-6 text-xl font-bold text-surface-50">{withBold(line.slice(4))}</h3>;
        if (line.startsWith('## ')) return <h2 key={i} className="pt-6 text-2xl font-bold text-surface-50">{withBold(line.slice(3))}</h2>;
        if (line.startsWith('- ')) {
          return (
            <p key={i} className="flex gap-3">
              <span aria-hidden="true" className="mt-[0.7em] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-surface-500" />
              <span>{withBold(line.slice(2))}</span>
            </p>
          );
        }
        return <p key={i}>{withBold(line)}</p>;
      })}
    </>
  );
}

export default function LegalPageView({ pageType, title: fixedTitle }: Props) {
  const [page, setPage] = useState<LegalPage | null>(null);
  const [loading, setLoading] = useState(true);
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  useEffect(() => {
    supabase.from('legal_pages').select('*').eq('page_type', pageType).maybeSingle()
      .then(({ data }) => {
        setPage(data as LegalPage | null);
        setLoading(false);
      });
  }, [pageType]);

  const title = isBangla ? page?.title || fixedTitle.bn : fixedTitle.en;
  const english = isBangla ? null : legalToEnglish(page?.content || '');
  const banglaOnly = !isBangla && !!page?.content && english === null;
  // The text usually opens by repeating the page title
  const text = (english ?? page?.content ?? '').replace(/^\s*## .+\n?/, (heading) =>
    [title, page?.title].includes(heading.replace('## ', '').trim()) ? '' : heading
  );
  const updatedAt = page?.updated_at
    ? new Date(page.updated_at).toLocaleDateString(isBangla ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 pb-16 pt-24 sm:px-6">
      <h1 className="page-title">{title}</h1>
      {updatedAt && (
        <p className="mt-2 text-surface-400">{isBangla ? 'সর্বশেষ আপডেট' : 'Last updated'}: {updatedAt}</p>
      )}

      {loading ? (
        <div className="mt-8 space-y-3" aria-hidden="true">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-5" />)}
        </div>
      ) : (
        <div className="mt-8 space-y-3 text-base leading-relaxed text-surface-200 sm:text-lg">
          {banglaOnly && <p className="text-surface-400">This page is published in Bangla.</p>}
          {text
            ? <LegalText text={text} />
            : <p>{isBangla ? 'এই পেজের লেখা এখন দেখানো যাচ্ছে না।' : 'The text of this page is not available right now.'}</p>}
        </div>
      )}
    </div>
  );
}
