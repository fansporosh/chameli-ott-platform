import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Play, Info, Star, Crown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import { contentPath, contentTypeLabel, contentDescription, contentTitle, genreName } from '../lib/content';
import type { Content } from '../types/database';

const HERO_HEIGHT = 'h-[78svh] min-h-[32rem] max-h-[56rem]';

/** Movies play straight away; a series opens its page so the viewer can pick an episode. */
const watchPath = (content: Content) =>
  content.content_type === 'series' ? contentPath(content) : `/watch/${content.slug}`;

export default function HeroSection() {
  const [featured, setFeatured] = useState<Content[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState<Record<string, boolean>>({});
  const [transitioning, setTransitioning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { t, language } = useLanguage();
  const isBangla = language === 'bn';

  useEffect(() => {
    const fetchFeatured = async () => {
      const { data, error } = await supabase
        .from('content')
        .select('*, genres(*)')
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(8);

      if (!error && data) setFeatured(data as Content[]);
      setLoading(false);
    };
    fetchFeatured();
  }, []);

  const startAutoPlay = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      slideTo('next');
    }, 7000);
  };

  useEffect(() => {
    if (featured.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    startAutoPlay();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [featured.length, currentIndex]);

  const slideTo = (dir: 'next' | 'prev' | number) => {
    if (transitioning || featured.length === 0) return;
    setTransitioning(true);
    setTimeout(() => {
      if (typeof dir === 'number') {
        setCurrentIndex(dir);
      } else if (dir === 'next') {
        setCurrentIndex((p) => (p + 1) % featured.length);
      } else {
        setCurrentIndex((p) => (p - 1 + featured.length) % featured.length);
      }
      setTransitioning(false);
    }, 300);
  };

  if (loading) return <div className={`${HERO_HEIGHT} skeleton`} />;

  // Nothing to feature: leave room for the fixed navbar so the page doesn't slide under it
  if (featured.length === 0) return <div className="h-nav" aria-hidden="true" />;

  const current = featured[currentIndex];
  const fallback = 'https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=1600';
  const heroImage = imageError[current.id] ? fallback : (current.poster_url || current.thumbnail_url || fallback);
  const hours = Math.floor((current.duration_minutes || 0) / 60);
  const minutes = (current.duration_minutes || 0) % 60;

  return (
    <section
      aria-label={isBangla ? 'বাছাই করা কন্টেন্ট' : 'Featured titles'}
      className={`relative ${HERO_HEIGHT} flex items-end overflow-hidden`}
    >
      <div className={`absolute inset-0 transition-opacity duration-500 ${transitioning ? 'opacity-0' : 'opacity-100'}`}>
        <img
          key={current.id}
          src={heroImage}
          alt=""
          className="h-full w-full object-cover object-center"
          onError={() => setImageError((p) => ({ ...p, [current.id]: true }))}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/40 to-transparent" />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-surface-950/90 via-surface-950/30 to-transparent sm:block" />
      </div>

      <div className="relative flex w-full items-end justify-between gap-10 px-4 pb-6 pt-nav sm:px-6 sm:pb-10 lg:px-8">
        <div className={`min-w-0 max-w-2xl transition-opacity duration-300 ${transitioning ? 'opacity-0' : 'opacity-100'}`}>
          <h1
            className="mb-3 text-5xl font-extrabold leading-[1.05] text-surface-50 line-clamp-3 sm:text-7xl lg:text-8xl"
            style={{ fontStretch: '75%' }}
          >
            {contentTitle(current, isBangla)}
          </h1>

          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-base text-surface-200">
            {current.is_premium && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                <Crown className="h-4 w-4" />
                {isBangla ? 'প্রিমিয়াম' : 'Premium'}
              </span>
            )}
            {current.imdb_rating && (
              <span className="inline-flex items-center gap-1 font-semibold text-surface-50">
                <Star className="h-4 w-4 fill-current" />
                {current.imdb_rating}
              </span>
            )}
            <span>{contentTypeLabel(current.content_type, isBangla)}</span>
            {current.genres && <span>{genreName(current.genres, isBangla)}</span>}
            {current.release_year && <span>{current.release_year}</span>}
            {current.duration_minutes && current.content_type === 'movie' && (
              <span>{isBangla ? `${hours} ঘ. ${minutes} মি.` : `${hours}h ${minutes}m`}</span>
            )}
            {current.rating && (
              <span className="rounded border border-surface-300/60 px-1.5 text-sm">{current.rating}</span>
            )}
          </div>

          {contentDescription(current, isBangla) && (
            <p className="mb-6 max-w-xl text-base leading-relaxed text-surface-200 line-clamp-2 sm:line-clamp-3">
              {contentDescription(current, isBangla)}
            </p>
          )}

          <div className="flex items-center gap-3">
            <Link to={watchPath(current)} className="btn-primary flex-1 sm:flex-none">
              <Play className="h-5 w-5 fill-current" />
              {t('content.watchNow')}
            </Link>
            <Link to={contentPath(current)} className="btn-secondary flex-1 sm:flex-none">
              <Info className="h-5 w-5" />
              {t('content.moreInfo')}
            </Link>
          </div>

          {featured.length > 1 && (
            <div className="-mb-2 mt-3 flex lg:hidden">
              {featured.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={contentTitle(item, isBangla)}
                  aria-current={i === currentIndex}
                  onClick={() => { slideTo(i); startAutoPlay(); }}
                  className="flex h-8 flex-1 items-center px-0.5"
                >
                  <span className={`h-1 w-full rounded-full ${i === currentIndex ? 'bg-surface-50' : 'bg-surface-50/25'}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pick another title */}
        {featured.length > 1 && (
          <div className="hidden flex-shrink-0 gap-2 lg:flex">
            {featured.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={contentTitle(item, isBangla)}
                aria-current={i === currentIndex}
                onClick={() => { slideTo(i); startAutoPlay(); }}
                className={`aspect-[2/3] w-16 overflow-hidden rounded-md transition xl:w-20 ${
                  i === currentIndex ? 'ring-2 ring-surface-50 ring-offset-2 ring-offset-surface-950' : 'opacity-60 hover:opacity-100'
                }`}
              >
                <img src={item.thumbnail_url || item.poster_url || fallback} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
