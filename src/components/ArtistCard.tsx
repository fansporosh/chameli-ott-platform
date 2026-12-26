import { Link } from 'react-router-dom';
import ArtistPortrait from './ArtistPortrait';
import { useLanguage } from '../hooks/useLanguage';
import { artistName, artistPath } from '../lib/artists';
import type { Artist } from '../types/database';

interface ArtistCardProps {
  artist: Artist;
  note: string;
}

/** Portrait, name and one line about them. Opens the artist's page. */
export default function ArtistCard({ artist, note }: ArtistCardProps) {
  const { language } = useLanguage();
  const name = artistName(artist, language === 'bn');

  const card = (
    <>
      <div className="aspect-[4/5] overflow-hidden rounded-lg bg-surface-900">
        <div className="h-full w-full transition-transform duration-500 group-hover:scale-105">
          <ArtistPortrait name={name} imageUrl={artist.image_url} />
        </div>
      </div>
      <p className="mt-2 text-[0.9375rem] font-semibold leading-snug text-surface-50 underline-offset-4 group-hover:underline">{name}</p>
      <p className="text-sm leading-snug text-surface-400">{note}</p>
    </>
  );

  // Without a slug there is no page to open yet
  return artist.slug
    ? <Link to={artistPath(artist)} className="group block">{card}</Link>
    : <div>{card}</div>;
}
