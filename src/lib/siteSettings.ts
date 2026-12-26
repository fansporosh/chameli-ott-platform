import { supabase } from './supabase';

/** Set in Admin > Settings. Public: every visitor's browser reads this row. */
export interface SiteSettings {
  site_name: string;
  tagline: string;
  tagline_en: string;
  support_email: string;
  support_phone: string;
  facebook_url: string;
  youtube_url: string;
  instagram_url: string;
  twitter_url: string;
  tiktok_url: string;
  play_store_url: string;
  app_store_url: string;
  maintenance_mode: boolean;
  allow_signup: boolean;
  /** Devices one account can play on at the same time. 0 = no limit. */
  max_devices: number;
}

/** Same as the column defaults in migration 016. */
export const DEFAULT_SETTINGS: SiteSettings = {
  site_name: 'Chameli',
  tagline: 'ফিল্ম, ফান, ফুর্তি',
  tagline_en: 'Film, Fun, Foorti',
  support_email: 'support@chameli.tv',
  support_phone: '01608209669',
  facebook_url: '',
  youtube_url: '',
  instagram_url: '',
  twitter_url: '',
  tiktok_url: '',
  play_store_url: '',
  app_store_url: '',
  maintenance_mode: false,
  allow_signup: true,
  max_devices: 0,
};

const COLUMNS = Object.keys(DEFAULT_SETTINGS).join(',');

/** Resolves with null when nothing has been saved yet. */
export async function loadSettings(): Promise<SiteSettings | null> {
  const { data, error } = await supabase.from('site_settings').select(COLUMNS).maybeSingle();
  if (error) throw error;
  return data as SiteSettings | null;
}

/** Writes only the given fields, so two admins do not undo each other's changes. */
export async function saveSettings(changes: Partial<SiteSettings>): Promise<SiteSettings> {
  const { data, error } = await supabase.from('site_settings').upsert({ id: true, ...changes }).select(COLUMNS).single();
  if (error) throw error;
  return data as unknown as SiteSettings;
}

/** A web address that is safe to use as a link, or null. */
export const webLink = (url: string) => (/^https?:\/\/\S+$/i.test(url) ? url : null);
