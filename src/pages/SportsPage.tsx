import { useState, useEffect } from 'react';
import { Trophy } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';
import ListingPage from '../components/ListingPage';

export default function SportsPage() {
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
        .eq('content_type', 'sports')
        .order('created_at', { ascending: false })
        .limit(50);
      if (data) setItems(data as Content[]);
      setLoading(false);
    };
    fetchItems();
  }, []);

  return (
    <ListingPage
      title={isBangla ? 'স্পোর্টস' : 'Sports'}
      intro={isBangla ? 'ক্রিকেট, ফুটবল ও সব ধরনের খেলাধুলা' : 'Cricket, football and all kinds of sports'}
      items={items}
      loading={loading}
      emptyIcon={Trophy}
      emptyTitle={isBangla ? 'শীঘ্রই আসছে' : 'Coming soon'}
      emptyText={isBangla ? 'স্পোর্টস সেকশন শীঘ্রই চালু হবে' : 'Sports section launching soon'}
    />
  );
}
