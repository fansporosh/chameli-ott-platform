import {
  Clapperboard, Clock, Film, Home, Music, Play, Radio, Scissors, Trophy, Tv, Video,
  type LucideIcon,
} from 'lucide-react';
import type { t } from './i18n';

export interface NavItem {
  to: string;
  labelKey: Parameters<typeof t>[0];
  icon: LucideIcon;
}

/** Every main section, in menu order. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home },
  { to: '/live-tv', labelKey: 'nav.liveTV', icon: Radio },
  { to: '/movies', labelKey: 'nav.movies', icon: Film },
  { to: '/reels', labelKey: 'nav.reels', icon: Play },
  { to: '/natok', labelKey: 'nav.natok', icon: Clapperboard },
  { to: '/telefilm', labelKey: 'nav.telefilm', icon: Video },
  { to: '/series', labelKey: 'nav.series', icon: Tv },
  { to: '/short-films', labelKey: 'nav.shortFilms', icon: Scissors },
  { to: '/music', labelKey: 'nav.music', icon: Music },
  { to: '/sports', labelKey: 'nav.sports', icon: Trophy },
  { to: '/coming-soon', labelKey: 'nav.comingSoon', icon: Clock },
];

/** The nine browsing categories shown on the home page. */
export const CATEGORY_ITEMS = NAV_ITEMS.filter(({ to }) => to !== '/' && to !== '/coming-soon');
