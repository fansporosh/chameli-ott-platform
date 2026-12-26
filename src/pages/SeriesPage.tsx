import { useState, useEffect } from 'react';
import { Tv } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content, Genre } from '../types/database';
import ListingPage from '../components/ListingPage';

export default function SeriesPage() {
  const [series, setSeries] = useState<Content[]>([]);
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
    const fetchSeries = async () => {
      setLoading(true);
      let query = supabase
        .from('content')
        .select('*, genres(*)')
        .eq('content_type', 'series')
        .order('created_at', { ascending: false });

      if (selectedGenre) {
        query = query.eq('genre_id', selectedGenre);
      }

      const { data } = await query.limit(50);
      if (data) setSeries(data as Content[]);
      setLoading(false);
    };
    fetchSeries();
  }, [selectedGenre]);

  return (
    <ListingPage
      title={isBangla ? 'ওয়েব সিরিজ' : 'Web Series'}
      intro={isBangla ? 'আমাদের এক্সক্লুসিভ অরিজিনাল সিরিজ ও শো দেখুন' : 'Binge-watch our exclusive original series and shows'}
      items={series}
      loading={loading}
      emptyIcon={Tv}
      emptyTitle={isBangla ? 'কোনো সিরিজ পাওয়া যায়নি' : 'No series found'}
      genres={genres}
      selectedGenre={selectedGenre}
      onSelectGenre={setSelectedGenre}
    />
  );
}
