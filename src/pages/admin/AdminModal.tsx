import { useEffect, type ReactNode } from 'react';
import { AlertCircle, X } from 'lucide-react';

export const INPUT = 'w-full [&:is(input,select)]:h-11 rounded-lg border border-surface-700 bg-surface-950/60 px-3.5 py-2 text-base text-surface-50 placeholder:text-surface-500 [color-scheme:dark] focus:border-surface-300 focus:outline-none sm:text-sm';
export const LABEL = 'mb-1.5 block text-sm font-medium text-surface-200';
export const PANEL = 'rounded-lg bg-surface-900';
export const BTN = 'inline-flex flex-shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
export const BTN_MAIN = `${BTN} bg-brand-500 text-white hover:bg-brand-600`;
export const BTN_PLAIN = `${BTN} bg-surface-50/10 text-surface-50 hover:bg-surface-50/20`;
export const BTN_DANGER = BTN_MAIN;

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-brand-500/15 p-3 text-sm text-brand-200">
      <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

interface AdminModalProps {
  title: string;
  /** Second line of the header, such as the title being edited */
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

/** A dialog on larger screens, a sheet from the bottom edge on phones. */
export default function AdminModal({ title, subtitle, onClose, children, footer, wide }: AdminModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 !m-0 flex items-end justify-center bg-black/70 sm:items-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-surface-900 shadow-2xl ring-1 ring-surface-700 sm:rounded-lg ${wide ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}>
        <div className="flex items-center justify-between gap-4 border-b border-surface-800 py-3 pl-5 pr-3 sm:pl-6">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-surface-50">{title}</h3>
            {subtitle && <p className="truncate text-sm text-surface-400">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="বন্ধ করুন"
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-surface-300 hover:bg-surface-800 hover:text-surface-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex justify-end gap-3 border-t border-surface-800 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 [&>*]:flex-1 sm:[&>*]:flex-none">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
