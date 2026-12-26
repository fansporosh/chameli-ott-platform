import { useState, useEffect } from 'react';
import { ChevronLeft, Crown, Radio, Tv } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../hooks/useLanguage';
import VideoPlayer from '../components/VideoPlayer';
import EmptyState from '../components/EmptyState';
import { PageHeader } from '../components/ListingPage';
import { formatNumber } from '../lib/content';
import type { TVChannel, TVChannelCategory } from '../types/database';

/* Public HLS test stream, played until a channel has its own stream address */
const TEST_STREAM_URL = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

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

const CHANNEL_GRID = 'grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8 2xl:grid-cols-10';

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

  const channelName = (channel: TVChannel) => (isBangla && channel.name_bn) || channel.name;

  if (loading) {
    return (
      <div className="min-h-screen px-4 pb-16 pt-24 sm:px-6 lg:px-8" aria-hidden="true">
        <div className="skeleton mb-8 h-14 w-64" />
        <div className={CHANNEL_GRID}>
          {[...Array(16)].map((_, i) => <div key={i} className="skeleton aspect-square !rounded-full" />)}
        </div>
      </div>
    );
  }

  /* Player: channels sit beside it on computers and below it on phones and tablets */
  if (selectedChannel) {
    const streamUrl = selectedChannel.stream_url?.trim();
    return (
      <div className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-surface-950 lg:flex-row lg:overflow-hidden">
        <div className="sticky top-0 z-10 flex flex-col bg-black lg:static lg:min-w-0 lg:flex-1">
          <div className="flex h-14 flex-shrink-0 items-center gap-3 px-2 sm:px-4">
            <button
              type="button"
              onClick={() => setSelectedChannel(null)}
              aria-label={isBangla ? 'সব চ্যানেলে ফিরে যান' : 'Back to all channels'}
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-surface-50 hover:bg-surface-50/10"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <h1 className="truncate text-lg font-semibold text-surface-50">{channelName(selectedChannel)}</h1>
            {streamUrl && (
              <span className="flex flex-shrink-0 items-center gap-1.5 rounded bg-brand-500 px-2 py-0.5 text-xs font-semibold text-white">
                <Radio className="h-3 w-3" />
                {isBangla ? 'লাইভ' : 'Live'}
              </span>
            )}
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <div className="w-full max-w-[calc((100svh-3.5rem)*16/9)]">
              <VideoPlayer
                key={selectedChannel.id}
                src={streamUrl || TEST_STREAM_URL}
                title={channelName(selectedChannel)}
                autoPlay
                live={!!streamUrl}
              />
            </div>
          </div>
        </div>

        <aside className="flex-shrink-0 lg:w-80 lg:overflow-y-auto xl:w-96">
          <h2 className="px-4 pb-2 pt-5 text-lg font-bold text-surface-50">{isBangla ? 'সব চ্যানেল' : 'All channels'}</h2>
          <ul className="grid gap-1 px-2 pb-6 sm:grid-cols-2 lg:grid-cols-1">
            {channels.map((channel) => {
              const active = channel.id === selectedChannel.id;
              return (
                <li key={channel.id}>
                  <button
                    type="button"
                    aria-current={active}
                    onClick={() => setSelectedChannel(channel)}
                    className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors ${active ? 'bg-surface-800' : 'hover:bg-surface-900'}`}
                  >
                    <ChannelLogo channel={channel} className="h-12 w-12 p-2.5" />
                    <span className="min-w-0">
                      <span className="block truncate text-base font-medium text-surface-50">{channelName(channel)}</span>
                      {active && <span className="block text-sm text-brand-400">{isBangla ? 'এখন চলছে' : 'Now playing'}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    );
  }

  const channelCount = isBangla
    ? `${t('livetv.subtitle')}। ${formatNumber(channels.length, true)}টি চ্যানেল`
    : `${t('livetv.subtitle')}. ${channels.length} channels`;

  return (
    <div className="min-h-screen px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <PageHeader title={t('livetv.title')} intro={channelCount} />

      <div role="group" aria-label={isBangla ? 'চ্যানেলের ধরন' : 'Channel type'} className="chip-row mb-8">
        <button
          type="button"
          aria-pressed={!selectedCategory}
          onClick={() => setSelectedCategory(null)}
          className={`chip ${selectedCategory ? '' : 'chip-active'}`}
        >
          {isBangla ? 'সব' : 'All'}
        </button>
        {categories
          .filter((cat) => channels.some((ch) => ch.category_id === cat.id))
          .map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selectedCategory === cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`chip ${selectedCategory === cat.id ? 'chip-active' : ''}`}
            >
              {isBangla ? cat.name_bn || CATEGORY_LABELS_BN[cat.slug] || cat.name : cat.name}
            </button>
          ))}
      </div>

      {filteredChannels.length === 0 ? (
        <EmptyState icon={Tv} title={isBangla ? 'কোনো চ্যানেল পাওয়া যায়নি' : 'No channels found'} />
      ) : (
        <div className={CHANNEL_GRID}>
          {filteredChannels.map((channel) => (
            <button key={channel.id} type="button" onClick={() => setSelectedChannel(channel)} className="group min-w-0 text-center">
              <span className="relative block">
                <ChannelLogo channel={channel} className="aspect-square w-full p-[20%] ring-1 ring-surface-800 transition-shadow group-hover:ring-2 group-hover:ring-brand-500" />
                {channel.is_premium && (
                  <span className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-full bg-surface-950 text-amber-300" title={isBangla ? 'প্রিমিয়াম' : 'Premium'}>
                    <Crown className="h-4 w-4" />
                  </span>
                )}
              </span>
              <span className="mt-2.5 block truncate text-sm font-medium text-surface-200 group-hover:text-surface-50">{channelName(channel)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ChannelLogo({ channel, className }: { channel: TVChannel; className: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`flex flex-shrink-0 items-center justify-center rounded-full bg-surface-900 ${className}`}>
      {channel.logo_url && !failed
        ? <img src={channel.logo_url} alt="" loading="lazy" className="h-full w-full object-contain" onError={() => setFailed(true)} />
        : <Radio className="h-full max-h-8 w-full max-w-8 text-surface-500" />}
    </span>
  );
}
