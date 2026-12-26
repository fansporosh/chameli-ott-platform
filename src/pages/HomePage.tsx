import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Radio, Play, Tv, Film, Clapperboard, Scissors, Music, Trophy,
  Clock, Star, Users, Smartphone, Shield, Zap, ChevronRight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import type { Content } from '../types/database';
import HeroSection from '../components/HeroSection';
import ContentRow from '../components/ContentRow';

const CATEGORY_LINKS = [
  { to: '/live-tv', icon: Radio, labelBn: 'লাইভ টিভি', labelEn: 'Live TV', color: 'from-red-600 to-rose-500' },
  { to: '/movies', icon: Film, labelBn: 'মুভি', labelEn: 'Movies', color: 'from-blue-600 to-sky-500' },
  { to: '/reels', icon: Play, labelBn: 'রিলস', labelEn: 'Reels', color: 'from-pink-600 to-rose-500' },
  { to: '/natok', icon: Clapperboard, labelBn: 'নাটক', labelEn: 'Natok', color: 'from-amber-600 to-yellow-500' },
  { to: '/telefilm', icon: Film, labelBn: 'টেলিফিল্ম', labelEn: 'Telefilm', color: 'from-indigo-600 to-blue-500' },
  { to: '/series', icon: Tv, labelBn: 'সিরিজ', labelEn: 'Series', color: 'from-violet-600 to-purple-500' },
  { to: '/short-films', icon: Scissors, labelBn: 'শর্ট ফিল্ম', labelEn: 'Short Films', color: 'from-emerald-600 to-teal-500' },
  { to: '/music', icon: Music, labelBn: 'গান', labelEn: 'Music', color: 'from-fuchsia-600 to-pink-500' },
  { to: '/sports', icon: Trophy, labelBn: 'স্পোর্টস', labelEn: 'Sports', color: 'from-orange-600 to-amber-500' },
];

const STATS = [
  { valueBn: '৫০০+', valueEn: '500+', labelBn: 'কন্টেন্ট', labelEn: 'Titles', icon: Film },
  { valueBn: '৩০+', valueEn: '30+', labelBn: 'লাইভ চ্যানেল', labelEn: 'Live Channels', icon: Radio },
  { valueBn: '১০লক্ষ+', valueEn: '1M+', labelBn: 'দর্শক', labelEn: 'Viewers', icon: Users },
  { valueBn: '৪কে', valueEn: '4K', labelBn: 'মান', labelEn: 'Quality', icon: Star },
];

const FEATURES = [
  { icon: Smartphone, titleBn: 'সব ডিভাইসে', titleEn: 'All Devices', descBn: 'মোবাইল, ট্যাবলেট, টিভি ও কম্পিউটারে দেখুন', descEn: 'Watch on mobile, tablet, TV & computer' },
  { icon: Shield, titleBn: 'পরিবারের জন্য', titleEn: 'Family Friendly', descBn: 'বয়স অনুযায়ী কন্টেন্ট ফিল্টার করুন', descEn: 'Age-appropriate content filters' },
  { icon: Zap, titleBn: 'হাই-স্পিড স্ট্রিমিং', titleEn: 'Fast Streaming', descBn: 'বাফারিং ছাড়াই নিরবচ্ছিন্ন স্ট্রিমিং', descEn: 'Buffer-free seamless streaming' },
  { icon: Star, titleBn: 'এক্সক্লুসিভ কন্টেন্ট', titleEn: 'Exclusive Content', descBn: 'শুধুমাত্র চামেলিতে অরিজিনাল সিরিজ', descEn: 'Original series only on Chameli' },
];

