import React, { useMemo, useState } from 'react';
import {
  Plus,
  Bell,
  BellOff,
  CheckCircle2,
  Circle,
  Clock,
  Repeat,
  AlertCircle,
  Trash2,
  X,
  Check,
  CalendarClock,
  Sparkles,
  Flame,
} from 'lucide-react';
import { formatDateTimeVN, toLocalDateTimeInput } from '../utils/format';
import { formatLunarShort, getLunarOccasionInfo } from '../utils/lunarCalendar';
import {
  getNotificationPermission,
  requestNotificationPermission,
  getNextRecurringDate,
} from '../utils/notifications';

const REPEAT_LABELS = {
  none: 'Không lặp',
  daily: 'Hàng ngày',
  weekly: 'Hàng tuần',
  monthly: 'Hàng tháng',
  lunar_monthly: 'Hàng tháng (Âm lịch)',
  lunar_yearly: 'Hàng năm (Âm lịch)',
};

export default function TasksTab({ tasks, profile, onAddTask, onUpdateTask, onDeleteTask }) {
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(() => toLocalDateTimeInput(new Date()));
  const [priority, setPriority] = useState('normal');
  const [repeat, setRepeat] = useState('none');
  const [saving, setSaving] = useState(false);

  const openNewSheet = () => {
    setEditingTask(null);
    setTitle('');
    const soon = new Date(Date.now() + 60 * 60 * 1000);
    setDueDate(toLocalDateTimeInput(soon));
    setPriority('normal');
    setRepeat('none');
    setSheetOpen(true);
  };

  const openEditSheet = (task) => {
    setEditingTask(task);
    setTitle(task.title || '');
    setDueDate(toLocalDateTimeInput(task.dueDate || new Date()));
    setPriority(task.priority || 'normal');
    setRepeat(task.repeat || 'none');
    setSheetOpen(true);
  };

  const handleRequestNotif = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        dueDate: new Date(dueDate).toISOString(),
        priority,
        repeat,
      };
      if (editingTask?.id) {
        await onUpdateTask(editingTask.id, payload);
      } else {
        await onAddTask(payload);
      }
      setSheetOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task) => {
    const nextCompleted = !task.completed;
    await onUpdateTask(task.id, { completed: nextCompleted });

    // If completing a recurring task, schedule next occurrence
    if (nextCompleted && task.repeat && task.repeat !== 'none') {
      const nextDue = getNextRecurringDate(task.dueDate, task.repeat);
      if (nextDue) {
        await onAddTask({
          title: task.title,
          dueDate: nextDue,
          priority: task.priority || 'normal',
          repeat: task.repeat,
        });
      }
    }
  };

  const groups = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const overdue = [];
    const today = [];
    const upcoming = [];
    const completed = [];

    tasks.forEach((t) => {
      if (t.completed) {
        completed.push(t);
        return;
      }
      const d = new Date(t.dueDate);
      if (Number.isNaN(d.getTime())) {
        upcoming.push(t);
      } else if (d < now && d < startOfToday) {
        overdue.push(t);
      } else if (d < now) {
        // Past time today -> overdue
        overdue.push(t);
      } else if (d <= endOfToday) {
        today.push(t);
      } else {
        upcoming.push(t);
      }
    });

    return { overdue, today, upcoming, completed };
  }, [tasks]);

  const lunarOccasion = useMemo(() => {
    const enabled = profile?.lunarReminderEnabled ?? true;
    if (!enabled) return null;
    const occ = getLunarOccasionInfo(new Date());
    if (!occ) return null;
    if (!occ.isToday && !profile?.lunarRemindBefore) return null;
    return occ;
  }, [profile?.lunarReminderEnabled, profile?.lunarRemindBefore]);

  const sections = [
    {
      key: 'overdue',
      title: 'Quá hạn',
      items: groups.overdue,
      headerClass: 'text-red-600 dark:text-red-400',
      badgeClass: 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300',
      borderClass: 'border-l-4 border-l-red-500',
    },
    {
      key: 'today',
      title: 'Hôm nay',
      items: groups.today,
      headerClass: 'text-amber-600 dark:text-amber-400',
      badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
      borderClass: 'border-l-4 border-l-amber-500',
    },
    {
      key: 'upcoming',
      title: 'Sắp tới',
      items: groups.upcoming,
      headerClass: 'text-accent-600 dark:text-accent-400',
      badgeClass: 'bg-accent-100 text-accent-700 dark:bg-accent-950/70 dark:text-accent-300',
      borderClass: 'border-l-4 border-l-accent-500',
    },
    {
      key: 'completed',
      title: 'Đã hoàn thành',
      items: groups.completed,
      headerClass: 'text-emerald-600 dark:text-emerald-400',
      badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
      borderClass: 'border-l-4 border-l-emerald-500 opacity-75',
    },
  ];

  return (
    <div className="space-y-4 pb-6">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Nhắc việc cá nhân
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {groups.overdue.length + groups.today.length + groups.upcoming.length} việc cần làm
          </p>
        </div>

        <button
          type="button"
          onClick={openNewSheet}
          className="px-4 py-2.5 rounded-2xl bg-accent-600 hover:bg-accent-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-accent-600/25 flex items-center gap-1.5 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo việc</span>
        </button>
      </div>

      {/* Notification Permission Banner */}
      {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
        <div className="rounded-2xl bg-accent-50 dark:bg-accent-950/40 border border-accent-200 dark:border-accent-800/60 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-accent-600 text-white flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Bật thông báo nhắc việc
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Nhận chuông báo đúng giờ trên điện thoại
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRequestNotif}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-accent-600 text-white text-xs font-semibold"
          >
            Cho phép
          </button>
        </div>
      )}

      {notifPerm === 'denied' && (
        <div className="rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2.5 text-xs text-slate-500">
          <BellOff className="w-4 h-4 shrink-0" />
          <span>Trình duyệt đang chặn thông báo. Hãy bật lại trong cài đặt trang web.</span>
        </div>
      )}

      {/* Special Lunar Reminder Card (Mùng 1 / Rằm 15 / Nhắc trước 1 ngày) */}
      {lunarOccasion && (
        <div className="rounded-3xl bg-gradient-to-r from-red-600 via-red-500 to-amber-500 text-white p-4 shadow-lg shadow-red-600/20 border border-amber-300/40 flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6 text-amber-200" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-100">
                Nhắc nhở Âm lịch
              </span>
            </div>
            <h3 className="text-sm font-extrabold mt-0.5">{lunarOccasion.title}</h3>
            <p className="text-xs text-white/90 mt-0.5 leading-relaxed">
              {lunarOccasion.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* Task Groups */}
      {tasks.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center">
          <CalendarClock className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            Chưa có nhắc việc nào
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Nhấn &ldquo;Tạo việc&rdquo; để lên lịch nhắc nhở công việc hàng ngày.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section) => {
            if (section.items.length === 0) return null;
            return (
              <div key={section.key} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h3 className={`text-xs font-extrabold uppercase tracking-wider ${section.headerClass}`}>
                    {section.title}
                  </h3>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${section.badgeClass}`}>
                    {section.items.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {section.items.map((task) => (
                    <div
                      key={task.id}
                      className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3.5 flex items-start gap-3 ${section.borderClass}`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(task)}
                        className="mt-0.5 shrink-0 text-slate-400 hover:text-accent-600 transition-colors"
                        aria-label="Đánh dấu hoàn thành"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditSheet(task)}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="flex items-center gap-2">
                          <p
                            className={`text-sm font-bold truncate ${
                              task.completed
                                ? 'line-through text-slate-400'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.priority === 'urgent' && !task.completed && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-red-100 dark:bg-red-950/70 text-red-600 dark:text-red-400 text-[10px] font-bold">
                              <AlertCircle className="w-3 h-3" />
                              Gấp
                            </span>
                          )}
                        </div>

                        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDateTimeVN(task.dueDate)} • {formatLunarShort(task.dueDate)}
                          </span>
                          {task.repeat && task.repeat !== 'none' && (
                            <span className="inline-flex items-center gap-1 text-accent-600 dark:text-accent-400 font-medium">
                              <Repeat className="w-3 h-3" />
                              {REPEAT_LABELS[task.repeat]}
                            </span>
                          )}
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Task Bottom Sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl p-5 safe-bottom animate-slide-up max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingTask ? 'Chỉnh sửa nhắc việc' : 'Tạo nhắc việc mới'}
              </h3>
              <div className="flex items-center gap-1">
                {editingTask?.id && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteTask(editingTask.id);
                      setSheetOpen(false);
                    }}
                    className="p-2 rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                    aria-label="Xóa việc"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Tiêu đề công việc
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Đóng tiền điện, Họp dự án..."
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Ngày & Giờ nhắc nhở
                </label>
                <input
                  type="datetime-local"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Mức độ ưu tiên
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPriority('normal')}
                    className={`py-2.5 rounded-2xl text-xs font-bold border transition-all ${
                      priority === 'normal'
                        ? 'bg-accent-50 dark:bg-accent-950/50 border-accent-500 text-accent-700 dark:text-accent-300'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Bình thường
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('urgent')}
                    className={`py-2.5 rounded-2xl text-xs font-bold border transition-all ${
                      priority === 'urgent'
                        ? 'bg-red-50 dark:bg-red-950/50 border-red-500 text-red-600 dark:text-red-400'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Gấp
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Lặp lại
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(REPEAT_LABELS).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setRepeat(key)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all ${
                        repeat === key
                          ? 'bg-accent-600 text-white border-accent-600'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="w-full py-3.5 rounded-2xl bg-accent-600 hover:bg-accent-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-accent-600/25 flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" />
                <span>{saving ? 'Đang lưu...' : 'Lưu nhắc việc'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
