import { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import ContentCard from './ContentCard';
import type { Content } from '../types/database';

interface ContentRowProps {
  title: string;
  subtitle?: string;
  loadContent?: () => Promise<Content[]>;
  initialContent?: Content[];
  variant?: 'default' | 'large';
  showViewAll?: boolean;
  viewAllLink?: string;
  accentColor?: string;
}

/* variant prop kept for backwards-compat but ignored — all rows use 16:9 cards */

export default function ContentRow({
  title,
  subtitle,
  loadContent,
  initialContent = [],
  variant = 'default',
  showViewAll = false,
  viewAllLink,
  accentColor,
}: ContentRowProps) {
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
      scrollRef.current.scrollBy({ left: dir === 'left' ? -480 : 480, behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="py-5 sm:py-6">
        <div className="flex items-center justify-between mb-4 px-4 sm:px-6 lg:px-8">
          <div className="h-7 w-40 skeleton rounded" />
          <div className="h-5 w-16 skeleton rounded" />
        </div>
        <div className="flex gap-3 sm:gap-4 overflow-hidden px-4 sm:px-6 lg:px-8">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex-shrink-0 skeleton rounded-xl w-[200px] sm:w-[240px] aspect-video" />
          ))}
        </div>
      </div>
    );
  }

  if (error || content.length === 0) return null;

  return (
    <div className="relative py-5 sm:py-7 group/row">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {accentColor && (
            <div className={`w-1 h-6 rounded-full ${accentColor}`} />
          )}
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs sm:text-sm text-surface-500 mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {showViewAll && viewAllLink && (
          <Link
            to={viewAllLink}
            className="flex items-center gap-1 text-xs sm:text-sm text-brand-400 hover:text-brand-300 font-medium transition-colors group/link"
          >
            {content.length > 0 ? `সব দেখুন` : 'View All'}
            <ArrowRight className="w-3.5 h-3.5 group-hover/link:translate-x-0.5 transition-transform" />
          </Link>
        )}
      </div>

      {/* Left fade + arrow */}
      {showLeftArrow && (
        <>
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-surface-950 to-transparent z-10 pointer-events-none" />
          <button
            onClick={() => scroll('left')}
            className="absolute left-2 top-1/2 -translate-y-2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-800/90 hover:bg-surface-700 backdrop-blur-sm flex items-center justify-center shadow-xl border border-surface-700 opacity-0 group-hover/row:opacity-100 transition-all duration-200 hover:scale-110"
          >
            <ChevronLeft className="w-5 h-5 text-white" />
          </button>
        </>
      )}

      {/* Right fade + arrow */}
      {showRightArrow && (
        <>
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-surface-950 to-transparent z-10 pointer-events-none" />
          <button
            onClick={() => scroll('right')}
            className="absolute right-2 top-1/2 -translate-y-2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-800/90 hover:bg-surface-700 backdrop-blur-sm flex items-center justify-center shadow-xl border border-surface-700 opacity-0 group-hover/row:opacity-100 transition-all duration-200 hover:scale-110"
          >
            <ChevronRight className="w-5 h-5 text-white" />
          </button>
        </>
      )}

      {/* Scroll container */}
      <div
        ref={scrollRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto hide-scrollbar px-4 sm:px-6 lg:px-8 scroll-smooth"
      >
        {content.map((item) => (
          <ContentCard key={item.id} content={item} variant={variant} />
        ))}
        {/* Spacer for right fade */}
        <div className="flex-shrink-0 w-4" />
      </div>
    </div>
  );
}
