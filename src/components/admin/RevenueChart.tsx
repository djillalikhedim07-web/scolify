import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Language, RevenuePoint } from '../../types';
import { formatDZD, TRANSLATIONS } from '../../i18n';

interface RevenueChartProps {
  series: RevenuePoint[];
  currentMonthCollected: number;
  currentMonthPending: number;
  lang: Language;
}

export const RevenueChart: React.FC<RevenueChartProps> = ({
  series,
  currentMonthCollected,
  currentMonthPending,
  lang,
}) => {
  const t = TRANSLATIONS[lang].admin.revenueChart;
  const [range, setRange] = useState<'6m' | '12m'>('6m');

  const chartData = useMemo(() => {
    const synced = series.map((pt, idx) =>
      idx === series.length - 1
        ? { ...pt, collected: currentMonthCollected, pending: currentMonthPending }
        : pt
    );
    const sliced = range === '6m' ? synced.slice(-6) : synced;
    return sliced.map((pt) => ({
      ...pt,
      label: lang === 'ar' ? pt.labelAr : pt.labelFr,
    }));
  }, [series, currentMonthCollected, currentMonthPending, range, lang]);

  return (
    <section className="rounded-2xl card-surface p-5 sm:p-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">{t.title}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-[#E2E8F0] self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setRange('6m')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
              range === '6m'
                ? 'bg-[#1E3A8A] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.last6}
          </button>
          <button
            type="button"
            onClick={() => setRange('12m')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
              range === '12m'
                ? 'bg-[#1E3A8A] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.fullYear}
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 text-xs font-semibold text-slate-600 mb-4">
        <div className="flex items-center gap-2">
          <span className="w-3 h-2 rounded-full bg-[#0D9488]" aria-hidden="true" />
          <span>{t.collected}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
          <span>{t.pending}</span>
        </div>
      </div>

      <div className="h-[260px] sm:h-[290px] w-full flex-1" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="scolifyCollected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="scolifyPending" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.24} />
                <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748B', fontSize: 12, fontWeight: 500 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={56}
              tick={{ fill: '#64748B', fontSize: 11 }}
              tickFormatter={(value: number) =>
                value >= 1000000
                  ? `${(value / 1000000).toFixed(1)}M`
                  : `${Math.round(value / 1000)}k`
              }
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const row = payload[0].payload as RevenuePoint & { label: string };
                return (
                  <div
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    className="rounded-xl bg-[#1E3A8A] px-3.5 py-2.5 text-white shadow-xl border border-white/15 text-xs min-w-[185px]"
                  >
                    <p className="font-bold text-white mb-2 border-b border-white/15 pb-1.5">
                      {row.label} 2026
                    </p>
                    <div className="space-y-1.5 tabular-nums">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-blue-100">{t.collected}</span>
                        <span className="font-extrabold text-teal-300">
                          {formatDZD(row.collected, lang)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-blue-100">{t.pending}</span>
                        <span className="font-extrabold text-amber-300">
                          {formatDZD(row.pending, lang)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4 pt-1 border-t border-white/10 text-blue-200">
                        <span>{t.studentsUnit}</span>
                        <span className="font-semibold">{row.studentsCount}</span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="collected"
              stroke="#0D9488"
              strokeWidth={2.5}
              fill="url(#scolifyCollected)"
              activeDot={{ r: 5, fill: '#0D9488', stroke: '#fff', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="pending"
              stroke="#F59E0B"
              strokeWidth={2}
              fill="url(#scolifyPending)"
              activeDot={{ r: 4, fill: '#F59E0B', stroke: '#fff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
