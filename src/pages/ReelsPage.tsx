import { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';
import ListingPage from '../components/ListingPage';

export default function ReelsPage() {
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
        .eq('content_type', 'short')
        .order('created_at', { ascending: false })
        .limit(50);
      if (data) setItems(data as Content[]);
      setLoading(false);
    };
    fetchItems();
  }, []);

  return (
    <ListingPage
      title={isBangla ? 'রিলস' : 'Reels'}
      intro={isBangla ? 'শর্ট ক্লিপ ও ভাইরাল কন্টেন্ট' : 'Short clips and viral content'}
      items={items}
      loading={loading}
      emptyIcon={Play}
      emptyTitle={isBangla ? 'শীঘ্রই আসছে' : 'Coming soon'}
      emptyText={isBangla ? 'রিলস সেকশন শীঘ্রই চালু হবে' : 'Reels section launching soon'}
    />
  );
}
