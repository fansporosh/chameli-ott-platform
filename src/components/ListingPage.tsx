import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import ContentCard from './ContentCard';
import EmptyState from './EmptyState';
import { useLanguage } from '../hooks/useLanguage';
import { genreName } from '../lib/content';
import type { Content, Genre } from '../types/database';

export const LISTING_GRID = 'grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 lg:grid-cols-4 xl:grid-cols-5';

interface PageHeaderProps {
  title: string;
  intro: string;
}

export function PageHeader({ title, intro }: PageHeaderProps) {
  return (
    <header className="mb-6 sm:mb-8">
      <h1 className="page-title">{title}</h1>
      <p className="mt-2 text-base text-surface-300 sm:text-lg">{intro}</p>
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
  /** Shown beside the genre buttons, for example a sort menu. */
  toolbar?: ReactNode;
  /** Replaces the standard grid of cards. */
  children?: ReactNode;
}

/** Shared layout for the section pages. Each page keeps its own data loading. */
export default function ListingPage({
  title, intro, items, loading, emptyIcon, emptyTitle, emptyText,
  genres = [], selectedGenre = null, onSelectGenre, toolbar, children,
}: ListingPageProps) {
  const { language } = useLanguage();
  const isBangla = language === 'bn';

  return (
    <div className="min-h-screen px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <PageHeader title={title} intro={intro} />

      {(onSelectGenre || toolbar) && (
        <div className="mb-6 flex flex-col gap-3 sm:mb-8 lg:flex-row lg:items-start lg:justify-between">
          {onSelectGenre && (
            <div role="group" aria-label={isBangla ? 'জনরা' : 'Genre'} className="chip-row">
              <button
                type="button"
                aria-pressed={!selectedGenre}
                onClick={() => onSelectGenre(null)}
                className={`chip ${selectedGenre ? '' : 'chip-active'}`}
              >
                {isBangla ? 'সব' : 'All'}
              </button>
              {genres.map((genre) => (
                <button
                  key={genre.id}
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
          {toolbar}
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
        <EmptyState icon={emptyIcon} title={emptyTitle} text={emptyText} />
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
