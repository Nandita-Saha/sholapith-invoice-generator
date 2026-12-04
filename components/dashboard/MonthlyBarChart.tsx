'use client';

import { useState } from 'react';
import { formatINR } from '@/lib/utils';

export interface MonthlyChartPoint {
  month: number;
  label: string;
  fullLabel: string;
  value: number;
  count: number;
}

interface MonthlyBarChartProps {
  title: string;
  subtitle: string;
  data: MonthlyChartPoint[];
  selectedMonth: number;
  year: number;
  barColor: string;
  highlightColor: string;
  countLabel: string;
  loading?: boolean;
  onSelectMonth?: (month: number) => void;
}

function formatCompactINR(amount: number): string {
  if (amount === 0) return '₹0';
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}K`;
  return `₹${amount.toFixed(0)}`;
}

export default function MonthlyBarChart({
  title,
  subtitle,
  data,
  selectedMonth,
  year,
  barColor,
  highlightColor,
  countLabel,
  loading = false,
  onSelectMonth,
}: MonthlyBarChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const maxValue = Math.max(...data.map((d) => d.value), 0);
  const yMax = maxValue > 0 ? maxValue * 1.15 : 10000;
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => yMax * ratio);

  const hoveredPoint = data.find((d) => d.month === hoveredMonth) || null;
  const yearTotal = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div
      className="bg-white rounded-2xl p-5 shadow-sm border flex flex-col"
      style={{ borderColor: '#E8E0D0' }}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="font-semibold text-base" style={{ color: '#17396B' }}>
            {title}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wider text-gray-400 font-medium">
            {year} Total
          </p>
          <p className="text-sm font-bold" style={{ color: '#252525' }}>
            {formatINR(yearTotal)}
          </p>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ background: highlightColor }} />
          Selected Month
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ background: barColor }} />
          Other Months
        </span>
      </div>

      {loading ? (
        <div className="h-56 flex items-center justify-center">
          <div
            className="w-7 h-7 border-3 rounded-full animate-spin"
            style={{ borderColor: '#17396B', borderTopColor: 'transparent' }}
          />
        </div>
      ) : (
        <div className="relative flex-1">
          {/* Hover Tooltip */}
          {hoveredPoint && (
            <div
              className="mb-2 px-3 py-1.5 rounded-lg text-xs text-white flex items-center justify-between shadow-sm transition-all"
              style={{ background: '#252525' }}
            >
              <span className="font-medium">
                {hoveredPoint.fullLabel} {year}
              </span>
              <span className="font-semibold" style={{ color: '#F8F4EB' }}>
                {formatINR(hoveredPoint.value)} &bull; {hoveredPoint.count} {countLabel}
              </span>
            </div>
          )}
          {!hoveredPoint && (
            <div className="mb-2 px-3 py-1.5 rounded-lg text-xs text-gray-500 bg-[#F8F4EB]/70 flex items-center justify-between">
              <span>Hover a month bar to inspect exact amount</span>
              <span className="font-medium" style={{ color: '#17396B' }}>
                Click to select month
              </span>
            </div>
          )}

          {/* Chart Body */}
          <div className="flex gap-2 h-52 pt-2">
            {/* Y-Axis */}
            <div className="flex flex-col justify-between text-[10px] text-gray-400 pr-1 py-1 text-right min-w-[44px] select-none">
              {ticks.map((t, i) => (
                <span key={i}>{formatCompactINR(t)}</span>
              ))}
            </div>

            {/* Bars Area */}
            <div className="flex-1 relative flex items-end justify-between gap-1.5 border-l border-b border-gray-200 px-1.5 pt-2 pb-1">
              {/* Horizontal Grid Lines */}
              {[0, 25, 50, 75].map((pct) => (
                <div
                  key={pct}
                  className="absolute left-0 right-0 border-t border-dashed border-gray-100 pointer-events-none"
                  style={{ bottom: `${pct}%` }}
                />
              ))}

              {data.map((point) => {
                const isSelected = point.month === selectedMonth;
                const isHovered = point.month === hoveredMonth;
                const heightPct = maxValue > 0 ? Math.max((point.value / yMax) * 100, point.value > 0 ? 4 : 0) : 0;

                return (
                  <button
                    key={point.month}
                    type="button"
                    onMouseEnter={() => setHoveredMonth(point.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    onFocus={() => setHoveredMonth(point.month)}
                    onBlur={() => setHoveredMonth(null)}
                    onClick={() => onSelectMonth?.(point.month)}
                    className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none relative z-10"
                    title={`${point.fullLabel} ${year}: ${formatINR(point.value)} (${point.count} ${countLabel})`}
                  >
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className="w-full max-w-[26px] rounded-t-md transition-all duration-200"
                        style={{
                          height: `${heightPct}%`,
                          minHeight: point.value > 0 ? '4px' : '2px',
                          background:
                            point.value === 0
                              ? isSelected
                                ? 'rgba(198, 161, 91, 0.35)'
                                : '#E5E7EB'
                              : isSelected
                              ? highlightColor
                              : barColor,
                          opacity: isHovered ? 0.9 : 1,
                          transform: isHovered ? 'translateY(-2px)' : 'none',
                          boxShadow: isSelected ? '0 0 0 2px rgba(198, 161, 91, 0.3)' : 'none',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* X-Axis Labels */}
          <div className="flex gap-2 mt-1.5">
            <div className="min-w-[44px]" />
            <div className="flex-1 flex justify-between gap-1.5 px-1.5">
              {data.map((point) => {
                const isSelected = point.month === selectedMonth;
                return (
                  <span
                    key={point.month}
                    className={`flex-1 text-center text-[10px] sm:text-[11px] select-none ${
                      isSelected ? 'font-bold' : 'text-gray-500 font-medium'
                    }`}
                    style={isSelected ? { color: '#17396B' } : undefined}
                  >
                    {point.label}
                  </span>
                );
              })}
            </div>
          </div>

          {maxValue === 0 && (
            <p className="text-center text-xs text-gray-400 mt-2">
              No recorded data for {year}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
