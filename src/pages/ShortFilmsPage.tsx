import { useState, useEffect } from 'react';
import { Scissors } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content, Genre } from '../types/database';
import ListingPage from '../components/ListingPage';

export default function ShortFilmsPage() {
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
        .eq('content_type', 'short')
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
      title={isBangla ? 'শর্ট ফিল্ম' : 'Short Films'}
      intro={isBangla ? 'স্বল্পদৈর্ঘ্য চলচ্চিত্রের অনন্য সংগ্রহ' : 'A unique collection of short films'}
      items={items}
      loading={loading}
      emptyIcon={Scissors}
      emptyTitle={isBangla ? 'কোনো শর্ট ফিল্ম পাওয়া যায়নি' : 'No short films found'}
      genres={genres}
      selectedGenre={selectedGenre}
      onSelectGenre={setSelectedGenre}
    />
  );
}
