import type { ReactNode } from 'react';

interface BadgeProps {
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  children: ReactNode;
}

const toneStyles: Record<Required<BadgeProps>['tone'], string> = {
  success: 'bg-success/10 text-success border-success/20',
  warning: 'bg-warning/10 text-warning border-warning/20',
  danger: 'bg-danger/10 text-danger border-danger/20',
  info: 'bg-primary/10 text-primary border-primary/20',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const Badge = ({ tone = 'neutral', children }: BadgeProps) => {
  return <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${toneStyles[tone]}`}>{children}</span>;
};
