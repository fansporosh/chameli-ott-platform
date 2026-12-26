import { useEffect, useState } from 'react';
import ArtistCard from './ArtistCard';
import { useLanguage } from '../hooks/useLanguage';
import { creditText, fetchContentArtists, type CreditedArtist } from '../lib/artists';

/** Everyone who worked on a title, each linking to their own page. */
export default function ContentArtists({ contentId, className = '' }: { contentId: string; className?: string }) {
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const [people, setPeople] = useState<CreditedArtist[]>([]);

  useEffect(() => {
    let current = true;
    setPeople([]);
    fetchContentArtists(contentId)
      .then((result) => { if (current) setPeople(result); })
      .catch((err) => console.error('Error fetching artists:', err));
    return () => { current = false; };
  }, [contentId]);

  if (people.length === 0) return null;

  return (
    <section className={className}>
      <h2 className="section-title mb-3">{isBangla ? 'শিল্পী ও কলাকুশলী' : 'Cast and crew'}</h2>
      <ul className="flex gap-3 overflow-x-auto pb-2 hide-scrollbar sm:gap-4">
        {people.map(({ artist, credits }) => (
          <li key={artist.id} className="w-28 flex-shrink-0 sm:w-32">
            <ArtistCard artist={artist} note={creditText(credits, isBangla)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
