import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Eye, Film, LayoutGrid, Radio, Settings, Star, Tag, TrendingUp, UserCheck, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { bnNumber } from '../../lib/adminUsers';
import { contentTypeLabel } from '../../lib/content';
import { PANEL } from './AdminModal';
import { PageHead, Stat, STAT_GRID } from './AdminUI';

interface Stats {
  totalContent: number;
  totalUsers: number;
  totalViews: number;
  premiumContent: number;
  featuredContent: number;
  trendingContent: number;
  totalChannels: number;
  totalGenres: number;
  activeSubscriptions: number;
}

interface RecentContent {
  id: string;
  title: string;
  content_type: string;
  is_premium: boolean;
  view_count: number;
  created_at: string;
}

const QUICK_LINKS = [
  { label: 'নতুন কন্টেন্ট যোগ করুন', path: '/admin/content', icon: Film },
  { label: 'চ্যানেল যোগ করুন', path: '/admin/live-tv', icon: Radio },
  { label: 'ক্যাটাগরি যোগ করুন', path: '/admin/categories', icon: LayoutGrid },
  { label: 'জেনরে সাজান', path: '/admin/genres', icon: Tag },
  { label: 'ব্যবহারকারী দেখুন', path: '/admin/users', icon: Users },
  { label: 'সেটিংস বদলান', path: '/admin/settings', icon: Settings },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    totalContent: 0, totalUsers: 0, totalViews: 0,
    premiumContent: 0, featuredContent: 0, trendingContent: 0,
    totalChannels: 0, totalGenres: 0, activeSubscriptions: 0,
  });
  const [recent, setRecent] = useState<RecentContent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    const [
      { count: totalContent },
      { count: premiumContent },
      { count: featuredContent },
      { count: trendingContent },
      { count: totalChannels },
      { count: totalGenres },
      { data: userStats },
      { data: contentData },
    ] = await Promise.all([
      supabase.from('content').select('*', { count: 'exact', head: true }),
      supabase.from('content').select('*', { count: 'exact', head: true }).eq('is_premium', true),
      supabase.from('content').select('*', { count: 'exact', head: true }).eq('is_featured', true),
      supabase.from('content').select('*', { count: 'exact', head: true }).eq('is_trending', true),
      supabase.from('tv_channels').select('*', { count: 'exact', head: true }),
      supabase.from('genres').select('*', { count: 'exact', head: true }),
      supabase.rpc('admin_user_stats'),
      supabase.from('content').select('id,title,content_type,is_premium,view_count,created_at').order('created_at', { ascending: false }).limit(8),
    ]);

    const totalViews = (contentData as any[] || []).reduce((s: number, c: any) => s + (c.view_count || 0), 0);

    setStats({
      totalContent: totalContent || 0,
      totalUsers: userStats?.total || 0,
      totalViews,
      premiumContent: premiumContent || 0,
      featuredContent: featuredContent || 0,
      trendingContent: trendingContent || 0,
      totalChannels: totalChannels || 0,
      totalGenres: totalGenres || 0,
      activeSubscriptions: userStats?.subscribed || 0,
    });
    setRecent((contentData as RecentContent[]) || []);
    setLoading(false);
  };

  const statCards = [
    { label: 'মোট কন্টেন্ট', value: stats.totalContent, icon: Film, link: '/admin/content' },
    { label: 'ব্যবহারকারী', value: stats.totalUsers, icon: Users, link: '/admin/users' },
    { label: 'সক্রিয় সদস্য', value: stats.activeSubscriptions, icon: UserCheck, link: '/admin/users' },
    { label: 'লাইভ চ্যানেল', value: stats.totalChannels, icon: Radio, link: '/admin/live-tv' },
    { label: 'প্রিমিয়াম কন্টেন্ট', value: stats.premiumContent, icon: Crown, link: '/admin/content' },
    { label: 'ট্রেন্ডিং', value: stats.trendingContent, icon: TrendingUp, link: '/admin/content' },
    { label: 'ফিচার্ড', value: stats.featuredContent, icon: Star, link: '/admin/content' },
    { label: 'জেনরে', value: stats.totalGenres, icon: Tag, link: '/admin/genres' },
  ];

  return (
    <div className="space-y-8">
      <PageHead title="ড্যাশবোর্ড" text="সাইটে এখন কী আছে, এক নজরে" />

      <div className={STAT_GRID}>
        {statCards.map(({ link, value, ...stat }) => (
          <Stat key={stat.label} {...stat} value={loading ? undefined : value} onClick={() => navigate(link)} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-surface-50">সাম্প্রতিক কন্টেন্ট</h2>
            <Link to="/admin/content" className="text-sm font-medium text-surface-200 underline-offset-4 hover:text-surface-50 hover:underline">সব দেখুন</Link>
          </div>
          <ul className={`${PANEL} divide-y divide-surface-800`}>
            {loading ? (
              [...Array(5)].map((_, i) => <li key={i} className="px-4 py-3 sm:px-5"><div className="h-10 skeleton" /></li>)
            ) : recent.length === 0 ? (
              <li className="px-5 py-12 text-center text-surface-400">এখনো কোনো কন্টেন্ট নেই</li>
            ) : recent.map((c) => (
              <li key={c.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-surface-50">{c.title}</p>
                  <p className="flex flex-wrap items-center gap-x-3 text-sm text-surface-400">
                    <span>{contentTypeLabel(c.content_type, true)}</span>
                    {c.is_premium && <span className="inline-flex items-center gap-1 text-logo"><Crown className="h-3.5 w-3.5" />প্রিমিয়াম</span>}
                  </p>
                </div>
                <span className="flex flex-shrink-0 items-center gap-1.5 text-sm text-surface-300" title="কতবার দেখা হয়েছে">
                  <Eye className="h-4 w-4 text-logo" />{bnNumber(c.view_count ?? 0)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold text-surface-50">দ্রুত কাজ</h2>
          <ul className={`${PANEL} divide-y divide-surface-800 overflow-hidden`}>
            {QUICK_LINKS.map(({ label, path, icon: Icon }) => (
              <li key={path}>
                <Link to={path} className="flex items-center gap-3 px-4 py-3.5 font-medium text-surface-100 transition-colors hover:bg-surface-800 focus-visible:-outline-offset-2 sm:px-5">
                  <Icon className="h-[1.125rem] w-[1.125rem] flex-shrink-0 text-logo" />{label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
