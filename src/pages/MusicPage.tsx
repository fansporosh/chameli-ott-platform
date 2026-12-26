import { useState, useEffect } from 'react';
import { Music } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';
import ListingPage from '../components/ListingPage';

export default function MusicPage() {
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
        .eq('content_type', 'music')
        .order('created_at', { ascending: false })
        .limit(50);
      if (data) setItems(data as Content[]);
      setLoading(false);
    };
    fetchItems();
  }, []);

  return (
    <ListingPage
      title={isBangla ? 'গান' : 'Music'}
      intro={isBangla ? 'বাংলা গান ও মিউজিক ভিডিও উপভোগ করুন' : 'Enjoy Bangla songs and music videos'}
      items={items}
      loading={loading}
      emptyIcon={Music}
      emptyTitle={isBangla ? 'শীঘ্রই আসছে' : 'Coming soon'}
      emptyText={isBangla ? 'মিউজিক সেকশন শীঘ্রই চালু হবে' : 'Music section launching soon'}
    />
  );
}
