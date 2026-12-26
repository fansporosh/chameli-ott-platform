import { useState, useEffect } from 'react';
import { Clapperboard } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content, Genre } from '../types/database';
import ListingPage from '../components/ListingPage';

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
    <ListingPage
      title={isBangla ? 'নাটক' : 'Natok'}
      intro={isBangla ? 'বাংলাদেশের সেরা নাটক ও ড্রামা উপভোগ করুন' : 'Enjoy the best Bangladeshi dramas and plays'}
      items={items}
      loading={loading}
      emptyIcon={Clapperboard}
      emptyTitle={isBangla ? 'কোনো নাটক পাওয়া যায়নি' : 'No dramas found'}
      genres={genres}
      selectedGenre={selectedGenre}
      onSelectGenre={setSelectedGenre}
    />
  );
}
