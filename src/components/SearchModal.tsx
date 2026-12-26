import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, Loader2, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import { contentPath, contentTypeLabel, contentTitle } from '../lib/content';
import { artistName, artistPath, searchArtists } from '../lib/artists';
import ArtistPortrait from './ArtistPortrait';
import type { Artist, Content } from '../types/database';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export default function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Content[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
    if (!open) {
      setQuery('');
      setResults([]);
      setArtists([]);
    }
  }, [open]);

  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved).slice(0, 5));
    }
  }, []);

  const searchContent = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setArtists([]);
      return;
    }

    setLoading(true);
    try {
      const search = (columns: string[]) => supabase
        .from('content')
        .select('*, genres(*)')
        .or(columns.map((column) => `${column}.ilike.%${searchQuery}%`).join(','))
        .limit(10);

      const artistSearch = searchArtists(searchQuery);
      let { data, error } = await search(['title', 'description', 'title_en', 'description_en']);
      // The English columns are missing until migration 011 has run
      if (error) ({ data, error } = await search(['title', 'description']));

      if (!error && data) {
        setResults(data as Content[]);
      }
      setArtists(await artistSearch);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (query) {
        searchContent(query);
      }
    }, 300);

    return () => clearTimeout(debounce);
  }, [query, searchContent]);

  const handleSelect = (term: string) => {
    const updated = [term, ...recentSearches.filter((s) => s !== term)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
    setQuery(term);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-20 px-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl glass rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
        {/* Search Input */}
        <div className="flex items-center gap-3 p-4 border-b border-surface-700">
          {loading ? (
            <Loader2 className="w-5 h-5 text-brand-500 animate-spin" />
          ) : (
            <Search className="w-5 h-5 text-surface-400" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isBangla ? 'মুভি, নাটক বা শিল্পী খুঁজুন' : 'Search movies, natok or artists'}
            className="flex-1 bg-transparent text-white placeholder-surface-400 outline-none text-lg"
          />
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-800 transition-colors"
          >
            <X className="w-5 h-5 text-surface-400" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto">
          {query && artists.length > 0 && (
            <ul className="flex gap-3 overflow-x-auto px-5 pt-4 hide-scrollbar">
              {artists.map((artist) => (
                <li key={artist.id} className="w-20 flex-shrink-0">
                  <Link to={artistPath(artist)} onClick={() => handleSelect(query)} className="group block">
                    <div className="aspect-[4/5] overflow-hidden rounded-lg">
                      <ArtistPortrait name={artistName(artist, isBangla)} imageUrl={artist.image_url} />
                    </div>
                    <p className="mt-1.5 text-sm font-medium leading-snug text-white underline-offset-4 group-hover:underline">{artistName(artist, isBangla)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {query && results.length > 0 && (
            <div className="p-2">
              {results.map((item) => (
                <Link
                  key={item.id}
                  to={contentPath(item)}
                  onClick={() => handleSelect(query)}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-800/50 transition-colors"
                >
                  <div className="w-16 h-10 rounded-lg bg-surface-800 overflow-hidden flex-shrink-0">
                    {item.thumbnail_url && (
                      <img
                        src={item.thumbnail_url}
                        alt={contentTitle(item, isBangla)}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-white truncate">{contentTitle(item, isBangla)}</h4>
                    <p className="flex gap-2.5 text-sm text-surface-400">
                      <span>{contentTypeLabel(item.content_type, isBangla)}</span>
                      {item.release_year && <span>{item.release_year}</span>}
                    </p>
                  </div>
                  {item.is_premium && (
                    <span className="px-2 py-1 text-xs font-medium bg-brand-500/20 text-brand-400 rounded">
                      {isBangla ? 'প্রিমিয়াম' : 'Premium'}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}

          {query && !loading && results.length === 0 && artists.length === 0 && (
            <div className="p-8 text-center text-surface-400">
              {isBangla ? `“${query}” নামে কিছু পাওয়া যায়নি` : `No results found for “${query}”`}
            </div>
          )}

          {!query && recentSearches.length > 0 && (
            <div className="p-4">
              <h3 className="flex items-center gap-2 text-sm font-medium text-surface-400 mb-3">
                <Clock className="w-4 h-4" />
                {isBangla ? 'সাম্প্রতিক সার্চ' : 'Recent searches'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term, idx) => (
                  <button
                    key={idx}
                    onClick={() => setQuery(term)}
                    className="px-3 py-1.5 text-sm bg-surface-800 text-surface-300 rounded-full hover:bg-surface-700 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
