import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Save, Globe, Mail, Phone, Shield, Bell, Database, CheckCircle, Smartphone, Share2, UserCog } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';
import AdminManagers from './AdminManagers';

interface SiteSettings {
  siteName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  // Social links
  facebookUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  twitterUrl: string;
  tiktokUrl: string;
  // App links
  playStoreUrl: string;
  appStoreUrl: string;
  // System
  maintenanceMode: boolean;
  allowFreeSignup: boolean;
  emailNotifications: boolean;
  maxDevices: number;
  trialDays: number;
}

const DEFAULT: SiteSettings = {
  siteName: 'Chameli',
  tagline: 'ফিল্ম, ফান, ফুর্তি',
  supportEmail: 'support@chameli.tv',
  supportPhone: '01608209669',
  facebookUrl: '',
  youtubeUrl: '',
  instagramUrl: '',
  twitterUrl: '',
  tiktokUrl: '',
  playStoreUrl: '',
  appStoreUrl: '',
  maintenanceMode: false,
  allowFreeSignup: true,
  emailNotifications: true,
  maxDevices: 3,
  trialDays: 7,
};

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

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!value)}
      className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${value ? 'bg-brand-500' : 'bg-surface-700'}`}>
      <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${value ? 'left-[calc(100%-1.375rem)]' : 'left-0.5'}`} />
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">{label}</label>
      {children}
    </div>
  );
}

