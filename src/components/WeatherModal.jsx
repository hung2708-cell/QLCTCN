import React from 'react';
import {
  X,
  MapPin,
  Droplets,
  Wind,
  CloudRain,
  Thermometer,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import WeatherIcon from './WeatherIcon';
import { getSmartWeatherAdvice, mapWmoCodeToVi } from '../utils/weather';
import { formatLunarShort } from '../utils/lunarCalendar';

const WEEKDAY_VN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export default function WeatherModal({
  isOpen,
  weather,
  loading,
  onRefresh,
  onClose,
}) {
  if (!isOpen || !weather) return null;

  const { cityName, current, forecast = [], updatedAt } = weather;
  const info = mapWmoCodeToVi(current.code);
  const advice = getSmartWeatherAdvice(
    current.temp,
    current.rainProb,
    current.maxTemp,
    current.minTemp,
    current.code
  );

  const updatedTimeStr = updatedAt
    ? new Date(updatedAt).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 safe-bottom animate-slide-up max-h-[92dvh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                {cityName}
              </h3>
              <p className="text-[11px] text-slate-400">
                Cập nhật lúc {updatedTimeStr}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Làm mới thời tiết"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hero Current Temp */}
        <div className="my-4 rounded-3xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 text-white p-5 flex items-center justify-between shadow-lg shadow-blue-600/20">
          <div>
            <p className="text-xs font-semibold text-white/85">{info.label}</p>
            <div className="text-4xl font-extrabold tracking-tight mt-1">
              {current.temp}°C
            </div>
            <p className="text-xs text-white/80 mt-1">
              Thấp {current.minTemp}° • Cao {current.maxTemp}°
            </p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
            <WeatherIcon code={current.code} className="w-10 h-10" />
          </div>
        </div>

        {/* Smart Advice */}
        <div className="mb-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 p-3 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-xs font-medium text-amber-900 dark:text-amber-200 leading-relaxed">
            {advice}
          </p>
        </div>

        {/* Today's Metrics */}
        <div className="grid grid-cols-2 gap-2.5 mb-5">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3 flex items-center gap-2.5">
            <Thermometer className="w-4 h-4 text-orange-500 shrink-0" />
            <div>
              <p className="text-[11px] text-slate-400">Thấp / Cao</p>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {current.minTemp}°C / {current.maxTemp}°C
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3 flex items-center gap-2.5">
            <Droplets className="w-4 h-4 text-sky-500 shrink-0" />
            <div>
              <p className="text-[11px] text-slate-400">Độ ẩm</p>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {current.humidity}%
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3 flex items-center gap-2.5">
            <Wind className="w-4 h-4 text-teal-500 shrink-0" />
            <div>
              <p className="text-[11px] text-slate-400">Tốc độ gió</p>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {current.windSpeed} km/h
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3 flex items-center gap-2.5">
            <CloudRain className="w-4 h-4 text-blue-500 shrink-0" />
            <div>
              <p className="text-[11px] text-slate-400">Khả năng mưa</p>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {current.rainProb}%
              </p>
            </div>
          </div>
        </div>

        {/* 5-Day Forecast */}
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
            Dự báo 5 ngày tiếp theo
          </h4>
          <div className="space-y-2">
            {forecast.map((day) => {
              const dObj = new Date(`${day.date}T12:00:00+07:00`);
              const weekday = WEEKDAY_VN[dObj.getDay()];
              const solarStr = `${String(dObj.getDate()).padStart(2, '0')}/${String(
                dObj.getMonth() + 1
              ).padStart(2, '0')}`;
              const lunarStr = formatLunarShort(dObj);
              const dayInfo = mapWmoCodeToVi(day.code);

              return (
                <div
                  key={day.date}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {weekday}, {solarStr}
                    </p>
                    <p className="text-[11px] text-slate-400">{lunarStr}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <WeatherIcon code={day.code} className="w-5 h-5" />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 w-16 truncate">
                      {dayInfo.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-right">
                    <span className="text-[11px] font-semibold text-blue-500 w-9">
                      {day.rainProb}%
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white w-14">
                      {day.minTemp}° / {day.maxTemp}°
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
