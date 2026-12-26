import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Search, X, User, LogIn, Radio, Languages, Globe, Crown, CreditCard } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { supabase } from '../lib/supabase';
import SearchModal from './SearchModal';
import AuthModal from './AuthModal';
import type { Profile } from '../types/database';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const isBangla = language === 'bn';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => { setMobileMenuOpen(false); }, [location]);

  useEffect(() => {
    if (!user) { setProfile(null); return; }
    supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => setProfile(data as Profile));
  }, [user]);

  const isSubscribed = profile?.subscription_status === 'active';

  const primaryLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/live-tv', label: t('nav.liveTV'), icon: Radio },
    { to: '/movies', label: t('nav.movies') },
    { to: '/reels', label: t('nav.reels') },
    { to: '/natok', label: t('nav.natok') },
    { to: '/telefilm', label: t('nav.telefilm') },
    { to: '/series', label: t('nav.series') },
    { to: '/short-films', label: t('nav.shortFilms') },
    { to: '/music', label: t('nav.music') },
    { to: '/sports', label: t('nav.sports') },
    { to: '/coming-soon', label: t('nav.comingSoon') },
  ];

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'glass shadow-lg' : 'bg-gradient-to-b from-black/80 to-transparent'}`}>
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group flex-shrink-0">
              <img
                src="/Screenshot_2026-06-06_at_9.00.08_PM-removebg-preview.png"
                alt="Chameli"
                className="h-9 md:h-10 w-auto object-contain"
                style={{ filter: 'brightness(0) saturate(100%) invert(48%) sepia(83%) saturate(1600%) hue-rotate(346deg) brightness(104%)' }}
              />
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center gap-0.5 overflow-x-auto scrollbar-hide">
              {primaryLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link key={link.to} to={link.to}
                    className={`flex items-center gap-1 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                      location.pathname === link.to
                        ? 'text-white bg-surface-800/50'
                        : 'text-surface-300 hover:text-white hover:bg-surface-800/30'
                    }`}>
                    {Icon && <Icon className="w-3.5 h-3.5" />}
                    {link.label}
                  </Link>
                );
              })}
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-2">
              <button onClick={() => setLanguage(isBangla ? 'en' : 'bn')}
                className="p-2 rounded-lg text-surface-300 hover:text-white hover:bg-surface-800/50 transition-colors">
                <Globe className="w-5 h-5" />
              </button>
              <button onClick={() => setSearchOpen(true)}
                className="p-2 rounded-lg text-surface-300 hover:text-white hover:bg-surface-800/50 transition-colors">
                <Search className="w-5 h-5" />
              </button>

              {user ? (
                <>
                  {/* Subscription button */}
                  <Link to="/plans"
                    className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                      isSubscribed
                        ? 'bg-yellow-500/20 border border-yellow-500/40 text-yellow-400 hover:bg-yellow-500/30'
                        : 'bg-brand-500/15 border border-brand-500/40 text-brand-400 hover:bg-brand-500/25'
                    }`}>
                    <Crown className="w-3.5 h-3.5" />
                    {isSubscribed
                      ? (isBangla ? 'আপডেট' : 'Upgrade')
                      : (isBangla ? 'সাবস্ক্রিপশন' : 'Subscribe')}
                  </Link>

                  <div className="relative group">
                    <button className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface-800/50 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center">
                        {profile?.avatar_url
                          ? <img src={profile.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
                          : <User className="w-4 h-4 text-white" />}
                      </div>
                    </button>
                    <div className="absolute right-0 top-full mt-2 w-52 glass rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                      <div className="px-4 py-3 border-b border-surface-800">
                        <p className="text-sm font-medium text-white truncate">{profile?.full_name || 'ব্যবহারকারী'}</p>
                        <p className="text-xs text-surface-500 truncate">{user?.email}</p>
                      </div>
                      <Link to="/profile" className="block px-4 py-2.5 text-sm text-surface-300 hover:text-white hover:bg-surface-800/50 transition-colors">
                        {t('nav.profile')}
                      </Link>
                      <Link to="/watchlist" className="block px-4 py-2.5 text-sm text-surface-300 hover:text-white hover:bg-surface-800/50 transition-colors">
                        {t('nav.watchlist')}
                      </Link>
                      <Link to="/plans" className="flex items-center gap-2 px-4 py-2.5 text-sm text-surface-300 hover:text-white hover:bg-surface-800/50 transition-colors">
                        <CreditCard className="w-3.5 h-3.5" />
                        {isBangla ? 'সাবস্ক্রিপশন' : 'Subscription'}
                      </Link>
                      <button onClick={signOut} className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-surface-800/50 rounded-b-xl transition-colors">
                        {t('nav.signOut')}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <Link to="/plans"
                    className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg border border-brand-500/60 text-brand-400 hover:bg-brand-500/10 transition-all duration-200">
                    {isBangla ? 'সাবস্ক্রিপশন' : 'Subscribe'}
                  </Link>
                  <button onClick={() => setAuthOpen(true)} className="btn-primary text-sm px-4 py-2">
                    <LogIn className="w-4 h-4" />
                    <span className="hidden sm:inline">{t('nav.signIn')}</span>
                  </button>
                </>
              )}

              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg text-surface-300 hover:text-white hover:bg-surface-800/50 transition-colors">
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden glass border-t border-surface-800 animate-fade-in">
            <div className="px-4 py-4 space-y-1">
              {primaryLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link key={link.to} to={link.to}
                    className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      location.pathname === link.to
                        ? 'text-white bg-surface-800/50'
                        : 'text-surface-300 hover:text-white hover:bg-surface-800/30'
                    }`}>
                    {Icon && <Icon className="w-4 h-4" />}
                    {link.label}
                  </Link>
                );
              })}
              <button onClick={() => setLanguage(isBangla ? 'en' : 'bn')}
                className="w-full flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-surface-300 hover:text-white hover:bg-surface-800/30 transition-colors">
                <Languages className="w-4 h-4" />
                {isBangla ? 'English' : 'বাংলা'}
              </button>
              {user && (
                <Link to="/plans"
                  className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-brand-400 hover:bg-surface-800/30 transition-colors">
                  <Crown className="w-4 h-4" />
                  {isSubscribed ? (isBangla ? 'আপডেট' : 'Upgrade') : (isBangla ? 'সাবস্ক্রিপশন' : 'Subscribe')}
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
