import React, { useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  RefreshCw,
  Sun,
  Moon,
  Palette,
  Fingerprint,
  KeyRound,
  Download,
  Upload,
  FileSpreadsheet,
  LogOut,
  Check,
  Wallet,
  X,
  MoonStar,
  Clock,
  MapPin,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { ACCENT_THEMES } from '../constants/themes';
import { getWalletList } from '../constants/categories';
import { useTheme } from '../contexts/ThemeContext';
import { formatNumberDots, formatVND, parseDigits } from '../utils/format';
import {
  hashPin,
  registerBiometricCredential,
  removeBiometricCredential,
  isWebAuthnSupported,
} from '../utils/biometrics';
import { exportBackupJSON, exportTransactionsCSV } from '../utils/exportImport';

export default function SettingsTab({
  user,
  profile,
  transactions,
  tasks,
  syncState,
  onUpdateProfile,
  onRestoreBackup,
  onClearAllData,
  onLogout,
}) {
  const { mode, setMode, accent, setAccent } = useTheme();
  const fileInputRef = useRef(null);

  const [budgetInput, setBudgetInput] = useState(() =>
    profile?.monthlyBudget ? formatNumberDots(profile.monthlyBudget) : '10.000.000'
  );
  const [cityInput, setCityInput] = useState(() => profile?.weatherCity || '');
  const [newWalletName, setNewWalletName] = useState('');
  const [editingWalletId, setEditingWalletId] = useState(null);
  const [editingWalletName, setEditingWalletName] = useState('');

  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmInput, setClearConfirmInput] = useState('');
  const [clearError, setClearError] = useState('');
  const [clearing, setClearing] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinMode, setPinMode] = useState('setup'); // 'setup' | 'change'
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pendingEnableBio, setPendingEnableBio] = useState(false);

  const [statusMsg, setStatusMsg] = useState('');

  const showToast = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3500);
  };

  const handleToggleMode = async (nextMode) => {
    setMode(nextMode);
    await onUpdateProfile({ themeMode: nextMode });
  };

  const handleSelectAccent = async (accentId) => {
    setAccent(accentId);
    await onUpdateProfile({ accentTheme: accentId });
  };

  const handleSaveBudget = async () => {
    const amount = parseDigits(budgetInput);
    await onUpdateProfile({ monthlyBudget: amount });
    showToast(`Đã lưu hạn mức tháng: ${formatVND(amount)}`);
  };

  const enableBiometricsFlow = async () => {
    try {
      const supported = await isWebAuthnSupported();
      if (supported) {
        await registerBiometricCredential(user.uid, user.email || user.displayName);
        showToast('Đã bật khóa sinh trắc học & mã PIN dự phòng.');
      } else {
        showToast('Thiết bị không hỗ trợ WebAuthn, đã kích hoạt khóa bằng mã PIN 4 số.');
      }
      await onUpdateProfile({ biometricEnabled: true });
    } catch (err) {
      // Still allow PIN lock if biometric prompt is cancelled or unsupported
      await onUpdateProfile({ biometricEnabled: true });
      showToast(err.message || 'Đã bật khóa ứng dụng bằng mã PIN 4 số.');
    }
  };

  const handleToggleBiometric = async () => {
    const currentlyEnabled = Boolean(profile?.biometricEnabled);
    if (currentlyEnabled) {
      removeBiometricCredential(user.uid);
      await onUpdateProfile({ biometricEnabled: false });
      showToast('Đã tắt khóa sinh trắc học.');
      return;
    }

    const hasPin = Boolean(
      profile?.pinHash || localStorage.getItem(`qlct_pin_hash_${user?.uid}`)
    );
    if (!hasPin) {
      setPendingEnableBio(true);
      setPinMode('setup');
      setNewPin('');
      setConfirmPin('');
      setPinError('');
      setPinModalOpen(true);
      return;
    }

    await enableBiometricsFlow();
  };

  const handleSavePin = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      setPinError('Mã PIN phải gồm đúng 4 chữ số.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('Mã PIN xác nhận không khớp.');
      return;
    }

    const hashed = await hashPin(newPin);
    localStorage.setItem(`qlct_pin_hash_${user.uid}`, hashed);
    await onUpdateProfile({ pinHash: hashed });
    setPinModalOpen(false);

    if (pendingEnableBio) {
      setPendingEnableBio(false);
      await enableBiometricsFlow();
    } else {
      showToast('Đã cập nhật mã PIN 4 số thành công.');
    }
  };

  const handleImportJSON = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await onRestoreBackup(parsed);
      showToast('Khôi phục dữ liệu từ file JSON thành công!');
    } catch (err) {
      showToast(err.message || 'File JSON không hợp lệ.');
    } finally {
      e.target.value = '';
    }
  };

  const syncBadge =
    syncState === 'offline'
      ? {
          icon: CloudOff,
          text: 'Ngoại tuyến (Lưu cục bộ)',
          cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
        }
      : syncState === 'pending'
      ? {
          icon: RefreshCw,
          text: 'Đang đồng bộ...',
          cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
        }
      : {
          icon: Cloud,
          text: 'Đã đồng bộ',
          cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
        };

  const SyncIcon = syncBadge.icon;

  return (
    <div className="space-y-4 pb-6">
      {statusMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[90%] px-4 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl text-center">
          {statusMsg}
        </div>
      )}

      {/* Account & Sync Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-accent-600 text-white font-bold text-xl flex items-center justify-center shrink-0">
            {(user?.displayName || user?.email || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {user?.displayName || profile?.displayName || 'Người dùng'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {user?.email}
            </p>
            <span
              className={`inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full text-[11px] font-semibold ${syncBadge.cls}`}
            >
              <SyncIcon className={`w-3.5 h-3.5 ${syncState === 'pending' ? 'animate-spin' : ''}`} />
              <span>{syncBadge.text}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Appearance & Theme */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Palette className="w-4 h-4 text-accent-600" />
          <span>Giao diện & Màu sắc</span>
        </div>

        {/* Light / Dark Mode */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
          <button
            type="button"
            onClick={() => handleToggleMode('light')}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              mode === 'light'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Sun className="w-4 h-4 text-amber-500" />
            <span>Chế độ Sáng</span>
          </button>
          <button
            type="button"
            onClick={() => handleToggleMode('dark')}
            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              mode === 'dark'
                ? 'bg-slate-700 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Moon className="w-4 h-4 text-indigo-400" />
            <span>Chế độ Tối</span>
          </button>
        </div>

        {/* 4 Accent Themes */}
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Màu chủ đạo
          </p>
          <div className="grid grid-cols-2 gap-2">
            {ACCENT_THEMES.map((t) => {
              const selected = accent === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectAccent(t.id)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-2xl border text-xs font-semibold transition-all ${
                    selected
                      ? 'border-accent-500 bg-accent-50/60 dark:bg-accent-950/40 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full ${t.preview}`} />
                    <span>{t.name}</span>
                  </div>
                  {selected && <Check className="w-4 h-4 text-accent-600" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Security: Biometric + 4-digit PIN */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Fingerprint className="w-4 h-4 text-accent-600" />
          <span>Bảo mật ứng dụng</span>
        </div>

        <div className="flex items-center justify-between gap-3 py-1">
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Khóa sinh trắc học (Vân tay / Khuôn mặt)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tự động khóa khi mở lại hoặc ẩn nền quá 1 phút
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleBiometric}
            className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
              profile?.biometricEnabled ? 'bg-accent-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
            aria-label="Bật tắt khóa sinh trắc học"
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                profile?.biometricEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setPendingEnableBio(false);
            setPinMode('change');
            setNewPin('');
            setConfirmPin('');
            setPinError('');
            setPinModalOpen(true);
          }}
          className="w-full py-2.5 px-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-between transition-all"
        >
          <span className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-accent-600" />
            <span>Thiết lập / Đổi mã PIN 4 số dự phòng</span>
          </span>
          <span className="text-slate-400">••••</span>
        </button>
      </div>

      {/* Monthly Spending Limit */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Wallet className="w-4 h-4 text-accent-600" />
          <span>Hạn mức chi tiêu tháng</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            value={budgetInput}
            onChange={(e) => setBudgetInput(formatNumberDots(e.target.value))}
            placeholder="10.000.000"
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
          <button
            type="button"
            onClick={handleSaveBudget}
            className="px-4 py-2.5 rounded-2xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-bold shrink-0"
          >
            Lưu
          </button>
        </div>
      </div>

      {/* Multi-Wallet Management */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Wallet className="w-4 h-4 text-accent-600" />
          <span>Quản lý nguồn ví</span>
        </div>

        <div className="space-y-2">
          {getWalletList(profile?.wallets).map((w) => {
            const Icon = w.icon;
            const isEditing = editingWalletId === w.id;
            return (
              <div
                key={w.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/60"
              >
                {isEditing ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editingWalletName}
                      onChange={(e) => setEditingWalletName(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-accent-500 text-xs font-semibold focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!editingWalletName.trim()) return;
                        const updated = getWalletList(profile?.wallets).map((item) =>
                          item.id === w.id
                            ? { id: item.id, label: editingWalletName.trim() }
                            : { id: item.id, label: item.label }
                        );
                        await onUpdateProfile({ wallets: updated });
                        setEditingWalletId(null);
                        showToast('Đã cập nhật tên ví.');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-accent-600 text-white text-xs font-bold"
                    >
                      Lưu
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 text-accent-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {w.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWalletId(w.id);
                        setEditingWalletName(w.label);
                      }}
                      className="text-xs font-semibold text-accent-600 dark:text-accent-400 hover:underline shrink-0"
                    >
                      Đổi tên
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={newWalletName}
            onChange={(e) => setNewWalletName(e.target.value)}
            placeholder="Thêm ví mới (VD: Vietcombank, MoMo...)"
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
          <button
            type="button"
            onClick={async () => {
              if (!newWalletName.trim()) return;
              const current = getWalletList(profile?.wallets).map((w) => ({
                id: w.id,
                label: w.label,
              }));
              const newItem = {
                id: `wallet_${Date.now()}`,
                label: newWalletName.trim(),
              };
              await onUpdateProfile({ wallets: [...current, newItem] });
              setNewWalletName('');
              showToast(`Đã thêm ví "${newItem.label}"`);
            }}
            className="px-4 py-2.5 rounded-2xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-bold shrink-0"
          >
            + Thêm
          </button>
        </div>
      </div>

      {/* Lunar Calendar Reminders */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3.5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <MoonStar className="w-4 h-4 text-red-500" />
          <span>Nhắc nhở Âm lịch (Mùng 1 & Rằm)</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Tự động nhắc ngày Mùng 1 & Rằm (15)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Hiển thị thẻ nhắc việc & gửi thông báo hàng tháng
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const next = !(profile?.lunarReminderEnabled ?? true);
              await onUpdateProfile({ lunarReminderEnabled: next });
              showToast(
                next
                  ? 'Đã bật nhắc nhở Mùng 1 & Rằm Âm lịch.'
                  : 'Đã tắt nhắc nhở Âm lịch.'
              );
            }}
            className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
              (profile?.lunarReminderEnabled ?? true)
                ? 'bg-red-500'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
            aria-label="Bật tắt nhắc nhở Mùng 1 và Rằm"
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                (profile?.lunarReminderEnabled ?? true) ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Nhắc trước 1 ngày
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Nhắc vào ngày 29/30 và ngày 14 Âm lịch để chuẩn bị
            </p>
          </div>
          <button
            type="button"
            disabled={!(profile?.lunarReminderEnabled ?? true)}
            onClick={async () => {
              const next = !profile?.lunarRemindBefore;
              await onUpdateProfile({ lunarRemindBefore: next });
              showToast(
                next ? 'Đã bật nhắc trước 1 ngày.' : 'Đã tắt nhắc trước 1 ngày.'
              );
            }}
            className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 disabled:opacity-40 ${
              profile?.lunarRemindBefore
                ? 'bg-amber-500'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
            aria-label="Bật tắt nhắc trước 1 ngày"
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                profile?.lunarRemindBefore ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Clock className="w-4 h-4 text-accent-600" />
            <span>Giờ gửi thông báo</span>
          </div>
          <input
            type="time"
            disabled={!(profile?.lunarReminderEnabled ?? true)}
            value={profile?.lunarReminderTime || '07:30'}
            onChange={async (e) => {
              const val = e.target.value || '07:30';
              await onUpdateProfile({ lunarReminderTime: val });
              showToast(`Đã đặt giờ nhắc Âm lịch: ${val}`);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-accent-500 disabled:opacity-40"
          />
        </div>
      </div>

      {/* Weather Location Setting */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <MapPin className="w-4 h-4 text-sky-500" />
          <span>Vị trí thời tiết</span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Mặc định dùng GPS điện thoại. Nhập tên tỉnh/thành phố bên dưới nếu bạn tắt định vị.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            placeholder="VD: Cao Bằng, Hà Nội, Đà Nẵng..."
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
          <button
            type="button"
            onClick={async () => {
              const trimmed = cityInput.trim();
              await onUpdateProfile({ weatherCity: trimmed });
              showToast(
                trimmed
                  ? `Đã đặt vị trí thời tiết: ${trimmed}`
                  : 'Đã chuyển sang tự động định vị GPS.'
              );
            }}
            className="px-4 py-2.5 rounded-2xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-bold shrink-0"
          >
            Lưu
          </button>
        </div>
        {profile?.weatherCity && (
          <button
            type="button"
            onClick={async () => {
              setCityInput('');
              await onUpdateProfile({ weatherCity: '' });
              showToast('Đã chuyển sang tự động định vị GPS.');
            }}
            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
          >
            ← Quay lại dùng định vị GPS tự động
          </button>
        )}
      </div>

      {/* Export & Backup */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
        <p className="text-sm font-bold text-slate-900 dark:text-white mb-1">
          Báo cáo & Sao lưu dữ liệu
        </p>

        <button
          type="button"
          onClick={() => {
            exportTransactionsCSV(transactions);
            showToast('Đã xuất báo cáo Excel/CSV.');
          }}
          className="w-full py-3 px-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Xuất báo cáo ra file Excel / CSV</span>
          </span>
          <Download className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              exportBackupJSON({ profile, transactions, tasks });
              showToast('Đã tải xuống file sao lưu JSON.');
            }}
            className="py-3 px-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4 text-accent-600" />
            <span>Sao lưu JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="py-3 px-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Upload className="w-4 h-4 text-accent-600" />
            <span>Khôi phục JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJSON}
            className="hidden"
          />
        </div>
      </div>

      {/* Danger Zone: Clear Trial Data */}
      <div className="rounded-3xl bg-red-50/60 dark:bg-red-950/20 border border-red-200/80 dark:border-red-900/50 p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-bold text-red-600 dark:text-red-400">
          <AlertTriangle className="w-4 h-4" />
          <span>Dọn dẹp dữ liệu</span>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-400">
          Xóa toàn bộ giao dịch thu/chi và nhắc việc nháp để bắt đầu ghi chép lại từ đầu.
        </p>
        <button
          type="button"
          onClick={() => {
            setClearConfirmInput('');
            setClearError('');
            setClearModalOpen(true);
          }}
          className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-red-600/20 transition-all"
        >
          <Trash2 className="w-4 h-4" />
          <span>Xóa sạch dữ liệu dùng thử</span>
        </button>
      </div>

      {/* Logout */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full py-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
      >
        <LogOut className="w-4 h-4" />
        <span>Đăng xuất</span>
      </button>

      {/* Clear All Data Confirmation Modal */}
      {clearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-2xl border border-red-200 dark:border-red-900/60">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="text-base font-bold">Xác nhận xóa sạch dữ liệu</h3>
              </div>
              <button
                type="button"
                onClick={() => setClearModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const localPin = localStorage.getItem(`qlct_pin_hash_${user?.uid}`);
              const hasPin = Boolean(profile?.pinHash || localPin);
              return (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setClearError('');
                    if (hasPin) {
                      const hashed = await hashPin(clearConfirmInput);
                      if (hashed !== (profile?.pinHash || localPin)) {
                        setClearError('Mã PIN 4 số không chính xác.');
                        return;
                      }
                    } else if (clearConfirmInput.trim().toUpperCase() !== 'XOA') {
                      setClearError('Vui lòng nhập chính xác chữ XOA để xác nhận.');
                      return;
                    }

                    setClearing(true);
                    try {
                      await onClearAllData?.();
                      setClearModalOpen(false);
                      showToast('Đã xóa sạch toàn bộ dữ liệu giao dịch & nhắc việc.');
                    } catch (err) {
                      setClearError(err.message || 'Không thể xóa dữ liệu.');
                    } finally {
                      setClearing(false);
                    }
                  }}
                  className="space-y-3"
                >
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Hành động này sẽ xóa vĩnh viễn{' '}
                    <strong>{transactions.length} giao dịch</strong> và{' '}
                    <strong>{tasks.length} nhắc việc</strong> trên đám mây (không thể hoàn tác).
                  </p>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                      {hasPin
                        ? 'Nhập mã PIN 4 số để xác nhận'
                        : 'Nhập chữ XOA để xác nhận'}
                    </label>
                    <input
                      type={hasPin ? 'password' : 'text'}
                      inputMode={hasPin ? 'numeric' : 'text'}
                      maxLength={hasPin ? 4 : 10}
                      required
                      value={clearConfirmInput}
                      onChange={(e) => setClearConfirmInput(e.target.value)}
                      placeholder={hasPin ? '••••' : 'XOA'}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center text-base font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  {clearError && (
                    <p className="text-xs text-red-500 font-semibold">{clearError}</p>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setClearModalOpen(false)}
                      className="flex-1 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      disabled={clearing}
                      className="flex-1 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold"
                    >
                      {clearing ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {/* PIN Setup / Change Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {pinMode === 'setup' ? 'Thiết lập mã PIN 4 số' : 'Đổi mã PIN 4 số'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setPinModalOpen(false);
                  setPendingEnableBio(false);
                }}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Mã PIN dùng để mở khóa dự phòng khi không thể dùng vân tay/khuôn mặt.
            </p>

            {pinError && (
              <p className="text-xs text-red-500 font-medium mb-3">{pinError}</p>
            )}

            <form onSubmit={handleSavePin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nhập mã PIN mới (4 số)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center text-lg tracking-[0.6em] font-bold focus:outline-none focus:ring-2 focus:ring-accent-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Xác nhận mã PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center text-lg tracking-[0.6em] font-bold focus:outline-none focus:ring-2 focus:ring-accent-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-accent-600 hover:bg-accent-700 text-white text-sm font-bold mt-2"
              >
                Lưu mã PIN
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
