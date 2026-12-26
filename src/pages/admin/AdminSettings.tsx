import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Save, Globe, Mail, Phone, Shield, Bell, Database, CheckCircle, Smartphone, Share2, UserCog } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, webLink, type SiteSettings } from '../../lib/siteSettings';
import AdminManagers from './AdminManagers';
import { ErrorNote } from './AdminModal';

const LEGACY_KEY = 'chameli_site_settings';
const LEGACY_FIELDS: Record<string, keyof SiteSettings> = {
  siteName: 'site_name', tagline: 'tagline', supportEmail: 'support_email', supportPhone: 'support_phone',
  facebookUrl: 'facebook_url', youtubeUrl: 'youtube_url', instagramUrl: 'instagram_url', twitterUrl: 'twitter_url',
  tiktokUrl: 'tiktok_url', playStoreUrl: 'play_store_url', appStoreUrl: 'app_store_url',
};

/** Text that this page used to keep in the admin's own browser only. */
function legacySettings(): Partial<SiteSettings> {
  try {
    const old = JSON.parse(localStorage.getItem(LEGACY_KEY) ?? '{}');
    return Object.fromEntries(Object.entries(LEGACY_FIELDS)
      .filter(([from, to]) => typeof old[from] === 'string' && old[from] && old[from] !== DEFAULT_SETTINGS[to])
      .map(([from, to]) => [to, old[from]]));
  } catch { return {}; }
}

const URL_FIELDS = ['facebook_url', 'youtube_url', 'instagram_url', 'twitter_url', 'tiktok_url', 'play_store_url', 'app_store_url'] as const;

/** Trims the text and completes addresses typed without https://. */
function cleaned(settings: SiteSettings): SiteSettings {
  const next = Object.fromEntries(Object.entries(settings)
    .map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])) as unknown as SiteSettings;
  for (const key of URL_FIELDS) if (next[key] && !/^[a-z][a-z\d+.-]*:/i.test(next[key])) next[key] = `https://${next[key]}`;
  return next;
}

/** The same rules as in migration 016, in words. */
function problem(settings: SiteSettings): string | null {
  if (!settings.site_name || settings.site_name.length > 60) return 'সাইটের নাম ১ থেকে ৬০ অক্ষরের মধ্যে দিন।';
  if (settings.tagline.length > 120 || settings.tagline_en.length > 120) return 'ট্যাগলাইন ১২০ অক্ষরের মধ্যে রাখুন।';
  if (settings.support_email && !/^[^\s@?&]+@[^\s@?&]+$/.test(settings.support_email)) return 'সাপোর্ট ইমেইল ঠিক নয়।';
  if (!/^[0-9+() -]{0,30}$/.test(settings.support_phone)) return 'ফোন নম্বর ইংরেজি সংখ্যায় লিখুন।';
  if (URL_FIELDS.some((key) => settings[key] && !webLink(settings[key]))) return 'লিংক https:// দিয়ে শুরু হতে হবে, মাঝে ফাঁকা থাকা যাবে না।';
  if (!Number.isInteger(settings.max_devices) || settings.max_devices < 0 || settings.max_devices > 10) return 'ডিভাইস সংখ্যা ০ থেকে ১০-এর মধ্যে দিন।';
  return null;
}

function errorText(error: unknown): string {
  const { code, message } = error as { code?: string; message?: string };
  // PostgREST's code for a table that is not in the database
  if (code === 'PGRST205') return 'ডাটাবেজে মাইগ্রেশন ০১৬ চালানো হয়নি, তাই সেটিংস সেভ করা যাচ্ছে না।';
  if (code === '42501') return 'এই কাজের অনুমতি নেই। অ্যাডমিন হিসেবে আবার লগইন করুন।';
  return `কাজটি করা যায়নি: ${message ?? 'আবার চেষ্টা করুন।'}`;
}

const TABS = [
  { key: 'general', label: 'সাধারণ', icon: Globe },
  { key: 'admins', label: 'অ্যাডমিন', icon: UserCog },
  { key: 'contact', label: 'যোগাযোগ', icon: Mail },
  { key: 'social', label: 'সোশ্যাল', icon: Share2 },
  { key: 'apps', label: 'অ্যাপ', icon: Smartphone },
  { key: 'notifications', label: 'নোটিফিকেশন', icon: Bell },
  { key: 'security', label: 'নিরাপত্তা', icon: Shield },
  { key: 'system', label: 'সিস্টেম', icon: Database },
];

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={value} onClick={() => onChange(!value)}
      className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${value ? 'bg-brand-500' : 'bg-surface-700'}`}>
      <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${value ? 'left-[calc(100%-1.375rem)]' : 'left-0.5'}`} />
    </button>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-surface-400">{hint}</span>}
    </label>
  );
}

