import React, { useEffect, useState } from 'react';
import { X, Check, Trash2 } from 'lucide-react';
import {
  COLOR_PALETTE,
  SELECTABLE_WALLET_ICONS,
  getIconComponent,
} from '../constants/categories';
import { formatNumberDots, parseDigits } from '../utils/format';

export default function WalletModal({
  isOpen,
  initialWallet,
  canDelete = true,
  onClose,
  onSave,
  onDelete,
}) {
  const [label, setLabel] = useState('');
  const [initialBalance, setInitialBalance] = useState('0');
  const [iconName, setIconName] = useState('Wallet');
  const [colorId, setColorId] = useState('blue');
  const [includeInTotal, setIncludeInTotal] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialWallet) {
      setLabel(initialWallet.label || '');
      setInitialBalance(
        initialWallet.initialBalance ? formatNumberDots(initialWallet.initialBalance) : '0'
      );
      setIconName(initialWallet.iconName || 'Wallet');
      setColorId(initialWallet.colorId || 'blue');
      setIncludeInTotal(initialWallet.includeInTotal !== false);
    } else {
      setLabel('');
      setInitialBalance('0');
      setIconName('Wallet');
      setColorId('blue');
      setIncludeInTotal(true);
    }
  }, [isOpen, initialWallet]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!label.trim()) return;
    setSaving(true);
    try {
      await onSave({
        ...(initialWallet?.id ? { id: initialWallet.id, order: initialWallet.order } : {}),
        label: label.trim(),
        initialBalance: parseDigits(initialBalance),
        iconName,
        colorId,
        includeInTotal,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 safe-bottom animate-slide-up max-h-[92dvh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {initialWallet ? 'Chỉnh sửa ví tiền' : 'Thêm ví mới'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Tên ví
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="VD: Vietcombank, MoMo, Ví phụ..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Số dư ban đầu (VNĐ)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={initialBalance}
              onChange={(e) => setInitialBalance(formatNumberDots(e.target.value) || '0')}
              placeholder="0"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-accent-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Chọn biểu tượng
            </label>
            <div className="grid grid-cols-4 gap-2">
              {SELECTABLE_WALLET_ICONS.map((name) => {
                const Icon = getIconComponent(name);
                const active = iconName === name;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setIconName(name)}
                    className={`py-2.5 rounded-xl border flex items-center justify-center transition-all ${
                      active
                        ? 'border-accent-500 bg-accent-50 dark:bg-accent-950/50 text-accent-600'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Màu sắc
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColorId(c.id)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform ${
                    colorId === c.id ? 'ring-2 ring-offset-2 ring-accent-500 scale-110' : ''
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.label}
                >
                  {colorId === c.id && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 py-1">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Tính vào tổng số dư chung
              </p>
              <p className="text-[11px] text-slate-400">
                Tắt nếu muốn ẩn ví này khỏi tổng số dư trên trang chủ
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIncludeInTotal((v) => !v)}
              className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
                includeInTotal ? 'bg-accent-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                  includeInTotal ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center gap-2 pt-1">
            {initialWallet?.id && canDelete && (
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  await onDelete?.(initialWallet.id);
                  onClose();
                }}
                className="px-4 py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xóa</span>
              </button>
            )}

            <button
              type="submit"
              disabled={saving || !label.trim()}
              className="flex-1 py-3 rounded-2xl bg-accent-600 hover:bg-accent-700 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu ví'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
