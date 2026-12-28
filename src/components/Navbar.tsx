import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, CreditCard, Languages, Menu, Search, User, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { supabase } from '../lib/supabase';
import SearchModal from './SearchModal';
import AuthModal from './AuthModal';
import Logo from './Logo';
import JasmineMark from './JasmineMark';
import { NAV_ITEMS } from '../lib/navigation';
import type { Profile } from '../types/database';

/** Links after this many move into the "More" menu until the screen is wide enough for all of them. */
const INLINE_LINKS = 7;
/** Sections with their own button in the bottom bar on phones and tablets. */
const TAB_BAR_LINKS = ['/', '/live-tv', '/movies'];

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'more' | 'account' | null>(null);
  const navRef = useRef<HTMLElement>(null);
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

  useEffect(() => { setMobileMenuOpen(false); setOpenMenu(null); }, [location]);

  useEffect(() => {
    if (!openMenu && !mobileMenuOpen) return;
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpenMenu(null); setMobileMenuOpen(false); }
    };
    const closeOnOutsideClick = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('mousedown', closeOnOutsideClick);
    };
  }, [openMenu, mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!user) { setProfile(null); return; }
    supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => setProfile(data as Profile));
  }, [user]);

  const isSubscribed = profile?.subscription_status === 'active';

  const isActive = (to: string) => location.pathname === to;
  const moreLinks = NAV_ITEMS.slice(INLINE_LINKS);
  const moreIsActive = moreLinks.some((link) => isActive(link.to));
  const toggleLanguage = () => setLanguage(isBangla ? 'en' : 'bn');
  const languageLabel = isBangla ? 'English' : 'বাংলা';
  const plansLabel = isSubscribed
    ? (isBangla ? 'আপগ্রেড' : 'Upgrade')
    : (isBangla ? 'সাবস্ক্রাইব' : 'Subscribe');

  const navLinkClass = (active: boolean) =>
    `relative flex items-center gap-1 px-2.5 py-2 text-[0.9375rem] font-medium whitespace-nowrap transition-colors ${
      active ? 'text-surface-50' : 'text-surface-300 hover:text-surface-50'
    }`;
  const menuItemClass = 'flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-surface-300 hover:bg-surface-800 hover:text-surface-50 transition-colors';
  const iconButtonClass = 'flex h-10 w-10 items-center justify-center rounded-lg text-surface-200 hover:bg-surface-50/10 hover:text-surface-50 transition-colors';
  const tabClass = (active: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${active ? 'text-surface-50' : 'text-surface-400'}`;
  const activeMark = <JasmineMark className="absolute left-1/2 -top-1.5 h-3.5 w-3.5 -translate-x-1/2" />;

  return (
    <>
      <nav
        ref={navRef}
        aria-label={isBangla ? 'প্রধান মেনু' : 'Main menu'}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
          isScrolled ? 'bg-surface-950/95 backdrop-blur-xl' : 'bg-gradient-to-b from-surface-950/90 to-transparent'
        }`}
      >
        <div className="flex h-nav items-center gap-4 xl:gap-6 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex-shrink-0">
            <Logo className="h-7 md:h-8" />
          </Link>

          {/* Desktop links */}
          <div className="hidden lg:flex items-center">
            {NAV_ITEMS.map((link, i) => (
              <Link
                key={link.to}
                to={link.to}
                aria-current={isActive(link.to) ? 'page' : undefined}
                className={`${navLinkClass(isActive(link.to))} ${i >= INLINE_LINKS ? '!hidden 2xl:!flex' : ''}`}
              >
                {isActive(link.to) && activeMark}
                {t(link.labelKey)}
              </Link>
            ))}

            <div className="relative 2xl:hidden">
              <button
                type="button"
                aria-expanded={openMenu === 'more'}
                onClick={() => setOpenMenu(openMenu === 'more' ? null : 'more')}
                className={navLinkClass(moreIsActive)}
              >
                {moreIsActive && activeMark}
                {isBangla ? 'আরও' : 'More'}
                <ChevronDown className={`h-4 w-4 transition-transform ${openMenu === 'more' ? 'rotate-180' : ''}`} />
              </button>
              {openMenu === 'more' && (
                <div className="absolute left-0 top-full mt-2 w-52 overflow-hidden rounded-lg bg-surface-900 py-1.5 shadow-2xl ring-1 ring-surface-700">
                  {moreLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.to}
                        to={link.to}
                        aria-current={isActive(link.to) ? 'page' : undefined}
                        className={`${menuItemClass} ${isActive(link.to) ? '!text-surface-50' : ''}`}
                      >
                        <Icon className="h-4 w-4 text-logo" />
                        {t(link.labelKey)}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="ml-auto flex flex-shrink-0 items-center gap-1 sm:gap-2">
            <button type="button" onClick={() => setSearchOpen(true)} aria-label={t('nav.search')} className={iconButtonClass}>
              <Search className="h-5 w-5 text-logo" />
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              lang={isBangla ? 'en' : 'bn'}
              className="hidden sm:flex h-10 items-center rounded-lg px-2.5 text-sm font-medium text-surface-200 hover:bg-surface-50/10 hover:text-surface-50 transition-colors"
            >
              {languageLabel}
            </button>

            <Link
              to="/plans"
              className="hidden sm:inline-flex h-10 items-center whitespace-nowrap rounded-lg px-4 text-sm font-semibold text-surface-50 ring-1 ring-inset ring-surface-50/30 hover:bg-surface-50/10 transition-colors"
            >
              {plansLabel}
            </Link>

            {user ? (
              <div className="relative ml-1">
                <button
                  type="button"
                  aria-expanded={openMenu === 'account'}
                  aria-label={isBangla ? 'আমার অ্যাকাউন্ট' : 'My account'}
                  onClick={() => setOpenMenu(openMenu === 'account' ? null : 'account')}
                  className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-brand-500"
                >
                  {profile?.avatar_url
                    ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
                    : <User className="h-4 w-4 text-white" />}
                </button>
                {openMenu === 'account' && (
                  <div className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-lg bg-surface-900 pb-1.5 shadow-2xl ring-1 ring-surface-700">
                    <div className="mb-1.5 border-b border-surface-700 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-surface-50">
                        {profile?.full_name || (isBangla ? 'ব্যবহারকারী' : 'Viewer')}
                      </p>
                      <p className="truncate text-xs text-surface-400">{user?.email}</p>
                    </div>
                    <Link to="/profile" className={menuItemClass}>{t('nav.profile')}</Link>
                    <Link to="/watchlist" className={menuItemClass}>{t('nav.watchlist')}</Link>
                    <Link to="/plans" className={menuItemClass}>
                      <CreditCard className="h-4 w-4 text-logo" />
                      {isBangla ? 'সাবস্ক্রিপশন' : 'Subscription'}
                    </Link>
                    <button type="button" onClick={signOut} className={`${menuItemClass} !text-brand-400`}>
                      {t('nav.signOut')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="inline-flex h-10 items-center whitespace-nowrap rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 transition-colors"
              >
                {t('nav.signIn')}
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Phone and tablet: all sections */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-0 top-0 bottom-[var(--tabbar-h)] z-40 overflow-y-auto bg-surface-950 px-4 pb-6 pt-nav sm:px-6 lg:hidden animate-fade-in">
          <div className="grid grid-cols-2 gap-2 pt-4 sm:grid-cols-3">
            {NAV_ITEMS.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={isActive(link.to) ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-lg px-4 py-3.5 text-base font-medium ${
                    isActive(link.to) ? 'bg-surface-50 text-surface-950' : 'bg-surface-900 text-surface-100'
                  }`}
                >
                  <Icon className={`h-5 w-5 flex-shrink-0 ${isActive(link.to) ? '' : 'text-logo'}`} />
                  {t(link.labelKey)}
                </Link>
              );
            })}
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Link to="/plans" className="btn-primary">{plansLabel}</Link>
            <button type="button" onClick={toggleLanguage} lang={isBangla ? 'en' : 'bn'} className="btn-secondary">
              <Languages className="h-4 w-4 text-logo" />
              {languageLabel}
            </button>
          </div>
        </div>
      )}

      {/* Phone and tablet: bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex h-[var(--tabbar-h)] border-t border-surface-800 bg-surface-950 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV_ITEMS.filter((link) => TAB_BAR_LINKS.includes(link.to)).map((link) => {
          const Icon = link.icon;
          const active = !mobileMenuOpen && isActive(link.to);
          return (
            <Link key={link.to} to={link.to} aria-current={active ? 'page' : undefined} className={tabClass(active)}>
              {active ? <JasmineMark className="h-5 w-5" /> : <Icon className="h-5 w-5 text-logo" />}
              {t(link.labelKey)}
            </Link>
          );
        })}
        <button type="button" onClick={() => setSearchOpen(true)} className={tabClass(false)}>
          <Search className="h-5 w-5 text-logo" />
          {t('nav.search')}
        </button>
        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className={tabClass(mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="h-5 w-5 text-logo" /> : <Menu className="h-5 w-5 text-logo" />}
          {isBangla ? 'মেনু' : 'Menu'}
        </button>
      </div>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
