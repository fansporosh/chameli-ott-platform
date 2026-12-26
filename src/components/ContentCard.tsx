import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Star, Crown, Flame } from 'lucide-react';
import type { Content } from '../types/database';

interface ContentCardProps {
  content: Content;
  variant?: 'default' | 'large' | 'hero';
  showProgress?: boolean;
  progress?: number;
}

export default function ContentCard({
  content,
  showProgress = false,
  progress = 0,
}: ContentCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [imageError, setImageError] = useState(false);

  const fallbackImage = 'https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=600';

  return (
    <Link
      to={`/${content.content_type === 'series' ? 'series' : 'movie'}/${content.slug}`}
      className="group relative flex-shrink-0 w-[200px] sm:w-[240px] inline-block"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Thumbnail — always 16:9 */}
      <div className="relative aspect-video rounded-xl overflow-hidden bg-surface-900 shadow-lg">
        <img
          src={imageError ? fallbackImage : (content.thumbnail_url || fallbackImage)}
          alt={content.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          onError={() => setImageError(true)}
          loading="lazy"
        />

        {/* Base gradient */}
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />

        {/* Hover overlay */}
        <div className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`} />

        {/* Play button */}
        <div className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}>
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/95 flex items-center justify-center shadow-2xl transform group-hover:scale-105 transition-transform">
            <Play className="w-5 h-5 fill-black text-black ml-0.5" />
          </div>
        </div>

        {/* Top badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {content.is_premium && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-gradient-to-r from-brand-600 to-brand-500 text-white text-[9px] font-bold rounded shadow-lg">
              <Crown className="w-2 h-2" />PREMIUM
            </span>
          )}
          {content.is_trending && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-gradient-to-r from-rose-600 to-orange-500 text-white text-[9px] font-bold rounded shadow-lg">
              <Flame className="w-2 h-2" />TRENDING
            </span>
          )}
        </div>

        {/* Rating */}
        {content.imdb_rating && (
          <div className="absolute top-2 right-2">
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-black/70 backdrop-blur-sm text-yellow-400 text-[9px] font-bold rounded">
              <Star className="w-2 h-2 fill-yellow-400" />
              {content.imdb_rating}
            </span>
          </div>
        )}

        {/* Genre on hover */}
        {content.genres && isHovered && (
          <div className="absolute bottom-2 left-2 right-2">
            <span className="inline-block px-1.5 py-0.5 bg-brand-500/80 text-white text-[9px] font-semibold rounded truncate max-w-full">
              {content.genres.name}
            </span>
          </div>
        )}

        {/* Progress bar */}
        {showProgress && progress > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-800/60">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-2 px-0.5">
        <h3 className="font-semibold text-white group-hover:text-brand-400 transition-colors line-clamp-1 text-sm leading-snug">
          {content.title}
        </h3>
        <div className="flex items-center gap-1.5 mt-0.5 text-xs text-surface-500">
          {content.release_year && <span>{content.release_year}</span>}
          {content.release_year && content.content_type && <span className="w-0.5 h-0.5 rounded-full bg-surface-600 inline-block" />}
          <span className="capitalize">
            {content.content_type === 'movie' ? 'Movie'
              : content.content_type === 'series' ? 'Series'
              : content.content_type}
          </span>
        </div>
      </div>
    </Link>
  );
}
