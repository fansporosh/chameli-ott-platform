import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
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
    <div className="min-h-screen pt-24 pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Clock className="w-8 h-8 text-brand-500" />
            {isBangla ? 'শীঘ্রই আসছে' : 'Coming Soon'}
          </h1>
          <p className="text-surface-400">
            {isBangla ? 'আসন্ন কন্টেন্টের একটি ঝলক দেখুন' : 'Get a sneak peek at upcoming content'}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-video skeleton rounded-xl" />
                <div className="h-5 skeleton" />
                <div className="h-4 w-2/3 skeleton" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-24">
            <Clock className="w-20 h-20 text-surface-700 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-white mb-3">
              {isBangla ? 'শীঘ্রই আসছে' : 'Coming Soon'}
            </h2>
            <p className="text-surface-400 max-w-md mx-auto">
              {isBangla
                ? 'নতুন এবং উত্তেজনাপূর্ণ কন্টেন্ট শীঘ্রই আসছে। আমাদের সাথে থাকুন!'
                : 'New and exciting content is on its way. Stay tuned!'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <div key={item.id} className="relative group rounded-xl overflow-hidden bg-surface-900 border border-surface-800 hover:border-surface-700 transition-colors">
                <div className="aspect-video relative overflow-hidden">
                  <img
                    src={item.thumbnail_url || 'https://images.pexels.com/photos/3314815/pexels-photo-3314815.jpeg?auto=compress&cs=tinysrgb&w=600'}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3">
                    <span className="px-2 py-1 bg-brand-500/90 text-white text-xs font-semibold rounded-md">
                      {isBangla ? 'শীঘ্রই' : 'COMING SOON'}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-white text-lg mb-1 line-clamp-1">{item.title}</h3>
                  <div className="flex items-center gap-2 text-sm text-surface-400">
                    {item.release_year && <span>{item.release_year}</span>}
                    {item.genres && <span>{item.genres.name}</span>}
                  </div>
                  {item.description && (
                    <p className="text-surface-400 text-sm mt-2 line-clamp-2">{item.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
