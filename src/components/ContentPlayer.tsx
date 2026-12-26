import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import type { Content, Episode } from '../types/database';
import AuthModal from './AuthModal';
import VideoPlayer from './VideoPlayer';

const DEMO_VIDEO = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

type PremiumState =
  | { status: 'loading' }
  | { status: 'ready'; src: string }
  | { status: 'locked' }
  | { status: 'missing' }
  | { status: 'error' };

interface ContentPlayerProps {
  content: Content;
  episode?: Episode | null;
  title: string;
  /** Called once, when playback first starts. Never called while the title is locked. */
  onStart?: () => void;
}

/**
 * Plays a title or episode. Premium URLs come from premium_sources, which the
 * database shows only to active subscribers, so the lock does not depend on
 * this component.
 */
export default function ContentPlayer({ content, episode, title, onStart }: ContentPlayerProps) {
  const { user, loading: authLoading } = useAuth();
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const [premium, setPremium] = useState<PremiumState>({ status: 'loading' });
  const [authOpen, setAuthOpen] = useState(false);

  const isPremium = content.is_premium;
  const contentId = content.id;
  const episodeId = episode?.id;
  const userId = user?.id;

  useEffect(() => {
    if (!isPremium || authLoading) return;
    if (!userId) {
      setPremium({ status: 'locked' });
      return;
    }

    let cancelled = false;
    setPremium({ status: 'loading' });

    const load = async () => {
      const filter = episodeId
        ? `episode_id.eq.${episodeId},content_id.eq.${contentId}`
        : `content_id.eq.${contentId}`;
      const [sources, profile] = await Promise.all([
        supabase.from('premium_sources').select('episode_id, video_url').or(filter),
        supabase
          .from('profiles')
          .select('subscription_status, subscription_plan, subscription_end')
          .eq('user_id', userId)
          .maybeSingle(),
      ]);
      if (cancelled) return;

      if (sources.error) {
        setPremium({ status: 'error' });
        return;
      }
      const source = sources.data.find((s) => s.episode_id) ?? sources.data[0];
      if (source) {
        setPremium({ status: 'ready', src: source.video_url });
        return;
      }

      // No row means either no subscription or no uploaded video. The profile
      // only decides which message to show.
      const p = profile.data;
      const subscribed =
        p?.subscription_status === 'active' &&
        p.subscription_plan !== 'basic' &&
        !!p.subscription_end &&
        new Date(p.subscription_end) > new Date();
      setPremium({ status: subscribed ? 'missing' : 'locked' });
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isPremium, authLoading, userId, contentId, episodeId]);

  const poster = episode?.thumbnail_url || content.poster_url || content.thumbnail_url || undefined;

  if (!isPremium || premium.status === 'ready') {
    const src =
      isPremium && premium.status === 'ready'
        ? premium.src
        : episode?.video_url || content.video_url || DEMO_VIDEO;
    return <VideoPlayer key={src} src={src} poster={poster} title={title} onStart={onStart} autoPlay />;
  }

  return (
    <div className="relative w-full aspect-video min-h-[320px] bg-black rounded-xl overflow-hidden flex items-center justify-center">
      {poster && <img src={poster} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />}
      <div className="relative text-center px-6 max-w-md">
        {premium.status === 'loading' && <Loader2 className="w-8 h-8 text-brand-500 animate-spin mx-auto" />}

        {premium.status === 'locked' && (
          <>
            <Crown className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
              {isBangla ? 'এটি প্রিমিয়াম কন্টেন্ট' : 'This is a premium title'}
            </h2>
            <p className="text-surface-300 mb-6">
              {isBangla
                ? 'দেখতে হলে একটি সক্রিয় প্রিমিয়াম সাবস্ক্রিপশন প্রয়োজন।'
                : 'You need an active premium subscription to watch it.'}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/plans" className="btn-primary">
                {isBangla ? 'প্ল্যান দেখুন' : 'See plans'}
              </Link>
              {!user && (
                <button onClick={() => setAuthOpen(true)} className="btn-secondary">
                  {isBangla ? 'সাইন ইন' : 'Sign in'}
                </button>
              )}
            </div>
          </>
        )}

        {premium.status === 'missing' && (
          <p className="text-surface-300">
            {isBangla ? 'এই ভিডিওটি এখনো আপলোড করা হয়নি।' : 'This video has not been uploaded yet.'}
          </p>
        )}

        {premium.status === 'error' && (
          <p className="text-surface-300">
            {isBangla
              ? 'ভিডিও লোড করা যায়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।'
              : 'The video could not be loaded. Refresh the page and try again.'}
          </p>
        )}
      </div>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
