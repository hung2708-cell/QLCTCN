import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Delete,
  Trash2,
  Check,
  Mic,
  MicOff,
  ArrowRightLeft,
  Plus,
} from 'lucide-react';
import { getCategoriesForType, getWalletList } from '../constants/categories';
import { formatNumberDots, toLocalDateTimeInput } from '../utils/format';
import {
  isSpeechRecognitionSupported,
  parseVoiceTransaction,
} from '../utils/voiceParser';

export default function QuickAddSheet({
  isOpen,
  initialTransaction,
  wallets: firestoreWallets,
  customCategories = [],
  autoStartVoice = false,
  onOpenAddWallet,
  onOpenAddCategory,
  onClose,
  onSave,
  onDelete,
}) {
  const walletList = getWalletList(firestoreWallets);

  const [type, setType] = useState('expense'); // 'expense' | 'income' | 'transfer'
  const [rawAmount, setRawAmount] = useState('');
  const [wallet, setWallet] = useState('cash');
  const [toWallet, setToWallet] = useState('bank');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(toLocalDateTimeInput(new Date()));
  const [note, setNote] = useState('');
  const [showKeypad, setShowKeypad] = useState(true);
  const [saving, setSaving] = useState(false);

  // Voice Input state
  const [listening, setListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');
  const recognitionRef = useRef(null);

  const stopVoice = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const startVoice = () => {
    if (!isSpeechRecognitionSupported()) {
      setVoiceFeedback('Trình duyệt này chưa hỗ trợ nhận diện giọng nói.');
      return;
    }

    stopVoice();
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRec();
    recognition.lang = 'vi-VN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setVoiceFeedback('Đang nghe... VD: "Đổ xăng 70 nghìn"');
    };

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (!transcript) return;
      const parsed = parseVoiceTransaction(transcript);
      setType(parsed.type);
      if (parsed.amount > 0) setRawAmount(String(parsed.amount));
      setCategory(parsed.category);
      setNote(parsed.note);
      setVoiceFeedback(`Đã nhận: "${transcript}"`);
    };

    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed') {
        setVoiceFeedback('Vui lòng cấp quyền Micro để nhập bằng giọng nói.');
      } else {
        setVoiceFeedback('Không nghe rõ, bạn hãy thử nói lại.');
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  useEffect(() => {
    if (!isOpen) {
      stopVoice();
      setVoiceFeedback('');
      return;
    }

    if (initialTransaction) {
      setType(initialTransaction.type || 'expense');
      setRawAmount(String(initialTransaction.amount || ''));
      setWallet(initialTransaction.wallet || walletList[0]?.id || 'cash');
      setToWallet(initialTransaction.toWallet || walletList[1]?.id || 'bank');
      setCategory(initialTransaction.category || 'food');
      setDate(toLocalDateTimeInput(initialTransaction.date || new Date()));
      setNote(initialTransaction.note || '');
    } else {
      setType('expense');
      setRawAmount('');
      setWallet(walletList[0]?.id || 'cash');
      setToWallet(walletList[1]?.id || walletList[0]?.id || 'bank');
      setCategory('food');
      setDate(toLocalDateTimeInput(new Date()));
      setNote('');
    }
    setShowKeypad(true);
    setVoiceFeedback('');

    if (autoStartVoice && !initialTransaction) {
      const timer = setTimeout(() => startVoice(), 200);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialTransaction, autoStartVoice]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType) => {
    setType(nextType);
    if (nextType === 'income') {
      setCategory('salary');
    } else if (nextType === 'expense') {
      const incomeIds = ['salary', 'bonus', 'debt_return', 'interest', 'other_income', 'income'];
      if (incomeIds.includes(category)) {
        setCategory('food');
      }
    } else if (nextType === 'transfer' && wallet === toWallet && walletList.length > 1) {
      const other = walletList.find((w) => w.id !== wallet);
      if (other) setToWallet(other.id);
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
    if (type === 'transfer' && wallet === toWallet) {
      setVoiceFeedback('Ví nguồn và ví đích phải khác nhau.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        type,
        amount,
        wallet,
        ...(type === 'transfer' ? { toWallet, category: 'transfer' } : { category }),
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
      await onDelete(initialTransaction);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const keypadKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'del'];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs">
      <div
        className="w-full max-w-lg max-h-[95dvh] bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl flex flex-col animate-slide-up safe-bottom overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="p-2 -ml-1 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl flex-1 max-w-[260px]">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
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
              className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Thu nhập
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('transfer')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                type === 'transfer'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Chuyển tiền
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={listening ? stopVoice : startVoice}
              className={`p-2 rounded-full transition-all ${
                listening
                  ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-500/30'
                  : 'bg-accent-50 dark:bg-accent-950/60 text-accent-600 dark:text-accent-400'
              }`}
              title="Nhập bằng giọng nói tiếng Việt"
              aria-label="Nhập bằng giọng nói"
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {initialTransaction?.id && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="p-2 rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                aria-label="Xóa giao dịch"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3.5 no-scrollbar">
          {voiceFeedback && (
            <div
              className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 ${
                listening
                  ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-900/50'
                  : 'bg-accent-50 dark:bg-accent-950/40 text-accent-700 dark:text-accent-300 border border-accent-200 dark:border-accent-800/50'
              }`}
            >
              <Mic className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{voiceFeedback}</span>
            </div>
          )}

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
                  : type === 'transfer'
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {rawAmount ? `${formatNumberDots(rawAmount)} đ` : '0 đ'}
            </div>
          </button>

          {/* Source Wallet */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              {type === 'transfer' ? 'Từ ví' : 'Ví tiền'}
            </p>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {walletList.map((w) => {
                const Icon = w.icon;
                const active = wallet === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWallet(w.id)}
                    className={`shrink-0 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
                      active
                        ? 'bg-accent-50 dark:bg-accent-950/50 border-accent-500 text-accent-700 dark:text-accent-300'
                        : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" style={{ color: w.color }} />
                    <span>{w.label}</span>
                  </button>
                );
              })}

              {onOpenAddWallet && (
                <button
                  type="button"
                  onClick={onOpenAddWallet}
                  className="shrink-0 flex items-center gap-1 py-2.5 px-3 rounded-xl text-xs font-bold border border-dashed border-accent-400 text-accent-600 dark:text-accent-400 hover:bg-accent-50 dark:hover:bg-accent-950/40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm ví mới</span>
                </button>
              )}
            </div>
          </div>

          {/* Destination Wallet (only for Transfer) OR Categories */}
          {type === 'transfer' ? (
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5 text-sky-500" />
                <span>Đến ví</span>
              </p>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {walletList.map((w) => {
                  const Icon = w.icon;
                  const active = toWallet === w.id;
                  const disabled = w.id === wallet;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setToWallet(w.id)}
                      className={`shrink-0 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all disabled:opacity-35 ${
                        active
                          ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-700 dark:text-sky-300'
                          : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{w.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Danh mục ({type === 'income' ? 'Thu nhập' : 'Chi tiêu'})
              </p>
              <div className="grid grid-cols-4 gap-2">
                {getCategoriesForType(type, customCategories).map((cat) => {
                  const Icon = cat.icon;
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl border transition-all ${
                        active
                          ? 'border-accent-500 bg-accent-50/70 dark:bg-accent-950/40 ring-1 ring-accent-500'
                          : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center ${cat.bgClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 text-center leading-tight line-clamp-1">
                        {cat.label}
                      </span>
                    </button>
                  );
                })}

                {onOpenAddCategory && (
                  <button
                    type="button"
                    onClick={() => onOpenAddCategory(type)}
                    className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl border border-dashed border-accent-400 bg-accent-50/30 dark:bg-accent-950/20 text-accent-600 dark:text-accent-400 hover:bg-accent-50 dark:hover:bg-accent-950/40 transition-all"
                  >
                    <div className="w-9 h-9 rounded-full bg-accent-100 dark:bg-accent-900/50 flex items-center justify-center">
                      <Plus className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-center leading-tight">
                      Tạo danh mục
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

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
                  setTimeout(
                    () => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                    200
                  );
                }}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  type === 'transfer' ? 'VD: Rút tiền mặt ATM...' : 'VD: Cơm trưa, đổ xăng...'
                }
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
                  className="h-11 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 text-lg font-bold text-slate-800 dark:text-slate-100 shadow-xs border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center transition-all"
                >
                  {k === 'del' ? <Delete className="w-5 h-5 text-slate-500" /> : k}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            {initialTransaction?.id && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="px-4 py-3.5 rounded-2xl bg-red-500 hover:bg-red-600 active:scale-[0.98] disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-red-500/25 flex items-center justify-center gap-1.5 transition-all shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xóa</span>
              </button>
            )}

            <button
              type="button"
              disabled={saving || !Number(rawAmount)}
              onClick={handleSubmit}
              className="flex-1 py-3.5 rounded-2xl bg-accent-600 hover:bg-accent-700 active:scale-[0.99] disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-accent-600/25 flex items-center justify-center gap-2 transition-all"
            >
              <Check className="w-5 h-5" />
              <span>
                {saving
                  ? 'Đang lưu...'
                  : initialTransaction?.id
                  ? 'Cập nhật'
                  : type === 'transfer'
                  ? 'Lưu chuyển tiền'
                  : 'Lưu giao dịch'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
