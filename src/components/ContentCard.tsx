import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Play, Star } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { contentPath, contentTypeLabel, FALLBACK_IMAGE, formatNumber, contentTitle } from '../lib/content';
import type { Content } from '../types/database';

interface ContentCardProps {
  content: Content;
  showProgress?: boolean;
  progress?: number;
  /** Shown under the title's facts */
  note?: string;
}

/** Fills its container, so rows and grids decide the width. */
export default function ContentCard({ content, showProgress = false, progress = 0, note }: ContentCardProps) {
  const [imageError, setImageError] = useState(false);
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  return (
    <Link to={contentPath(content)} className="group block w-full min-w-0">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-surface-900">
        <img
          src={imageError ? FALLBACK_IMAGE : (content.thumbnail_url || FALLBACK_IMAGE)}
          alt=""
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={() => setImageError(true)}
          loading="lazy"
        />

        <div className="absolute inset-0 flex items-center justify-center bg-surface-950/40 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-50">
            <Play className="ml-0.5 h-5 w-5 fill-surface-950 text-surface-950" />
          </span>
        </div>

        {content.is_premium && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-surface-950/80 px-1.5 py-0.5 text-xs font-semibold text-logo">
            <Crown className="h-3 w-3" />
            {isBangla ? 'প্রিমিয়াম' : 'Premium'}
          </span>
        )}

        {showProgress && progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-surface-50/30">
            <div className="h-full bg-brand-500" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
        )}
      </div>

      <h3 className="mt-2 truncate text-[0.9375rem] font-semibold leading-snug text-surface-50">{contentTitle(content, isBangla)}</h3>
      <p className="flex items-center gap-2.5 text-sm text-surface-400">
        <span className="truncate">{contentTypeLabel(content.content_type, isBangla)}</span>
        {!!content.release_year && <span>{formatNumber(content.release_year, isBangla)}</span>}
        {!!content.imdb_rating && (
          <span className="inline-flex items-center gap-1">
            <Star className="h-3 w-3 text-logo fill-current" />
            {formatNumber(content.imdb_rating, isBangla)}
          </span>
        )}
      </p>
      {note && <p className="line-clamp-2 text-sm text-surface-200">{note}</p>}
    </Link>
  );
}
