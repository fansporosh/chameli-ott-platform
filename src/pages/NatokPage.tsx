import { useState, useEffect } from 'react';
import { Clapperboard } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content, Genre } from '../types/database';
import ContentCard from '../components/ContentCard';

export default function NatokPage() {
  const [items, setItems] = useState<Content[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  useEffect(() => {
    const fetchGenres = async () => {
      const { data } = await supabase.from('genres').select('*');
      if (data) setGenres(data as Genre[]);
    };
    fetchGenres();
  }, []);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      let query = supabase
        .from('content')
        .select('*, genres(*)')
        .or('content_type.eq.short,content_type.eq.documentary')
        .order('created_at', { ascending: false });

      if (selectedGenre) {
        query = query.eq('genre_id', selectedGenre);
      }

      const { data } = await query.limit(50);
      if (data) setItems(data as Content[]);
      setLoading(false);
    };
    fetchItems();
  }, [selectedGenre]);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Clapperboard className="w-8 h-8 text-brand-500" />
            {isBangla ? 'নাটক' : 'Natok / Drama'}
          </h1>
          <p className="text-surface-400">
            {isBangla ? 'বাংলাদেশের সেরা নাটক ও ড্রামা উপভোগ করুন' : 'Enjoy the best Bangladeshi dramas and plays'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setSelectedGenre(null)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              !selectedGenre ? 'bg-brand-500 text-white' : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
            }`}
          >
            {isBangla ? 'সব' : 'All'}
          </button>
          {genres.map((genre) => (
            <button
              key={genre.id}
              onClick={() => setSelectedGenre(genre.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedGenre === genre.id ? 'bg-brand-500 text-white' : 'bg-surface-800 text-surface-300 hover:bg-surface-700'
              }`}
            >
              {genre.name}
            </button>
          ))}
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
            <Clapperboard className="w-12 h-12 text-surface-600 mx-auto mb-4" />
            <p className="text-surface-400 text-lg">{isBangla ? 'কোনো নাটক পাওয়া যায়নি' : 'No dramas found'}</p>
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
