import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check, ChevronLeft, Copy, Facebook, Film, MessageCircle, Play, Plus, Share2, User } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { recordWatch } from '../lib/watchHistory';
import type { Content, Season, Episode, CastMember, Director, ContentWithRelations } from '../types/database';
import VideoPlayer from '../components/VideoPlayer';
import ContentCard from '../components/ContentCard';
import AuthModal from '../components/AuthModal';
import ContentMeta from '../components/ContentMeta';
import EmptyState from '../components/EmptyState';
import { LISTING_GRID } from '../components/ListingPage';
import { durationLabel, FALLBACK_IMAGE, formatNumber, contentDescription, contentTitle, localized } from '../lib/content';

const HERO_HEIGHT = 'min-h-[62svh] sm:min-h-[68svh]';

export default function ContentDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [storedContent, setContent] = useState<ContentWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [imageError, setImageError] = useState(false);
  const [showPlayer, setShowPlayer] = useState(false);
  const [storedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const isBangla = language === 'bn';
  const content = storedContent && localized(storedContent, isBangla);
  const selectedEpisode = storedEpisode && localized(storedEpisode, isBangla);

  useEffect(() => {
    const fetchContent = async () => {
      setLoading(true);
      setError(null);

      try {
        const { data: contentData, error: contentError } = await supabase
          .from('content')
          .select('*, genres(*)')
          .eq('slug', slug)
          .single();

        if (contentError || !contentData) {
          setError(isBangla ? 'কন্টেন্ট পাওয়া যায়নি' : 'Content not found');
          setLoading(false);
          return;
        }

        const content = contentData as Content;

        // Fetch cast members
        const { data: castData } = await supabase
          .from('content_cast')
          .select('character_name, cast_members(*)')
          .eq('content_id', content.id);

        const castMembers = castData?.map((c: { cast_members: CastMember; character_name: string }) => ({
          ...c.cast_members,
          character_name: c.character_name,
        })) as CastMember[] | undefined;

        // Fetch directors
        const { data: directorData } = await supabase
          .from('content_directors')
          .select('directors(*)')
          .eq('content_id', content.id);

        const directors = directorData?.map((d: { directors: Director }) => d.directors) as Director[] | undefined;

        // Fetch seasons and episodes for series
        let seasons: (Season & { episodes?: Episode[] })[] = [];
        if (content.content_type === 'series') {
          const { data: seasonsData } = await supabase
            .from('seasons')
            .select('*, episodes(*)')
            .eq('content_id', content.id)
            .order('season_number', { ascending: true });

          if (seasonsData) {
            seasons = seasonsData.map((s) => ({
              ...s,
              episodes: (s.episodes as Episode[] || []).sort(
                (a, b) => a.episode_number - b.episode_number
              ),
            }));
          }
        }

        // Not every series starts at season 1; open the first season that has episodes
        const firstSeason = seasons.find((s) => s.episodes?.length);
        if (firstSeason) setSelectedSeason(firstSeason.season_number);

        setContent({
          ...content,
          cast_members: castMembers,
          directors,
          seasons,
        });

        // Check if in watchlist
        if (user) {
          const { data: watchlistData } = await supabase
            .from('watchlist')
            .select('id')
            .eq('user_id', user.id)
            .eq('content_id', content.id)
            .single();
          setInWatchlist(!!watchlistData);
        }

        // Increment view count
        const { error: rpcError } = await supabase.rpc('increment_view_count', { content_id: content.id });
        if (rpcError) {
          // Create the function if it doesn't exist
          await supabase
            .from('content')
            .update({ view_count: (content.view_count || 0) + 1 })
            .eq('id', content.id);
        }
      } catch (err) {
        console.error('Error fetching content:', err);
        setError(isBangla ? 'কন্টেন্ট লোড করতে সমস্যা হয়েছে' : 'Failed to load content');
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchContent();
    }
  }, [slug, user, isBangla]);

  const toggleWatchlist = async () => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    if (!content) return;

    if (inWatchlist) {
      await supabase
        .from('watchlist')
        .delete()
        .eq('user_id', user.id)
        .eq('content_id', content.id);
      setInWatchlist(false);
    } else {
      await supabase.from('watchlist').insert({
        user_id: user.id,
        content_id: content.id,
      });
      setInWatchlist(true);
    }
  };

  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const shareOnFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank', 'width=600,height=400');
    setShowShareMenu(false);
  };

  const shareOnWhatsApp = () => {
    const text = isBangla
      ? `${content?.title} - চামেলিতে দেখুন: ${shareUrl}`
      : `${content?.title} - Watch on Chameli: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    setShowShareMenu(false);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      setShowShareMenu(false);
    }, 1500);
  };

  const handlePlayVideo = (episode?: Episode) => {
    if (episode) {
      setSelectedEpisode(episode);
    } else {
      // A series plays the first episode of the open season
      setSelectedEpisode(currentSeason?.episodes?.[0] ?? null);
    }
    setShowPlayer(true);
  };

  // Escape closes the player, and the page behind it stays still
  useEffect(() => {
    if (!showPlayer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) setShowPlayer(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [showPlayer]);

  if (loading) {
    return (
      <div className="min-h-screen" aria-hidden="true">
        <div className={`${HERO_HEIGHT} skeleton !rounded-none`} />
        <div className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-4 h-7 w-40 skeleton" />
          <div className="h-24 max-w-3xl skeleton" />
        </div>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-nav">
        <EmptyState
          icon={Film}
          title={error || (isBangla ? 'কন্টেন্ট পাওয়া যায়নি' : 'Content not found')}
          text={isBangla ? 'ঠিকানাটি ভুল হতে পারে, অথবা কন্টেন্টটি সরিয়ে নেওয়া হয়েছে।' : 'The address may be wrong, or the title has been removed.'}
        >
          <Link to="/" className="btn-primary">{isBangla ? 'হোমে যান' : 'Go to home'}</Link>
        </EmptyState>
      </div>
    );
  }

  const currentSeason = content.seasons?.find((s) => s.season_number === selectedSeason);
  const videoSrc = selectedEpisode?.video_url || content.video_url || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
  const videoTitle = selectedEpisode
    ? `${content.title}: ${isBangla ? 'পর্ব' : 'Episode'} ${formatNumber(selectedEpisode.episode_number, isBangla)}, ${selectedEpisode.title}`
    : content.title;

  const hasPeople = !!content.directors?.length || !!content.cast_members?.length;
  const hasEpisodes = content.content_type === 'series' && !!content.seasons?.length;

  return (
    <div className="min-h-screen">
      {/* Player */}
      {showPlayer && (
        <div role="dialog" aria-modal="true" aria-label={videoTitle} className="fixed inset-0 z-[100] flex flex-col bg-black">
          <div className="flex h-14 flex-shrink-0 items-center gap-2 px-2 sm:px-4">
            <button
              type="button"
              onClick={() => setShowPlayer(false)}
              aria-label={isBangla ? 'ফিরে যান' : 'Back'}
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-surface-50 hover:bg-surface-50/10"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <h2 className="truncate font-semibold text-surface-50">{videoTitle}</h2>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center pb-14">
            <div className="w-full max-w-[calc((100svh-7rem)*16/9)]">
              <VideoPlayer
                key={videoSrc}
                src={videoSrc}
                poster={selectedEpisode?.thumbnail_url || content.poster_url || content.thumbnail_url || undefined}
                title={videoTitle}
                onStart={() => { if (user) recordWatch(user.id, content.id, selectedEpisode?.id); }}
                autoPlay
              />
            </div>
          </div>
        </div>
      )}

      {/* Backdrop, title and actions */}
      <section className={`relative z-10 flex items-end ${HERO_HEIGHT}`}>
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={imageError ? FALLBACK_IMAGE : (content.poster_url || content.thumbnail_url || FALLBACK_IMAGE)}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setImageError(true)}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/50 to-transparent" />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-surface-950/90 via-surface-950/30 to-transparent sm:block" />
        </div>

        <div className="relative w-full px-4 pt-nav sm:px-6 lg:px-8">
          <h1
            className="mb-3 max-w-4xl pt-8 text-4xl font-extrabold leading-[1.1] text-surface-50 sm:text-6xl lg:text-7xl"
            style={{ fontStretch: '75%' }}
          >
            {content.title}
          </h1>

          <ContentMeta content={content} className="mb-6" />

          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <button type="button" onClick={() => handlePlayVideo()} className="btn-primary col-span-2">
              <Play className="h-5 w-5 fill-current" />
              {t('content.watchNow')}
            </button>

            <button type="button" onClick={toggleWatchlist} aria-pressed={inWatchlist} className="btn-secondary !px-3 sm:!px-6">
              {inWatchlist ? <Check className="h-5 w-5 flex-shrink-0" /> : <Plus className="h-5 w-5 flex-shrink-0" />}
              {isBangla ? 'ওয়াচলিস্ট' : 'Watchlist'}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowShareMenu(!showShareMenu)}
                aria-expanded={showShareMenu}
                className="btn-secondary w-full !px-3 sm:!px-6"
              >
                <Share2 className="h-5 w-5" />
                {isBangla ? 'শেয়ার' : 'Share'}
              </button>
              {showShareMenu && (
                <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-lg border border-surface-700 bg-surface-900 py-1 shadow-2xl sm:left-0 sm:right-auto">
                  {[
                    { icon: Facebook, label: isBangla ? 'ফেসবুকে শেয়ার করুন' : 'Share on Facebook', onClick: shareOnFacebook },
                    { icon: MessageCircle, label: isBangla ? 'হোয়াটসঅ্যাপে শেয়ার করুন' : 'Share on WhatsApp', onClick: shareOnWhatsApp },
                    {
                      icon: copied ? Check : Copy,
                      label: copied ? (isBangla ? 'লিংক কপি হয়েছে' : 'Link copied') : (isBangla ? 'লিংক কপি করুন' : 'Copy link'),
                      onClick: copyLink,
                    },
                  ].map(({ icon: Icon, label, onClick }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={onClick}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-surface-50 hover:bg-surface-800"
                    >
                      <Icon className="h-5 w-5 flex-shrink-0 text-surface-300" />
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className={`grid gap-10 px-4 pt-10 sm:px-6 lg:gap-16 lg:px-8 ${hasPeople ? 'lg:grid-cols-[minmax(0,1fr)_20rem]' : ''}`}>
        <div className="min-w-0 space-y-10">
          {content.description && (
            <section>
              <h2 className="section-title mb-2">{t('content.synopsis')}</h2>
              <p className="max-w-[70ch] text-base leading-relaxed text-surface-200 sm:text-lg">{content.description}</p>
            </section>
          )}

          {hasEpisodes && (
            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="section-title">{t('content.episodes')}</h2>
                {content.seasons!.length > 1 && (
                  <div role="group" aria-label={t('content.season')} className="flex max-w-full gap-2 overflow-x-auto hide-scrollbar">
                    {content.seasons!.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={selectedSeason === s.season_number}
                        onClick={() => setSelectedSeason(s.season_number)}
                        className={`chip ${selectedSeason === s.season_number ? 'chip-active' : ''}`}
                      >
                        {t('content.season')} {formatNumber(s.season_number, isBangla)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!currentSeason?.episodes?.length && (
                <p className="text-surface-300">{isBangla ? 'এই সিজনের পর্ব এখনো আসেনি।' : 'No episodes in this season yet.'}</p>
              )}

              <ol className="-mx-2 space-y-1">
                {currentSeason?.episodes?.map((episode) => (
                  <li key={episode.id}>
                    <button
                      type="button"
                      onClick={() => handlePlayVideo(episode)}
                      className="group flex w-full items-start gap-4 rounded-lg p-2 text-left transition-colors hover:bg-surface-900"
                    >
                      <span className="relative block aspect-video w-32 flex-shrink-0 overflow-hidden rounded-md bg-surface-800 sm:w-48">
                        <img
                          src={episode.thumbnail_url || content.thumbnail_url || FALLBACK_IMAGE}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1.5 left-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-surface-950/80 transition-colors group-hover:bg-brand-500">
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-white text-white" />
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap gap-x-3 text-sm text-surface-400">
                          <span>{isBangla ? 'পর্ব' : 'Episode'} {formatNumber(episode.episode_number, isBangla)}</span>
                          {!!episode.duration_minutes && <span>{durationLabel(episode.duration_minutes, isBangla)}</span>}
                        </span>
                        <span className="block text-base font-semibold text-surface-50 sm:text-lg">{contentTitle(episode, isBangla)}</span>
                        {contentDescription(episode, isBangla) && (
                          <span className="mt-0.5 block max-w-[65ch] text-sm leading-relaxed text-surface-300 line-clamp-2">{contentDescription(episode, isBangla)}</span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        {hasPeople && (
          <aside className="space-y-8">
            {!!content.directors?.length && (
              <section>
                <h2 className="section-title mb-2">
                  {content.directors.length > 1 ? t('content.directors') : t('content.director')}
                </h2>
                <p className="text-base text-surface-200">{content.directors.map((d) => d.name).join(', ')}</p>
              </section>
            )}

            {!!content.cast_members?.length && (
              <section>
                <h2 className="section-title mb-3">{t('content.cast')}</h2>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-1">
                  {content.cast_members.map((cast) => (
                    <li key={cast.id} className="flex min-w-0 items-center gap-3">
                      <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-800">
                        {cast.image_url
                          ? <img src={cast.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                          : <User className="h-5 w-5 text-surface-500" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-surface-50">{cast.name}</span>
                        {cast.character_name && <span className="block truncate text-sm text-surface-400">{cast.character_name}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        )}
      </div>

      {content.genres && <SimilarContent genreId={content.genres.id} excludeId={content.id} />}

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

function SimilarContent({ genreId, excludeId }: { genreId: string; excludeId: string }) {
  const { t } = useLanguage();
  const [content, setContent] = useState<Content[]>([]);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from('content')
        .select('*, genres(*)')
        .eq('genre_id', genreId)
        .neq('id', excludeId)
        .limit(10);
      if (data) setContent(data as Content[]);
    };
    fetch();
  }, [genreId, excludeId]);

  if (content.length === 0) return <div className="pb-16" />;

  return (
    <section className="px-4 pb-16 pt-14 sm:px-6 lg:px-8">
      <h2 className="section-title mb-4">{t('content.similar')}</h2>
      <div className={LISTING_GRID}>
        {content.map((item) => <ContentCard key={item.id} content={item} />)}
      </div>
    </section>
  );
}
