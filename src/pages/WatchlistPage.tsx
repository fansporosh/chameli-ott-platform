import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import type { WatchlistItem } from '../types/database';
import ContentCard from '../components/ContentCard';

export default function WatchlistPage() {
  const { user } = useAuth();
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

  if (!user) {
    return (
      <div className="min-h-screen pt-24 pb-16 flex items-center justify-center">
        <div className="text-center">
          <Heart className="w-12 h-12 text-surface-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Sign in to view your watchlist</h2>
          <p className="text-surface-400 mb-6">Keep track of everything you want to watch</p>
          <Link to="/" className="btn-primary">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Heart className="w-8 h-8 text-brand-500" />
            My Watchlist
          </h1>
          <p className="text-surface-400">
            {watchlist.length} {watchlist.length === 1 ? 'item' : 'items'} saved
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="aspect-video skeleton rounded-xl" />
                <div className="h-4 skeleton rounded" />
              </div>
            ))}
          </div>
        ) : watchlist.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="w-12 h-12 text-surface-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">Your watchlist is empty</h3>
            <p className="text-surface-400 mb-6">Start adding content you want to watch later</p>
            <Link to="/" className="btn-primary">
              Browse Content
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {watchlist.map((item) => (
              <div key={item.id} className="relative group">
                <ContentCard content={item.content} />
                <button
                  onClick={() => removeFromWatchlist(item.id)}
                  className="absolute top-2 right-2 p-2 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80"
                >
                  <Trash2 className="w-4 h-4 text-white" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
