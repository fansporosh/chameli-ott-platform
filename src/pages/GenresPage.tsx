import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Film, Ghost, Clapperboard, Award, Rocket, Heart, Laugh } from 'lucide-react';
import { supabase } from '../lib/supabase';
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

const genreColors: Record<string, string> = {
  'action-thriller': 'from-red-500/20 to-orange-500/20 border-red-500/30',
  'drama': 'from-purple-500/20 to-pink-500/20 border-purple-500/30',
  'romance': 'from-pink-500/20 to-rose-500/20 border-pink-500/30',
  'comedy': 'from-yellow-500/20 to-amber-500/20 border-yellow-500/30',
  'horror': 'from-slate-500/20 to-gray-500/20 border-slate-500/30',
  'documentary': 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30',
  'classic': 'from-amber-500/20 to-yellow-500/20 border-amber-500/30',
  'sci-fi': 'from-blue-500/20 to-cyan-500/20 border-blue-500/30',
};

export default function GenresPage() {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [contentCounts, setContentCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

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
    <div className="min-h-screen pt-24 pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">Browse by Genre</h1>
          <p className="text-surface-400">Find content that matches your mood</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="aspect-[2/1] skeleton rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {genres.map((genre) => {
              const Icon = genreIcons[genre.slug] || Film;
              const colors = genreColors[genre.slug] || 'from-surface-700/20 to-surface-600/20 border-surface-600';
              const count = contentCounts[genre.id] || 0;

              return (
                <Link
                  key={genre.id}
                  to={`/genre/${genre.slug}`}
                  className={`group relative p-6 rounded-2xl bg-gradient-to-br ${colors} border backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:shadow-xl`}
                >
                  <Icon className="w-10 h-10 text-white/80 mb-4 group-hover:scale-110 transition-transform" />
                  <h3 className="text-lg font-bold text-white">{genre.name}</h3>
                  <p className="text-sm text-surface-400">{count} titles</p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
