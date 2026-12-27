import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface SummaryCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'stable';
  /** Controls badge color independently of arrow direction (e.g., violations going down is positive). */
  trendTone?: 'positive' | 'negative' | 'neutral';
  trendValue?: string;
  icon?: LucideIcon;
  color?: 'blue' | 'green' | 'red' | 'purple' | 'yellow' | 'gray';
}

const colorMap = {
  blue: 'bg-blue-50 text-blue-600 border border-blue-200/70',
  green: 'bg-emerald-50 text-emerald-600 border border-emerald-200/70',
  red: 'bg-rose-50 text-rose-600 border border-rose-200/70',
  purple: 'bg-indigo-50 text-indigo-600 border border-indigo-200/70',
  yellow: 'bg-amber-50 text-amber-600 border border-amber-200/70',
  gray: 'bg-slate-100 text-slate-600 border border-slate-200/80',
};

const accentBarMap = {
  blue: 'from-blue-500 to-indigo-500',
  green: 'from-emerald-500 to-teal-500',
  red: 'from-rose-500 to-orange-500',
  purple: 'from-indigo-500 to-violet-500',
  yellow: 'from-amber-500 to-orange-500',
  gray: 'from-slate-400 to-slate-500',
};

export const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  trendTone,
  trendValue,
  icon: Icon,
  color = 'blue',
}) => {
  const resolvedTone =
    trendTone ?? (trend === 'up' ? 'positive' : trend === 'down' ? 'negative' : 'neutral');

  const trendBadgeStyles =
    resolvedTone === 'positive'
      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/90'
      : resolvedTone === 'negative'
      ? 'bg-rose-50 text-rose-700 border border-rose-200/90'
      : 'bg-slate-100 text-slate-700 border border-slate-200/90';

  return (
    <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between h-full relative overflow-hidden group">
      {/* Subtle top accent strip */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${accentBarMap[color]} opacity-80`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 truncate">
            {title}
          </p>
          <div className="text-3xl font-extrabold text-slate-900 tracking-tight tabular-nums leading-none">
            {value}
          </div>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl flex-shrink-0 transition-transform duration-200 group-hover:scale-105 ${colorMap[color]}`}>
            <Icon size={20} />
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
          {trend && (
            <span
              className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0 ${trendBadgeStyles}`}
            >
              {trend === 'up' && <TrendingUp size={12} />}
              {trend === 'down' && <TrendingDown size={12} />}
              {trend === 'stable' && <Minus size={12} />}
              <span>{trendValue}</span>
            </span>
          )}
          {subtitle && (
            <span className="text-slate-500 font-medium leading-snug">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  );
};