export default function AdminSettings() {
  const [settings, setSettings] = useState<SiteSettings>(() => {
    try {
      const saved = localStorage.getItem('chameli_site_settings');
      return saved ? { ...DEFAULT, ...JSON.parse(saved) } : DEFAULT;
    } catch { return DEFAULT; }
  });
  const { email } = useAdmin();
  const [params, setParams] = useSearchParams();
  const activeTab = TABS.find((tab) => tab.key === params.get('tab'))?.key ?? 'general';
  const setActiveTab = (tab: string) => setParams({ tab }, { replace: true });
  const [saved, setSaved] = useState(false);

  const set = (key: keyof SiteSettings, val: any) => setSettings((s) => ({ ...s, [key]: val }));

  const handleSave = () => {
    localStorage.setItem('chameli_site_settings', JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">সাইট সেটিংস</h2>
          <p className="text-surface-400 text-sm">Chameli OTT প্ল্যাটফর্ম কনফিগারেশন</p>
        </div>
        {activeTab !== 'admins' && <button onClick={handleSave}
          className={`flex items-center gap-2 px-5 py-2.5 font-semibold text-sm rounded-xl transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-brand-500 hover:bg-brand-600 text-white'}`}>
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'সেভ হয়েছে!' : 'সেভ করুন'}
        </button>}
      </div>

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
                <input className={inputClass} value={settings.siteName} onChange={(e) => set('siteName', e.target.value)} placeholder="Chameli" />
              </Field>
              <Field label="ট্যাগলাইন">
                <input className={inputClass} value={settings.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="ফিল্ম, ফান, ফুর্তি" />
              </Field>
            </>
          )}

          {activeTab === 'contact' && (
            <>
              <h3 className="font-semibold text-white mb-2">যোগাযোগের তথ্য</h3>
              <Field label="সাপোর্ট ইমেইল">
                <input type="email" className={inputClass} value={settings.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />
              </Field>
              <Field label="ফোন নম্বর">
                <input className={inputClass} value={settings.supportPhone} onChange={(e) => set('supportPhone', e.target.value)} />
              </Field>
              <div className="p-4 bg-surface-800 rounded-xl mt-2">
                <p className="text-sm text-surface-300 mb-2 font-medium">বর্তমান যোগাযোগ:</p>
                <p className="text-sm text-white flex items-center gap-2"><Mail className="w-4 h-4 text-brand-400" />{settings.supportEmail}</p>
                <p className="text-sm text-white flex items-center gap-2 mt-1"><Phone className="w-4 h-4 text-brand-400" />{settings.supportPhone}</p>
              </div>
            </>
          )}

          {activeTab === 'social' && (
            <>
              <h3 className="font-semibold text-white mb-2">সোশ্যাল মিডিয়া লিংক</h3>
              {[
                { key: 'facebookUrl', label: 'Facebook URL', placeholder: 'https://facebook.com/chamelibd' },
                { key: 'youtubeUrl', label: 'YouTube URL', placeholder: 'https://youtube.com/@chamelibd' },
                { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://instagram.com/chamelibd' },
                { key: 'twitterUrl', label: 'Twitter / X URL', placeholder: 'https://x.com/chamelibd' },
                { key: 'tiktokUrl', label: 'TikTok URL', placeholder: 'https://tiktok.com/@chamelibd' },
              ].map((f) => (
                <Field key={f.key} label={f.label}>
                  <input className={inputClass} value={(settings as any)[f.key]} onChange={(e) => set(f.key as any, e.target.value)} placeholder={f.placeholder} />
                </Field>
              ))}
            </>
          )}

          {activeTab === 'apps' && (
            <>
              <h3 className="font-semibold text-white mb-2">অ্যাপ স্টোর লিংক</h3>
              <p className="text-surface-400 text-sm mb-4">ফুটারে অ্যাপ ডাউনলোড বাটনের জন্য লিংক দিন।</p>
              <Field label="Google Play Store URL">
                <input className={inputClass} value={settings.playStoreUrl} onChange={(e) => set('playStoreUrl', e.target.value)}
                  placeholder="https://play.google.com/store/apps/details?id=..." />
              </Field>
              <Field label="Apple App Store URL">
                <input className={inputClass} value={settings.appStoreUrl} onChange={(e) => set('appStoreUrl', e.target.value)}
                  placeholder="https://apps.apple.com/app/..." />
              </Field>
              {(settings.playStoreUrl || settings.appStoreUrl) && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                  <p className="text-sm text-emerald-400 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    লিংক সেট করা আছে — ফুটারে সক্রিয় থাকবে।
                  </p>
                </div>
              )}
            </>
          )}

          {activeTab === 'notifications' && (
            <>
              <h3 className="font-semibold text-white mb-2">নোটিফিকেশন</h3>
              <div className="flex items-start justify-between p-4 bg-surface-800 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-white">ইমেইল নোটিফিকেশন</p>
                  <p className="text-xs text-surface-400 mt-0.5">নতুন সাবস্ক্রিপশন ও নিবন্ধনের ইমেইল পান</p>
                </div>
                <Toggle value={settings.emailNotifications} onChange={(v) => set('emailNotifications', v)} />
              </div>
            </>
          )}

          {activeTab === 'security' && (
            <>
              <h3 className="font-semibold text-white mb-2">নিরাপত্তা</h3>
              <Field label="প্রতি অ্যাকাউন্টে সর্বোচ্চ ডিভাইস">
                <input type="number" min={1} max={10} className={inputClass} value={settings.maxDevices} onChange={(e) => set('maxDevices', +e.target.value)} />
              </Field>
              <Field label="ফ্রি ট্রায়াল (দিন)">
                <input type="number" min={0} max={30} className={inputClass} value={settings.trialDays} onChange={(e) => set('trialDays', +e.target.value)} />
              </Field>
              <div className="flex items-start justify-between p-4 bg-surface-800 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-white">ফ্রি সাইনআপ</p>
                  <p className="text-xs text-surface-400 mt-0.5">যেকেউ বিনামূল্যে নিবন্ধন করতে পারবে</p>
                </div>
                <Toggle value={settings.allowFreeSignup} onChange={(v) => set('allowFreeSignup', v)} />
              </div>
            </>
          )}

          {activeTab === 'system' && (
            <>
              <h3 className="font-semibold text-white mb-2">সিস্টেম</h3>
              <div className="flex items-start justify-between p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-white">মেইনটেনেন্স মোড</p>
                  <p className="text-xs text-surface-400 mt-0.5">চালু করলে সাইট ব্যবহারকারীদের জন্য বন্ধ থাকবে</p>
                </div>
                <Toggle value={settings.maintenanceMode} onChange={(v) => set('maintenanceMode', v)} />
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
