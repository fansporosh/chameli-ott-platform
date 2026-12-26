import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Film, Users, Eye, Star, Radio, Tag, TrendingUp, Crown,
  ArrowUpRight, BarChart3, Clock, CheckCircle, AlertCircle, Zap
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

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
      { count: totalUsers },
      { count: premiumContent },
      { count: featuredContent },
      { count: trendingContent },
      { count: totalChannels },
      { count: totalGenres },
      { count: activeSubscriptions },
      { data: contentData },
    ] = await Promise.all([
      supabase.from('content').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('content').select('*', { count: 'exact', head: true }).eq('is_premium', true),
      supabase.from('content').select('*', { count: 'exact', head: true }).eq('is_featured', true),
      supabase.from('content').select('*', { count: 'exact', head: true }).eq('is_trending', true),
      supabase.from('tv_channels').select('*', { count: 'exact', head: true }),
      supabase.from('genres').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('subscription_status', 'active'),
      supabase.from('content').select('id,title,content_type,is_premium,view_count,created_at').order('created_at', { ascending: false }).limit(8),
    ]);

    const totalViews = (contentData as any[] || []).reduce((s: number, c: any) => s + (c.view_count || 0), 0);

    setStats({
      totalContent: totalContent || 0,
      totalUsers: totalUsers || 0,
      totalViews,
      premiumContent: premiumContent || 0,
      featuredContent: featuredContent || 0,
      trendingContent: trendingContent || 0,
      totalChannels: totalChannels || 0,
      totalGenres: totalGenres || 0,
      activeSubscriptions: activeSubscriptions || 0,
    });
    setRecent((contentData as RecentContent[]) || []);
    setLoading(false);
  };

  const STAT_CARDS = [
    { label: 'মোট কন্টেন্ট', value: stats.totalContent, icon: Film, color: 'from-blue-500 to-blue-600', bg: 'bg-blue-500/10 border-blue-500/20', text: 'text-blue-400', link: '/admin/content' },
    { label: 'মোট ব্যবহারকারী', value: stats.totalUsers, icon: Users, color: 'from-emerald-500 to-emerald-600', bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-400', link: '/admin/users' },
    { label: 'সক্রিয় সদস্য', value: stats.activeSubscriptions, icon: Crown, color: 'from-yellow-500 to-yellow-600', bg: 'bg-yellow-500/10 border-yellow-500/20', text: 'text-yellow-400', link: '/admin/users' },
    { label: 'প্রিমিয়াম কন্টেন্ট', value: stats.premiumContent, icon: Star, color: 'from-brand-500 to-brand-600', bg: 'bg-brand-500/10 border-brand-500/20', text: 'text-brand-400', link: '/admin/content' },
    { label: 'ট্রেন্ডিং', value: stats.trendingContent, icon: TrendingUp, color: 'from-orange-500 to-orange-600', bg: 'bg-orange-500/10 border-orange-500/20', text: 'text-orange-400', link: '/admin/content' },
    { label: 'ফিচার্ড', value: stats.featuredContent, icon: Zap, color: 'from-purple-500 to-purple-600', bg: 'bg-purple-500/10 border-purple-500/20', text: 'text-purple-400', link: '/admin/content' },
    { label: 'লাইভ চ্যানেল', value: stats.totalChannels, icon: Radio, color: 'from-cyan-500 to-cyan-600', bg: 'bg-cyan-500/10 border-cyan-500/20', text: 'text-cyan-400', link: '/admin/live-tv' },
    { label: 'জেনরে', value: stats.totalGenres, icon: Tag, color: 'from-pink-500 to-pink-600', bg: 'bg-pink-500/10 border-pink-500/20', text: 'text-pink-400', link: '/admin/genres' },
  ];

  const TYPE_LABELS: Record<string, string> = {
    movie: 'মুভি', series: 'সিরিজ', short: 'শর্ট', documentary: 'ডকু', natok: 'নাটক', telefilm: 'টেলিফিল্ম', music: 'গান', sports: 'স্পোর্টস', reels: 'রিলস',
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">ড্যাশবোর্ড</h2>
        <p className="text-surface-400 text-sm mt-0.5">Chameli OTT প্ল্যাটফর্মের সামগ্রিক পরিসংখ্যান</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {STAT_CARDS.map((s, i) => {
          const Icon = s.icon;
          return (
            <button key={i} onClick={() => navigate(s.link)}
              className={`p-4 rounded-2xl border ${s.bg} text-left hover:scale-[1.02] transition-transform group`}>
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center`}>
                  <Icon className={`w-4.5 h-4.5 ${s.text}`} style={{ width: '1.1rem', height: '1.1rem' }} />
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-surface-600 group-hover:text-surface-400 transition-colors" />
              </div>
              {loading ? (
                <div className="h-7 w-16 skeleton rounded-lg mb-1" />
              ) : (
                <p className={`text-2xl font-bold ${s.text}`}>{s.value.toLocaleString('bn-BD')}</p>
              )}
              <p className="text-xs text-surface-500 mt-0.5">{s.label}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent content */}
        <div className="lg:col-span-2 bg-surface-900 rounded-2xl border border-surface-800">
          <div className="flex items-center justify-between px-5 py-4 border-b border-surface-800">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-400" />
              সাম্প্রতিক কন্টেন্ট
            </h3>
            <button onClick={() => navigate('/admin/content')}
              className="text-xs text-brand-400 hover:text-brand-300 transition-colors flex items-center gap-1">
              সব দেখুন <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-surface-800">
            {loading ? (
              [...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-10 h-7 skeleton rounded-lg flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 skeleton rounded w-2/3" />
                    <div className="h-2.5 skeleton rounded w-1/3" />
                  </div>
                </div>
              ))
            ) : recent.length === 0 ? (
              <div className="text-center py-10 text-surface-500 text-sm">কোনো কন্টেন্ট নেই</div>
            ) : recent.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-800/40 transition-colors">
                <div className="w-10 h-7 rounded-lg bg-surface-800 flex items-center justify-center flex-shrink-0">
                  <Film className="w-3.5 h-3.5 text-surface-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{c.title}</p>
                  <p className="text-xs text-surface-500">{TYPE_LABELS[c.content_type] || c.content_type}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {c.is_premium && (
                    <span className="text-[10px] px-1.5 py-0.5 bg-yellow-500/15 text-yellow-400 rounded-md font-medium">প্রিমিয়াম</span>
                  )}
                  <span className="text-xs text-surface-500 flex items-center gap-1">
                    <Eye className="w-3 h-3" />{c.view_count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick actions & System */}
        <div className="space-y-4">
          {/* Quick actions */}
          <div className="bg-surface-900 rounded-2xl border border-surface-800 p-5">
            <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-brand-400" />
              দ্রুত কাজ
            </h3>
            <div className="space-y-2">
              {[
                { label: 'নতুন কন্টেন্ট যোগ', path: '/admin/content', color: 'bg-blue-500/10 text-blue-400 hover:bg-blue-500/20' },
                { label: 'চ্যানেল যোগ করুন', path: '/admin/live-tv', color: 'bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20' },
                { label: 'জেনরে ম্যানেজ', path: '/admin/genres', color: 'bg-pink-500/10 text-pink-400 hover:bg-pink-500/20' },
                { label: 'ব্যবহারকারী দেখুন', path: '/admin/users', color: 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' },
                { label: 'সেটিংস পরিবর্তন', path: '/admin/settings', color: 'bg-surface-800 text-surface-300 hover:bg-surface-700' },
              ].map((a) => (
                <button key={a.path} onClick={() => navigate(a.path)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${a.color}`}>
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          {/* System status */}
          <div className="bg-surface-900 rounded-2xl border border-surface-800 p-5">
            <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-400" />
              সিস্টেম স্ট্যাটাস
            </h3>
            <div className="space-y-2.5">
              {[
                { label: 'ডেটাবেস', status: true },
                { label: 'স্টোরেজ', status: true },
                { label: 'স্ট্রিমিং', status: true },
                { label: 'অথেনটিকেশন', status: true },
              ].map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-surface-400">{s.label}</span>
                  <span className={`flex items-center gap-1.5 text-xs font-medium ${s.status ? 'text-emerald-400' : 'text-red-400'}`}>
                    {s.status ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                    {s.status ? 'চালু' : 'বন্ধ'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
