import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, Tv, Film, Theater, Music, BookOpen, Video, Award, Languages, Sparkles, Trophy, Radio, Clapperboard } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import { PageHeader } from '../components/ListingPage';
import { formatNumber } from '../lib/content';
import { CATEGORY_FIELDS, isInCategory } from '../lib/categories';
import type { ContentCategory } from '../types/database';

import type { LucideIcon } from 'lucide-react';

const categoryIcons: Record<string, LucideIcon> = {
  'originals': Star,
  'web-series': Tv,
  'movies': Film,
  'drama': Theater,
  'music-videos': Music,
  'documentary': BookOpen,
  'short-films': Video,
  'classic': Award,
  'dubbed': Languages,
  'kids': Sparkles,
  'sports': Trophy,
  'tv-shows': Radio,
};

export default function CategoriesPage() {
  const { language } = useLanguage();
  const [categories, setCategories] = useState<ContentCategory[]>([]);
  const [contentCounts, setContentCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const isBangla = language === 'bn';

  useEffect(() => {
    const fetchData = async () => {
      const { data: categoriesData } = await supabase
        .from('content_categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (categoriesData) setCategories(categoriesData as ContentCategory[]);

      // Fetch content counts for each category
      const { data: contentData } = await supabase.from('content').select(CATEGORY_FIELDS);

      if (contentData && categoriesData) {
        const items = contentData as unknown as Parameters<typeof isInCategory>[0][];
        const counts: Record<string, number> = {};
        (categoriesData as ContentCategory[]).forEach((category) => {
          counts[category.id] = items.filter((item) => isInCategory(item, category)).length;
        });
        setContentCounts(counts);
      }

      setLoading(false);
    };
    fetchData();
  }, []);

  return (
    <div className="min-h-screen px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <PageHeader
        title={isBangla ? 'ক্যাটাগরি' : 'Categories'}
        intro={isBangla ? 'আপনার মনের মতো কন্টেন্ট খুঁজুন' : 'Find content that matches your mood'}
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
        {loading
          ? [...Array(12)].map((_, i) => <div key={i} className="skeleton h-28" />)
          : categories.map((category) => {
            const Icon = categoryIcons[category.slug] || Clapperboard;
            const count = contentCounts[category.id] || 0;
            const description = isBangla ? category.description_bn : category.description;
            return (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="group flex items-start gap-4 rounded-lg bg-surface-900 p-5 hover:bg-surface-800 transition-colors"
              >
                <Icon className="mt-0.5 h-6 w-6 flex-shrink-0 text-surface-400 group-hover:text-surface-50 transition-colors" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-lg font-semibold text-surface-50">{isBangla ? category.name_bn : category.name}</span>
                    {count > 0 && (
                      <span className="flex-shrink-0 text-sm text-surface-400">
                        {isBangla ? `${formatNumber(count, true)}টি` : `${count} titles`}
                      </span>
                    )}
                  </span>
                  {description && <span className="mt-0.5 block text-sm text-surface-300 line-clamp-2">{description}</span>}
                </span>
              </Link>
            );
          })}
      </div>
    </div>
  );
}
