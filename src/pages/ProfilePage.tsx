import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Bookmark, CheckCircle, Clock, Crown, Eye, EyeOff, Loader2, LogOut, Settings, User, Wallet } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { supabase } from '../lib/supabase';
import type { Profile, WatchHistoryItem, WatchlistItem } from '../types/database';
import ContentCard from '../components/ContentCard';
import EmptyState from '../components/EmptyState';
import { LISTING_GRID } from '../components/ListingPage';
import SignInPrompt from '../components/SignInPrompt';
import { formatNumber, planText } from '../lib/content';

type Tab = 'watchlist' | 'history' | 'settings';

export default function ProfilePage() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { t, language } = useLanguage();
  const isBangla = language === 'bn';
  const [profile, setProfile] = useState<Profile | null>(null);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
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
        { data: walletData, error: walletError },
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('watchlist').select('id, created_at, content:content(*)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
        supabase.from('watch_history').select('id, progress_seconds, completed, last_watched, content:content(*)').eq('user_id', user.id).order('last_watched', { ascending: false }).limit(20),
        supabase.from('wallets').select('balance').eq('user_id', user.id).maybeSingle(),
      ]);
      if (profileData) {
        setProfile(profileData as Profile);
        setFullName((profileData as Profile).full_name || '');
        setPhone((profileData as Profile).phone || '');
      }
      setEmail(user.email || '');
      // An account without a wallet row has never had money in it
      setBalance(walletError ? null : Number(walletData?.balance ?? 0));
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
      setProfileMsg({ type: 'ok', text: isBangla ? 'প্রোফাইল আপডেট হয়েছে' : 'Profile updated' });
      setProfile((p) => p ? { ...p, full_name: fullName, phone: phone || null } : p);
    } catch (e) {
      setProfileMsg({ type: 'err', text: e instanceof Error ? e.message : (isBangla ? 'সেভ করা যায়নি, আবার চেষ্টা করুন' : 'Could not save, please try again') });
    }
    setSavingProfile(false);
  };

  const savePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      setPasswordMsg({ type: 'err', text: isBangla ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর হতে হবে' : 'The password must have at least 6 characters' });
      return;
    }
    setSavingPassword(true);
    setPasswordMsg(null);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setPasswordMsg({ type: 'err', text: error.message });
    else { setPasswordMsg({ type: 'ok', text: isBangla ? 'পাসওয়ার্ড পরিবর্তন হয়েছে' : 'Password changed' }); setNewPassword(''); }
    setSavingPassword(false);
  };

  if (!authLoading && !user) {
    return (
      <SignInPrompt
        title={isBangla ? 'প্রোফাইল দেখতে সাইন ইন করুন' : 'Sign in to see your profile'}
        text={isBangla ? 'ওয়াচলিস্ট, দেখার ইতিহাস ও সাবস্ক্রিপশন এখানে থাকে' : 'Your watchlist, watch history and subscription are kept here'}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen px-4 pb-16 pt-24 sm:px-6 lg:px-8" aria-hidden="true">
        <div className="skeleton mb-8 h-20 max-w-md" />
        <div className={LISTING_GRID}>
          {[...Array(10)].map((_, i) => <div key={i} className="skeleton aspect-video" />)}
        </div>
      </div>
    );
  }

  const TABS: { key: Tab; label: string; icon: typeof Clock }[] = [
    { key: 'watchlist', label: t('nav.watchlist'), icon: Bookmark },
    { key: 'history', label: isBangla ? 'দেখার ইতিহাস' : 'Watch history', icon: Clock },
    { key: 'settings', label: isBangla ? 'সেটিংস' : 'Settings', icon: Settings },
  ];

  const subscribed = profile?.subscription_status === 'active';
  const planName = planText(profile?.subscription_plan || 'Premium', isBangla);
  const browse = <Link to="/" className="btn-primary">{isBangla ? 'কন্টেন্ট দেখুন' : 'Browse titles'}</Link>;

  return (
    <div className="min-h-screen px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-4">
        <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-800 sm:h-20 sm:w-20">
          {profile?.avatar_url
            ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
            : <User className="h-8 w-8 text-logo" />}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold text-surface-50 sm:text-3xl">
            {profile?.full_name || t('nav.profile')}
          </h1>
          <p className="truncate text-surface-300">{user?.email}</p>
          {subscribed && (
            <p className="mt-0.5 flex items-center gap-1.5 font-medium text-logo">
              <Crown className="h-4 w-4" />
              {isBangla ? `${planName} সদস্য` : `${planName} member`}
            </p>
          )}
        </div>
        <button type="button" onClick={signOut} className="btn-secondary w-full !px-4 !py-2.5 sm:w-auto">
          <LogOut className="h-4 w-4 text-logo" />
          {t('nav.signOut')}
        </button>
      </header>

      <div role="group" aria-label={t('nav.profile')} className="chip-row mb-8">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-pressed={activeTab === key}
            onClick={() => setActiveTab(key)}
            className={`chip inline-flex items-center gap-2 ${activeTab === key ? 'chip-active' : ''}`}
          >
            <Icon className={`h-4 w-4 ${activeTab === key ? '' : 'text-logo'}`} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'watchlist' && (
        watchlist.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title={isBangla ? 'আপনার ওয়াচলিস্ট খালি' : 'Your watchlist is empty'}
            text={isBangla ? 'পরে দেখতে চান এমন কন্টেন্ট যোগ করুন' : 'Add titles you want to watch later'}
          >
            {browse}
          </EmptyState>
        ) : (
          <div className={LISTING_GRID}>
            {watchlist.map((item) => <ContentCard key={item.id} content={item.content} />)}
          </div>
        )
      )}

      {activeTab === 'history' && (
        history.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={isBangla ? 'এখনো কিছু দেখেননি' : 'Nothing watched yet'}
            text={isBangla ? 'যা দেখবেন, এখানে জমা থাকবে' : 'What you watch will be listed here'}
          >
            {browse}
          </EmptyState>
        ) : (
          <div className={LISTING_GRID}>
            {history.map((item) => (
              <ContentCard key={item.id} content={item.content} showProgress
                progress={item.completed ? 100 : (item.progress_seconds / ((item.content.duration_minutes || 120) * 60)) * 100} />
            ))}
          </div>
        )
      )}

      {activeTab === 'settings' && (
        <div className="grid max-w-5xl gap-4 lg:grid-cols-2 lg:items-start">
          <section className="space-y-4 rounded-lg bg-surface-900 p-5 sm:p-6 lg:row-span-3">
            <h2 className="section-title">{isBangla ? 'ব্যক্তিগত তথ্য' : 'Personal details'}</h2>
            <label className="block">
              <span className="field-label">{isBangla ? 'পূর্ণ নাম' : 'Full name'}</span>
              <input type="text" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="field !bg-surface-950" />
            </label>
            <label className="block">
              <span className="field-label">{isBangla ? 'মোবাইল নম্বর' : 'Phone number'}</span>
              <input type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className="field !bg-surface-950" />
            </label>
            <label className="block">
              <span className="field-label">{isBangla ? 'ইমেইল ঠিকানা' : 'Email address'}</span>
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field !bg-surface-950" />
            </label>
            {profileMsg && <FormMessage {...profileMsg} />}
            <button type="button" onClick={saveProfile} disabled={savingProfile} className="btn-primary w-full disabled:opacity-60 sm:w-auto">
              {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
              {isBangla ? 'সেভ করুন' : 'Save'}
            </button>
          </section>

          <section className="space-y-4 rounded-lg bg-surface-900 p-5 sm:p-6">
            <h2 className="section-title">{isBangla ? 'পাসওয়ার্ড পরিবর্তন' : 'Change password'}</h2>
            <label className="block">
              <span className="field-label">{isBangla ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'New password (at least 6 characters)'}</span>
              <span className="relative block">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="field !bg-surface-950 !pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? (isBangla ? 'পাসওয়ার্ড লুকান' : 'Hide password') : (isBangla ? 'পাসওয়ার্ড দেখান' : 'Show password')}
                  className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-surface-400 hover:text-surface-50"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </span>
            </label>
            {passwordMsg && <FormMessage {...passwordMsg} />}
            <button type="button" onClick={savePassword} disabled={savingPassword} className="btn-secondary w-full disabled:opacity-60 sm:w-auto">
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              {isBangla ? 'পাসওয়ার্ড পরিবর্তন করুন' : 'Change password'}
            </button>
          </section>

          <section className="space-y-4 rounded-lg bg-surface-900 p-5 sm:p-6">
            <h2 className="section-title">{isBangla ? 'সাবস্ক্রিপশন' : 'Subscription'}</h2>
            {subscribed ? (
              <p className="text-surface-200">
                <span className="block text-lg font-semibold text-surface-50">{planName}</span>
                {profile?.subscription_end
                  ? `${isBangla ? 'মেয়াদ শেষ' : 'Valid until'}: ${new Date(profile.subscription_end).toLocaleDateString(isBangla ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`
                  : (isBangla ? 'চালু আছে' : 'Active')}
              </p>
            ) : (
              <p className="text-surface-200">{isBangla ? 'আপনার কোনো সাবস্ক্রিপশন চালু নেই' : 'You have no active subscription'}</p>
            )}
            <Link to="/plans" className={`${subscribed ? 'btn-secondary' : 'btn-primary'} w-full sm:w-auto`}>
              {subscribed ? (isBangla ? 'প্ল্যান বদলান' : 'Change plan') : (isBangla ? 'প্ল্যান দেখুন' : 'See plans')}
            </Link>
          </section>

          {balance !== null && (
            <section className="flex items-center justify-between gap-4 rounded-lg bg-surface-900 p-5 sm:p-6">
              <h2 className="section-title flex items-center gap-2.5">
                <Wallet className="h-5 w-5 text-logo" />
                {isBangla ? 'ওয়ালেট' : 'Wallet'}
              </h2>
              <p className="text-2xl font-bold text-surface-50">৳{formatNumber(balance, isBangla)}</p>
            </section>
          )}
          <Link to="/delete-account" className="justify-self-start text-surface-300 underline underline-offset-4 hover:text-surface-50 lg:col-start-2">
            {isBangla ? 'অ্যাকাউন্ট মুছে ফেলুন' : 'Delete my account'}
          </Link>
        </div>
      )}
    </div>
  );
}

function FormMessage({ type, text }: { type: 'ok' | 'err'; text: string }) {
  const Icon = type === 'ok' ? CheckCircle : AlertCircle;
  return (
    <p role="status" className={`flex items-center gap-2 text-sm font-medium ${type === 'ok' ? 'text-emerald-300' : 'text-brand-400'}`}>
      <Icon className="h-4 w-4 flex-shrink-0" />
      {text}
    </p>
  );
}
