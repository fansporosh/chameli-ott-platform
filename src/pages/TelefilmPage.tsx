import { useState, useEffect } from 'react';
import { Film } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content, Genre } from '../types/database';
import ListingPage from '../components/ListingPage';

export default function TelefilmPage() {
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
        .eq('content_type', 'telefilm')
        .order('release_year', { ascending: false });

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
      title={isBangla ? 'টেলিফিল্ম' : 'Telefilm'}
      intro={isBangla ? 'বাংলাদেশের সেরা টেলিফিল্ম সংগ্রহ' : 'Best collection of Bangladeshi telefilms'}
      items={items}
      loading={loading}
      emptyIcon={Film}
      emptyTitle={isBangla ? 'কোনো টেলিফিল্ম পাওয়া যায়নি' : 'No telefilms found'}
      genres={genres}
      selectedGenre={selectedGenre}
      onSelectGenre={setSelectedGenre}
    />
  );
}
