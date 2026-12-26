import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import ListingPage from '../components/ListingPage';
import { FALLBACK_IMAGE, formatNumber, genreName, contentDescription, contentTitle } from '../lib/content';
import type { Content } from '../types/database';

export default function ComingSoonPage() {
  const [items, setItems] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('content')
        .select('*, genres(*)')
        .eq('is_featured', true)
        .order('release_year', { ascending: false })
        .limit(20);
      if (data) setItems(data as Content[]);
      setLoading(false);
    };
    fetchItems();
  }, []);

  return (
    <ListingPage
      title={isBangla ? 'শীঘ্রই আসছে' : 'Coming Soon'}
      intro={isBangla ? 'আসন্ন কন্টেন্টের একটি ঝলক দেখুন' : 'Get a sneak peek at upcoming content'}
      items={items}
      loading={loading}
      emptyIcon={Clock}
      emptyTitle={isBangla ? 'এখনো কোনো ঘোষণা নেই' : 'Nothing announced yet'}
      emptyText={isBangla ? 'নতুন কন্টেন্ট এলে এখানে দেখতে পাবেন' : 'New titles will appear here'}
    >
      <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article key={item.id}>
            <img src={item.thumbnail_url || FALLBACK_IMAGE} alt="" loading="lazy" className="aspect-video w-full rounded-lg bg-surface-900 object-cover" />
            <h2 className="mt-3 truncate text-xl font-bold text-surface-50">{contentTitle(item, isBangla)}</h2>
            <p className="flex gap-2.5 text-sm text-surface-400">
              {!!item.release_year && <span>{formatNumber(item.release_year, isBangla)}</span>}
              {item.genres && <span>{genreName(item.genres, isBangla)}</span>}
            </p>
            {contentDescription(item, isBangla) && <p className="mt-1.5 text-base text-surface-300 line-clamp-2">{contentDescription(item, isBangla)}</p>}
          </article>
        ))}
      </div>
    </ListingPage>
  );
}
