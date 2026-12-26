import { Crown, Star } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { contentTypeLabel, durationLabel, formatNumber, genreName } from '../lib/content';
import type { Content } from '../types/database';

/** One line of facts about a title: premium, rating, type, genre, year, length, age rating. */
export default function ContentMeta({ content, className = '' }: { content: Content; className?: string }) {
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-base text-surface-200 ${className}`}>
      {content.is_premium && (
        <span className="inline-flex items-center gap-1.5 font-semibold text-logo">
          <Crown className="h-4 w-4" />
          {isBangla ? 'প্রিমিয়াম' : 'Premium'}
        </span>
      )}
      {!!content.imdb_rating && (
        <span className="inline-flex items-center gap-1 font-semibold text-surface-50">
          <Star className="h-4 w-4 text-logo fill-current" />
          {formatNumber(content.imdb_rating, isBangla)}
        </span>
      )}
      <span>{contentTypeLabel(content.content_type, isBangla)}</span>
      {content.genres && <span>{genreName(content.genres, isBangla)}</span>}
      {!!content.release_year && <span>{formatNumber(content.release_year, isBangla)}</span>}
      {!!content.duration_minutes && content.content_type !== 'series' && (
        <span>{durationLabel(content.duration_minutes, isBangla)}</span>
      )}
      {content.rating && <span className="rounded border border-surface-300/60 px-1.5 text-sm">{content.rating}</span>}
    </div>
  );
}
