import React from 'react';
import { Wallet, CheckSquare, Settings, Plus, Mic } from 'lucide-react';

export default function BottomNav({
  activeTab,
  onChangeTab,
  onQuickAdd,
  onVoiceAdd,
  overdueCount = 0,
}) {
  return (
    <nav className="shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800 safe-bottom z-30">
      <div className="max-w-lg mx-auto grid grid-cols-5 items-center h-16 px-1 relative">
        {/* Tab 1 */}
        <button
          type="button"
          onClick={() => onChangeTab('expenses')}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl transition-colors ${
            activeTab === 'expenses'
              ? 'text-accent-600 dark:text-accent-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Wallet className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Chi Tiêu</span>
        </button>

        {/* Voice Quick Add Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onVoiceAdd}
            className="w-11 h-11 rounded-2xl bg-accent-50 dark:bg-accent-950/60 hover:bg-accent-100 dark:hover:bg-accent-900/60 active:scale-95 text-accent-600 dark:text-accent-400 border border-accent-200/70 dark:border-accent-800/60 flex items-center justify-center transition-all"
            title="Nhập chi tiêu bằng giọng nói"
            aria-label="Nhập chi tiêu bằng giọng nói"
          >
            <Mic className="w-5 h-5" />
          </button>
        </div>

        {/* Center Quick Add "+" Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            className="w-14 h-14 -mt-6 rounded-full bg-accent-600 hover:bg-accent-700 active:scale-95 text-white shadow-lg shadow-accent-600/40 ring-4 ring-white dark:ring-slate-900 flex items-center justify-center transition-all"
            aria-label="Thêm giao dịch nhanh"
          >
            <Plus className="w-7 h-7 stroke-[2.5]" />
          </button>
        </div>

        {/* Tab 2 */}
        <button
          type="button"
          onClick={() => onChangeTab('tasks')}
          className={`relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl transition-colors ${
            activeTab === 'tasks'
              ? 'text-accent-600 dark:text-accent-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <div className="relative">
            <CheckSquare className="w-5 h-5" />
            {overdueCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {overdueCount > 9 ? '9+' : overdueCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold">Nhắc Việc</span>
        </button>

        {/* Tab 3 */}
        <button
          type="button"
          onClick={() => onChangeTab('settings')}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl transition-colors ${
            activeTab === 'settings'
              ? 'text-accent-600 dark:text-accent-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Cài Đặt</span>
        </button>
      </div>
    </nav>
  );
}
