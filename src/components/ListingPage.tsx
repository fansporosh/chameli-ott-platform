import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import ContentCard from './ContentCard';
import { useLanguage } from '../hooks/useLanguage';
import type { Content, Genre } from '../types/database';
import { genreName } from '../lib/content';

export const LISTING_GRID = 'grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 lg:grid-cols-4 xl:grid-cols-5';

interface PageHeaderProps {
  title: string;
  intro: string;
}

export function PageHeader({ title, intro }: PageHeaderProps) {
  return (
    <header className="mb-6 sm:mb-8">
      <h1 className="page-title">{title}</h1>
      <p className="mt-1 text-base text-surface-300 sm:text-lg">{intro}</p>
    </header>
  );
}

interface ListingPageProps extends PageHeaderProps {
  items: Content[];
  loading: boolean;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptyText?: string;
  genres?: Genre[];
  selectedGenre?: string | null;
  onSelectGenre?: (genreId: string | null) => void;
  /** Replaces the standard grid of cards. */
  children?: ReactNode;
}

/** Shared layout for the section pages. Each page keeps its own data loading. */
export default function ListingPage({
  title, intro, items, loading, emptyIcon: EmptyIcon, emptyTitle, emptyText,
  genres = [], selectedGenre = null, onSelectGenre, children,
}: ListingPageProps) {
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  return (
    <div className="min-h-screen px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <PageHeader title={title} intro={intro} />

      {onSelectGenre && (
        <div
          role="group"
          aria-label={isBangla ? 'জনরা' : 'Genre'}
          className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 py-1 hide-scrollbar sm:mx-0 sm:mb-8 sm:flex-wrap sm:px-0"
        >
          {[{ id: null, slug: '', name: isBangla ? 'সব' : 'All' }, ...genres].map((genre) => (
            <button
              key={genre.id ?? 'all'}
              type="button"
              aria-pressed={selectedGenre === genre.id}
              onClick={() => onSelectGenre(genre.id)}
              className={`chip ${selectedGenre === genre.id ? 'chip-active' : ''}`}
            >
              {genreName(genre, isBangla)}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className={LISTING_GRID} aria-hidden="true">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="skeleton aspect-video" />
              <div className="skeleton h-4" />
              <div className="skeleton h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="py-20 text-center">
          <EmptyIcon className="mx-auto mb-4 h-12 w-12 text-surface-500" />
          <h2 className="text-xl font-semibold text-surface-50">{emptyTitle}</h2>
          {emptyText && <p className="mt-1 text-surface-300">{emptyText}</p>}
        </div>
      ) : (
        children ?? (
          <div className={LISTING_GRID}>
            {items.map((item) => <ContentCard key={item.id} content={item} />)}
          </div>
        )
      )}
    </div>
  );
}
