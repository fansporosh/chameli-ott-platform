import { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';
import ContentCard from '../components/ContentCard';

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
    <div className="min-h-screen pt-24 pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Play className="w-8 h-8 text-brand-500 fill-brand-500" />
            {isBangla ? 'রিলস' : 'Reels'}
          </h1>
          <p className="text-surface-400">
            {isBangla ? 'শর্ট ক্লিপ ও ভাইরাল কন্টেন্ট' : 'Short clips and viral content'}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="aspect-video skeleton rounded-xl" />
                <div className="h-4 skeleton rounded" />
                <div className="h-3 w-2/3 skeleton rounded" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16">
            <Play className="w-16 h-16 text-surface-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {isBangla ? 'শীঘ্রই আসছে' : 'Coming Soon'}
            </h3>
            <p className="text-surface-400">
              {isBangla ? 'রিলস সেকশন শীঘ্রই চালু হবে' : 'Reels section launching soon'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {items.map((item) => (
              <ContentCard key={item.id} content={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
