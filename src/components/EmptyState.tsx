import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  text?: string;
  children?: ReactNode;
}

export default function EmptyState({ icon: Icon, title, text, children }: EmptyStateProps) {
  return (
    <div className="px-4 py-20 text-center">
      <Icon className="mx-auto mb-4 h-12 w-12 text-surface-500" />
      <h2 className="text-xl font-semibold text-surface-50">{title}</h2>
      {text && <p className="mt-1 text-surface-300">{text}</p>}
      {children && <div className="mt-6 flex justify-center">{children}</div>}
    </div>
  );
}
