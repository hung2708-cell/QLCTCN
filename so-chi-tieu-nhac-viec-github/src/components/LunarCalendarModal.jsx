import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X, CalendarDays, Sparkles } from 'lucide-react';
import {
  convertSolar2Lunar,
  formatSolarAndLunarShort,
  getVNDateParts,
} from '../utils/lunarCalendar';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export default function LunarCalendarModal({ isOpen, onClose }) {
  const todayVN = useMemo(() => getVNDateParts(new Date()), []);
  const [viewYear, setViewYear] = useState(todayVN.year);
  const [viewMonth, setViewMonth] = useState(todayVN.month);
  const [selectedDay, setSelectedDay] = useState({
    day: todayVN.day,
    month: todayVN.month,
    year: todayVN.year,
  });

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth - 1, 1);
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();

    const list = [];
    for (let i = 0; i < startOffset; i += 1) {
      list.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const lunar = convertSolar2Lunar(d, viewMonth, viewYear);
      const isToday =
        d === todayVN.day && viewMonth === todayVN.month && viewYear === todayVN.year;
      list.push({
        day: d,
        month: viewMonth,
        year: viewYear,
        lunar,
        isToday,
        isMung1: lunar.day === 1,
        isRam15: lunar.day === 15,
      });
    }
    return list;
  }, [viewYear, viewMonth, todayVN]);

  if (!isOpen) return null;

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(todayVN.year);
    setViewMonth(todayVN.month);
    setSelectedDay({ day: todayVN.day, month: todayVN.month, year: todayVN.year });
  };

  const selectedLunar = convertSolar2Lunar(
    selectedDay.day,
    selectedDay.month,
    selectedDay.year
  );
  const selectedDateObj = new Date(
    selectedDay.year,
    selectedDay.month - 1,
    selectedDay.day,
    12,
    0,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 safe-bottom animate-slide-up max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Lịch Vạn Niên
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Âm - Dương lịch Việt Nam (UTC+7)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Đóng lịch"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between my-3">
          <button
            type="button"
            onClick={goPrevMonth}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            aria-label="Tháng trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              Tháng {viewMonth}/{viewYear}
            </span>
            <button
              type="button"
              onClick={goToday}
              className="px-2.5 py-1 rounded-lg bg-accent-50 dark:bg-accent-950/50 text-accent-600 dark:text-accent-400 text-[11px] font-bold"
            >
              Hôm nay
            </button>
          </div>

          <button
            type="button"
            onClick={goNextMonth}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            aria-label="Tháng sau"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
          {WEEKDAYS.map((w, idx) => (
            <div
              key={w}
              className={`text-[11px] font-bold py-1 ${
                idx === 6 ? 'text-red-500' : 'text-slate-400'
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} className="h-12" />;

            const isSelected =
              cell.day === selectedDay.day &&
              cell.month === selectedDay.month &&
              cell.year === selectedDay.year;
            const isSpecialLunar = cell.isMung1 || cell.isRam15;

            return (
              <button
                key={cell.day}
                type="button"
                onClick={() =>
                  setSelectedDay({ day: cell.day, month: cell.month, year: cell.year })
                }
                className={`h-12 rounded-xl flex flex-col items-center justify-center relative transition-all border ${
                  isSelected
                    ? 'bg-accent-600 text-white border-accent-600 shadow-md shadow-accent-600/25'
                    : isSpecialLunar
                    ? 'bg-gradient-to-br from-red-50 to-amber-50 dark:from-red-950/50 dark:to-amber-950/40 border-amber-300 dark:border-amber-700/70 text-red-700 dark:text-amber-300'
                    : cell.isToday
                    ? 'bg-accent-50 dark:bg-accent-950/40 border-accent-400 text-accent-700 dark:text-accent-300'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-transparent text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="text-xs font-bold leading-none">{cell.day}</span>
                <span
                  className={`text-[9px] mt-1 leading-none font-semibold ${
                    isSelected
                      ? 'text-white/90'
                      : isSpecialLunar
                      ? 'text-red-600 dark:text-amber-300 font-bold'
                      : 'text-slate-400'
                  }`}
                >
                  {cell.lunar.day === 1
                    ? `${cell.lunar.day}/${cell.lunar.month}`
                    : cell.lunar.day}
                </span>
                {isSpecialLunar && !isSelected && (
                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-500" />
                )}
              </button>
            );
          })}
        </div>

        {/* Legend & Selected Day Detail */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
              <span>Mùng 1 & Rằm (15) Âm lịch</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-accent-500 inline-block" />
              <span>Ngày đang chọn</span>
            </span>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {formatSolarAndLunarShort(selectedDateObj)}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Năm Âm lịch: {selectedLunar.year}
                {selectedLunar.leap ? ' (Tháng Nhuận)' : ''}
              </p>
            </div>

            {(selectedLunar.day === 1 || selectedLunar.day === 15) && (
              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-red-500 to-amber-500 text-white text-[11px] font-bold">
                <Sparkles className="w-3 h-3" />
                {selectedLunar.day === 1 ? 'Mùng 1' : 'Ngày Rằm'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
