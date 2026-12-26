import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, Tv, Film, Theater, Music, BookOpen, Video, Award, Languages, Sparkles, Trophy, Radio, Clapperboard } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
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

const categoryColors: Record<string, string> = {
  'originals': 'from-brand-500/20 to-brand-600/20 border-brand-500/30',
  'web-series': 'from-blue-500/20 to-indigo-500/20 border-blue-500/30',
  'movies': 'from-red-500/20 to-orange-500/20 border-red-500/30',
  'drama': 'from-purple-500/20 to-pink-500/20 border-purple-500/30',
  'music-videos': 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30',
  'documentary': 'from-amber-500/20 to-yellow-500/20 border-amber-500/30',
  'short-films': 'from-cyan-500/20 to-sky-500/20 border-cyan-500/30',
  'classic': 'from-rose-500/20 to-pink-500/20 border-rose-500/30',
  'dubbed': 'from-violet-500/20 to-purple-500/20 border-violet-500/30',
  'kids': 'from-lime-500/20 to-green-500/20 border-lime-500/30',
  'sports': 'from-orange-500/20 to-red-500/20 border-orange-500/30',
  'tv-shows': 'from-fuchsia-500/20 to-pink-500/20 border-fuchsia-500/30',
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
    <div className="min-h-screen pt-24 pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
            {isBangla ? 'ক্যাটাগরি' : 'Categories'}
          </h1>
          <p className="text-surface-400">
            {isBangla ? 'আপনার মনের মতো কন্টেন্ট খুঁজুন' : 'Find content that matches your mood'}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="aspect-[3/2] skeleton rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {categories.map((category) => {
              const Icon = categoryIcons[category.slug] || Clapperboard;
              const colors = categoryColors[category.slug] || 'from-surface-700/20 to-surface-600/20 border-surface-600';
              const count = contentCounts[category.id] || 0;

              return (
                <Link
                  key={category.id}
                  to={`/category/${category.slug}`}
                  className={`group relative p-6 sm:p-8 rounded-2xl bg-gradient-to-br ${colors} border backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-xl overflow-hidden`}
                >
                  {/* Background Icon */}
                  <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Icon className="w-32 h-32 sm:w-40 sm:h-40" />
                  </div>

                  {/* Content */}
                  <div className="relative z-10">
                    <Icon className="w-10 h-10 sm:w-12 sm:h-12 text-white/80 mb-4 group-hover:scale-110 transition-transform" />
                    <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                      {isBangla ? category.name_bn : category.name}
                    </h3>
                    {isBangla ? (
                      category.description_bn && (
                        <p className="text-sm text-white/70 line-clamp-2 mb-3">
                          {category.description_bn}
                        </p>
                      )
                    ) : (
                      category.description && (
                        <p className="text-sm text-white/70 line-clamp-2 mb-3">
                          {category.description}
                        </p>
                      )
                    )}
                    <p className="text-sm text-white/60">
                      {count} {isBangla ? 'টি কন্টেন্ট' : 'titles'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
