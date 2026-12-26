import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import ArtistCard from '../components/ArtistCard';
import ArtistPortrait from '../components/ArtistPortrait';
import ContentCard from '../components/ContentCard';
import { LISTING_GRID } from '../components/ListingPage';
import { useLanguage } from '../hooks/useLanguage';
import { artistBio, artistName, creditText, fetchArtistProfile, jobLabel, type ArtistProfile } from '../lib/artists';
import { contentPath, contentTitle, contentTypeLabel } from '../lib/content';
import type { ContentType } from '../types/database';

export default function ArtistPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  // A new artist starts with a fresh page, not the last one's filter
  return <ArtistView key={slug} slug={slug} />;
}

function ArtistView({ slug }: { slug: string }) {
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const [profile, setProfile] = useState<ArtistProfile | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [type, setType] = useState<ContentType | null>(null);

  useEffect(() => {
    let current = true;
    fetchArtistProfile(slug)
      .then((result) => {
        if (!current) return;
        setProfile(result);
        setStatus(result ? 'ready' : 'missing');
      })
      .catch((err) => {
        console.error('Error fetching artist:', err);
        if (current) setStatus('error');
      });
    return () => { current = false; };
  }, [slug]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen flex-col gap-6 px-4 pt-24 sm:flex-row sm:px-6 lg:gap-10 lg:px-8 lg:pt-32" aria-hidden="true">
        <div className="skeleton aspect-[4/5] w-40 flex-shrink-0 sm:h-fit sm:w-56 lg:w-72" />
        <div className="w-full max-w-xl space-y-4 sm:pt-10">
          <div className="skeleton h-14 w-3/4" />
          <div className="skeleton h-5 w-1/3" />
          <div className="skeleton h-24" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 pt-24 text-center">
        <h1 className="text-2xl font-bold text-surface-50">
          {status === 'error'
            ? (isBangla ? 'শিল্পীর পেজটি লোড হয়নি' : 'This page did not load')
            : (isBangla ? 'এই শিল্পীকে পাওয়া যায়নি' : 'Artist not found')}
        </h1>
        <p className="mt-2 text-surface-300">
          {status === 'error'
            ? (isBangla ? 'ইন্টারনেট সংযোগ দেখে পেজটি আবার খুলুন।' : 'Check your connection, then open the page again.')
            : (isBangla ? 'সার্চে নাম লিখে খুঁজে দেখুন।' : 'Try searching for the name.')}
        </p>
        <Link to="/" className="btn-secondary mt-6">{isBangla ? 'হোমে যান' : 'Go to home'}</Link>
      </div>
    );
  }

  const { artist, works, partners } = profile;
  const name = artistName(artist, isBangla);
  const bio = artistBio(artist, isBangla);
  const number = (n: number) => n.toLocaleString(isBangla ? 'bn-BD' : 'en-US', { useGrouping: false });

  // Most frequent first, for the jobs under the name and the filter buttons
  const byCount = <T,>(values: T[]) => {
    const counts = new Map<T, number>();
    values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
    return [...counts].sort((a, b) => b[1] - a[1]);
  };
  const jobs = byCount(works.flatMap((work) => work.credits.map((credit) => jobLabel(credit.job, isBangla))));
  const types = byCount(works.map((work) => work.content.content_type));
  const shown = type ? works.filter((work) => work.content.content_type === type) : works;
  const latest = works[0]?.content;
  const backdrop = latest && (latest.poster_url || latest.thumbnail_url);

  return (
    <div className="min-h-screen pb-16">
      <header className="relative isolate overflow-hidden">
        {backdrop && (
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            <img src={backdrop} alt="" className="h-full w-full object-cover opacity-70" />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/75 to-surface-950/30" />
          </div>
        )}
        <div className="flex flex-col gap-5 px-4 pb-8 pt-24 sm:flex-row sm:items-end sm:gap-8 sm:px-6 lg:gap-10 lg:px-8 lg:pb-12 lg:pt-32">
          <div className="aspect-[4/5] w-40 flex-shrink-0 overflow-hidden rounded-lg bg-surface-900 shadow-2xl shadow-black/50 sm:w-56 lg:w-72">
            <ArtistPortrait name={name} imageUrl={artist.image_url} />
          </div>
          <div className="min-w-0">
            <h1 className="page-title sm:text-6xl lg:text-7xl">{name}</h1>
            {jobs.length > 0 && (
              <p className="mt-2 text-lg font-medium text-surface-200 sm:text-xl">{jobs.map(([job]) => job).join(', ')}</p>
            )}
            {bio && <p className="mt-4 max-w-2xl text-base leading-relaxed text-surface-200 sm:text-lg">{bio}</p>}
            {latest && (
              <Link to={contentPath(latest)} className="btn-primary mt-6">
                <Play className="h-5 w-5 flex-shrink-0 fill-current" />
                {isBangla ? `সর্বশেষ কাজ: ${contentTitle(latest, true)}` : `Latest: ${contentTitle(latest, false)}`}
              </Link>
            )}
          </div>
        </div>
      </header>

      <section className="px-4 pt-6 sm:px-6 lg:px-8">
        <h2 className="section-title">{isBangla ? `${name}-এর সব কাজ` : `Everything with ${name}`}</h2>

        {works.length === 0 && (
          <p className="mt-2 text-surface-300">
            {isBangla ? 'এখনো কোনো কাজ যোগ হয়নি।' : 'No titles have been added yet.'}
          </p>
        )}

        {types.length > 1 && (
          <div
            role="group"
            aria-label={isBangla ? 'কাজের ধরন' : 'Type of title'}
            className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 hide-scrollbar sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {([[null, works.length], ...types] as [ContentType | null, number][]).map(([value, count]) => (
              <button
                key={value ?? 'all'}
                type="button"
                aria-pressed={type === value}
                onClick={() => setType(value)}
                className={`chip ${type === value ? 'chip-active' : ''}`}
              >
                {value ? contentTypeLabel(value, isBangla) : (isBangla ? 'সব' : 'All')}
                <span className="ml-2 opacity-70">{number(count)}</span>
              </button>
            ))}
          </div>
        )}

        <div className={`mt-5 ${LISTING_GRID}`}>
          {shown.map(({ content, credits }) => (
            <ContentCard key={content.id} content={content} note={creditText(credits, isBangla)} />
          ))}
        </div>
      </section>

      {partners.length > 0 && (
        <section className="pt-12">
          <h2 className="section-title px-4 sm:px-6 lg:px-8">{isBangla ? 'যাঁদের সঙ্গে কাজ করেছেন' : 'Worked with'}</h2>
          <ul className="mt-4 flex gap-3 overflow-x-auto px-4 pb-2 hide-scrollbar sm:gap-4 sm:px-6 lg:px-8">
            {partners.map((partner) => (
              <li key={partner.artist.id} className="w-28 flex-shrink-0 sm:w-36">
                <ArtistCard
                  artist={partner.artist}
                  note={isBangla
                    ? `একসঙ্গে ${number(partner.shared)}টি কাজ`
                    : `${partner.shared} ${partner.shared === 1 ? 'title' : 'titles'} together`}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
