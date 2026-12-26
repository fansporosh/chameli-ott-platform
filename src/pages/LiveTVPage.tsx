import { useState, useEffect } from 'react';
import { Radio, Play, ChevronLeft, Tv, Signal, Wifi } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import VideoPlayer from '../components/VideoPlayer';
import type { TVChannel, TVChannelCategory } from '../types/database';

/* Public HLS test stream, played until a channel has its own stream address */
const TEST_STREAM_URL = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

/* Category accent colours */
const CAT_COLORS: Record<string, string> = {
  bangladeshi: 'from-green-500/20 to-emerald-600/10 border-green-500/20',
  news:        'from-blue-500/20 to-sky-600/10 border-blue-500/20',
  sports:      'from-orange-500/20 to-amber-600/10 border-orange-500/20',
  entertainment:'from-pink-500/20 to-rose-600/10 border-pink-500/20',
  movies:      'from-violet-500/20 to-purple-600/10 border-violet-500/20',
  kids:        'from-yellow-500/20 to-lime-600/10 border-yellow-500/20',
  international:'from-cyan-500/20 to-teal-600/10 border-cyan-500/20',
  music:       'from-fuchsia-500/20 to-pink-600/10 border-fuchsia-500/20',
  religious:   'from-amber-500/20 to-yellow-600/10 border-amber-500/20',
};

const CATEGORY_LABELS_BN: Record<string, string> = {
  bangladeshi:  'বাংলাদেশি',
  news:         'নিউজ',
  sports:       'স্পোর্টস',
  entertainment:'এন্টারটেইনমেন্ট',
  movies:       'মুভি',
  kids:         'কিডস',
  international:'আন্তর্জাতিক',
  music:        'মিউজিক',
  religious:    'ধর্মীয়',
};

