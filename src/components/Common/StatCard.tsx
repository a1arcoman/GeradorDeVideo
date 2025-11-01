interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  tone?: 'success' | 'danger' | 'warning' | 'info';
}

const toneClasses: Record<NonNullable<StatCardProps['tone']>, string> = {
  success: 'bg-success/10 text-success border-success/20',
  danger: 'bg-danger/10 text-danger border-danger/20',
  warning: 'bg-warning/10 text-warning border-warning/20',
  info: 'bg-primary/10 text-primary border-primary/20',
};

export const StatCard = ({ label, value, helper, tone = 'info' }: StatCardProps) => {
  return (
    <div className={`rounded-xl border px-4 py-3 transition-colors ${toneClasses[tone]}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-80">{label}</p>
      <p className="text-2xl font-semibold mt-1">{value}</p>
      {helper && <p className="text-xs mt-1 opacity-80">{helper}</p>}
    </div>
  );
};
