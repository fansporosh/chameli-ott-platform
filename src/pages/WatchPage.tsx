import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Film, Info, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { recordWatch } from '../lib/watchHistory';
import type { Content } from '../types/database';
import VideoPlayer from '../components/VideoPlayer';
import ContentArtists from '../components/ContentArtists';
import ContentMeta from '../components/ContentMeta';
import EmptyState from '../components/EmptyState';
import { contentPath, localized } from '../lib/content';

export default function WatchPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const [storedContent, setContent] = useState<Content | null>(null);
  const [loading, setLoading] = useState(true);

  const [startedId, setStartedId] = useState<string | null>(null);
  const userId = user?.id;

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
      }
      setLoading(false);
    };

    fetchContent();
  }, [slug]);

  // Playback can start before the session has loaded, so wait for both
  useEffect(() => {
    if (startedId && userId) recordWatch(userId, startedId);
  }, [startedId, userId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  if (!content) {
    return (
      <div className="flex min-h-[70svh] items-center justify-center">
        <EmptyState icon={Film} title={isBangla ? 'কন্টেন্ট পাওয়া যায়নি' : 'Content not found'}>
          <button type="button" onClick={() => navigate(-1)} className="btn-primary">
            {isBangla ? 'ফিরে যান' : 'Back'}
          </button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="pb-16">
      {/* As wide as fits with the title still visible below */}
      <div className="bg-black">
        <div className="mx-auto w-full max-w-[calc((100svh-var(--nav-h)-7rem)*16/9)]">
          <VideoPlayer
            key={content.id}
            src={content.video_url || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'}
            poster={content.poster_url || content.thumbnail_url || undefined}
            title={content.title}
            onStart={() => setStartedId(content.id)}
            autoPlay
          />
        </div>
      </div>

      <div className="px-4 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
          <div className="min-w-0">
            <h1 className="mb-1.5 text-2xl font-bold leading-snug text-surface-50 sm:text-3xl">{content.title}</h1>
            <ContentMeta content={content} />
            {content.description && (
              <p className="mt-4 max-w-[70ch] text-base leading-relaxed text-surface-200">{content.description}</p>
            )}
          </div>
          <div className="flex flex-shrink-0 gap-3">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1 !px-4 sm:flex-none">
              <ArrowLeft className="h-5 w-5" />
              {isBangla ? 'ফিরে যান' : 'Back'}
            </button>
            <Link to={contentPath(content)} className="btn-secondary flex-1 !px-4 sm:flex-none">
              <Info className="h-5 w-5" />
              {isBangla ? 'বিস্তারিত' : 'Details'}
            </Link>
          </div>
        </div>
        <ContentArtists contentId={content.id} className="mt-10" />
      </div>
    </div>
  );
}
