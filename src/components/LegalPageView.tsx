import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2 } from 'lucide-react';

interface Props {
  pageType: string;
  fallbackTitle: string;
}

function renderMarkdown(text: string): string {
  return text
    .replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold text-white mt-6 mb-3">$1</h2>')
    .replace(/^### (.+)$/gm, '<h3 class="text-base font-semibold text-white mt-4 mb-2">$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white">$1</strong>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 text-surface-400 text-sm">• $1</li>')
    .replace(/\n\n/g, '</p><p class="text-surface-400 text-sm leading-relaxed mb-3">')
    .replace(/\n/g, '<br />');
}

export default function LegalPageView({ pageType, fallbackTitle }: Props) {
  const [page, setPage] = useState<{ title: string; content: string; updated_at: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('legal_pages').select('*').eq('page_type', pageType).maybeSingle()
      .then(({ data }) => {
        setPage(data as any);
        setLoading(false);
      });
  }, [pageType]);

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-16 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-400" />
      </div>
    );
  }

  const title = page?.title || fallbackTitle;
  const content = page?.content || '';
  const updatedAt = page?.updated_at ? new Date(page.updated_at).toLocaleDateString('bn-BD') : '';

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">{title}</h1>
          {updatedAt && <p className="text-surface-400 text-sm">সর্বশেষ আপডেট: {updatedAt}</p>}
        </div>
        <div className="bg-surface-900/50 border border-surface-800 rounded-2xl p-6 sm:p-8">
          <div
            className="text-surface-400 text-sm sm:text-base leading-relaxed space-y-2"
            dangerouslySetInnerHTML={{ __html: `<p class="text-surface-400 text-sm leading-relaxed mb-3">${renderMarkdown(content)}</p>` }}
          />
        </div>
      </div>
    </div>
  );
}
