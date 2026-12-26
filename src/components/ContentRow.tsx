import { useRef, useState, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ContentCard from './ContentCard';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';

/** Horizontal scroller that lines up with the page gutters. */
export const ROW_SCROLLER = 'flex gap-3 sm:gap-4 overflow-x-auto hide-scrollbar px-4 sm:px-6 lg:px-8 scroll-px-4 sm:scroll-px-6 lg:scroll-px-8';

interface SectionHeaderProps {
  title: string;
  viewAllLink?: string;
  viewAllLabel?: string;
  badge?: ReactNode;
}

export function SectionHeader({ title, viewAllLink, viewAllLabel, badge }: SectionHeaderProps) {
  const { t } = useLanguage();
  return (
    <div className="mb-3 flex items-center justify-between gap-4 px-4 sm:mb-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <h2 className="section-title">{title}</h2>
        {badge}
      </div>
      {viewAllLink && (
        <Link to={viewAllLink} className="flex-shrink-0 text-sm font-medium text-surface-300 underline-offset-4 hover:text-surface-50 hover:underline">
          {viewAllLabel || t('button.viewAll')}
        </Link>
      )}
    </div>
  );
}

interface ContentRowProps {
  title: string;
  loadContent?: () => Promise<Content[]>;
  initialContent?: Content[];
  showViewAll?: boolean;
  viewAllLink?: string;
}

const CARD_WIDTH = 'w-[70vw] max-w-[17rem] flex-shrink-0 sm:w-64';

export default function ContentRow({
  title,
  loadContent,
  initialContent = [],
  showViewAll = false,
  viewAllLink,
}: ContentRowProps) {
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const [content, setContent] = useState<Content[]>(initialContent);
  const [loading, setLoading] = useState(!initialContent.length);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

  useEffect(() => {
    if (loadContent) {
      loadContent()
        .then((data) => { setContent(data); setLoading(false); })
        .catch((err) => { setError(err.message); setLoading(false); });
    }
  }, [loadContent]);

  const checkArrows = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 20);
      setShowRightArrow(scrollLeft + clientWidth < scrollWidth - 20);
    }
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.addEventListener('scroll', checkArrows, { passive: true });
      checkArrows();
      return () => el.removeEventListener('scroll', checkArrows);
    }
  }, [content]);

  const scroll = (dir: 'left' | 'right') => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: scrollRef.current.clientWidth * (dir === 'left' ? -0.8 : 0.8), behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="py-5 sm:py-7" aria-hidden="true">
        <div className="mb-4 px-4 sm:px-6 lg:px-8">
          <div className="h-7 w-40 skeleton" />
        </div>
        <div className="flex gap-3 overflow-hidden px-4 sm:gap-4 sm:px-6 lg:px-8">
          {[...Array(6)].map((_, i) => (
            <div key={i} className={`${CARD_WIDTH} skeleton aspect-video`} />
          ))}
        </div>
      </div>
    );
  }

  if (error || content.length === 0) return null;

  // Phones and tablets swipe; the arrows are for a mouse or keyboard
  const arrowClass = 'absolute inset-y-0 z-10 hidden w-12 items-center justify-center bg-surface-950/80 text-surface-50 opacity-0 transition-opacity hover:bg-surface-950 focus-visible:opacity-100 group-hover/row:opacity-100 lg:flex';

  return (
    <section className="group/row py-5 sm:py-7">
      <SectionHeader title={title} viewAllLink={showViewAll ? viewAllLink : undefined} />
      <div className="relative">
        {showLeftArrow && (
          <button type="button" onClick={() => scroll('left')} aria-label={isBangla ? 'আগেরগুলো' : 'Previous titles'} className={`${arrowClass} left-0`}>
            <ChevronLeft className="h-7 w-7" />
          </button>
        )}
        {showRightArrow && (
          <button type="button" onClick={() => scroll('right')} aria-label={isBangla ? 'পরেরগুলো' : 'More titles'} className={`${arrowClass} right-0`}>
            <ChevronRight className="h-7 w-7" />
          </button>
        )}
        <div ref={scrollRef} className={ROW_SCROLLER}>
          {content.map((item) => (
            <div key={item.id} className={CARD_WIDTH}>
              <ContentCard content={item} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
