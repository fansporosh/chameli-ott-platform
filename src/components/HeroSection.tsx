import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Play, Info, Star, Clock, ChevronLeft, ChevronRight, Plus, Volume2, VolumeX } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';

export default function HeroSection() {
  const [featured, setFeatured] = useState<Content[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState<Record<string, boolean>>({});
  const [transitioning, setTransitioning] = useState(false);
  const [muted] = useState(true);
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
    if (featured.length === 0) return;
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

  if (loading) {
    return (
      <div className="relative h-[75vh] sm:h-screen">
        <div className="absolute inset-0 skeleton" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-transparent to-transparent" />
      </div>
    );
  }

  if (featured.length === 0) return null;

  const current = featured[currentIndex];
  const fallback = 'https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=1600';
  const heroImage = imageError[current.id] ? fallback : (current.poster_url || current.thumbnail_url || fallback);

  const contentTypeLabel = () => {
    if (!isBangla) return current.content_type === 'movie' ? 'Movie' : current.content_type === 'series' ? 'Series' : current.content_type;
    return current.content_type === 'movie' ? 'মুভি' : current.content_type === 'series' ? 'সিরিজ' : current.content_type;
  };

  return (
    <div className="relative h-[75vh] sm:h-screen overflow-hidden group/hero">
      {/* Background */}
      <div className={`absolute inset-0 transition-opacity duration-500 ${transitioning ? 'opacity-0' : 'opacity-100'}`}>
        <img
          key={current.id}
          src={heroImage}
          alt={current.title}
          className="w-full h-full object-cover object-center scale-105"
          onError={() => setImageError((p) => ({ ...p, [current.id]: true }))}
        />
        {/* Multi-layer gradient for cinematic feel */}
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-transparent to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="relative h-full flex flex-col justify-end sm:justify-center pb-28 sm:pb-0">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className={`max-w-xl lg:max-w-2xl transition-all duration-500 ${transitioning ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>

            {/* Exclusive / Genre badge */}
            <div className="flex items-center gap-2 mb-3 sm:mb-4">
              {current.is_premium && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold tracking-wider bg-brand-500 text-white rounded-md">
                  PREMIUM
                </span>
              )}
              {current.genres && (
                <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold tracking-wider border border-white/30 text-white/80 rounded-md backdrop-blur-sm">
                  — {current.genres.name.toUpperCase()}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-none mb-3 sm:mb-4 tracking-tight drop-shadow-2xl">
              {current.title}
            </h1>

            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm sm:text-base text-white/75 mb-4 sm:mb-5">
              {current.imdb_rating && (
                <span className="flex items-center gap-1 text-yellow-400 font-semibold">
                  <Star className="w-4 h-4 fill-yellow-400" />
                  {current.imdb_rating}
                </span>
              )}
              {current.release_year && (
                <span className="px-2 py-0.5 rounded bg-white/10 text-white/80">{current.release_year}</span>
              )}
              <span className="px-2 py-0.5 rounded bg-white/10 text-white/80">{contentTypeLabel()}</span>
              {current.duration_minutes && current.content_type === 'movie' && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {Math.floor(current.duration_minutes / 60)}h {current.duration_minutes % 60}m
                </span>
              )}
              {current.rating && (
                <span className="px-2 py-0.5 rounded border border-white/30 text-white/70 text-xs font-medium">{current.rating}</span>
              )}
            </div>

            {/* Description */}
            {current.description && (
              <p className="text-sm sm:text-base text-white/65 mb-6 sm:mb-8 line-clamp-2 sm:line-clamp-3 leading-relaxed max-w-lg">
                {current.description}
              </p>
            )}

            {/* CTA Buttons */}
            <div className="flex items-center gap-3">
              <Link
                to={`/${current.content_type === 'series' ? 'series' : 'movie'}/${current.slug}`}
                className="inline-flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-3.5 bg-white hover:bg-white/90 text-black font-bold text-sm sm:text-base rounded-lg transition-all duration-200 shadow-2xl hover:scale-105 active:scale-100"
              >
                <Play className="w-5 h-5 fill-black" />
                {t('content.watchNow')}
              </Link>
              <Link
                to={`/${current.content_type === 'series' ? 'series' : 'movie'}/${current.slug}`}
                className="inline-flex items-center gap-2 px-5 sm:px-7 py-3 sm:py-3.5 bg-white/15 hover:bg-white/25 text-white font-semibold text-sm sm:text-base rounded-lg backdrop-blur-sm transition-all duration-200 border border-white/20"
              >
                <Info className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                {t('content.moreInfo')}
              </Link>
              <button className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 transition-all duration-200">
                <Plus className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide Thumbnails Strip - desktop only */}
      {featured.length > 1 && (
        <div className="absolute bottom-6 right-6 hidden lg:flex items-end gap-2.5">
          {featured.map((item, i) => {
            const img = item.poster_url || item.thumbnail_url || fallback;
            return (
              <button
                key={item.id}
                onClick={() => { slideTo(i); startAutoPlay(); }}
                className={`relative rounded-lg overflow-hidden transition-all duration-300 border-2 ${
                  i === currentIndex
                    ? 'w-24 h-14 border-brand-500 shadow-lg shadow-brand-500/40'
                    : 'w-16 h-10 border-transparent opacity-50 hover:opacity-80'
                }`}
              >
                <img src={img} alt={item.title} className="w-full h-full object-cover" />
              </button>
            );
          })}
        </div>
      )}

      {/* Nav arrows */}
      {featured.length > 1 && (
        <>
          <button
            onClick={() => { slideTo('prev'); startAutoPlay(); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center transition-all duration-200 opacity-0 group-hover/hero:opacity-100 border border-white/20"
          >
            <ChevronLeft className="w-5 h-5 text-white" />
          </button>
          <button
            onClick={() => { slideTo('next'); startAutoPlay(); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center transition-all duration-200 opacity-0 group-hover/hero:opacity-100 border border-white/20"
            style={{ right: '1rem' }}
          >
            <ChevronRight className="w-5 h-5 text-white" />
          </button>
        </>
      )}

      {/* Progress dots - mobile */}
      {featured.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 lg:hidden flex items-center gap-1.5">
          {featured.map((_, i) => (
            <button
              key={i}
              onClick={() => { slideTo(i); startAutoPlay(); }}
              className={`rounded-full transition-all duration-300 ${
                i === currentIndex ? 'w-6 h-1.5 bg-brand-500' : 'w-1.5 h-1.5 bg-white/40'
              }`}
            />
          ))}
        </div>
      )}

      {/* Muted indicator */}
      <button className="absolute top-24 right-4 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center border border-white/20 opacity-0 group-hover/hero:opacity-100 transition-opacity">
        {muted ? <VolumeX className="w-4 h-4 text-white" /> : <Volume2 className="w-4 h-4 text-white" />}
      </button>
    </div>
  );
}
