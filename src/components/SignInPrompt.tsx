import { useState } from 'react';
import { User } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import AuthModal from './AuthModal';
import EmptyState from './EmptyState';

/** Shown in place of a page that needs an account. */
export default function SignInPrompt({ title, text }: { title: string; text: string }) {
  const [authOpen, setAuthOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="flex min-h-[80svh] items-center justify-center pt-nav">
      <EmptyState icon={User} title={title} text={text}>
        <button type="button" onClick={() => setAuthOpen(true)} className="btn-primary">{t('nav.signIn')}</button>
      </EmptyState>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
