import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, Settings, Crown, Clock, Heart, LogOut, Camera, Save, Lock, Phone, Mail, CheckCircle, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import type { Profile, WatchHistoryItem, WatchlistItem } from '../types/database';
import ContentCard from '../components/ContentCard';

type Tab = 'watchlist' | 'history' | 'settings';

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('watchlist');

  // Settings form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      const [
        { data: profileData },
        { data: watchlistData },
        { data: historyData },
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('watchlist').select('id, created_at, content:content(*)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
        supabase.from('watch_history').select('id, progress_seconds, completed, last_watched, content:content(*)').eq('user_id', user.id).order('last_watched', { ascending: false }).limit(20),
      ]);
      if (profileData) {
        setProfile(profileData as Profile);
        setFullName((profileData as Profile).full_name || '');
        setPhone((profileData as Profile).phone || '');
      }
      setEmail(user.email || '');
      if (watchlistData) setWatchlist(watchlistData as WatchlistItem[]);
      if (historyData) {
        // History has a row per episode; show each title once, most recent first
        const seen = new Set<string>();
        setHistory((historyData as unknown as WatchHistoryItem[]).filter(({ content }) => {
          if (!content || seen.has(content.id)) return false;
          seen.add(content.id);
          return true;
        }));
      }
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await supabase.from('profiles').update({ full_name: fullName, phone: phone || null }).eq('user_id', user.id);
      if (email !== user.email) {
        const { error } = await supabase.auth.updateUser({ email });
        if (error) throw error;
      }
      setProfileMsg({ type: 'ok', text: 'প্রোফাইল আপডেট হয়েছে!' });
      setProfile((p) => p ? { ...p, full_name: fullName, phone: phone || null } : p);
    } catch (e) {
      setProfileMsg({ type: 'err', text: e instanceof Error ? e.message : 'ত্রুটি হয়েছে' });
    }
    setSavingProfile(false);
  };

  const savePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      setPasswordMsg({ type: 'err', text: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর হতে হবে।' });
      return;
    }
    setSavingPassword(true);
    setPasswordMsg(null);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setPasswordMsg({ type: 'err', text: error.message });
    else { setPasswordMsg({ type: 'ok', text: 'পাসওয়ার্ড পরিবর্তন হয়েছে!' }); setNewPassword(''); }
    setSavingPassword(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-16">
        <div className="max-w-5xl mx-auto px-4">
          <div className="h-32 skeleton rounded-2xl mb-8" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <div key={i} className="aspect-video skeleton rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  const TABS: { key: Tab; label: string; icon: typeof Heart }[] = [
    { key: 'watchlist', label: 'ওয়াচলিস্ট', icon: Heart },
    { key: 'history', label: 'ইতিহাস', icon: Clock },
    { key: 'settings', label: 'সেটিংস', icon: Settings },
  ];

  const msgClass = (type: 'ok' | 'err') =>
    `flex items-center gap-2 p-3 rounded-xl text-sm border ${type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`;

  const inputClass = "w-full pl-10 pr-4 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm transition-colors";

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Profile Header */}
        <div className="glass rounded-2xl p-6 sm:p-8 mb-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center overflow-hidden">
                {profile?.avatar_url
                  ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                  : <User className="w-12 h-12 text-white" />}
              </div>
              <button className="absolute bottom-0 right-0 p-2 rounded-full bg-surface-800 border border-surface-600 hover:bg-surface-700 transition-colors">
                <Camera className="w-4 h-4 text-white" />
              </button>
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-2xl font-bold text-white mb-1">{profile?.full_name || 'ব্যবহারকারী'}</h1>
              <p className="text-surface-400 text-sm mb-1">{user?.email}</p>
              {profile?.phone && <p className="text-surface-500 text-xs mb-3">{profile.phone}</p>}
              {profile?.subscription_status === 'active' && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/20 text-brand-400 rounded-lg text-sm font-medium">
                  <Crown className="w-3.5 h-3.5" />
                  {profile.subscription_plan} সদস্য
                </div>
              )}
            </div>

            <button onClick={signOut} className="btn-ghost text-red-400 text-sm">
              <LogOut className="w-4 h-4" />
              সাইন আউট
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-colors ${activeTab === key ? 'bg-brand-500 text-white' : 'text-surface-400 hover:text-white hover:bg-surface-800'}`}>
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Watchlist */}
        {activeTab === 'watchlist' && (
          watchlist.length === 0 ? (
            <div className="text-center py-16">
              <Heart className="w-12 h-12 text-surface-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">ওয়াচলিস্ট খালি</h3>
              <p className="text-surface-400 mb-6 text-sm">পরে দেখতে চান এমন কন্টেন্ট যোগ করুন</p>
              <Link to="/" className="btn-primary">কন্টেন্ট দেখুন</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {watchlist.map((item) => <ContentCard key={item.id} content={item.content} />)}
            </div>
          )
        )}

        {/* History */}
        {activeTab === 'history' && (
          history.length === 0 ? (
            <div className="text-center py-16">
              <Clock className="w-12 h-12 text-surface-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">কোনো ইতিহাস নেই</h3>
              <p className="text-surface-400 mb-6 text-sm">কন্টেন্ট দেখা শুরু করুন</p>
              <Link to="/" className="btn-primary">কন্টেন্ট দেখুন</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {history.map((item) => (
                <ContentCard key={item.id} content={item.content} showProgress
                  progress={item.completed ? 100 : (item.progress_seconds / ((item.content.duration_minutes || 120) * 60)) * 100} />
              ))}
            </div>
          )
        )}

        {/* Settings */}
        {activeTab === 'settings' && (
          <div className="space-y-5 max-w-2xl">
            {/* Profile info */}
            <div className="bg-surface-900 rounded-2xl border border-surface-800 p-6">
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                <User className="w-4 h-4 text-brand-400" />
                ব্যক্তিগত তথ্য
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">পূর্ণ নাম</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                      placeholder="আপনার নাম" className={inputClass} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ফোন নম্বর</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                      placeholder="01XXXXXXXXX" className={inputClass} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">ইমেইল ঠিকানা</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com" className={inputClass} />
                  </div>
                </div>

                {profileMsg && (
                  <div className={msgClass(profileMsg.type)}>
                    {profileMsg.type === 'ok' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    {profileMsg.text}
                  </div>
                )}

                <button onClick={saveProfile} disabled={savingProfile}
                  className="flex items-center gap-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-colors">
                  {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {savingProfile ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
                </button>
              </div>
            </div>

            {/* Password change */}
            <div className="bg-surface-900 rounded-2xl border border-surface-800 p-6">
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Lock className="w-4 h-4 text-brand-400" />
                পাসওয়ার্ড পরিবর্তন
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">নতুন পাসওয়ার্ড</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                    <input type={showPassword ? 'text' : 'password'} value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="কমপক্ষে ৬ অক্ষর"
                      className="w-full pl-10 pr-11 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm transition-colors" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-500 hover:text-white transition-colors">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {passwordMsg && (
                  <div className={msgClass(passwordMsg.type)}>
                    {passwordMsg.type === 'ok' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    {passwordMsg.text}
                  </div>
                )}

                <button onClick={savePassword} disabled={savingPassword}
                  className="flex items-center gap-2 px-5 py-2.5 bg-surface-700 hover:bg-surface-600 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-colors">
                  {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                  {savingPassword ? 'পরিবর্তন হচ্ছে...' : 'পাসওয়ার্ড পরিবর্তন করুন'}
                </button>
              </div>
            </div>

            {/* Subscription info */}
            <div className="bg-surface-900 rounded-2xl border border-surface-800 p-6">
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Crown className="w-4 h-4 text-brand-400" />
                সাবস্ক্রিপশন
              </h3>
              {profile?.subscription_status === 'active' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-brand-500/10 rounded-xl border border-brand-500/20">
                    <div>
                      <p className="font-semibold text-white">{profile.subscription_plan} প্ল্যান</p>
                      <p className="text-xs text-surface-400 mt-0.5">
                        {profile.subscription_end ? `মেয়াদ: ${new Date(profile.subscription_end).toLocaleDateString('bn-BD')}` : 'সক্রিয়'}
                      </p>
                    </div>
                    <Crown className="w-6 h-6 text-brand-400" />
                  </div>
                  <Link to="/plans" className="flex items-center gap-2 px-5 py-2.5 bg-surface-700 hover:bg-surface-600 text-white font-semibold text-sm rounded-xl transition-colors w-fit">
                    প্ল্যান আপডেট করুন
                  </Link>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-surface-400 text-sm mb-4">কোনো সক্রিয় সাবস্ক্রিপশন নেই</p>
                  <Link to="/plans" className="btn-primary text-sm px-5 py-2.5">
                    এখনই সাবস্ক্রাইব করুন
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
