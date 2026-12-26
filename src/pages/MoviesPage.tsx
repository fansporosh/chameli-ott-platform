import { useState, useEffect } from 'react';
import { Film } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Content, Genre } from '../types/database';
import ContentCard from '../components/ContentCard';
import GenreName from '../components/GenreName';

export default function MoviesPage() {
  const [movies, setMovies] = useState<Content[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('newest');

  useEffect(() => {
    const fetchGenres = async () => {
      const { data } = await supabase.from('genres').select('*');
      if (data) setGenres(data as Genre[]);
    };
    fetchGenres();
  }, []);

  useEffect(() => {
    const fetchMovies = async () => {
      setLoading(true);
      let query = supabase
        .from('content')
        .select('*, genres(*)')
        .eq('content_type', 'movie');

      if (selectedGenre) {
        query = query.eq('genre_id', selectedGenre);
      }

      switch (sortBy) {
        case 'newest':
          query = query.order('release_year', { ascending: false });
          break;
        case 'oldest':
          query = query.order('release_year', { ascending: true });
          break;
        case 'rating':
          query = query.order('imdb_rating', { ascending: false });
          break;
        case 'title':
          query = query.order('title', { ascending: true });
          break;
        default:
          query = query.order('created_at', { ascending: false });
      }

      const { data } = await query.limit(50);
      if (data) setMovies(data as Content[]);
      setLoading(false);
    };
    fetchMovies();
  }, [selectedGenre, sortBy]);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Film className="w-8 h-8 text-brand-500" />
            Movies
          </h1>
          <p className="text-surface-400">
            Explore our collection of movies from classics to the latest releases
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedGenre(null)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                !selectedGenre
                  ? 'bg-brand-500 text-white'
                  : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
              }`}
            >
              All
            </button>
            {genres.map((genre) => (
              <button
                key={genre.id}
                onClick={() => setSelectedGenre(genre.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedGenre === genre.id
                    ? 'bg-brand-500 text-white'
                    : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
                }`}
              >
                <GenreName genre={genre} />
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 bg-surface-800 border border-surface-700 rounded-lg text-white focus:outline-none focus:border-brand-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="rating">Highest Rated</option>
            <option value="title">A-Z</option>
          </select>
        </div>

        {/* Content Grid */}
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
        ) : movies.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-surface-400 text-lg">No movies found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {movies.map((movie) => (
              <ContentCard key={movie.id} content={movie} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
