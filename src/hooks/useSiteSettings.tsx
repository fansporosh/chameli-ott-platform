import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, loadSettings, type SiteSettings } from '../lib/siteSettings';

interface SiteSettingsContextType {
  settings: SiteSettings;
  /** Loads again; admins call this after saving. */
  refresh: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextType>({
  settings: DEFAULT_SETTINGS,
  refresh: async () => {},
});

const REFRESH_AFTER_MS = 60_000;

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const loadedAt = useRef(0);

  const refresh = useCallback(async () => {
    loadedAt.current = Date.now();
    try {
      setSettings((await loadSettings()) ?? DEFAULT_SETTINGS);
    } catch (error) {
      // The site must keep working without its settings
      console.warn('Site settings could not be loaded:', error);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Someone coming back to an open tab should see maintenance mode end or start
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - loadedAt.current > REFRESH_AFTER_MS) refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const { site_name, tagline } = settings;
  useEffect(() => {
    // index.html has a longer title that suits the original name
    if (site_name === DEFAULT_SETTINGS.site_name && tagline === DEFAULT_SETTINGS.tagline) return;
    const original = document.title;
    document.title = tagline ? `${site_name} - ${tagline}` : site_name;
    return () => { document.title = original; };
  }, [site_name, tagline]);

  return <SiteSettingsContext.Provider value={{ settings, refresh }}>{children}</SiteSettingsContext.Provider>;
}

export const useSiteSettings = () => useContext(SiteSettingsContext);
