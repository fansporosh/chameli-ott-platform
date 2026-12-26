import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, Play, Radio } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';
import JasmineMark from '../components/JasmineMark';
import HeroSection from '../components/HeroSection';
import ContentRow, { SectionHeader, ROW_SCROLLER } from '../components/ContentRow';
import { CATEGORY_ITEMS } from '../lib/navigation';
import { contentPath, FALLBACK_IMAGE } from '../lib/content';

const PLAN_BENEFITS = [
  { bn: 'মোবাইল, ট্যাবলেট, টিভি ও কম্পিউটারে দেখুন', en: 'Watch on mobile, tablet, TV and computer' },
  { bn: 'শুধুমাত্র চামেলিতে অরিজিনাল সিরিজ', en: 'Original series only on Chameli' },
];

export default function HomePage() {
  const { language, t } = useLanguage();
  const isBangla = language === 'bn';
  const [topContent, setTopContent] = useState<Content[]>([]);

  useEffect(() => {
    supabase
      .from('content')
      .select('*, genres(*)')
      .eq('is_trending', true)
      .order('view_count', { ascending: false })
      .limit(10)
      .then(({ data }) => { if (data) setTopContent(data as Content[]); });
  }, []);

  const load = (type?: string, genre?: string) => async (): Promise<Content[]> => {
    let q = supabase.from('content').select('*, genres(*)');
    if (type) q = q.eq('content_type', type);
    if (genre) q = (q as ReturnType<typeof supabase.from>).eq('genres.slug', genre);
    const { data } = await q.order('created_at', { ascending: false }).limit(12);
    return (data as Content[]) || [];
  };

  const loadTrending = async (): Promise<Content[]> => {
    const { data } = await supabase.from('content').select('*, genres(*)').eq('is_trending', true).order('view_count', { ascending: false }).limit(12);
    return (data as Content[]) || [];
  };
  const loadMovies = async (): Promise<Content[]> => {
    const { data } = await supabase.from('content').select('*, genres(*)').eq('content_type', 'movie').order('created_at', { ascending: false }).limit(12);
    return (data as Content[]) || [];
  };
  const loadSeries = async (): Promise<Content[]> => {
    const { data } = await supabase.from('content').select('*, genres(*)').eq('content_type', 'series').order('created_at', { ascending: false }).limit(12);
    return (data as Content[]) || [];
  };
  const loadShorts = async (): Promise<Content[]> => {
    const { data } = await supabase.from('content').select('*, genres(*)').eq('content_type', 'short').order('created_at', { ascending: false }).limit(12);
    return (data as Content[]) || [];
  };
  const loadRecent = async (): Promise<Content[]> => {
    const { data } = await supabase.from('content').select('*, genres(*)').order('created_at', { ascending: false }).limit(12);
    return (data as Content[]) || [];
  };

  return (
    <div className="min-h-screen">
      <HeroSection />

      {/* Categories */}
      <nav aria-label={isBangla ? 'ক্যাটাগরি' : 'Categories'} className="px-4 pb-4 pt-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-9">
          {CATEGORY_ITEMS.map(({ to, labelKey, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col items-center justify-center gap-2 rounded-lg bg-surface-900 px-2 py-4 text-center text-sm font-medium text-surface-200 hover:bg-surface-800 hover:text-surface-50 transition-colors sm:flex-row sm:gap-2.5 lg:flex-col lg:gap-2"
            >
              <Icon className={`h-6 w-6 flex-shrink-0 ${to === '/live-tv' ? 'text-brand-400' : 'text-surface-400 group-hover:text-surface-50'} transition-colors`} />
              {t(labelKey)}
            </Link>
          ))}
        </div>
      </nav>

      {/* TOP 10 */}
      {topContent.length > 0 && (
        <section className="py-5 sm:py-7">
          <SectionHeader title={isBangla ? 'চামেলি টপ ১০' : 'Chameli Top 10'} />
          <ol className={ROW_SCROLLER}>
            {topContent.slice(0, 10).map((item, idx) => (
              <li key={item.id} className="flex-shrink-0">
                <Link to={contentPath(item)} className="group flex items-end">
                  <span
                    aria-hidden="true"
                    className="-mr-3 select-none text-[7rem] font-extrabold leading-[0.72] text-surface-700 sm:text-[9rem]"
                    style={{ fontStretch: '75%' }}
                  >
                    {(idx + 1).toLocaleString(isBangla ? 'bn-BD' : 'en-US')}
                  </span>
                  <span className="relative block aspect-[2/3] w-28 overflow-hidden rounded-lg bg-surface-900 sm:w-36">
                    <img
                      src={item.thumbnail_url || FALLBACK_IMAGE}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-surface-950 to-transparent px-2.5 pb-2 pt-8 text-sm font-semibold leading-tight text-surface-50 line-clamp-2">
                      {item.title}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* TRENDING */}
      <ContentRow title={t('content.trending')} loadContent={loadTrending} showViewAll viewAllLink="/movies" />

      <LiveTVPreview isBangla={isBangla} />

      {/* MOVIES */}
      <ContentRow title={t('nav.movies')} loadContent={loadMovies} showViewAll viewAllLink="/movies" />

      {/* REELS */}
      <ContentRow title={t('nav.reels')} loadContent={loadShorts} showViewAll viewAllLink="/reels" />

      <NatokRow isBangla={isBangla} />

      <TelefilmRow isBangla={isBangla} />

      {/* SERIES */}
      <ContentRow title={t('nav.series')} loadContent={loadSeries} showViewAll viewAllLink="/series" />

      {/* SHORT FILMS */}
      <ContentRow title={t('nav.shortFilms')} loadContent={loadShorts} showViewAll viewAllLink="/short-films" />

      <MusicRow isBangla={isBangla} />

      <SportsRow isBangla={isBangla} />

      {/* RECENTLY ADDED */}
      <ContentRow title={t('content.recentlyAdded')} loadContent={loadRecent} showViewAll viewAllLink="/movies" />

      {/* Subscription */}
      <section className="px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-brand-700">
          <JasmineMark className="absolute -right-16 -top-16 h-72 w-72 opacity-90 sm:-right-10 sm:h-96 sm:w-96" />
          <div className="relative max-w-xl px-6 pb-10 pt-52 sm:px-10 sm:py-14">
            <h2 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              {isBangla ? 'চামেলি প্রিমিয়ামে সব অরিজিনাল দেখুন' : 'Watch every original with Chameli Premium'}
            </h2>
            <ul className="mt-5 space-y-2.5 text-white">
              {PLAN_BENEFITS.map((benefit) => (
                <li key={benefit.en} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-5 w-5 flex-shrink-0" />
                  {isBangla ? benefit.bn : benefit.en}
                </li>
              ))}
            </ul>
            <Link to="/plans" className="mt-8 inline-flex rounded-lg bg-surface-50 px-6 py-3 font-semibold text-surface-950 hover:bg-white transition-colors">
              {isBangla ? 'প্ল্যান দেখুন' : 'See plans'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

// ---- Sub-sections ----

function LiveTVPreview({ isBangla }: { isBangla: boolean }) {
  const [channels, setChannels] = useState<any[]>([]);

  useEffect(() => {
    supabase
      .from('tv_channels')
      .select('*, category:tv_channel_categories(*)')
      .eq('is_featured', true)
      .order('sort_order')
      .limit(8)
      .then(({ data }) => {
        if (data && data.length > 0) setChannels(data);
      });
  }, []);

  if (channels.length === 0) return null;

  return (
    <section className="py-5 sm:py-7">
      <SectionHeader
        title={isBangla ? 'লাইভ টিভি' : 'Live TV'}
        viewAllLink="/live-tv"
        viewAllLabel={isBangla ? 'সব চ্যানেল' : 'All channels'}
        badge={
          <span className="flex items-center gap-1.5 rounded bg-brand-500 px-2 py-0.5 text-xs font-semibold text-white">
            <Radio className="h-3 w-3" />
            {isBangla ? 'লাইভ' : 'Live'}
          </span>
        }
      />
      <div className={ROW_SCROLLER}>
        {channels.map((ch) => (
          <Link key={ch.id} to="/live-tv" className="group w-28 flex-shrink-0 sm:w-36">
            <span className="flex aspect-square items-center justify-center rounded-full bg-surface-900 p-6 ring-1 ring-surface-800 transition-shadow group-hover:ring-2 group-hover:ring-brand-500 sm:p-8">
              {ch.logo_url
                ? <img src={ch.logo_url} alt="" loading="lazy" className="h-full w-full object-contain" />
                : <Radio className="h-8 w-8 text-surface-500" />}
            </span>
            <span className="mt-2.5 block truncate text-center text-sm font-medium text-surface-200 group-hover:text-surface-50">
              {isBangla ? ch.name_bn || ch.name : ch.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function NatokRow({ isBangla }: { isBangla: boolean }) {
  const [items, setItems] = useState<Content[]>([]);
  useEffect(() => {
    supabase.from('content').select('*, genres(*)').order('created_at', { ascending: false }).limit(12)
      .then(({ data }) => { if (data) setItems(data as Content[]); });
  }, []);
  if (items.length === 0) return null;
  return (
    <ContentRow
      title={isBangla ? 'নাটক' : 'Natok'}
      initialContent={items}
      showViewAll
      viewAllLink="/natok"
    />
  );
}

function TelefilmRow({ isBangla }: { isBangla: boolean }) {
  const [items, setItems] = useState<Content[]>([]);
  useEffect(() => {
    supabase.from('content').select('*, genres(*)').eq('content_type', 'movie').order('release_year', { ascending: false }).limit(12)
      .then(({ data }) => { if (data) setItems(data as Content[]); });
  }, []);
  if (items.length === 0) return null;
  return (
    <ContentRow
      title={isBangla ? 'টেলিফিল্ম' : 'Telefilm'}
      initialContent={items}
      showViewAll
      viewAllLink="/telefilm"
    />
  );
}

function MusicRow({ isBangla }: { isBangla: boolean }) {
  const musicItems = [
    { id: '1', title: isBangla ? 'আমার সোনার বাংলা' : 'Amar Sonar Bangla', artist: isBangla ? 'রবীন্দ্রনাথ ঠাকুর' : 'Rabindranath Tagore', img: 'https://images.pexels.com/photos/1105666/pexels-photo-1105666.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '2', title: isBangla ? 'বাংলার মুখ আমি' : "Banglar Mukh Ami", artist: isBangla ? 'জীবনানন্দ দাশ' : 'Jibanananda Das', img: 'https://images.pexels.com/photos/1644616/pexels-photo-1644616.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '3', title: isBangla ? 'কফি হাউসের সেই আড্ডা' : 'Coffee House', artist: isBangla ? 'মান্না দে' : 'Manna Dey', img: 'https://images.pexels.com/photos/3756042/pexels-photo-3756042.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '4', title: isBangla ? 'সেই তুমি' : 'Shei Tumi', artist: isBangla ? 'আইয়ুব বাচ্চু' : 'Ayub Bachchu', img: 'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '5', title: isBangla ? 'হাসতে দেখো' : 'Haste Dekho', artist: isBangla ? 'জেমস' : 'James', img: 'https://images.pexels.com/photos/3137890/pexels-photo-3137890.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '6', title: isBangla ? 'ময়নামতির চর' : 'Moynamatir Char', artist: isBangla ? 'ফকির আলমগীর' : 'Fakir Alamgir', img: 'https://images.pexels.com/photos/3165335/pexels-photo-3165335.jpeg?auto=compress&cs=tinysrgb&w=400' },
  ];

  return (
    <section className="py-5 sm:py-7">
      <SectionHeader title={isBangla ? 'গান' : 'Music'} viewAllLink="/music" />
      <div className={ROW_SCROLLER}>
        {musicItems.map((track) => (
          <Link key={track.id} to="/music" className="group w-36 sm:w-44 flex-shrink-0">
            <span className="relative block aspect-square overflow-hidden rounded-lg bg-surface-900">
              <img src={track.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-surface-950/80">
                <Play className="ml-0.5 h-4 w-4 fill-surface-50 text-surface-50" />
              </span>
            </span>
            <span className="mt-2 block truncate text-[0.9375rem] font-semibold text-surface-50">{track.title}</span>
            <span className="block truncate text-sm text-surface-400">{track.artist}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function SportsRow({ isBangla }: { isBangla: boolean }) {
  const items = [
    { id: '1', title: isBangla ? 'বাংলাদেশ vs ভারত হাইলাইটস' : 'Bangladesh vs India Highlights', cat: isBangla ? 'ক্রিকেট' : 'Cricket', img: 'https://images.pexels.com/photos/3621104/pexels-photo-3621104.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '2', title: isBangla ? 'প্রিমিয়ার লিগ বেস্ট মোমেন্টস' : 'Premier League Best Moments', cat: isBangla ? 'ফুটবল' : 'Football', img: 'https://images.pexels.com/photos/47730/the-ball-stadion-football-the-pitch-47730.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '3', title: isBangla ? 'বিশ্বকাপ ক্রিকেট ২০২৩' : 'World Cup Cricket 2023', cat: isBangla ? 'ক্রিকেট' : 'Cricket', img: 'https://images.pexels.com/photos/3621104/pexels-photo-3621104.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '4', title: isBangla ? 'বিপিএল সেরা মুহূর্ত' : 'BPL Best Moments', cat: isBangla ? 'ক্রিকেট' : 'Cricket', img: 'https://images.pexels.com/photos/1884574/pexels-photo-1884574.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '5', title: isBangla ? 'ফিফা বিশ্বকাপ হাইলাইটস' : 'FIFA World Cup Highlights', cat: isBangla ? 'ফুটবল' : 'Football', img: 'https://images.pexels.com/photos/47730/the-ball-stadion-football-the-pitch-47730.jpeg?auto=compress&cs=tinysrgb&w=400' },
    { id: '6', title: isBangla ? 'ব্যাডমিন্টন চ্যাম্পিয়নশিপ' : 'Badminton Championship', cat: isBangla ? 'ব্যাডমিন্টন' : 'Badminton', img: 'https://images.pexels.com/photos/1884574/pexels-photo-1884574.jpeg?auto=compress&cs=tinysrgb&w=400' },
  ];

  return (
    <section className="py-5 sm:py-7">
      <SectionHeader title={isBangla ? 'স্পোর্টস' : 'Sports'} viewAllLink="/sports" />
      <div className={ROW_SCROLLER}>
        {items.map((item) => (
          <Link key={item.id} to="/sports" className="group w-56 sm:w-72 flex-shrink-0">
            <span className="relative block aspect-video overflow-hidden rounded-lg bg-surface-900">
              <img src={item.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-surface-950/80">
                <Play className="ml-0.5 h-4 w-4 fill-surface-50 text-surface-50" />
              </span>
            </span>
            <span className="mt-2 block truncate text-[0.9375rem] font-semibold text-surface-50">{item.title}</span>
            <span className="block truncate text-sm text-surface-400">{item.cat}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
