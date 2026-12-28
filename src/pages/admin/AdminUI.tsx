import type { InputHTMLAttributes, ReactNode } from 'react';
import { CheckCircle, ChevronLeft, ChevronRight, Search, type LucideIcon } from 'lucide-react';
import { bnNumber } from '../../lib/adminUsers';
import { CATEGORY_ICONS } from '../../lib/categoryIcons';
import AdminModal, { BTN, BTN_DANGER, BTN_MAIN, BTN_PLAIN, INPUT, LABEL } from './AdminModal';

/** Title of an admin page, with its main button on the right. */
export function PageHead({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold leading-tight text-surface-50 [font-stretch:88%]">{title}</h1>
        {text && <p className="mt-1 max-w-2xl text-surface-300">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export function SearchBox({ label, className = '', ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-logo" />
      <input type="search" aria-label={label} placeholder={label} {...input} className={`${INPUT} !pl-9`} />
    </div>
  );
}

export function Field({ label, hint, className = '', children }: { label: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className={LABEL}>{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-surface-400">{hint}</span>}
    </label>
  );
}

export function IconButton({ label, icon: Icon, danger, ...button }: { label: string; icon: LucideIcon; danger?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} {...button}
      className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-surface-700 disabled:opacity-30 ${danger ? 'text-brand-400' : 'text-logo'}`}>
      <Icon className="h-4 w-4" />
    </button>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={value} onClick={() => onChange(!value)}
      className={`relative h-6 w-11 flex-shrink-0 rounded-full transition-colors ${value ? 'bg-brand-500' : 'bg-surface-600'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${value ? 'left-[calc(100%-1.375rem)]' : 'left-0.5'}`} />
    </button>
  );
}

/** Turns green for a moment after saving. */
export function SaveButton({ saving, saved, disabled, onClick }: { saving: boolean; saved: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={saved ? `${BTN} bg-emerald-700 text-white` : BTN_MAIN}>
      {saved && <CheckCircle className="h-4 w-4" />}
      {saving ? 'সেভ হচ্ছে...' : saved ? 'সেভ হয়েছে' : 'সেভ করুন'}
    </button>
  );
}

interface SideTabsProps<K extends string> {
  tabs: { key: K; label: string; icon: LucideIcon }[];
  active: K;
  onChange: (key: K) => void;
}

/** A column beside the content on computers, a row that swipes sideways on smaller screens. */
export function SideTabs<K extends string>({ tabs, active, onChange }: SideTabsProps<K>) {
  return (
    <div className="-mx-4 flex gap-1 overflow-x-auto px-4 py-1 hide-scrollbar sm:-mx-6 sm:px-6 lg:mx-0 lg:w-52 lg:flex-shrink-0 lg:flex-col lg:overflow-visible lg:p-0">
      {tabs.map(({ key, label, icon: Icon }) => (
        <button key={key} type="button" aria-pressed={active === key} onClick={() => onChange(key)}
          className={`flex flex-shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${active === key ? 'bg-surface-800 text-surface-50' : 'text-surface-300 hover:bg-surface-900 hover:text-surface-50'}`}>
          <Icon className="h-4 w-4 flex-shrink-0 text-logo" />
          {label}
        </button>
      ))}
    </div>
  );
}

interface StatProps {
  label: string;
  icon: LucideIcon;
  /** Undefined while it is loading */
  value?: number;
  onClick: () => void;
  pressed?: boolean;
}

export const STAT_GRID = 'grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-surface-800 lg:grid-cols-4';

/** One figure of a STAT_GRID. */
export function Stat({ label, icon: Icon, value, onClick, pressed }: StatProps) {
  return (
    <button type="button" onClick={onClick} aria-pressed={pressed}
      className={`px-4 py-4 text-left transition-colors focus-visible:-outline-offset-2 sm:px-5 ${pressed ? 'bg-surface-800' : 'bg-surface-900 hover:bg-surface-800'}`}>
      <span className="flex items-center gap-2 text-sm text-surface-300"><Icon className="h-4 w-4 flex-shrink-0 text-logo" />{label}</span>
      {value === undefined
        ? <span className="mt-2 block h-8 w-16 skeleton" />
        : <span className="mt-1 block text-3xl font-bold leading-tight text-surface-50">{bnNumber(value)}</span>}
    </button>
  );
}

/** Previous and next buttons under a list. Pages count from 1. */
export function Pager({ page, pages, total, onChange }: { page: number; pages: number; total: string; onChange: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-surface-800 py-2 pl-4 pr-2 sm:pl-5">
      <span className="text-sm text-surface-400">পৃষ্ঠা {bnNumber(page)} / {bnNumber(pages)}, {total}</span>
      <div className="flex">
        <IconButton label="আগের পৃষ্ঠা" icon={ChevronLeft} disabled={page <= 1} onClick={() => onChange(page - 1)} />
        <IconButton label="পরের পৃষ্ঠা" icon={ChevronRight} disabled={page >= pages} onClick={() => onChange(page + 1)} />
      </div>
    </div>
  );
}

interface ConfirmProps {
  title: string;
  text: string;
  action: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, text, action, onConfirm, onCancel }: ConfirmProps) {
  return (
    <AdminModal title={title} onClose={onCancel} footer={<>
      <button type="button" onClick={onCancel} className={BTN_PLAIN}>বাতিল</button>
      <button type="button" onClick={onConfirm} className={BTN_DANGER}>{action}</button>
    </>}>
      <p className="text-surface-200">{text}</p>
    </AdminModal>
  );
}

export function IconPicker({ value, onChange }: { value?: string | null; onChange: (icon: string) => void }) {
  return (
    <fieldset>
      <legend className={LABEL}>আইকন</legend>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
        {Object.entries(CATEGORY_ICONS).map(([key, Icon]) => (
          <button key={key} type="button" aria-label={key} aria-pressed={value === key} onClick={() => onChange(key)}
            className={`h-10 rounded-lg flex items-center justify-center border ${value === key ? 'border-surface-50 bg-surface-800 text-logo' : 'border-transparent bg-surface-800 text-surface-300 hover:text-surface-50'}`}>
            <Icon className="w-4 h-4" />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
