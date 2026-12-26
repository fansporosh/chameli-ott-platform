import { Link } from 'react-router-dom';
import { Radio, Facebook, Instagram, Youtube, Twitter, Mail, Phone, MessageCircle } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

function getSettings() {
  try {
    const s = localStorage.getItem('chameli_site_settings');
    return s ? JSON.parse(s) : {};
  } catch { return {}; }
}

export default function Footer() {
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const cfg = getSettings();

  const socials = [
    { url: cfg.facebookUrl, Icon: Facebook },
    { url: cfg.instagramUrl, Icon: Instagram },
    { url: cfg.youtubeUrl, Icon: Youtube },
    { url: cfg.twitterUrl, Icon: Twitter },
  ].filter((s) => s.url);

  const playStoreUrl = cfg.playStoreUrl || '#';
  const appStoreUrl = cfg.appStoreUrl || '#';
  const supportEmail = cfg.supportEmail || 'support@chameli.tv';
  const supportPhone = cfg.supportPhone || '01608209669';

  return (
    <footer className="bg-surface-900/50 border-t border-surface-800">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <img src="/Screenshot_2026-06-06_at_9.00.08_PM-removebg-preview.png" alt="Chameli"
                className="h-8 w-auto object-contain"
                style={{ filter: 'brightness(0) saturate(100%) invert(48%) sepia(83%) saturate(1600%) hue-rotate(346deg) brightness(104%)' }} />
            </Link>
            <p className="text-surface-400 text-sm mb-4">
              {isBangla ? 'বাংলা এন্টারটেইনমেন্টের আল্টিমেট গন্তব্য।' : 'The ultimate streaming destination for Bangla entertainment.'}
            </p>
            <div className="flex items-center gap-2">
              {socials.length > 0 ? socials.map(({ url, Icon }, i) => (
                <a key={i} href={url} target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-surface-800 hover:bg-surface-700 transition-colors">
                  <Icon className="w-4 h-4 text-surface-400 hover:text-white transition-colors" />
                </a>
              )) : (
                <>
                  {[Facebook, Instagram, Youtube, Twitter].map((Icon, i) => (
                    <a key={i} href="#" className="p-2 rounded-lg bg-surface-800 hover:bg-surface-700 transition-colors">
                      <Icon className="w-4 h-4 text-surface-400" />
                    </a>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">{isBangla ? 'দ্রুত লিংক' : 'Quick Links'}</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/movies', bn: 'মুভি', en: 'Movies' },
                { to: '/series', bn: 'সিরিজ', en: 'Series' },
                { to: '/natok', bn: 'নাটক', en: 'Natok' },
                { to: '/telefilm', bn: 'টেলিফিল্ম', en: 'Telefilm' },
                { to: '/live-tv', bn: 'লাইভ টিভি', en: 'Live TV', icon: true },
                { to: '/plans', bn: 'সাবস্ক্রিপশন', en: 'Subscription' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-surface-400 hover:text-white transition-colors text-sm flex items-center gap-1">
                    {l.icon && <Radio className="w-3.5 h-3.5" />}
                    {isBangla ? l.bn : l.en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Content */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">{isBangla ? 'কন্টেন্ট' : 'Content'}</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/reels', bn: 'রিলস', en: 'Reels' },
                { to: '/short-films', bn: 'শর্ট ফিল্ম', en: 'Short Films' },
                { to: '/music', bn: 'গান', en: 'Music' },
                { to: '/sports', bn: 'স্পোর্টস', en: 'Sports' },
                { to: '/coming-soon', bn: 'শীঘ্রই আসছে', en: 'Coming Soon' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-surface-400 hover:text-white transition-colors text-sm">
                    {isBangla ? l.bn : l.en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">{isBangla ? 'সাপোর্ট' : 'Support'}</h4>
            <ul className="space-y-2.5">
              <li>
                <a href={`tel:${supportPhone}`} className="flex items-center gap-1.5 text-surface-400 hover:text-white transition-colors text-sm">
                  <Phone className="w-3.5 h-3.5 flex-shrink-0" />{supportPhone}
                </a>
              </li>
              <li>
                <a href={`mailto:${supportEmail}`} className="flex items-center gap-1.5 text-surface-400 hover:text-white transition-colors text-sm">
                  <Mail className="w-3.5 h-3.5 flex-shrink-0" />{supportEmail}
                </a>
              </li>
              <li>
                <Link to="/contact" className="flex items-center gap-1.5 text-surface-400 hover:text-white transition-colors text-sm">
                  <MessageCircle className="w-3.5 h-3.5" />{isBangla ? 'যোগাযোগ' : 'Contact Us'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">{isBangla ? 'আইনি' : 'Legal'}</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/terms', bn: 'শর্তাবলী', en: 'Terms of Service' },
                { to: '/privacy', bn: 'গোপনীয়তা নীতি', en: 'Privacy Policy' },
                { to: '/cookies', bn: 'কুকি সেটিংস', en: 'Cookie Settings' },
                { to: '/content-guide', bn: 'কন্টেন্ট গাইড', en: 'Content Guidelines' },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-surface-400 hover:text-white transition-colors text-sm">
                    {isBangla ? l.bn : l.en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* App Download */}
        <div className="mt-12 pt-8 border-t border-surface-800">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <h4 className="text-white font-semibold mb-1">{isBangla ? 'অ্যাপ ডাউনলোড করুন' : 'Download Our App'}</h4>
              <p className="text-surface-500 text-sm">{isBangla ? 'যেকোনো জায়গায়, যেকোনো সময় দেখুন' : 'Watch anywhere, anytime'}</p>
            </div>
            <div className="flex items-center gap-3">
              <a href={appStoreUrl} target={appStoreUrl !== '#' ? '_blank' : undefined} rel="noreferrer"
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-surface-800 hover:bg-surface-700 border border-surface-700 transition-colors">
                <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zm-3.02-17.03c-.15 2.23-1.66 4.07-3.74 4.25.29-2.58 2.34-4.5 3.74-4.25z"/>
                </svg>
                <div>
                  <p className="text-[10px] text-surface-500">{isBangla ? 'ডাউনলোড করুন' : 'Download on'}</p>
                  <p className="text-sm font-semibold text-white">App Store</p>
                </div>
              </a>
              <a href={playStoreUrl} target={playStoreUrl !== '#' ? '_blank' : undefined} rel="noreferrer"
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-surface-800 hover:bg-surface-700 border border-surface-700 transition-colors">
                <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3.18 23.76a2.4 2.4 0 01-1.18-2.12V2.36A2.4 2.4 0 013.18.24L13.9 12 3.18 23.76zm14.24-7.88L4.96 23.04l9.96-5.76 2.5-1.4zm2.34-5.04a2.38 2.38 0 010 2.32l-2.66 1.54-3.36-3.08 3.36-3.08 2.66 1.3zM4.96.96L17.42 8.12 14.92 9.52 4.96.96z"/>
                </svg>
                <div>
                  <p className="text-[10px] text-surface-500">{isBangla ? 'পাওয়া যাচ্ছে' : 'Get it on'}</p>
                  <p className="text-sm font-semibold text-white">Google Play</p>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-8 pt-6 border-t border-surface-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-sm text-surface-500">
            &copy; {new Date().getFullYear()} Chameli. {isBangla ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All rights reserved.'}
          </p>
          <div className="flex items-center gap-4 text-xs text-surface-600">
            <Link to="/terms" className="hover:text-surface-400 transition-colors">{isBangla ? 'শর্তাবলী' : 'Terms'}</Link>
            <Link to="/privacy" className="hover:text-surface-400 transition-colors">{isBangla ? 'গোপনীয়তা' : 'Privacy'}</Link>
            <Link to="/cookies" className="hover:text-surface-400 transition-colors">{isBangla ? 'কুকি' : 'Cookies'}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
