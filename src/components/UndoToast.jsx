import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';

export default function UndoToast({ item, duration = 5000, onUndo, onDismiss }) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!item) return;
    setProgress(100);

    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(pct);
      if (elapsed >= duration) {
        clearInterval(interval);
        onDismiss?.();
      }
    }, 50);

    return () => clearInterval(interval);
  }, [item?.key, duration]);

  if (!item) return null;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md safe-bottom">
      <div className="rounded-2xl bg-slate-900 dark:bg-slate-800 text-white shadow-2xl border border-slate-700/80 overflow-hidden">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-medium truncate">{item.message}</p>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-500 hover:bg-accent-600 active:scale-95 text-white text-xs font-bold transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hoàn tác</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="p-1 text-slate-400 hover:text-white"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 5s Countdown Bar */}
        <div className="h-1 w-full bg-slate-800 dark:bg-slate-700">
          <div
            className="h-full bg-accent-500 transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
