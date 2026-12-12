import React, { useEffect, useState } from 'react';
import { X, Delete, Trash2, Check } from 'lucide-react';
import { CATEGORIES, WALLETS } from '../constants/categories';
import { formatNumberDots, toLocalDateTimeInput } from '../utils/format';

export default function QuickAddSheet({
  isOpen,
  initialTransaction,
  onClose,
  onSave,
  onDelete,
}) {
  const [type, setType] = useState('expense');
  const [rawAmount, setRawAmount] = useState('');
  const [wallet, setWallet] = useState('cash');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(toLocalDateTimeInput(new Date()));
  const [note, setNote] = useState('');
  const [showKeypad, setShowKeypad] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTransaction) {
      setType(initialTransaction.type || 'expense');
      setRawAmount(String(initialTransaction.amount || ''));
      setWallet(initialTransaction.wallet || 'cash');
      setCategory(initialTransaction.category || 'food');
      setDate(toLocalDateTimeInput(initialTransaction.date || new Date()));
      setNote(initialTransaction.note || '');
    } else {
      setType('expense');
      setRawAmount('');
      setWallet('cash');
      setCategory('food');
      setDate(toLocalDateTimeInput(new Date()));
      setNote('');
    }
    setShowKeypad(true);
  }, [isOpen, initialTransaction]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType) => {
    setType(nextType);
    if (nextType === 'income' && category !== 'work') {
      setCategory('income');
    } else if (nextType === 'expense' && category === 'income') {
      setCategory('food');
    }
  };

  const handleKeyPress = (val) => {
    if (val === 'del') {
      setRawAmount((prev) => prev.slice(0, -1));
      return;
    }
    if (rawAmount.length >= 11) return;
    if (val === '000') {
      if (!rawAmount) return;
      setRawAmount((prev) => (prev + '000').slice(0, 11));
      return;
    }
    if (rawAmount === '0') {
      setRawAmount(val);
    } else {
      setRawAmount((prev) => prev + val);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const amount = Number(rawAmount);
    if (!amount || amount <= 0) return;
    setSaving(true);
    try {
      await onSave({
        type,
        amount,
        wallet,
        category,
        date: new Date(date).toISOString(),
        note: note.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialTransaction?.id || !onDelete) return;
    setSaving(true);
    try {
      await onDelete(initialTransaction.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const keypadKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del'];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs">
      <div
        className="w-full max-w-lg max-h-[94dvh] bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl flex flex-col animate-slide-up safe-bottom overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="p-2 -ml-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                type === 'expense'
                  ? 'bg-red-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Chi tiêu
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Thu nhập
            </button>
          </div>

          {initialTransaction?.id ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="p-2 -mr-2 rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
              aria-label="Xóa giao dịch"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-9" />
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-4 no-scrollbar">
          {/* Amount Display */}
          <button
            type="button"
            onClick={() => setShowKeypad(true)}
            className="w-full text-center py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80"
          >
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 block">
              Số tiền (VNĐ)
            </span>
            <div
              className={`text-3xl font-extrabold tracking-tight mt-0.5 ${
                type === 'income'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {rawAmount ? `${formatNumberDots(rawAmount)} đ` : '0 đ'}
            </div>
          </button>

          {/* Wallets */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Ví tiền
            </p>
            <div className="grid grid-cols-3 gap-2">
              {WALLETS.map((w) => {
                const Icon = w.icon;
                const active = wallet === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWallet(w.id)}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold border transition-all ${
                      active
                        ? 'bg-accent-50 dark:bg-accent-950/50 border-accent-500 text-accent-700 dark:text-accent-300'
                        : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{w.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Categories */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Danh mục
            </p>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl border transition-all ${
                      active
                        ? 'border-accent-500 bg-accent-50/70 dark:bg-accent-950/40 ring-1 ring-accent-500'
                        : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${cat.bgClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 text-center leading-tight line-clamp-1">
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Ngày & giờ
              </label>
              <input
                type="datetime-local"
                value={date}
                onFocus={() => setShowKeypad(false)}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-accent-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Ghi chú
              </label>
              <input
                type="text"
                value={note}
                onFocus={(e) => {
                  setShowKeypad(false);
                  setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
                }}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Cơm trưa, đổ xăng..."
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-accent-500"
              />
            </div>
          </div>
        </div>

        {/* Large Custom Numeric Keypad + Save Button */}
        <div className="shrink-0 bg-slate-50 dark:bg-slate-950/90 border-t border-slate-200 dark:border-slate-800 px-4 pt-2.5 pb-3">
          {showKeypad && (
            <div className="grid grid-cols-3 gap-2 mb-2.5">
              {keypadKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKeyPress(k)}
                  className="h-12 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 text-lg font-bold text-slate-800 dark:text-slate-100 shadow-xs border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center transition-all"
                >
                  {k === 'del' ? <Delete className="w-5 h-5 text-slate-500" /> : k}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={saving || !Number(rawAmount)}
            onClick={handleSubmit}
            className="w-full py-3.5 rounded-2xl bg-accent-600 hover:bg-accent-700 active:scale-[0.99] disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-accent-600/25 flex items-center justify-center gap-2 transition-all"
          >
            <Check className="w-5 h-5" />
            <span>
              {saving
                ? 'Đang lưu...'
                : initialTransaction?.id
                ? 'Cập nhật giao dịch'
                : 'Lưu giao dịch'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
