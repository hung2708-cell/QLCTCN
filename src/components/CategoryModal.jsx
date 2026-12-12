import React, { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import {
  COLOR_PALETTE,
  SELECTABLE_CATEGORY_ICONS,
  getIconComponent,
} from '../constants/categories';

export default function CategoryModal({
  isOpen,
  defaultType = 'expense',
  onClose,
  onSave,
}) {
  const [label, setLabel] = useState('');
  const [type, setType] = useState(defaultType);
  const [iconName, setIconName] = useState('Utensils');
  const [colorId, setColorId] = useState('orange');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLabel('');
    setType(defaultType === 'income' ? 'income' : 'expense');
    setIconName(defaultType === 'income' ? 'Banknote' : 'Utensils');
    setColorId(defaultType === 'income' ? 'green' : 'orange');
  }, [isOpen, defaultType]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!label.trim()) return;
    setSaving(true);
    try {
      await onSave({
        label: label.trim(),
        type,
        iconName,
        colorId,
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
            Tạo danh mục mới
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
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 rounded-xl text-xs font-bold transition-all ${
                type === 'expense'
                  ? 'bg-red-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Chi tiêu
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`py-2 rounded-xl text-xs font-bold transition-all ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Thu nhập
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Tên danh mục
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="VD: Cà phê, Thú cưng, Đầu tư..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Chọn biểu tượng
            </label>
            <div className="grid grid-cols-4 gap-2">
              {SELECTABLE_CATEGORY_ICONS.map((name) => {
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

          <button
            type="submit"
            disabled={saving || !label.trim()}
            className="w-full py-3 rounded-2xl bg-accent-600 hover:bg-accent-700 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu danh mục'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
