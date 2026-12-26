import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Film } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import { categoryFilter } from '../lib/categories';
import type { Content, ContentCategory, Genre } from '../types/database';
import ListingPage from '../components/ListingPage';
import { genreName } from '../lib/content';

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
  let heading = isBangla ? 'মুভি' : 'Movies';
  let intro = isBangla ? 'ক্লাসিক থেকে নতুন, সব মুভি এক জায়গায়' : 'Explore our collection of movies from classics to the latest releases';
  const moodIntro = isBangla ? 'আপনার মনের মতো কন্টেন্ট খুঁজুন' : 'Find content that matches your mood';
  if (genreSlug) {
    heading = pageGenre ? genreName(pageGenre, isBangla) : (isBangla ? 'জনরা' : 'Genre');
    intro = moodIntro;
  } else if (categorySlug) {
    heading = (isBangla ? category?.name_bn : category?.name) || (isBangla ? 'ক্যাটাগরি' : 'Category');
    intro = (isBangla ? category?.description_bn : category?.description) || moodIntro;
  }

  return (
    <ListingPage
      title={heading}
      intro={intro}
      items={movies}
      loading={loading}
      emptyIcon={Film}
      emptyTitle={isBangla ? 'এখানে এখনো কিছু নেই' : 'Nothing here yet'}
      emptyText={isBangla ? 'অন্য জনরা বেছে দেখুন' : 'Try another genre'}
      genres={genres || []}
      selectedGenre={selectedGenre}
      onSelectGenre={(id) => selectGenre(genres?.find((genre) => genre.id === id) ?? null)}
      toolbar={
        <select
          aria-label={isBangla ? 'সাজান' : 'Sort by'}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="h-10 flex-shrink-0 self-start rounded-lg border border-surface-700 bg-surface-900 px-3 text-sm font-medium text-surface-50"
        >
          <option value="newest">{isBangla ? 'নতুন আগে' : 'Newest first'}</option>
          <option value="oldest">{isBangla ? 'পুরোনো আগে' : 'Oldest first'}</option>
          <option value="rating">{isBangla ? 'সেরা রেটিং' : 'Highest rated'}</option>
          <option value="title">{isBangla ? 'নাম অনুযায়ী' : 'A to Z'}</option>
        </select>
      }
    />
  );
}
