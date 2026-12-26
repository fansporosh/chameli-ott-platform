import { useEffect, type ReactNode } from 'react';
import { AlertCircle, X } from 'lucide-react';

export const INPUT = 'w-full px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm';
export const LABEL = 'block text-xs font-semibold text-surface-400 mb-1.5';
export const BTN = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50';
export const BTN_MAIN = `${BTN} bg-brand-500 hover:bg-brand-600 text-white`;
export const BTN_PLAIN = `${BTN} bg-surface-800 hover:bg-surface-700 text-white`;
export const BTN_DANGER = `${BTN} bg-red-500 hover:bg-red-600 text-white`;

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
      <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

interface AdminModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

export default function AdminModal({ title, onClose, children, footer, wide }: AdminModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`bg-surface-900 rounded-2xl border border-surface-700 w-full max-h-[90vh] flex flex-col shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-surface-800">
          <h3 className="font-semibold text-white truncate">{title}</h3>
          <button type="button" onClick={onClose} aria-label="বন্ধ করুন" className="text-surface-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-3 px-6 py-4 border-t border-surface-800">{footer}</div>}
      </div>
    </div>
  );
}
