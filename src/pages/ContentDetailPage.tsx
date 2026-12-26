import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Play, Star, Clock, Calendar, Users, Heart, Share2, ListPlus, ChevronLeft, Facebook, MessageCircle, Copy, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { recordWatch } from '../lib/watchHistory';
import type { Content, Season, Episode, CastMember, Director, ContentWithRelations } from '../types/database';
import VideoPlayer from '../components/VideoPlayer';
import ContentCard from '../components/ContentCard';

export default function ContentDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [content, setContent] = useState<ContentWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [imageError, setImageError] = useState(false);
  const [showPlayer, setShowPlayer] = useState(false);
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);

  const isBangla = language === 'bn';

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
    if (!user || !content) return;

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
    const text = `${content?.title} - চামেলিতে দেখুন: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    setShowShareMenu(false);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    setShowShareMenu(false);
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

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="h-[60vh] skeleton" />
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="h-10 w-2/3 skeleton mb-4" />
          <div className="h-6 w-1/3 skeleton mb-8" />
          <div className="h-24 skeleton" />
        </div>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">{error || 'Not Found'}</h1>
          <p className="text-surface-400 mb-6">
            {isBangla ? 'আপনি যে কন্টেন্ট খুঁজছেন তা নেই।' : "The content you're looking for doesn't exist."}
          </p>
          <Link to="/" className="btn-primary">
            {isBangla ? 'হোমে যান' : 'Go Home'}
          </Link>
        </div>
      </div>
    );
  }

  const fallbackImage = 'https://images.pexels.com/photos/3314815/pexels-photo-3314815.jpeg?auto=compress&cs=tinysrgb&w=1200';
  const duration = content.duration_minutes
    ? `${Math.floor(content.duration_minutes / 60)}h ${content.duration_minutes % 60}m`
    : null;

  const currentSeason = content.seasons?.find((s) => s.season_number === selectedSeason);
  const videoSrc = selectedEpisode?.video_url || content.video_url || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
  const videoTitle = selectedEpisode
    ? `${content.title} - S${selectedSeason}E${selectedEpisode.episode_number}: ${selectedEpisode.title}`
    : content.title;

  return (
    <div className="min-h-screen">
      {/* Video Player Modal */}
      {showPlayer && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
            <button
              onClick={() => setShowPlayer(false)}
              className="flex items-center gap-2 text-white hover:text-brand-400 transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
              <span>{isBangla ? 'ফিরে যান' : 'Back'}</span>
            </button>
            <h3 className="text-white font-medium truncate max-w-md">{videoTitle}</h3>
            <div className="w-24" />
          </div>

          {/* Player */}
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="w-full max-w-6xl">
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

      {/* Backdrop */}
      <div className="relative h-[50vh] sm:h-[60vh]">
        <img
          src={imageError ? fallbackImage : (content.poster_url || content.thumbnail_url || fallbackImage)}
          alt={content.title}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-surface-950 via-transparent to-transparent" />

        {/* Play Button Overlay */}
        <button
          onClick={() => handlePlayVideo()}
          className="absolute inset-0 flex items-center justify-center group"
        >
          <div className="w-24 h-24 rounded-full bg-brand-500/90 backdrop-blur-sm flex items-center justify-center shadow-2xl shadow-brand-500/30 group-hover:scale-110 transition-transform">
            <Play className="w-12 h-12 text-white fill-white ml-1" />
          </div>
        </button>
      </div>

      {/* Content */}
      <div className="relative -mt-48 z-10 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Poster */}
          <div className="hidden md:block flex-shrink-0 -mt-32">
            <div className="w-64 rounded-xl overflow-hidden shadow-2xl border border-surface-700 hover:shadow-brand-500/20 transition-shadow">
              <img
                src={imageError ? fallbackImage : (content.thumbnail_url || fallbackImage)}
                alt={content.title}
                className="w-full h-auto"
              />
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            {/* Title */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
              {content.title}
            </h1>

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-3 text-sm sm:text-base text-surface-300 mb-6">
              {content.imdb_rating && (
                <span className="flex items-center gap-1 text-yellow-400">
                  <Star className="w-5 h-5 fill-yellow-400" />
                  {content.imdb_rating}
                </span>
              )}
              <span className="capitalize">
                {content.content_type === 'movie'
                  ? (isBangla ? 'মুভি' : 'Movie')
                  : content.content_type === 'series'
                  ? (isBangla ? 'ওয়েব সিরিজ' : 'Web Series')
                  : content.content_type}
              </span>
              {content.release_year && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {content.release_year}
                </span>
              )}
              {duration && content.content_type === 'movie' && (
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {duration}
                </span>
              )}
              {content.rating && (
                <span className="px-2 py-0.5 bg-surface-800 rounded text-xs">{content.rating}</span>
              )}
              {content.is_premium && (
                <span className="px-2 py-0.5 bg-brand-500/20 text-brand-400 rounded text-xs font-medium">
                  Premium
                </span>
              )}
            </div>

            {/* Genres */}
            {content.genres && (
              <div className="mb-6">
                <span className="px-3 py-1 bg-brand-500/20 text-brand-400 rounded-full text-sm font-medium">
                  {content.genres.name}
                </span>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <button
                onClick={() => handlePlayVideo()}
                className="btn-primary text-lg px-8 py-4"
              >
                <Play className="w-5 h-5 fill-white" />
                {t('content.watchNow')}
              </button>

              <button
                onClick={toggleWatchlist}
                className={`btn-secondary ${inWatchlist ? 'text-brand-400 border-brand-500' : ''}`}
              >
                {inWatchlist ? (
                  <>
                    <Heart className="w-5 h-5 fill-brand-400" />
                    {t('content.inWatchlist')}
                  </>
                ) : (
                  <>
                    <ListPlus className="w-5 h-5" />
                    {t('content.addToWatchlist')}
                  </>
                )}
              </button>

              {/* Share Button */}
              <div className="relative">
                <button
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  className="btn-secondary gap-2"
                >
                  <Share2 className="w-5 h-5" />
                  <span className="hidden sm:inline">{isBangla ? 'শেয়ার' : 'Share'}</span>
                </button>
                {showShareMenu && (
                  <div className="absolute top-full mt-2 right-0 w-52 glass rounded-xl shadow-2xl z-50 overflow-hidden border border-surface-700 animate-fade-in">
                    <button
                      onClick={shareOnFacebook}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-surface-800 transition-colors"
                    >
                      <Facebook className="w-5 h-5 text-blue-500" />
                      Facebook-এ শেয়ার
                    </button>
                    <button
                      onClick={shareOnWhatsApp}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-surface-800 transition-colors"
                    >
                      <MessageCircle className="w-5 h-5 text-green-500" />
                      WhatsApp-এ শেয়ার
                    </button>
                    <button
                      onClick={copyLink}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-surface-800 transition-colors border-t border-surface-700"
                    >
                      {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5 text-surface-400" />}
                      {copied ? (isBangla ? 'কপি হয়েছে!' : 'Copied!') : (isBangla ? 'লিংক কপি করুন' : 'Copy Link')}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            {content.description && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-white mb-2">
                  {t('content.synopsis')}
                </h3>
                <p className="text-surface-300 leading-relaxed">{content.description}</p>
              </div>
            )}

            {/* Directors */}
            {content.directors && content.directors.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-2">
                  {content.directors.length > 1 ? t('content.directors') : t('content.director')}
                </h3>
                <p className="text-surface-300">{content.directors.map((d) => d.name).join(', ')}</p>
              </div>
            )}

            {/* Cast */}
            {content.cast_members && content.cast_members.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-white mb-3">{t('content.cast')}</h3>
                <div className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar">
                  {content.cast_members.map((cast) => (
                    <div key={cast.id} className="flex-shrink-0 text-center">
                      <div className="w-20 h-20 rounded-full overflow-hidden bg-surface-800 mb-2">
                        {cast.image_url ? (
                          <img src={cast.image_url} alt={cast.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Users className="w-8 h-8 text-surface-600" />
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-white font-medium">{cast.name}</p>
                      {cast.character_name && (
                        <p className="text-xs text-surface-400">{cast.character_name}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Seasons & Episodes */}
        {content.content_type === 'series' && content.seasons && content.seasons.length > 0 && (
          <div className="mt-12">
            <div className="flex items-center gap-4 mb-6">
              <h2 className="text-2xl font-bold text-white">{t('content.episodes')}</h2>
              {content.seasons.length > 1 && (
                <select
                  value={selectedSeason}
                  onChange={(e) => setSelectedSeason(Number(e.target.value))}
                  className="px-4 py-2 bg-surface-800 border border-surface-700 rounded-lg text-white focus:outline-none focus:border-brand-500"
                >
                  {content.seasons.map((s) => (
                    <option key={s.id} value={s.season_number}>
                      {t('content.season')} {s.season_number}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-4">
              {currentSeason?.episodes?.map((episode) => (
                <div
                  key={episode.id}
                  onClick={() => handlePlayVideo(episode)}
                  className="flex gap-4 p-4 rounded-xl bg-surface-900/50 border border-surface-800 hover:border-brand-500/50 hover:bg-surface-900 transition-all cursor-pointer group"
                >
                  <div className="relative w-40 sm:w-48 flex-shrink-0">
                    <div className="aspect-video rounded-lg overflow-hidden bg-surface-800">
                      {episode.thumbnail_url ? (
                        <img src={episode.thumbnail_url} alt={episode.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : content.thumbnail_url ? (
                        <img src={content.thumbnail_url} alt={episode.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-surface-800">
                          <Play className="w-8 h-8 text-surface-600 group-hover:text-brand-500 transition-colors" />
                        </div>
                      )}
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-12 h-12 rounded-full bg-brand-500 flex items-center justify-center shadow-lg">
                        <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                      </div>
                    </div>
                    <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/70 text-white text-xs">
                      {episode.duration_minutes ? `${episode.duration_minutes}m` : '45m'}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-brand-400 text-sm font-medium">
                        {isBangla ? 'পর্ব' : 'Episode'} {episode.episode_number}
                      </span>
                      {episode.duration_minutes && (
                        <span className="text-surface-500 text-sm">• {episode.duration_minutes} {isBangla ? 'মিনিট' : 'min'}</span>
                      )}
                    </div>
                    <h3 className="font-semibold text-white mb-2 group-hover:text-brand-400 transition-colors">{episode.title}</h3>
                    {episode.description && (
                      <p className="text-sm text-surface-400 line-clamp-2">{episode.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Similar Content */}
        <div className="mt-16 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6">{t('content.similar')}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {content.genres && (
              <SimilarContent genreId={content.genres.id} excludeId={content.id} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SimilarContent({ genreId, excludeId }: { genreId: string; excludeId: string }) {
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

  return (
    <>
      {content.map((item) => (
        <ContentCard key={item.id} content={item} />
      ))}
    </>
  );
}
