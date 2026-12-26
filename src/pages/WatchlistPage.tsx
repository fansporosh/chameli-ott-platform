import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { supabase } from '../lib/supabase';
import type { WatchlistItem } from '../types/database';
import ContentCard from '../components/ContentCard';
import EmptyState from '../components/EmptyState';
import { LISTING_GRID, PageHeader } from '../components/ListingPage';
import SignInPrompt from '../components/SignInPrompt';
import { formatNumber, contentTitle } from '../lib/content';

export default function WatchlistPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, language } = useLanguage();
  const isBangla = language === 'bn';
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWatchlist = async () => {
      if (!user) return;

      const { data } = await supabase
        .from('watchlist')
        .select('id, created_at, content:content(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (data) setWatchlist(data as WatchlistItem[]);
      setLoading(false);
    };

    fetchWatchlist();
  }, [user]);

  const removeFromWatchlist = async (id: string) => {
    await supabase.from('watchlist').delete().eq('id', id);
    setWatchlist(watchlist.filter((item) => item.id !== id));
  };

  if (!authLoading && !user) {
    return (
      <SignInPrompt
        title={isBangla ? 'ওয়াচলিস্ট দেখতে সাইন ইন করুন' : 'Sign in to see your watchlist'}
        text={isBangla ? 'যা যা দেখতে চান, সব এক জায়গায় রাখুন' : 'Keep everything you want to watch in one place'}
      />
    );
  }

  const count = isBangla
    ? `${formatNumber(watchlist.length, true)}টি কন্টেন্ট সেভ করা আছে`
    : `${watchlist.length} ${watchlist.length === 1 ? 'title' : 'titles'} saved`;

  return (
    <div className="min-h-screen px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <PageHeader title={t('nav.watchlist')} intro={watchlist.length > 0 ? count : ''} />
      {loading ? (
        <div className={LISTING_GRID} aria-hidden="true">
          {[...Array(10)].map((_, i) => <div key={i} className="skeleton aspect-video" />)}
        </div>
      ) : watchlist.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={isBangla ? 'আপনার ওয়াচলিস্ট খালি' : 'Your watchlist is empty'}
          text={isBangla ? 'পরে দেখতে চান এমন কন্টেন্ট এখানে যোগ করুন' : 'Add titles you want to watch later'}
        >
          <Link to="/" className="btn-primary">{isBangla ? 'কন্টেন্ট দেখুন' : 'Browse titles'}</Link>
        </EmptyState>
      ) : (
        <div className={LISTING_GRID}>
          {watchlist.map((item) => (
            <div key={item.id} className="relative min-w-0">
              <ContentCard content={item.content} />
              <button
                type="button"
                onClick={() => removeFromWatchlist(item.id)}
                aria-label={isBangla ? `${contentTitle(item.content, isBangla)} ওয়াচলিস্ট থেকে সরান` : `Remove ${contentTitle(item.content, isBangla)} from watchlist`}
                className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-surface-950/80 text-surface-50 transition-colors hover:bg-brand-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
