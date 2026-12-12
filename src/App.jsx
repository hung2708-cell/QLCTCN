import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, CloudOff, Moon, Sun, CalendarDays } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { useFirestoreData } from './hooks/useFirestoreData';
import AuthScreen from './components/AuthScreen';
import LockScreen from './components/LockScreen';
import BottomNav from './components/BottomNav';
import ExpensesTab from './components/ExpensesTab';
import TasksTab from './components/TasksTab';
import SettingsTab from './components/SettingsTab';
import QuickAddSheet from './components/QuickAddSheet';
import LunarCalendarModal from './components/LunarCalendarModal';
import WeatherModal from './components/WeatherModal';
import WeatherIcon from './components/WeatherIcon';
import UndoToast from './components/UndoToast';
import AppLogo from './components/AppLogo';
import WalletModal from './components/WalletModal';
import CategoryModal from './components/CategoryModal';
import DeleteAuthModal from './components/DeleteAuthModal';
import { formatVND } from './utils/format';
import { sendLocalNotification } from './utils/notifications';
import {
  formatSolarAndLunarShort,
  getLunarOccasionInfo,
  getVNDateParts,
} from './utils/lunarCalendar';
import { loadWeather, mapWmoCodeToVi, readWeatherCache } from './utils/weather';

function MainApp() {
  const { user, loading, logout } = useAuth();
  const { mode, toggleMode, syncFromProfile } = useTheme();
  const {
    profile,
    transactions,
    tasks,
    wallets,
    customCategories,
    syncState,
    updateUserProfile,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    restoreTransaction,
    addTask,
    updateTask,
    deleteTask,
    restoreTask,
    clearAllUserData,
    saveWallet,
    deleteWallet,
    saveCustomCategory,
    restoreBackupData,
  } = useFirestoreData(user, syncFromProfile);

  const [activeTab, setActiveTab] = useState('expenses');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [autoStartVoice, setAutoStartVoice] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [weather, setWeather] = useState(() => readWeatherCache());
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [undoItem, setUndoItem] = useState(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryModalType, setCategoryModalType] = useState('expense');
  const [pendingDelete, setPendingDelete] = useState(null);

  // App Lock State
  const [isLocked, setIsLocked] = useState(false);
  const initialLockCheckedRef = useRef(false);
  const hiddenAtRef = useRef(null);
  const notifiedIdsRef = useRef(new Set());

  // Persist lock flag locally for instant lock on app reopen before Firestore loads
  useEffect(() => {
    if (!user?.uid) {
      setIsLocked(false);
      initialLockCheckedRef.current = false;
      return;
    }

    const localEnabled = localStorage.getItem(`qlct_lock_enabled_${user.uid}`) === 'true';
    if (!initialLockCheckedRef.current) {
      if (localEnabled || profile?.biometricEnabled) {
        setIsLocked(true);
      }
      initialLockCheckedRef.current = true;
    }
  }, [user?.uid, profile?.biometricEnabled]);

  useEffect(() => {
    if (!user?.uid) return;
    localStorage.setItem(
      `qlct_lock_enabled_${user.uid}`,
      profile?.biometricEnabled ? 'true' : 'false'
    );
  }, [user?.uid, profile?.biometricEnabled]);

  // Auto-lock after 1 minute in background
  useEffect(() => {
    const handleVisibility = () => {
      if (!user?.uid || !profile?.biometricEnabled) return;
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
      } else if (document.visibilityState === 'visible' && hiddenAtRef.current) {
        const elapsed = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (elapsed >= 60 * 1000) {
          setIsLocked(true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [user?.uid, profile?.biometricEnabled]);

  // Task Web Notification Scheduler
  useEffect(() => {
    if (!user?.uid || tasks.length === 0) return;

    const checkDueTasks = () => {
      const now = Date.now();
      tasks.forEach((task) => {
        if (task.completed || task.notified || notifiedIdsRef.current.has(task.id)) return;
        const dueMs = new Date(task.dueDate).getTime();
        if (!Number.isNaN(dueMs) && dueMs <= now && now - dueMs < 24 * 60 * 60 * 1000) {
          notifiedIdsRef.current.add(task.id);
          sendLocalNotification(
            'Nhắc việc đến hạn',
            task.title,
            `task-${task.id}`
          );
          updateTask(task.id, { notified: true }).catch(() => {});
        }
      });
    };

    checkDueTasks();
    const interval = setInterval(checkDueTasks, 15000);
    return () => clearInterval(interval);
  }, [user?.uid, tasks, updateTask]);

  // Lunar Calendar (Mùng 1 & Rằm 15) Web Notification Scheduler
  useEffect(() => {
    if (!user?.uid) return;
    const enabled = profile?.lunarReminderEnabled ?? true;
    if (!enabled) return;

    const checkLunarReminder = () => {
      const now = new Date();
      const occ = getLunarOccasionInfo(now);
      if (!occ) return;
      if (!occ.isToday && !profile?.lunarRemindBefore) return;

      const vn = getVNDateParts(now);
      const [targetHour, targetMin] = (profile?.lunarReminderTime || '07:30')
        .split(':')
        .map((n) => Number(n) || 0);

      const nowMinutes = vn.hour * 60 + vn.minute;
      const targetMinutes = targetHour * 60 + targetMin;
      if (nowMinutes < targetMinutes) return;

      const dateKey = `${vn.year}-${String(vn.month).padStart(2, '0')}-${String(
        vn.day
      ).padStart(2, '0')}`;
      const storageKey = `qlct_lunar_notified_${user.uid}_${dateKey}_${occ.kind}`;
      if (localStorage.getItem(storageKey)) return;

      localStorage.setItem(storageKey, '1');
      sendLocalNotification(occ.title, occ.subtitle, `lunar-${dateKey}`);
    };

    checkLunarReminder();
    const interval = setInterval(checkLunarReminder, 30000);
    return () => clearInterval(interval);
  }, [
    user?.uid,
    profile?.lunarReminderEnabled,
    profile?.lunarRemindBefore,
    profile?.lunarReminderTime,
  ]);

  const overdueCount = useMemo(() => {
    const now = Date.now();
    return tasks.filter(
      (t) => !t.completed && t.dueDate && new Date(t.dueDate).getTime() < now
    ).length;
  }, [tasks]);

  // Load real-time weather (with 30-minute LocalStorage cache)
  const refreshWeather = async (forceRefresh = false) => {
    setWeatherLoading(true);
    try {
      const res = await loadWeather({
        manualCity: profile?.weatherCity || '',
        forceRefresh,
      });
      if (res?.data) setWeather(res.data);
    } catch {
      // Keep existing cached weather if offline
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.uid) return;
    refreshWeather(false);
  }, [user?.uid, profile?.weatherCity]);

  const handleDeleteTransactionWithUndo = async (tx) => {
    if (!tx?.id) return;
    await deleteTransaction(tx.id);
    setUndoItem({
      key: `tx-${tx.id}-${Date.now()}`,
      kind: 'transaction',
      data: tx,
      message: `Đã xóa giao dịch ${formatVND(tx.amount)}`,
    });
  };

  const handleDeleteTaskWithUndo = async (task) => {
    if (!task?.id) return;
    await deleteTask(task.id);
    setUndoItem({
      key: `task-${task.id}-${Date.now()}`,
      kind: 'task',
      data: task,
      message: `Đã xóa nhắc việc "${task.title}"`,
    });
  };

  const handleUndo = async () => {
    if (!undoItem) return;
    const current = undoItem;
    setUndoItem(null);
    if (current.kind === 'transaction') {
      await restoreTransaction(current.data);
    } else if (current.kind === 'task') {
      await restoreTask(current.data);
    }
  };

  const requestDeleteTransaction = (tx, afterConfirm) => {
    if (!tx?.id) return;
    setPendingDelete({
      title: 'Xác thực xóa giao dịch',
      description: `Bạn sắp xóa giao dịch ${formatVND(tx.amount)}${
        tx.note ? ` (${tx.note})` : ''
      }.`,
      onConfirm: async () => {
        await handleDeleteTransactionWithUndo(tx);
        afterConfirm?.();
      },
    });
  };

  const requestDeleteTask = (task, afterConfirm) => {
    if (!task?.id) return;
    setPendingDelete({
      title: 'Xác thực xóa nhắc việc',
      description: `Bạn sắp xóa công việc "${task.title}".`,
      onConfirm: async () => {
        await handleDeleteTaskWithUndo(task);
        afterConfirm?.();
      },
    });
  };

  const requestDeleteWallet = (wallet, afterConfirm) => {
    if (!wallet?.id) return;
    setPendingDelete({
      title: 'Xác thực xóa ví tiền',
      description: `Bạn sắp xóa ví "${wallet.label}". Các giao dịch cũ vẫn được giữ lại.`,
      onConfirm: async () => {
        await deleteWallet(wallet.id);
        afterConfirm?.();
      },
    });
  };

  if (loading) {
    return (
      <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500">
        <div className="w-10 h-10 border-4 border-accent-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-medium">Đang tải ứng dụng...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (isLocked) {
    return (
      <LockScreen
        user={user}
        pinHash={profile?.pinHash}
        onUnlock={() => setIsLocked(false)}
        onLogout={logout}
      />
    );
  }

  return (
    <div className="app-shell bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Header */}
      <header className="shrink-0 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 px-4 py-2.5 z-20">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <AppLogo className="w-8 h-8 shrink-0 drop-shadow-xs" />
            <div className="min-w-0">
              <h1 className="text-base font-extrabold tracking-tight truncate">
                {activeTab === 'expenses'
                  ? 'Sổ Chi Tiêu'
                  : activeTab === 'tasks'
                  ? 'Nhắc Việc Cá Nhân'
                  : 'Dữ Liệu & Cài Đặt'}
              </h1>
              <button
                type="button"
                onClick={() => setCalendarOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-accent-600 dark:hover:text-accent-400 transition-colors"
              >
                <CalendarDays className="w-3 h-3 text-red-500 shrink-0" />
                <span className="truncate">{formatSolarAndLunarShort(new Date())}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
              title="Mở Lịch Vạn Niên"
              aria-label="Mở Lịch Vạn Niên"
            >
              <CalendarDays className="w-4 h-4" />
            </button>

            <span
              title={syncState === 'offline' ? 'Đang ngoại tuyến' : 'Đã đồng bộ'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold ${
                syncState === 'offline'
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
            >
              {syncState === 'offline' ? (
                <>
                  <CloudOff className="w-3 h-3" />
                  <span className="hidden sm:inline">Ngoại tuyến</span>
                </>
              ) : (
                <>
                  <Cloud className="w-3 h-3" />
                  <span className="hidden sm:inline">Đồng bộ</span>
                </>
              )}
            </span>

            <button
              type="button"
              onClick={() => {
                const next = mode === 'dark' ? 'light' : 'dark';
                toggleMode();
                updateUserProfile({ themeMode: next }).catch(() => {});
              }}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              aria-label="Chuyển chế độ Sáng/Tối"
            >
              {mode === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Compact Weather Card inside Header */}
        <div className="max-w-lg mx-auto mt-2">
          <button
            type="button"
            onClick={() => {
              if (weather) setWeatherOpen(true);
              else refreshWeather(true);
            }}
            className="w-full rounded-2xl bg-slate-100/80 dark:bg-slate-800/70 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 px-3 py-1.5 flex items-center justify-between gap-2 transition-colors text-left"
          >
            {weather ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <WeatherIcon code={weather.current.code} className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {weather.cityName}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    • {mapWmoCodeToVi(weather.current.code).label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-extrabold text-sky-600 dark:text-sky-400">
                    {weather.current.temp}°C
                  </span>
                  <span className="text-[10px] text-slate-400">Chi tiết ›</span>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between w-full text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {weatherLoading
                    ? 'Đang tải thời tiết khu vực...'
                    : 'Chạm để xem thời tiết hôm nay'}
                </span>
                <span className="font-semibold text-sky-600 dark:text-sky-400">Tải lại</span>
              </div>
            )}
          </button>
        </div>
      </header>

      {/* Scrollable Content */}
      <main className="flex-1 overflow-y-auto px-4 pt-4 no-scrollbar">
        <div className="max-w-lg mx-auto">
          {activeTab === 'expenses' && (
            <ExpensesTab
              transactions={transactions}
              monthlyBudget={profile?.monthlyBudget}
              wallets={wallets}
              customCategories={customCategories}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setAutoStartVoice(false);
                setQuickAddOpen(true);
              }}
              onDeleteTransaction={requestDeleteTransaction}
              onOpenWalletModal={(w) => {
                setEditingWallet(w);
                setWalletModalOpen(true);
              }}
              onQuickAdd={() => {
                setEditingTx(null);
                setAutoStartVoice(false);
                setQuickAddOpen(true);
              }}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksTab
              tasks={tasks}
              profile={profile}
              onAddTask={addTask}
              onUpdateTask={updateTask}
              onDeleteTask={requestDeleteTask}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              user={user}
              profile={profile}
              transactions={transactions}
              tasks={tasks}
              wallets={wallets}
              syncState={syncState}
              onUpdateProfile={updateUserProfile}
              onOpenWalletModal={(w) => {
                setEditingWallet(w);
                setWalletModalOpen(true);
              }}
              onRestoreBackup={restoreBackupData}
              onClearAllData={clearAllUserData}
              onLogout={logout}
            />
          )}
        </div>
      </main>

      {/* Fixed Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onQuickAdd={() => {
          setEditingTx(null);
          setAutoStartVoice(false);
          setQuickAddOpen(true);
        }}
        onVoiceAdd={() => {
          setEditingTx(null);
          setAutoStartVoice(true);
          setQuickAddOpen(true);
        }}
        overdueCount={overdueCount}
      />

      {/* Quick Add / Edit Transaction Bottom Sheet */}
      <QuickAddSheet
        isOpen={quickAddOpen}
        initialTransaction={editingTx}
        wallets={wallets}
        customCategories={customCategories}
        autoStartVoice={autoStartVoice}
        onOpenAddWallet={() => {
          setEditingWallet(null);
          setWalletModalOpen(true);
        }}
        onOpenAddCategory={(catType) => {
          setCategoryModalType(catType);
          setCategoryModalOpen(true);
        }}
        onClose={() => {
          setQuickAddOpen(false);
          setAutoStartVoice(false);
          setEditingTx(null);
        }}
        onSave={async (data) => {
          if (editingTx?.id) {
            await updateTransaction(editingTx.id, data);
          } else {
            await addTransaction(data);
          }
        }}
        onDelete={requestDeleteTransaction}
      />

      {/* Wallet Create / Edit Modal */}
      <WalletModal
        isOpen={walletModalOpen}
        initialWallet={editingWallet}
        canDelete={wallets.length > 1}
        onClose={() => {
          setWalletModalOpen(false);
          setEditingWallet(null);
        }}
        onSave={saveWallet}
        onDelete={requestDeleteWallet}
      />

      {/* Custom Category Create Modal */}
      <CategoryModal
        isOpen={categoryModalOpen}
        defaultType={categoryModalType}
        onClose={() => setCategoryModalOpen(false)}
        onSave={saveCustomCategory}
      />

      {/* Security Authentication Modal before any Delete */}
      <DeleteAuthModal
        isOpen={Boolean(pendingDelete)}
        title={pendingDelete?.title}
        description={pendingDelete?.description}
        profile={profile}
        onConfirm={pendingDelete?.onConfirm}
        onClose={() => setPendingDelete(null)}
      />

      {/* 5-second Undo Toast */}
      <UndoToast
        item={undoItem}
        duration={5000}
        onUndo={handleUndo}
        onDismiss={() => setUndoItem(null)}
      />

      {/* Vietnamese Lunar & Solar Calendar Modal */}
      <LunarCalendarModal
        isOpen={calendarOpen}
        onClose={() => setCalendarOpen(false)}
      />

      {/* Weather Detail Modal */}
      <WeatherModal
        isOpen={weatherOpen}
        weather={weather}
        loading={weatherLoading}
        onRefresh={() => refreshWeather(true)}
        onClose={() => setWeatherOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ThemeProvider>
  );
}
