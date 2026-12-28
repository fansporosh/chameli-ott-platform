import { Mail, Phone } from 'lucide-react';
import Logo from '../components/Logo';
import { useSiteSettings } from '../hooks/useSiteSettings';

/** Shown instead of the site while maintenance mode is on. Admins sign in at /admin and see the site. */
export default function MaintenancePage() {
  const { settings } = useSiteSettings();
  const contact = 'inline-flex items-center gap-2 font-medium text-surface-50 underline underline-offset-4 hover:text-brand-400';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-surface-950 px-6 py-12 text-center">
      <Logo />
      <div className="max-w-lg space-y-3">
        <h1 className="text-3xl font-bold text-surface-50">সাইটের কাজ চলছে</h1>
        <p className="text-lg text-surface-300">আমরা কিছুক্ষণের মধ্যেই ফিরে আসছি। একটু পরে আবার দেখুন।</p>
      </div>
      <div lang="en" className="max-w-lg space-y-2">
        <h2 className="text-xl font-semibold text-surface-50">We are working on the site</h2>
        <p className="text-surface-300">We will be back shortly. Please check again in a little while.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-3">
        {settings.support_phone && (
          <a href={`tel:${settings.support_phone}`} className={contact}><Phone className="h-4 w-4 text-logo" />{settings.support_phone}</a>
        )}
        {settings.support_email && (
          <a href={`mailto:${settings.support_email}`} className={contact}><Mail className="h-4 w-4 text-logo" />{settings.support_email}</a>
        )}
      </div>
    </main>
  );
}