export default function LiveTVPage() {
  const { t, language } = useLanguage();
  const [categories, setCategories] = useState<TVChannelCategory[]>([]);
  const [channels, setChannels] = useState<TVChannel[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<TVChannel | null>(null);
  const [loading, setLoading] = useState(true);

  const isBangla = language === 'bn';

  useEffect(() => {
    const fetchData = async () => {
      const [{ data: cats }, { data: chs }] = await Promise.all([
        supabase.from('tv_channel_categories').select('*').order('sort_order'),
        supabase.from('tv_channels').select('*, category:tv_channel_categories(*)').order('sort_order'),
      ]);
      if (cats) setCategories(cats as TVChannelCategory[]);
      if (chs) setChannels(chs as TVChannel[]);
      setLoading(false);
    };
    fetchData();
  }, []);

  const filteredChannels = selectedCategory
    ? channels.filter((ch) => ch.category_id === selectedCategory)
    : channels;

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-16 bg-surface-950">
        <div className="w-full px-3 sm:px-5 lg:px-8">
          <div className="h-12 w-64 skeleton mb-8 rounded-xl" />
          <div className="flex gap-2 mb-8">{[...Array(5)].map((_, i) => <div key={i} className="h-9 w-28 skeleton rounded-full" />)}</div>
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-9 2xl:grid-cols-11 gap-3 sm:gap-4">
            {[...Array(14)].map((_, i) => <div key={i} className="aspect-square skeleton rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  /* ─── Full-screen player ─── */
  if (selectedChannel) {
    const otherChannels = channels.filter((c) => c.id !== selectedChannel.id);
    const streamUrl = selectedChannel.stream_url?.trim();
    return (
      <div className="fixed inset-0 z-[100] bg-black flex flex-col">
        {/* Top bar */}
        <div className="flex items-center gap-4 px-4 py-3 bg-surface-950/95 backdrop-blur-sm border-b border-white/5 flex-shrink-0">
          <button onClick={() => setSelectedChannel(null)}
            className="flex items-center gap-2 text-white/60 hover:text-white transition-colors text-sm font-medium group flex-shrink-0">
            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
            <span className="hidden sm:block">{isBangla ? 'ফিরে যান' : 'Back'}</span>
          </button>
          <div className="flex items-center gap-3 flex-1 justify-center min-w-0">
            {streamUrl ? (
              <span className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500 text-white text-[11px] font-bold rounded-lg shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />LIVE
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-yellow-500 text-black text-[11px] font-bold rounded-lg shrink-0">
                {isBangla ? 'পরীক্ষামূলক ভিডিও' : 'Test video'}
              </span>
            )}
            {selectedChannel.logo_url && (
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center p-1.5 shrink-0 border border-white/10">
                <img src={selectedChannel.logo_url} alt={selectedChannel.name} className="w-full h-full object-contain" />
              </div>
            )}
            <h3 className="text-white font-bold text-sm truncate">
              {isBangla ? selectedChannel.name_bn : selectedChannel.name}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Wifi className="w-4 h-4 text-green-400" />
            <span className="text-xs text-surface-400 hidden sm:block">{selectedChannel.country}</span>
          </div>
        </div>

        {/* Main player */}
        <div className="flex-1 flex items-center justify-center bg-black min-h-0">
          <div className="w-full h-full max-w-6xl px-2 py-2">
            <VideoPlayer
              key={selectedChannel.id}
              src={streamUrl || TEST_STREAM_URL}
              title={isBangla ? selectedChannel.name_bn : selectedChannel.name}
              autoPlay
              live={!!streamUrl}
            />
          </div>
        </div>

        {/* Channel switcher */}
        {otherChannels.length > 0 && (
          <div className="flex-shrink-0 bg-surface-950/98 border-t border-white/5">
            <div className="px-4 pt-3 pb-3">
              <p className="text-[11px] text-surface-500 font-semibold mb-2.5 flex items-center gap-1.5 uppercase tracking-wider">
                <Tv className="w-3 h-3" />
                {isBangla ? 'অন্য চ্যানেল' : 'Other Channels'}
              </p>
              <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-0.5">
                {otherChannels.map((ch) => (
                  <button key={ch.id} onClick={() => setSelectedChannel(ch)}
                    className="flex-shrink-0 flex flex-col items-center gap-1.5 group w-[72px]">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-surface-800 to-surface-900 border border-white/8 group-hover:border-brand-500/50 flex items-center justify-center p-2.5 transition-all group-hover:-translate-y-0.5 group-hover:shadow-lg group-hover:shadow-brand-500/10">
                      {ch.logo_url
                        ? <img src={ch.logo_url} alt={ch.name} className="w-full h-full object-contain group-hover:scale-110 transition-transform" />
                        : <Radio className="w-5 h-5 text-surface-500 group-hover:text-brand-400 transition-colors" />}
                    </div>
                    <p className="text-[10px] text-surface-400 group-hover:text-white transition-colors text-center leading-tight truncate w-full">
                      {isBangla ? ch.name_bn || ch.name : ch.name}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ─── Channel list ─── */
  return (
    <div className="min-h-screen pt-20 pb-16 bg-surface-950">
      <div className="w-full px-3 sm:px-5 lg:px-8">

        {/* Header */}
        <div className="py-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg shadow-red-500/30 flex-shrink-0">
              <Radio className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">{t('livetv.title')}</h1>
              <p className="text-surface-400 text-sm">{t('livetv.subtitle')}</p>
            </div>
          </div>
          <div className="ml-[60px] mt-1">
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold rounded-lg">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
              {channels.length} {isBangla ? 'টি চ্যানেল লাইভ' : 'channels live'}
            </span>
          </div>
        </div>

        {/* Category filter pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all border ${
              !selectedCategory
                ? 'bg-brand-500 border-brand-500 text-white shadow-lg shadow-brand-500/25'
                : 'bg-surface-800/50 border-surface-700/60 text-surface-300 hover:bg-surface-700 hover:text-white hover:border-surface-600'
            }`}>
            {isBangla ? 'সকল' : 'All'}
            <span className="ml-1.5 text-[10px] opacity-70">({channels.length})</span>
          </button>
          {categories
            .filter((cat) => channels.some((ch) => ch.category_id === cat.id))
            .map((cat) => {
              const count = channels.filter((ch) => ch.category_id === cat.id).length;
              return (
                <button key={cat.id} onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition-all border ${
                    selectedCategory === cat.id
                      ? 'bg-brand-500 border-brand-500 text-white shadow-lg shadow-brand-500/25'
                      : 'bg-surface-800/50 border-surface-700/60 text-surface-300 hover:bg-surface-700 hover:text-white hover:border-surface-600'
                  }`}>
                  {isBangla ? cat.name_bn : cat.name}
                  <span className="ml-1.5 text-[10px] opacity-70">({count})</span>
                </button>
              );
          })}
        </div>

        {/* Empty state */}
        {filteredChannels.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 rounded-full bg-surface-800 flex items-center justify-center mx-auto mb-4">
              <Tv className="w-8 h-8 text-surface-600" />
            </div>
            <p className="text-surface-400">{isBangla ? 'কোনো চ্যানেল পাওয়া যায়নি' : 'No channels found'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-9 2xl:grid-cols-11 gap-3 sm:gap-4">
            {filteredChannels.map((channel) => {
              const catSlug = (channel as any).category?.slug || '';
              const cardGradient = CAT_COLORS[catSlug] || 'from-surface-700/20 to-surface-800/10 border-surface-700/20';

              return (
                <button
                  key={channel.id}
                  onClick={() => setSelectedChannel(channel)}
                  className="group relative flex flex-col items-center text-left"
                >
                  {/* Logo card */}
                  <div className={`relative w-full aspect-square rounded-2xl border bg-gradient-to-br ${cardGradient} flex items-center justify-center overflow-hidden shadow-md group-hover:shadow-xl group-hover:shadow-brand-500/15 group-hover:-translate-y-1 transition-all duration-300`}>

                    {/* Subtle inner glow */}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/3 to-transparent pointer-events-none" />

                    {/* Logo */}
                    {channel.logo_url ? (
                      <div className="w-[72%] h-[72%] flex items-center justify-center p-1">
                        <img
                          src={channel.logo_url}
                          alt={channel.name}
                          className="w-full h-full object-contain drop-shadow group-hover:scale-110 transition-transform duration-300"
                          onError={(e) => { (e.target as HTMLImageElement).style.opacity = '0'; }}
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                        <Radio className="w-6 h-6 text-surface-500 group-hover:text-brand-400 transition-colors" />
                      </div>
                    )}

                    {/* LIVE badge */}
                    <div className="absolute top-2 left-2">
                      <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-red-500 text-white text-[8px] font-bold rounded-md shadow">
                        <span className="w-1 h-1 rounded-full bg-white animate-pulse" />
                        LIVE
                      </span>
                    </div>

                    {/* Premium badge */}
                    {channel.is_premium && (
                      <div className="absolute top-2 right-2">
                        <span className="px-1.5 py-0.5 bg-yellow-500 text-black text-[8px] font-bold rounded-md shadow">
                          PRO
                        </span>
                      </div>
                    )}

                    {/* Play overlay */}
                    <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
                      <div className="w-11 h-11 rounded-full bg-brand-500 flex items-center justify-center shadow-2xl shadow-brand-500/50 scale-90 group-hover:scale-100 transition-transform duration-200">
                        <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                      </div>
                    </div>

                    {/* Signal indicator bottom-right */}
                    <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Signal className="w-3 h-3 text-green-400" />
                    </div>
                  </div>

                  {/* Channel name */}
                  <div className="mt-2 w-full text-center px-1">
                    <p className="text-[11px] sm:text-xs font-semibold text-surface-300 group-hover:text-white transition-colors truncate leading-tight">
                      {isBangla ? channel.name_bn || channel.name : channel.name}
                    </p>
                    {(channel as any).category?.slug && (
                      <p className="text-[9px] sm:text-[10px] text-surface-600 group-hover:text-surface-500 transition-colors truncate mt-0.5">
                        {isBangla
                          ? CATEGORY_LABELS_BN[(channel as any).category.slug] || (channel as any).category.name_bn
                          : (channel as any).category.name}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