export default function HomePage() {
  const { language } = useLanguage();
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
      {/* HERO */}
      <HeroSection />

      {/* Category Quick-Access Strip */}
      <section className="relative z-10 bg-surface-950 pt-6 pb-2">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-5 sm:grid-cols-9 gap-2 sm:gap-3">
            {CATEGORY_LINKS.map((cat) => {
              const Icon = cat.icon;
              const isLive = cat.to === '/live-tv';
              return (
                <Link key={cat.to} to={cat.to} className="group flex flex-col items-center gap-1.5 sm:gap-2">
                  <div className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:shadow-xl transition-all duration-200`}>
                    {isLive && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-400 border-2 border-surface-950 animate-pulse" />}
                    <Icon className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <span className="text-[9px] sm:text-xs text-surface-400 group-hover:text-white transition-colors text-center font-medium leading-tight">
                    {isBangla ? cat.labelBn : cat.labelEn}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* LIVE TV Banner */}
      <section className="w-full px-4 sm:px-6 lg:px-8 py-6">
        <Link to="/live-tv" className="group relative block overflow-hidden rounded-2xl shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-r from-red-700 via-brand-600 to-orange-500" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_right,_rgba(255,255,255,0.1)_0%,_transparent_70%)]" />
          <div className="relative flex items-center justify-between px-6 sm:px-8 py-5 sm:py-6">
            <div className="flex items-center gap-4">
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
                <Radio className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-400 border-2 border-red-700 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded animate-pulse">LIVE</span>
                  <h2 className="text-lg sm:text-xl font-bold text-white">{isBangla ? 'লাইভ টিভি' : 'Live TV'}</h2>
                </div>
                <p className="text-white/75 text-xs sm:text-sm">
                  {isBangla ? '৩০+ লাইভ চ্যানেল — বাংলাদেশি, স্পোর্টস, নিউজ ও আরো অনেক কিছু' : '30+ Live Channels — Bangladeshi, Sports, News & More'}
                </p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm transition-all">
              <Play className="w-4 h-4 fill-white" />
              {isBangla ? 'এখনই দেখুন' : 'Watch Now'}
            </div>
            <ChevronRight className="w-5 h-5 text-white sm:hidden" />
          </div>
        </Link>
      </section>

      {/* TOP 10 */}
      {topContent.length > 0 && (
        <section className="w-full px-4 sm:px-6 lg:px-8 pb-4">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-1 h-6 rounded-full bg-brand-500" />
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">{isBangla ? 'চামেলি TOP ১০' : 'Chameli TOP 10'}</h2>
              <p className="text-xs text-surface-500">{isBangla ? 'এই সপ্তাহে সবচেয়ে জনপ্রিয়' : 'Most popular this week'}</p>
            </div>
          </div>
          <div className="flex gap-3 sm:gap-5 overflow-x-auto hide-scrollbar pb-2">
            {topContent.slice(0, 10).map((item, idx) => (
              <Link key={item.id} to={`/${item.content_type === 'series' ? 'series' : 'movie'}/${item.slug}`}
                className="group relative flex-shrink-0 w-28 sm:w-36">
                <div className="relative aspect-[2/3] rounded-xl overflow-hidden">
                  <img
                    src={item.thumbnail_url || 'https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=400'}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                </div>
                <div className="absolute -bottom-3 -left-1 text-7xl sm:text-8xl font-black leading-none select-none pointer-events-none"
                  style={{ color: 'transparent', WebkitTextStroke: '2px rgba(255,255,255,0.2)', fontFamily: 'Inter, sans-serif' }}>
                  {idx + 1}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ===== CATEGORY CONTENT ROWS ===== */}
      <div className="w-full mt-4">

        {/* TRENDING */}
        <ContentRow
          title={isBangla ? 'ট্রেন্ডিং এখন' : 'Trending Now'}
          subtitle={isBangla ? 'সবচেয়ে বেশি দেখা হচ্ছে' : 'Most watched right now'}
          loadContent={loadTrending}
          showViewAll
          viewAllLink="/movies"
          accentColor="bg-brand-500"
        />

        {/* LIVE TV CHANNELS PREVIEW */}
        <LiveTVPreview isBangla={isBangla} />

        {/* MOVIES */}
        <ContentRow
          title={isBangla ? 'মুভি' : 'Movies'}
          subtitle={isBangla ? 'সেরা বাংলা ও আন্তর্জাতিক মুভি' : 'Best Bangla & international movies'}
          loadContent={loadMovies}
          showViewAll
          viewAllLink="/movies"
          accentColor="bg-blue-500"
        />

        {/* REELS */}
        <ContentRow
          title={isBangla ? 'রিলস' : 'Reels'}
          subtitle={isBangla ? 'শর্ট ভিডিও ও ভাইরাল কন্টেন্ট' : 'Short videos & viral content'}
          loadContent={loadShorts}
          showViewAll
          viewAllLink="/reels"
          accentColor="bg-pink-500"
        />

        {/* NATOK */}
        <NatokRow isBangla={isBangla} />

        {/* TELEFILM */}
        <TelefilmRow isBangla={isBangla} />

        {/* SERIES */}
        <ContentRow
          title={isBangla ? 'সিরিজ' : 'Series'}
          subtitle={isBangla ? 'সেরা ওয়েব সিরিজ' : 'Best web series'}
          loadContent={loadSeries}
          showViewAll
          viewAllLink="/series"
          accentColor="bg-violet-500"
        />

        {/* SHORT FILMS */}
        <ContentRow
          title={isBangla ? 'শর্ট ফিল্ম' : 'Short Films'}
          subtitle={isBangla ? 'স্বল্পদৈর্ঘ্য চলচ্চিত্র' : 'Award-winning short films'}
          loadContent={loadShorts}
          showViewAll
          viewAllLink="/short-films"
          accentColor="bg-emerald-500"
        />

        {/* MUSIC */}
        <MusicRow isBangla={isBangla} />

        {/* SPORTS */}
        <SportsRow isBangla={isBangla} />

        {/* RECENTLY ADDED */}
        <ContentRow
          title={isBangla ? 'সম্প্রতি যোগ করা' : 'Recently Added'}
          loadContent={loadRecent}
          showViewAll
          viewAllLink="/movies"
          accentColor="bg-teal-500"
        />
      </div>

      {/* Premium Banner */}
      <section className="w-full px-4 sm:px-6 lg:px-8 py-6">
        <div className="relative overflow-hidden rounded-2xl">
          <img src="https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=1400" alt="Premium" className="w-full h-48 sm:h-56 object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-transparent" />
          <div className="absolute inset-0 flex items-center px-6 sm:px-8">
            <div className="max-w-sm">
              <span className="inline-block px-3 py-1 bg-brand-500 text-white text-xs font-bold rounded-md mb-3">PREMIUM</span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">
                {isBangla ? 'অরিজিনাল কন্টেন্ট আনলক করুন' : 'Unlock Original Content'}
              </h3>
              <p className="text-white/65 text-sm mb-4">
                {isBangla ? 'শুধুমাত্র চামেলি প্রিমিয়ামে এক্সক্লুসিভ সিরিজ ও মুভি' : 'Exclusive series & movies only on Chameli Premium'}
              </p>
              <Link to="/plans" className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm rounded-xl transition-colors">
                <Play className="w-4 h-4 fill-white" />
                {isBangla ? 'এখনই সাবস্ক্রাইব করুন' : 'Subscribe Now'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 sm:py-20 border-y border-surface-800/50 bg-surface-900/30">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8">
            {STATS.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="text-center group">
                  <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto mb-3 group-hover:bg-brand-500/20 transition-colors">
                    <Icon className="w-6 h-6 text-brand-400" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-white mb-1">{isBangla ? stat.valueBn : stat.valueEn}</div>
                  <div className="text-sm text-surface-500">{isBangla ? stat.labelBn : stat.labelEn}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-20">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
              {isBangla ? 'কেন চামেলি বেছে নেবেন?' : 'Why Choose Chameli?'}
            </h2>
            <p className="text-surface-400 max-w-xl mx-auto text-sm sm:text-base">
              {isBangla ? 'বাংলাদেশের সেরা স্ট্রিমিং প্ল্যাটফর্ম' : "Bangladesh's best streaming platform"}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="group p-6 rounded-2xl bg-surface-900/60 border border-surface-800 hover:border-brand-500/40 hover:bg-surface-800/60 transition-all duration-300">
                  <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center mb-4 group-hover:bg-brand-500/20 transition-colors">
                    <Icon className="w-6 h-6 text-brand-400" />
                  </div>
                  <h3 className="font-bold text-white mb-2">{isBangla ? f.titleBn : f.titleEn}</h3>
                  <p className="text-sm text-surface-500 leading-relaxed">{isBangla ? f.descBn : f.descEn}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-20 sm:py-24 overflow-hidden">
        <div className="absolute inset-0">
          <img src="https://images.pexels.com/photos/3585088/pexels-photo-3585088.jpeg?auto=compress&cs=tinysrgb&w=1400" alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-surface-950 via-surface-950/95 to-surface-950/80" />
        </div>
        <div className="relative w-full px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/15 border border-brand-500/30 mb-6">
            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
            <span className="text-brand-400 text-sm font-medium">{isBangla ? 'আজই যোগ দিন' : 'Join Today'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-4 leading-tight">
            {isBangla ? 'আজই দেখা শুরু করুন' : 'Start Watching Today'}
          </h2>
          <p className="text-base sm:text-lg text-surface-400 mb-8 max-w-2xl mx-auto leading-relaxed">
            {isBangla ? 'লক্ষ লক্ষ দর্শক প্রিমিয়াম বাংলা এন্টারটেইনমেন্ট উপভোগ করছে।' : 'Millions are enjoying premium Bangla entertainment.'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/plans" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-brand-500 hover:bg-brand-600 text-white font-bold text-base rounded-xl transition-all shadow-2xl shadow-brand-500/30 hover:scale-105">
              <Play className="w-5 h-5 fill-white" />
              {isBangla ? 'প্ল্যান দেখুন' : 'See Plans'}
            </Link>
            <Link to="/movies" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/15 text-white font-semibold text-base rounded-xl transition-all border border-white/20">
              {isBangla ? 'কন্টেন্ট দেখুন' : 'Browse Content'}
              <ChevronRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom tagline */}
      <div className="py-8 text-center bg-surface-950">
        <p className="text-xl sm:text-2xl font-bold gradient-text tracking-wide">
          {isBangla ? 'ফিল্ম, ফান, ফুর্তি' : 'Film, Fun, Foorti'}
        </p>
        <p className="text-surface-600 text-sm mt-1">Chameli ✿</p>
      </div>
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
    <div className="py-5 sm:py-7">
      <div className="flex items-center justify-between mb-5 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="w-1 h-6 rounded-full bg-red-500" />
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              {isBangla ? 'লাইভ টিভি' : 'Live TV'}
              <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-red-500 text-white rounded-md">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />LIVE
              </span>
            </h2>
            <p className="text-xs text-surface-500">{isBangla ? 'সরাসরি সম্প্রচার' : 'Broadcasting live now'}</p>
          </div>
        </div>
        <Link to="/live-tv" className="flex items-center gap-1 text-xs sm:text-sm text-brand-400 hover:text-brand-300 font-medium transition-colors">
          {isBangla ? 'সব চ্যানেল' : 'All Channels'}
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="flex gap-3 sm:gap-4 overflow-x-auto hide-scrollbar px-4 sm:px-6 lg:px-8 pb-1">
        {channels.map((ch) => (
          <Link key={ch.id} to="/live-tv"
            className="group flex-shrink-0 w-[110px] sm:w-[130px]">
            {/* Logo card */}
            <div className="relative rounded-2xl overflow-hidden border border-white/8 bg-gradient-to-b from-surface-800 to-surface-900 shadow-lg group-hover:shadow-red-500/15 group-hover:border-red-500/40 transition-all duration-300 group-hover:-translate-y-1">
              {/* logo area */}
              <div className="aspect-square flex items-center justify-center p-4 bg-gradient-to-br from-white/5 to-transparent">
                {ch.logo_url ? (
                  <img
                    src={ch.logo_url}
                    alt={ch.name}
                    className="w-full h-full object-contain drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <Radio className="w-8 h-8 text-surface-500" />
                )}
              </div>

              {/* LIVE badge */}
              <div className="absolute top-2 left-2">
                <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-red-500/90 text-white text-[8px] font-bold rounded-md shadow">
                  <span className="w-1 h-1 rounded-full bg-white animate-pulse" />LIVE
                </span>
              </div>

              {/* Play overlay */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center shadow-xl shadow-red-500/40">
                  <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                </div>
              </div>

              {/* Bottom gradient */}
              <div className="absolute bottom-0 inset-x-0 h-8 bg-gradient-to-t from-surface-900 to-transparent pointer-events-none" />
            </div>

            {/* Channel name */}
            <p className="text-center text-[11px] sm:text-xs font-semibold text-surface-300 group-hover:text-white transition-colors mt-2 truncate px-1">
              {isBangla ? ch.name_bn || ch.name : ch.name}
            </p>
          </Link>
        ))}
      </div>
    </div>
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
      title={isBangla ? 'নাটক' : 'Natok / Drama'}
      subtitle={isBangla ? 'সেরা বাংলা নাটক সংগ্রহ' : 'Best Bangla drama collection'}
      initialContent={items}
      showViewAll
      viewAllLink="/natok"
      accentColor="bg-amber-500"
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
      subtitle={isBangla ? 'জনপ্রিয় বাংলা টেলিফিল্ম' : 'Popular Bangla telefilms'}
      initialContent={items}
      showViewAll
      viewAllLink="/telefilm"
      accentColor="bg-indigo-500"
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
    <div className="py-5 sm:py-7">
      <div className="flex items-center justify-between mb-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="w-1 h-6 rounded-full bg-fuchsia-500" />
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">{isBangla ? 'গান' : 'Music'}</h2>
            <p className="text-xs text-surface-500">{isBangla ? 'বাংলা সঙ্গীতের সেরা সংগ্রহ' : 'Best collection of Bangla music'}</p>
          </div>
        </div>
        <Link to="/music" className="flex items-center gap-1 text-xs sm:text-sm text-brand-400 hover:text-brand-300 font-medium transition-colors">
          {isBangla ? 'সব দেখুন' : 'View All'} <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="flex gap-3 sm:gap-4 overflow-x-auto hide-scrollbar px-4 sm:px-6 lg:px-8">
        {musicItems.map((track) => (
          <Link key={track.id} to="/music"
            className="group flex-shrink-0 w-36 sm:w-44 rounded-xl overflow-hidden bg-surface-900 border border-surface-800 hover:border-fuchsia-500/50 transition-all duration-200">
            <div className="relative aspect-square overflow-hidden">
              <img src={track.img} alt={track.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-10 h-10 rounded-full bg-fuchsia-500/90 flex items-center justify-center">
                  <Play className="w-5 h-5 fill-white text-white ml-0.5" />
                </div>
              </div>
            </div>
            <div className="px-3 py-2.5">
              <p className="text-xs font-semibold text-white truncate">{track.title}</p>
              <p className="text-[10px] text-surface-500 truncate mt-0.5">{track.artist}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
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
    <div className="py-5 sm:py-7">
      <div className="flex items-center justify-between mb-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="w-1 h-6 rounded-full bg-orange-500" />
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">{isBangla ? 'স্পোর্টস' : 'Sports'}</h2>
            <p className="text-xs text-surface-500">{isBangla ? 'ক্রিকেট, ফুটবল ও আরো অনেক কিছু' : 'Cricket, football & more'}</p>
          </div>
        </div>
        <Link to="/sports" className="flex items-center gap-1 text-xs sm:text-sm text-brand-400 hover:text-brand-300 font-medium transition-colors">
          {isBangla ? 'সব দেখুন' : 'View All'} <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="flex gap-3 sm:gap-4 overflow-x-auto hide-scrollbar px-4 sm:px-6 lg:px-8">
        {items.map((item) => (
          <Link key={item.id} to="/sports"
            className="group flex-shrink-0 w-48 sm:w-60 rounded-xl overflow-hidden bg-surface-900 border border-surface-800 hover:border-orange-500/50 transition-all duration-200">
            <div className="relative aspect-video overflow-hidden">
              <img src={item.img} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-2 left-2.5">
                <span className="px-2 py-0.5 bg-orange-500/90 text-white text-[9px] font-bold rounded">{item.cat}</span>
              </div>
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
                  <Play className="w-5 h-5 fill-black text-black ml-0.5" />
                </div>
              </div>
            </div>
            <div className="px-3 py-2.5">
              <p className="text-xs font-semibold text-white line-clamp-2 leading-snug">{item.title}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
