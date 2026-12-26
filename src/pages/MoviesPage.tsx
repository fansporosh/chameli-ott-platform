import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Film } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import { categoryFilter } from '../lib/categories';
import type { Content, ContentCategory, Genre } from '../types/database';
import ContentCard from '../components/ContentCard';

// Serves /movies, /genre/:slug and /category/:slug
export default function MoviesPage() {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const genreSlug = pathname.startsWith('/genre/') ? slug : undefined;
  const categorySlug = pathname.startsWith('/category/') ? slug : undefined;

  const [movies, setMovies] = useState<Content[]>([]);
  const [genres, setGenres] = useState<Genre[] | null>(null);
  // undefined while loading, null when the slug matches no category
  const [category, setCategory] = useState<ContentCategory | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [pickedGenre, setPickedGenre] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('newest');

  // On a genre page the URL decides the genre; elsewhere the filter buttons do
  const pageGenre = genreSlug ? genres?.find((g) => g.slug === genreSlug) : undefined;
  const selectedGenre = genreSlug ? pageGenre?.id ?? null : pickedGenre;

  const selectGenre = (genre: Genre | null) => {
    if (genreSlug) {
      navigate(genre ? `/genre/${genre.slug}` : '/movies');
    } else {
      setPickedGenre(genre?.id ?? null);
    }
  };

  useEffect(() => {
    const fetchGenres = async () => {
      const { data } = await supabase.from('genres').select('*');
      setGenres((data as Genre[]) || []);
    };
    fetchGenres();
  }, []);

  useEffect(() => {
    setCategory(undefined);
    if (!categorySlug) return;
    let cancelled = false;
    const fetchCategory = async () => {
      const { data } = await supabase
        .from('content_categories')
        .select('*')
        .eq('slug', categorySlug)
        .maybeSingle();
      if (!cancelled) setCategory(data as ContentCategory | null);
    };
    fetchCategory();
    return () => { cancelled = true; };
  }, [categorySlug]);

  useEffect(() => {
    let cancelled = false;
    const fetchMovies = async () => {
      setLoading(true);
      // Wait until the slug in the URL has been looked up
      if ((genreSlug || categorySlug) && !genres) return;
      if (categorySlug && category === undefined) return;
      if ((genreSlug && !selectedGenre) || (categorySlug && !category)) {
        setMovies([]);
        setLoading(false);
        return;
      }

      let query = supabase
        .from('content')
        .select(category ? '*, genres(*), content_category_mapping(category_id)' : '*, genres(*)');

      if (category) {
        query = query
          .eq('content_category_mapping.category_id', category.id)
          .or(categoryFilter(category.slug, genres || []));
      } else if (!genreSlug) {
        query = query.eq('content_type', 'movie');
      }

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
      if (cancelled) return;
      if (data) setMovies(data as unknown as Content[]);
      setLoading(false);
    };
    fetchMovies();
    return () => { cancelled = true; };
  }, [genreSlug, categorySlug, category, genres, selectedGenre, sortBy]);

  const isBangla = language === 'bn';
  let heading = 'Movies';
  let intro = 'Explore our collection of movies from classics to the latest releases';
  if (genreSlug) {
    heading = pageGenre?.name || 'Genre';
    intro = 'Find content that matches your mood';
  } else if (categorySlug) {
    heading = (isBangla ? category?.name_bn : category?.name) || 'Category';
    intro = (isBangla ? category?.description_bn : category?.description) || 'Find content that matches your mood';
  }

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Film className="w-8 h-8 text-brand-500" />
            {heading}
          </h1>
          <p className="text-surface-400">
            {intro}
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => selectGenre(null)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                !selectedGenre
                  ? 'bg-brand-500 text-white'
                  : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
              }`}
            >
              All
            </button>
            {genres?.map((genre) => (
              <button
                key={genre.id}
                onClick={() => selectGenre(genre)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedGenre === genre.id
                    ? 'bg-brand-500 text-white'
                    : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
                }`}
              >
                {genre.name}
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
            <p className="text-surface-400 text-lg">{genreSlug || categorySlug ? 'No titles found' : 'No movies found'}</p>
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
