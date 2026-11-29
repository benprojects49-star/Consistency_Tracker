import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { CompletionLogs, Habit, SkippedLogs } from '../types/habit';
import { addMonths, formatReadableDate, getMonthLabel } from '../utils/dateUtils';
import {
  calculateHabitStreaks,
  calculateHeatmapGrid,
  calculateMonthOverview,
  calculateWeekdayBreakdown,
  calculateYearOverview,
} from '../utils/streakEngine';
import { NeonHabitIcon } from './NeonIcons';

interface StreakAnalyticsViewProps {
  habits: Habit[];
  logs: CompletionLogs;
  skipped: SkippedLogs;
  year: number;
  monthIndex: number;
  streakSkipBridge: boolean;
  weekStartsOn: 'mon' | 'sun';
  onChangeMonth: (year: number, monthIndex: number) => void;
}

type YearGraphType = 'bar' | 'curve';
type MonthGraphType = 'curve' | 'bar' | 'step';

export const StreakAnalyticsView: React.FC<StreakAnalyticsViewProps> = ({
  habits,
  logs,
  skipped,
  year,
  monthIndex,
  streakSkipBridge,
  weekStartsOn,
  onChangeMonth,
}) => {
  const [yearChartType, setYearChartType] = useState<YearGraphType>('bar');
  const [monthChartType, setMonthChartType] = useState<MonthGraphType>('curve');
  const [openTypeMenu, setOpenTypeMenu] = useState<'year' | 'month' | null>(null);
  const [hoveredYearMonthIdx, setHoveredYearMonthIdx] = useState<number | null>(null);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [hoveredHeatIdx, setHoveredHeatIdx] = useState<number | null>(null);

  const yearMenuRef = useRef<HTMLDivElement | null>(null);
  const monthMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openTypeMenu) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        openTypeMenu === 'year' &&
        yearMenuRef.current &&
        !yearMenuRef.current.contains(target)
      ) {
        setOpenTypeMenu(null);
      }
      if (
        openTypeMenu === 'month' &&
        monthMenuRef.current &&
        !monthMenuRef.current.contains(target)
      ) {
        setOpenTypeMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenTypeMenu(null);
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openTypeMenu]);

  const yearSeries = useMemo(
    () => calculateYearOverview(habits, logs, year, skipped, streakSkipBridge),
    [habits, logs, year, skipped, streakSkipBridge]
  );

  const overview = useMemo(
    () => calculateMonthOverview(habits, logs, year, monthIndex, skipped, streakSkipBridge),
    [habits, logs, year, monthIndex, skipped, streakSkipBridge]
  );

  const weekdayStats = useMemo(
    () => calculateWeekdayBreakdown(habits, logs, year, monthIndex, skipped, weekStartsOn),
    [habits, logs, year, monthIndex, skipped, weekStartsOn]
  );

  const heatmapDays = useMemo(
    () => calculateHeatmapGrid(habits, logs, 16, skipped),
    [habits, logs, skipped]
  );

  const habitLeaderboard = useMemo(() => {
    return habits
      .map((habit) => ({
        habit,
        stats: calculateHabitStreaks(habit, logs, year, monthIndex, skipped, streakSkipBridge),
      }))
      .sort(
        (a, b) =>
          b.stats.currentStreak - a.stats.currentStreak ||
          b.stats.monthRate - a.stats.monthRate
      );
  }, [habits, logs, year, monthIndex, skipped, streakSkipBridge]);

  const monthLabel = getMonthLabel(year, monthIndex);

  // Compact header gives extra vertical room to graph height while fitting on PC without scrolling
  const chartW = 620;
  const chartH = 208;
  const padL = 32;
  const padR = 12;
  const padT = 8;
  const padB = 18;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const activeYearMonths = useMemo(
    () => yearSeries.filter((m) => !m.isFutureMonth),
    [yearSeries]
  );

  const yearCoords = useMemo(() => {
    const slotW = innerW / 12;
    return yearSeries.map((m, idx) => {
      const x = padL + slotW * idx + slotW / 2;
      const y = padT + innerH - (m.rate / 100) * innerH;
      return { ...m, x, y, slotW };
    });
  }, [yearSeries, innerW, innerH]);

  const yearLinePath = useMemo(() => {
    const pts = yearCoords.filter((m) => !m.isFutureMonth);
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const mx = (p0.x + p1.x) / 2;
      d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  }, [yearCoords]);

  const yearAreaPath = useMemo(() => {
    const pts = yearCoords.filter((m) => !m.isFutureMonth);
    if (pts.length === 0) return '';
    const last = pts[pts.length - 1];
    const first = pts[0];
    const baseY = padT + innerH;
    return `${yearLinePath} L ${last.x} ${baseY} L ${first.x} ${baseY} Z`;
  }, [yearLinePath, yearCoords, innerH]);

  const inspectedYearMonth =
    hoveredYearMonthIdx !== null
      ? yearSeries[hoveredYearMonthIdx]
      : yearSeries[monthIndex] ?? activeYearMonths[activeYearMonths.length - 1] ?? null;

  const activeSeries = useMemo(
    () => overview.dailySeries.filter((d) => !d.isFuture),
    [overview.dailySeries]
  );

  const totalDays = overview.dailySeries.length;
  const monthPointCoords = useMemo(() => {
    const slotW = totalDays > 0 ? innerW / totalDays : innerW;
    return activeSeries.map((pt) => {
      const x =
        totalDays > 1
          ? padL + ((pt.dayNum - 1) / (totalDays - 1)) * innerW
          : padL + innerW / 2;
      const barX = padL + (pt.dayNum - 1) * slotW + slotW * 0.16;
      const barW = Math.max(4, slotW * 0.68);
      const y = padT + innerH - (pt.rate / 100) * innerH;
      return { ...pt, x, barX, barW, y };
    });
  }, [activeSeries, totalDays, innerW, innerH]);

  const monthCurvePath = useMemo(() => {
    if (monthPointCoords.length === 0) return '';
    if (monthPointCoords.length === 1)
      return `M ${monthPointCoords[0].x} ${monthPointCoords[0].y}`;
    let d = `M ${monthPointCoords[0].x} ${monthPointCoords[0].y}`;
    for (let i = 0; i < monthPointCoords.length - 1; i++) {
      const p0 = monthPointCoords[i];
      const p1 = monthPointCoords[i + 1];
      const mx = (p0.x + p1.x) / 2;
      d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  }, [monthPointCoords]);

  const monthCurveAreaPath = useMemo(() => {
    if (monthPointCoords.length === 0) return '';
    const last = monthPointCoords[monthPointCoords.length - 1];
    const first = monthPointCoords[0];
    const baseY = padT + innerH;
    return `${monthCurvePath} L ${last.x} ${baseY} L ${first.x} ${baseY} Z`;
  }, [monthCurvePath, monthPointCoords, innerH]);

  const monthStepPath = useMemo(() => {
    if (monthPointCoords.length === 0) return '';
    if (monthPointCoords.length === 1)
      return `M ${monthPointCoords[0].x} ${monthPointCoords[0].y}`;
    let d = `M ${monthPointCoords[0].x} ${monthPointCoords[0].y}`;
    for (let i = 0; i < monthPointCoords.length - 1; i++) {
      const p0 = monthPointCoords[i];
      const p1 = monthPointCoords[i + 1];
      const midX = (p0.x + p1.x) / 2;
      d += ` L ${midX} ${p0.y} L ${midX} ${p1.y} L ${p1.x} ${p1.y}`;
    }
    return d;
  }, [monthPointCoords]);

  const monthStepAreaPath = useMemo(() => {
    if (monthPointCoords.length === 0) return '';
    const last = monthPointCoords[monthPointCoords.length - 1];
    const first = monthPointCoords[0];
    const baseY = padT + innerH;
    return `${monthStepPath} L ${last.x} ${baseY} L ${first.x} ${baseY} Z`;
  }, [monthStepPath, monthPointCoords, innerH]);

  const hoveredPoint =
    hoveredDayIdx !== null && monthPointCoords[hoveredDayIdx]
      ? monthPointCoords[hoveredDayIdx]
      : monthPointCoords[monthPointCoords.length - 1] ?? null;

  const hoveredHeat = hoveredHeatIdx !== null ? heatmapDays[hoveredHeatIdx] : null;

  const heatColumns = useMemo(() => {
    const cols: Array<typeof heatmapDays> = [];
    for (let c = 0; c < heatmapDays.length; c += 7) {
      cols.push(heatmapDays.slice(c, c + 7));
    }
    return cols;
  }, [heatmapDays]);

  return (
    <section aria-label="Streak & Consistency Analytics" className="space-y-3">
      {/* Centered Month Switcher Header */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] px-3 py-2.5 sm:px-4 sm:py-3">
        <div className="hidden sm:block text-xs font-medium text-slate-500 dark:text-slate-400">
          {overview.overallRate}% monthly consistency · {overview.perfectDays} perfect days
        </div>

        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const prev = addMonths(year, monthIndex, -1);
              onChangeMonth(prev.year, prev.monthIndex);
            }}
            aria-label="Previous month"
            className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg sm:rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-sky-400/60 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="min-w-[136px] sm:min-w-[152px] text-center font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => {
              const next = addMonths(year, monthIndex, 1);
              onChangeMonth(next.year, next.monthIndex);
            }}
            aria-label="Next month"
            className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg sm:rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-sky-400/60 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden sm:flex justify-end font-mono text-xs text-sky-600 dark:text-sky-400 tabular-nums">
          Top streak: {overview.topCurrentStreak}d
        </div>
      </div>

      {/* Row 1 on Large PC: Year Overview & Month Graph Analysis side-by-side (zero scroll needed) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Card 1: Whole Year Consistency Graph */}
        <div className="lg:col-span-6 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3 sm:p-3.5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                Year Overview · {year}
              </h3>

              {/* Compact Type Dropdown in front of heading */}
              <div ref={yearMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setOpenTypeMenu((prev) => (prev === 'year' ? null : 'year'))
                  }
                  aria-haspopup="menu"
                  aria-expanded={openTypeMenu === 'year'}
                  aria-label="Change year graph type"
                  className="h-6 inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-sky-500/30 bg-slate-50 dark:bg-slate-900/80 px-2 text-[10px] font-semibold text-sky-600 dark:text-sky-300 hover:border-sky-400 transition-colors cursor-pointer"
                >
                  <span className="capitalize">{yearChartType}</span>
                  <ChevronDown className="w-3 h-3" />
                </button>

                {openTypeMenu === 'year' && (
                  <div
                    role="menu"
                    className="absolute left-0 top-7 z-30 min-w-[92px] rounded-lg border border-slate-200 dark:border-sky-500/30 bg-white dark:bg-[#091020] p-1 shadow-xl"
                  >
                    {(
                      [
                        { id: 'bar', label: 'Bar' },
                        { id: 'curve', label: 'Curve' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setYearChartType(opt.id);
                          setOpenTypeMenu(null);
                        }}
                        className={`w-full text-left px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                          yearChartType === opt.id
                            ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {inspectedYearMonth && (
              <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap shrink-0">
                {inspectedYearMonth.label}:{' '}
                <span className="font-bold text-sky-600 dark:text-sky-400">
                  {inspectedYearMonth.isFutureMonth
                    ? '—'
                    : `${inspectedYearMonth.rate}%`}
                </span>
                {!inspectedYearMonth.isFutureMonth &&
                  ` (${inspectedYearMonth.completedSteps}/${inspectedYearMonth.possibleSteps})`}
              </span>
            )}
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label={`Whole year consistency chart for ${year}`}
          >
            <defs>
              <linearGradient id="ctYearAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0, 25, 50, 75, 100].map((val) => {
              const y = padT + innerH - (val / 100) * innerH;
              return (
                <g key={val}>
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={y}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 5}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 font-mono text-[9px]"
                  >
                    {val}%
                  </text>
                </g>
              );
            })}

            {yearChartType === 'bar' ? (
              yearCoords.map((m, idx) => {
                const barW = Math.min(26, m.slotW * 0.56);
                const barX = m.x - barW / 2;
                const barH = m.isFutureMonth ? 0 : Math.max(m.rate > 0 ? 4 : 0, (m.rate / 100) * innerH);
                const barY = padT + innerH - barH;
                const isSelected = m.monthIndex === monthIndex;
                return (
                  <g
                    key={m.label}
                    onMouseEnter={() => setHoveredYearMonthIdx(idx)}
                    onClick={() => {
                      setHoveredYearMonthIdx(idx);
                      onChangeMonth(year, m.monthIndex);
                    }}
                    className="cursor-pointer"
                  >
                    <rect
                      x={barX}
                      y={padT}
                      width={barW}
                      height={innerH}
                      rx="4"
                      className="fill-slate-100/80 dark:fill-slate-900/60"
                    />
                    {!m.isFutureMonth && barH > 0 && (
                      <rect
                        x={barX}
                        y={barY}
                        width={barW}
                        height={barH}
                        rx="4"
                        className={
                          isSelected
                            ? 'fill-sky-500 dark:fill-sky-300'
                            : 'fill-sky-500/75 dark:fill-sky-400/75 hover:fill-sky-400'
                        }
                      />
                    )}
                    <text
                      x={m.x}
                      y={chartH - 5}
                      textAnchor="middle"
                      className={`font-mono text-[9px] ${
                        isSelected
                          ? 'fill-sky-600 dark:fill-sky-300 font-bold'
                          : 'fill-slate-400 dark:fill-slate-500'
                      }`}
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })
            ) : (
              <>
                {yearAreaPath && <path d={yearAreaPath} fill="url(#ctYearAreaGrad)" />}
                {yearLinePath && (
                  <path
                    d={yearLinePath}
                    fill="none"
                    className="stroke-sky-600 dark:stroke-sky-400"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                )}
                {yearCoords.map((m, idx) => {
                  const isSelected = m.monthIndex === monthIndex;
                  return (
                    <g
                      key={m.label}
                      onMouseEnter={() => setHoveredYearMonthIdx(idx)}
                      onClick={() => {
                        setHoveredYearMonthIdx(idx);
                        onChangeMonth(year, m.monthIndex);
                      }}
                      className="cursor-pointer"
                    >
                      {!m.isFutureMonth && (
                        <circle
                          cx={m.x}
                          cy={m.y}
                          r={isSelected ? 4.5 : 3}
                          className={
                            isSelected
                              ? 'fill-sky-500 dark:fill-sky-300 stroke-white dark:stroke-[#0D1526]'
                              : 'fill-sky-600/85 dark:fill-sky-400/85'
                          }
                          strokeWidth={isSelected ? 2 : 0}
                        />
                      )}
                      <text
                        x={m.x}
                        y={chartH - 5}
                        textAnchor="middle"
                        className={`font-mono text-[9px] ${
                          isSelected
                            ? 'fill-sky-600 dark:fill-sky-300 font-bold'
                            : 'fill-slate-400 dark:fill-slate-500'
                        }`}
                      >
                        {m.label}
                      </text>
                      <circle cx={m.x} cy={m.y} r="13" fill="transparent" />
                    </g>
                  );
                })}
              </>
            )}
          </svg>
        </div>

        {/* Card 2: Month Graph Analysis (3 Graph Options hidden under compact dropdown beside heading) */}
        <div className="lg:col-span-6 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3 sm:p-3.5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                Month Graph · {monthLabel}
              </h3>

              {/* Compact Type Dropdown in front of heading */}
              <div ref={monthMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setOpenTypeMenu((prev) => (prev === 'month' ? null : 'month'))
                  }
                  aria-haspopup="menu"
                  aria-expanded={openTypeMenu === 'month'}
                  aria-label="Change month graph type"
                  className="h-6 inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-sky-500/30 bg-slate-50 dark:bg-slate-900/80 px-2 text-[10px] font-semibold text-sky-600 dark:text-sky-300 hover:border-sky-400 transition-colors cursor-pointer"
                >
                  <span className="capitalize">{monthChartType}</span>
                  <ChevronDown className="w-3 h-3" />
                </button>

                {openTypeMenu === 'month' && (
                  <div
                    role="menu"
                    className="absolute left-0 top-7 z-30 min-w-[92px] rounded-lg border border-slate-200 dark:border-sky-500/30 bg-white dark:bg-[#091020] p-1 shadow-xl"
                  >
                    {(
                      [
                        { id: 'curve', label: 'Curve' },
                        { id: 'bar', label: 'Bar' },
                        { id: 'step', label: 'Step' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMonthChartType(opt.id);
                          setOpenTypeMenu(null);
                        }}
                        className={`w-full text-left px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                          monthChartType === opt.id
                            ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {hoveredPoint ? (
              <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                {formatReadableDate(hoveredPoint.key)} ·{' '}
                <span className="font-bold text-sky-600 dark:text-sky-400">
                  {hoveredPoint.rate}%
                </span>{' '}
                ({hoveredPoint.completedSteps}/{hoveredPoint.totalSteps})
              </span>
            ) : (
              <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                No logs
              </span>
            )}
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label={`Monthly daily consistency analysis for ${monthLabel}`}
          >
            <defs>
              <linearGradient id="ctMonthAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0, 25, 50, 75, 100].map((val) => {
              const y = padT + innerH - (val / 100) * innerH;
              return (
                <g key={val}>
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={y}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 5}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 font-mono text-[9px]"
                  >
                    {val}%
                  </text>
                </g>
              );
            })}

            <line
              x1={padL}
              x2={chartW - padR}
              y1={padT + innerH - 0.8 * innerH}
              y2={padT + innerH - 0.8 * innerH}
              className="stroke-sky-500/40 dark:stroke-sky-400/35"
              strokeDasharray="4 4"
              strokeWidth="1"
            />

            {monthChartType === 'curve' && (
              <>
                {monthCurveAreaPath && <path d={monthCurveAreaPath} fill="url(#ctMonthAreaGrad)" />}
                {monthCurvePath && (
                  <path
                    d={monthCurvePath}
                    fill="none"
                    className="stroke-sky-600 dark:stroke-sky-400"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                )}
                {monthPointCoords.map((pt, idx) => {
                  const isSelected = hoveredPoint?.key === pt.key;
                  return (
                    <g
                      key={pt.key}
                      onMouseEnter={() => setHoveredDayIdx(idx)}
                      onClick={() => setHoveredDayIdx(idx)}
                      className="cursor-pointer"
                    >
                      {isSelected && (
                        <line
                          x1={pt.x}
                          x2={pt.x}
                          y1={padT}
                          y2={padT + innerH}
                          className="stroke-sky-500/40 dark:stroke-sky-400/40"
                          strokeWidth="1"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 4.5 : 2.5}
                        className={
                          isSelected
                            ? 'fill-sky-500 dark:fill-sky-300 stroke-white dark:stroke-[#0D1526]'
                            : 'fill-sky-600/80 dark:fill-sky-400/80'
                        }
                        strokeWidth={isSelected ? 2 : 0}
                      />
                      <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
                    </g>
                  );
                })}
              </>
            )}

            {monthChartType === 'bar' &&
              monthPointCoords.map((pt, idx) => {
                const barH = Math.max(pt.rate > 0 ? 3 : 0, (pt.rate / 100) * innerH);
                const barY = padT + innerH - barH;
                const isSelected = hoveredPoint?.key === pt.key;
                return (
                  <g
                    key={pt.key}
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onClick={() => setHoveredDayIdx(idx)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={pt.barX}
                      y={padT}
                      width={pt.barW}
                      height={innerH}
                      rx="2.5"
                      className="fill-slate-100/70 dark:fill-slate-900/50"
                    />
                    {barH > 0 && (
                      <rect
                        x={pt.barX}
                        y={barY}
                        width={pt.barW}
                        height={barH}
                        rx="2.5"
                        className={
                          isSelected
                            ? 'fill-sky-500 dark:fill-sky-300'
                            : pt.rate === 100
                            ? 'fill-sky-500 dark:fill-sky-400'
                            : 'fill-sky-500/70 dark:fill-sky-400/70'
                        }
                      />
                    )}
                  </g>
                );
              })}

            {monthChartType === 'step' && (
              <>
                {monthStepAreaPath && <path d={monthStepAreaPath} fill="url(#ctMonthAreaGrad)" />}
                {monthStepPath && (
                  <path
                    d={monthStepPath}
                    fill="none"
                    className="stroke-sky-600 dark:stroke-sky-400"
                    strokeWidth="2.1"
                  />
                )}
                {monthPointCoords.map((pt, idx) => {
                  const isSelected = hoveredPoint?.key === pt.key;
                  return (
                    <g
                      key={pt.key}
                      onMouseEnter={() => setHoveredDayIdx(idx)}
                      onClick={() => setHoveredDayIdx(idx)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={pt.x - (isSelected ? 3.5 : 2)}
                        y={pt.y - (isSelected ? 3.5 : 2)}
                        width={isSelected ? 7 : 4}
                        height={isSelected ? 7 : 4}
                        rx="1"
                        className={
                          isSelected
                            ? 'fill-sky-500 dark:fill-sky-300 stroke-white dark:stroke-[#0D1526]'
                            : 'fill-sky-600/85 dark:fill-sky-400/85'
                        }
                        strokeWidth={isSelected ? 1.5 : 0}
                      />
                      <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
                    </g>
                  );
                })}
              </>
            )}

            {overview.dailySeries
              .filter((d) => d.dayNum === 1 || d.dayNum % 5 === 0 || d.dayNum === totalDays)
              .map((d) => {
                const x =
                  totalDays > 1
                    ? padL + ((d.dayNum - 1) / (totalDays - 1)) * innerW
                    : padL + innerW / 2;
                return (
                  <text
                    key={d.key}
                    x={x}
                    y={chartH - 5}
                    textAnchor="middle"
                    className="fill-slate-400 dark:fill-slate-500 font-mono text-[9px]"
                  >
                    {d.dayNum < 10 ? `0${d.dayNum}` : d.dayNum}
                  </text>
                );
              })}
          </svg>
        </div>
      </div>

      {/* Row 2 on Large PC: Streak Momentum + Weekday Rhythm + 16-Week Matrix all visible at once */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Streak Leaderboard */}
        <div className="lg:col-span-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div>
              <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Habit Streak Momentum
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Current vs best streak
              </p>
            </div>
            <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400 tabular-nums">
              {habits.length} habits
            </span>
          </div>

          {habitLeaderboard.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              Create habits in Tasks List to compare streaks.
            </p>
          ) : (
            <div className="space-y-2.5">
              {habitLeaderboard.map(({ habit, stats }) => {
                const maxScale = Math.max(30, stats.bestStreak);
                const bestWidth = Math.min(100, Math.round((stats.bestStreak / maxScale) * 100));
                const currWidth = Math.min(100, Math.round((stats.currentStreak / maxScale) * 100));
                return (
                  <div key={habit.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <NeonHabitIcon icon={habit.icon} className="text-sm shrink-0" />
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {habit.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums shrink-0">
                        <span className="font-bold text-sky-600 dark:text-sky-400">
                          {stats.currentStreak}d
                        </span>
                        <span className="text-slate-400 dark:text-slate-500">
                          /{stats.bestStreak}d
                        </span>
                        <span className="text-slate-700 dark:text-slate-300 font-semibold w-8 text-right">
                          {stats.monthRate}%
                        </span>
                      </div>
                    </div>

                    <div className="relative h-2 rounded-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-sky-500/20 dark:bg-sky-400/20 transition-all duration-300"
                        style={{ width: `${bestWidth}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-sky-500 dark:bg-sky-400 neon-cell-glow transition-all duration-300"
                        style={{ width: `${currWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Day-of-Week Performance Rhythm */}
        <div className="lg:col-span-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3.5 sm:p-4 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Weekday Rhythm
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Average score by day of week
            </p>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1.5 items-end h-32 pt-2">
            {weekdayStats.map((w) => (
              <div key={w.label} className="flex flex-col items-center gap-1 h-full justify-end">
                <span className="font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {w.rate}%
                </span>
                <div className="w-full max-w-[26px] h-20 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 overflow-hidden flex items-end p-0.5">
                  <div
                    className={`w-full rounded-md transition-all duration-300 ${
                      w.rate >= 80
                        ? 'bg-sky-500 dark:bg-sky-400 neon-cell-glow'
                        : w.rate >= 50
                        ? 'bg-sky-500/70 dark:bg-sky-400/70'
                        : 'bg-sky-500/35 dark:bg-sky-400/35'
                    }`}
                    style={{ height: `${Math.max(w.rate, 4)}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {w.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 16-Week Consistency Matrix (Zero horizontal scroll, fits neatly in 4 cols on PC) */}
        <div className="lg:col-span-4 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3.5 sm:p-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-1.5 mb-2.5">
            <div className="min-w-0">
              <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                16-Week Matrix
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {hoveredHeat && !hoveredHeat.isFuture
                  ? `${formatReadableDate(hoveredHeat.key)} · ${hoveredHeat.rate}%`
                  : 'Last 112 days'}
              </p>
            </div>

            <div className="flex items-center gap-1 text-[9px] text-slate-500 dark:text-slate-400 shrink-0">
              <span>0%</span>
              <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-sky-500/35 dark:bg-sky-400/30" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-sky-500/70 dark:bg-sky-400/65" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-sky-500 dark:bg-sky-400" />
              <span>100%</span>
            </div>
          </div>

          <div
            className="grid gap-[3px] w-full"
            style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
          >
            {heatColumns.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-[3px]">
                {col.map((cell, rowIdx) => {
                  const globalIdx = colIdx * 7 + rowIdx;
                  let tone =
                    'bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80';
                  if (cell.isFuture) {
                    tone =
                      'bg-transparent border border-dashed border-slate-200/40 dark:border-slate-800/40';
                  } else if (cell.rate === 100) {
                    tone = 'bg-sky-500 dark:bg-sky-400 neon-cell-glow';
                  } else if (cell.rate >= 70) {
                    tone = 'bg-sky-500/75 dark:bg-sky-400/70';
                  } else if (cell.rate >= 40) {
                    tone = 'bg-sky-500/45 dark:bg-sky-400/40';
                  } else if (cell.rate > 0) {
                    tone = 'bg-sky-500/20 dark:bg-sky-400/20';
                  }

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      disabled={cell.isFuture}
                      onMouseEnter={() => setHoveredHeatIdx(globalIdx)}
                      onClick={() => setHoveredHeatIdx(globalIdx)}
                      aria-label={
                        cell.isFuture
                          ? `${cell.key} upcoming`
                          : `${cell.key}: ${cell.rate}% completion`
                      }
                      title={
                        cell.isFuture
                          ? `${formatReadableDate(cell.key)} (upcoming)`
                          : `${formatReadableDate(cell.key)}: ${cell.rate}%`
                      }
                      className={`w-full aspect-square rounded-[3px] transition-transform hover:scale-110 ${tone}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
