import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Star, Clock, Loader2 } from 'lucide-react';
import GenreName from '../components/GenreName';
import { localized } from '../lib/content';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';
import VideoPlayer from '../components/VideoPlayer';

export default function WatchPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const [storedContent, setContent] = useState<Content | null>(null);
  const [loading, setLoading] = useState(true);

  const isBangla = language === 'bn';
  const content = storedContent && localized(storedContent, isBangla);

  useEffect(() => {
    const fetchContent = async () => {
      if (!slug) return;

      const { data } = await supabase
        .from('content')
        .select('*, genres(*)')
        .eq('slug', slug)
        .single();

      if (data) {
        setContent(data as Content);

        // Record watch history
        if (user) {
          // Delete existing entry first
          await supabase
            .from('watch_history')
            .delete()
            .eq('user_id', user.id)
            .eq('content_id', data.id)
            .is('episode_id', null);

          await supabase.from('watch_history').insert({
            user_id: user.id,
            content_id: data.id,
            last_watched: new Date().toISOString(),
          });
        }
      }
      setLoading(false);
    };

    fetchContent();
  }, [slug, user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">
            {isBangla ? 'কন্টেন্ট পাওয়া যায়নি' : 'Content not found'}
          </h1>
          <button onClick={() => navigate(-1)} className="btn-primary">
            {isBangla ? 'ফিরে যান' : 'Go Back'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Video Player Section */}
      <div className="relative">
        <VideoPlayer
          src={content.video_url || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'}
          poster={content.poster_url || content.thumbnail_url || undefined}
          title={content.title}
          autoPlay
        />
      </div>

      {/* Content Info Section */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-white/70 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          {isBangla ? 'ফিরে যান' : 'Back'}
        </button>

        {/* Content Details */}
        <div className="flex flex-col md:flex-row gap-6">
          {/* Poster */}
          <div className="hidden md:block flex-shrink-0">
            <div className="w-48 rounded-xl overflow-hidden shadow-xl border border-surface-700">
              <img
                src={content.thumbnail_url || 'https://images.pexels.com/photos/3314815/pexels-photo-3314815.jpeg?auto=compress&cs=tinysrgb&w=400'}
                alt={content.title}
                className="w-full h-auto"
              />
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3">{content.title}</h1>

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-3 text-sm text-surface-400 mb-4">
              {content.imdb_rating && (
                <span className="flex items-center gap-1 text-yellow-400">
                  <Star className="w-4 h-4 fill-yellow-400" />
                  {content.imdb_rating}
                </span>
              )}
              {content.release_year && <span>{content.release_year}</span>}
              {content.genres && <span><GenreName genre={content.genres} /></span>}
              {content.duration_minutes && (
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {content.duration_minutes} min
                </span>
              )}
              {content.is_premium && (
                <span className="px-2 py-0.5 bg-brand-500/20 text-brand-400 rounded text-xs font-medium">
                  Premium
                </span>
              )}
            </div>

            {/* Description */}
            {content.description && (
              <p className="text-surface-300 mb-6">{content.description}</p>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-3">
              <Link
                to={`/${content.content_type === 'series' ? 'series' : 'movie'}/${content.slug}`}
                className="btn-secondary text-sm"
              >
                {isBangla ? 'বিস্তারিত দেখুন' : 'View Details'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