export default function AdminSettings() {
  const { refresh } = useSiteSettings();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  /** What the database holds, to send only what changed. Null until it is loaded. */
  const [stored, setStored] = useState<SiteSettings | null>(null);
  const [recovered, setRecovered] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { email } = useAdmin();
  const [params, setParams] = useSearchParams();
  const activeTab = TABS.find((tab) => tab.key === params.get('tab'))?.key ?? 'general';
  const setActiveTab = (tab: string) => setParams({ tab }, { replace: true });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    loadSettings().then((row) => {
      if (!active) return;
      const legacy = row ? {} : legacySettings();
      setStored(row ?? DEFAULT_SETTINGS);
      setSettings({ ...(row ?? DEFAULT_SETTINGS), ...legacy });
      setRecovered(Object.keys(legacy).length > 0);
    }).catch((reason) => { if (active) setError(errorText(reason)); });
    return () => { active = false; };
  }, []);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setSettings((s) => ({ ...s, [key]: value }));
    setSaved(false);
  };

  const handleSave = async () => {
    if (!stored) return;
    const next = cleaned(settings);
    const wrong = problem(next);
    setError(wrong);
    if (wrong) return;
    setSaving(true);
    try {
      const keys = (Object.keys(next) as (keyof SiteSettings)[]).filter((key) => next[key] !== stored[key]);
      const row = await saveSettings(Object.fromEntries(keys.map((key) => [key, next[key]])));
      localStorage.removeItem(LEGACY_KEY);
      setStored(row);
      setSettings(row);
      setRecovered(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      await refresh();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">সাইট সেটিংস</h2>
          <p className="text-surface-400 text-sm">সেভ করলে সব দর্শকের সাইটে চালু হয়</p>
        </div>
        {activeTab !== 'admins' && <button onClick={handleSave} disabled={saving || !stored}
          className={`disabled:opacity-50 flex items-center gap-2 px-5 py-2.5 font-semibold text-sm rounded-xl transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-brand-500 hover:bg-brand-600 text-white'}`}>
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'সেভ হয়েছে!' : saving ? 'সেভ হচ্ছে…' : 'সেভ করুন'}
        </button>}
      </div>

      <ErrorNote>{activeTab !== 'admins' && error}</ErrorNote>
      {recovered && activeTab !== 'admins' && (
        <p className="rounded-xl border border-brand-500/20 bg-brand-500/10 p-3 text-sm text-surface-200">
          আগে শুধু এই ব্রাউজারে সেভ করা তথ্য এখানে বসানো হয়েছে। দেখে নিয়ে সেভ করলে সব দর্শক দেখতে পাবেন।
        </p>
      )}

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Tabs */}
        <div className="lg:w-48 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0 flex-shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${activeTab === tab.key ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20' : 'text-surface-400 hover:text-white hover:bg-surface-800'}`}>
                <Icon className="w-4 h-4 flex-shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 bg-surface-900 rounded-2xl border border-surface-800 p-6 space-y-4">
          {activeTab === 'admins' && <AdminManagers />}

          {activeTab === 'general' && (
            <>
              <h3 className="font-semibold text-white mb-2">সাধারণ তথ্য</h3>
              <Field label="সাইটের নাম">
                <input className={inputClass} value={settings.site_name} onChange={(e) => set('site_name', e.target.value)} placeholder="Chameli" />
              </Field>
              <Field label="ট্যাগলাইন">
                <input className={inputClass} value={settings.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="ফিল্ম, ফান, ফুর্তি" />
              </Field>
              <Field label="ট্যাগলাইন (ইংরেজি)" hint="নাম ও ট্যাগলাইন ফুটারে দেখা যায়, আর বদলালে ব্রাউজারের ট্যাবেও। লোগোর ছবি এতে বদলায় না।">
                <input className={inputClass} value={settings.tagline_en} onChange={(e) => set('tagline_en', e.target.value)} placeholder="Film, Fun, Foorti" />
              </Field>
            </>
          )}

          {activeTab === 'contact' && (
            <>
              <h3 className="font-semibold text-white mb-2">যোগাযোগের তথ্য</h3>
              <Field label="সাপোর্ট ইমেইল">
                <input type="email" className={inputClass} value={settings.support_email} onChange={(e) => set('support_email', e.target.value)} />
              </Field>
              <Field label="ফোন নম্বর">
                <input className={inputClass} value={settings.support_phone} onChange={(e) => set('support_phone', e.target.value)} />
              </Field>
              <div className="p-4 bg-surface-800 rounded-xl mt-2">
                <p className="text-sm text-surface-300 mb-2 font-medium">বর্তমান যোগাযোগ:</p>
                <p className="text-sm text-white flex items-center gap-2"><Mail className="w-4 h-4 text-brand-400" />{settings.support_email}</p>
                <p className="text-sm text-white flex items-center gap-2 mt-1"><Phone className="w-4 h-4 text-brand-400" />{settings.support_phone}</p>
              </div>
            </>
          )}

          {activeTab === 'social' && (
            <>
              <h3 className="font-semibold text-white mb-2">সোশ্যাল মিডিয়া লিংক</h3>
              <p className="text-surface-400 text-sm">যেগুলোর লিংক দেবেন, শুধু সেগুলোর আইকন ফুটারে দেখা যাবে।</p>
              {([
                { key: 'facebook_url', label: 'Facebook URL', placeholder: 'https://facebook.com/chamelibd' },
                { key: 'youtube_url', label: 'YouTube URL', placeholder: 'https://youtube.com/@chamelibd' },
                { key: 'instagram_url', label: 'Instagram URL', placeholder: 'https://instagram.com/chamelibd' },
                { key: 'twitter_url', label: 'Twitter / X URL', placeholder: 'https://x.com/chamelibd' },
                { key: 'tiktok_url', label: 'TikTok URL', placeholder: 'https://tiktok.com/@chamelibd' },
              ] as const).map((f) => (
                <Field key={f.key} label={f.label}>
                  <input className={inputClass} value={settings[f.key]} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} />
                </Field>
              ))}
            </>
          )}

          {activeTab === 'apps' && (
            <>
              <h3 className="font-semibold text-white mb-2">অ্যাপ স্টোর লিংক</h3>
              <p className="text-surface-400 text-sm mb-4">ফুটারে অ্যাপ ডাউনলোড বাটনের জন্য লিংক দিন। লিংক না থাকলে বাটনে “শীঘ্রই আসছে” লেখা থাকবে।</p>
              <Field label="Google Play Store URL">
                <input className={inputClass} value={settings.play_store_url} onChange={(e) => set('play_store_url', e.target.value)}
                  placeholder="https://play.google.com/store/apps/details?id=..." />
              </Field>
              <Field label="Apple App Store URL">
                <input className={inputClass} value={settings.app_store_url} onChange={(e) => set('app_store_url', e.target.value)}
                  placeholder="https://apps.apple.com/app/..." />
              </Field>
            </>
          )}

          {activeTab === 'notifications' && (
            <>
              <h3 className="font-semibold text-white mb-2">নোটিফিকেশন</h3>
              <p className="p-4 bg-surface-800 rounded-xl text-sm text-surface-300">
                ইমেইল পাঠানোর কোনো সার্ভিস এখনো সাইটের সঙ্গে যুক্ত নেই, তাই নতুন নিবন্ধন বা সাবস্ক্রিপশনের ইমেইল যায় না।
                নতুন ব্যবহারকারীদের <Link to="/admin/users" className="text-brand-400 underline underline-offset-4">ব্যবহারকারী</Link> পেজে দেখা যাবে।
              </p>
            </>
          )}

          {activeTab === 'security' && (
            <>
              <h3 className="font-semibold text-white mb-2">নিরাপত্তা</h3>
              <Field label="এক অ্যাকাউন্টে একসঙ্গে কয়টি ডিভাইসে দেখা যাবে" hint="০ দিলে কোনো সীমা নেই। সীমা পার হলে নতুন ডিভাইসে ভিডিও থেমে যাবে।">
                <input type="number" min={0} max={10} className={inputClass} value={settings.max_devices} onChange={(e) => set('max_devices', +e.target.value)} />
              </Field>
              <div className="flex items-start justify-between gap-4 p-4 bg-surface-800 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-white">নতুন অ্যাকাউন্ট খোলা</p>
                  <p className="text-xs text-surface-400 mt-0.5">বন্ধ করলে দর্শকরা সাইট থেকে নতুন অ্যাকাউন্ট খুলতে পারবেন না। যাদের অ্যাকাউন্ট আছে তারা সাইন ইন করতে পারবেন।</p>
                </div>
                <Toggle label="নতুন অ্যাকাউন্ট খোলা" value={settings.allow_signup} onChange={(v) => set('allow_signup', v)} />
              </div>
            </>
          )}

          {activeTab === 'system' && (
            <>
              <h3 className="font-semibold text-white mb-2">সিস্টেম</h3>
              <div className="flex items-start justify-between gap-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-white">মেইনটেনেন্স মোড</p>
                  <p className="text-xs text-surface-400 mt-0.5">চালু করলে দর্শকরা শুধু “সাইটের কাজ চলছে” লেখা পেজ দেখবেন। অ্যাডমিনরা লগইন করা অবস্থায় পুরো সাইট দেখতে পারবেন।</p>
                </div>
                <Toggle label="মেইনটেনেন্স মোড" value={settings.maintenance_mode} onChange={(v) => set('maintenance_mode', v)} />
              </div>
              <div className="p-4 bg-surface-800 rounded-xl">
                <p className="text-sm font-semibold text-white mb-2">অ্যাডমিন তথ্য</p>
                <div className="text-xs text-surface-400 space-y-1">
                  <p>ইমেইল: {email}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
