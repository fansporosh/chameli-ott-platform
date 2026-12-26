import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Film, Ghost, Clapperboard, Award, Rocket, Heart, Laugh } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import { genreName } from '../lib/content';
import { PageHeader } from '../components/ListingPage';
import type { Genre } from '../types/database';
import type { LucideIcon } from 'lucide-react';

const genreIcons: Record<string, LucideIcon> = {
  'action-thriller': Film,
  'drama': Clapperboard,
  'romance': Heart,
  'comedy': Laugh,
  'horror': Ghost,
  'documentary': Award,
  'classic': Award,
  'sci-fi': Rocket,
};

export default function GenresPage() {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [contentCounts, setContentCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  useEffect(() => {
    const fetchData = async () => {
      const { data: genresData } = await supabase.from('genres').select('*').order('name');
      if (genresData) setGenres(genresData as Genre[]);

      const { data: contentData } = await supabase
        .from('content')
        .select('genre_id');

      if (contentData) {
        const counts: Record<string, number> = {};
        contentData.forEach((item: { genre_id: string | null }) => {
          if (item.genre_id) {
            counts[item.genre_id] = (counts[item.genre_id] || 0) + 1;
          }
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
        title={isBangla ? 'জনরা' : 'Genres'}
        intro={isBangla ? 'আপনার মনের মতো কন্টেন্ট খুঁজুন' : 'Find content that matches your mood'}
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
        {loading
          ? [...Array(8)].map((_, i) => <div key={i} className="skeleton h-20" />)
          : genres.map((genre) => {
            const Icon = genreIcons[genre.slug] || Film;
            const count = contentCounts[genre.id] || 0;
            return (
              <Link
                key={genre.id}
                to={`/genre/${genre.slug}`}
                className="group flex h-20 items-center gap-4 rounded-lg bg-surface-900 px-5 hover:bg-surface-800 transition-colors"
              >
                <Icon className="h-6 w-6 flex-shrink-0 text-surface-400 group-hover:text-surface-50 transition-colors" />
                <span className="flex-1 text-lg font-semibold text-surface-50">{genreName(genre, isBangla)}</span>
                <span className="text-sm text-surface-400">
                  {isBangla ? `${count.toLocaleString('bn-BD')}টি` : `${count} titles`}
                </span>
              </Link>
            );
          })}
      </div>
    </div>
  );
}
