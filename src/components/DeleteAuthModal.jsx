import React, { useEffect, useState } from 'react';
import { ShieldAlert, Fingerprint, Lock, KeyRound, X } from 'lucide-react';
import { useAuth, mapAuthError } from '../contexts/AuthContext';
import {
  hashPin,
  hasStoredBiometric,
  verifyBiometricCredential,
} from '../utils/biometrics';

export default function DeleteAuthModal({
  isOpen,
  title = 'Xác thực trước khi xóa',
  description = '',
  profile,
  onConfirm,
  onClose,
}) {
  const { user, hasPasswordProvider, reauthenticateUser } = useAuth();
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const localPinHash = user?.uid
    ? localStorage.getItem(`qlct_pin_hash_${user.uid}`)
    : null;
  const targetPinHash = profile?.pinHash || localPinHash;
  const hasPin = Boolean(targetPinHash);
  const canBiometric = Boolean(
    profile?.biometricEnabled && user?.uid && hasStoredBiometric(user.uid)
  );

  useEffect(() => {
    if (!isOpen) return;
    setPin('');
    setPassword('');
    setError('');
    setBusy(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const executeDelete = async () => {
    setBusy(true);
    try {
      await onConfirm?.();
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Không thể thực hiện thao tác xóa.');
    } finally {
      setBusy(false);
    }
  };

  const handleBiometric = async () => {
    if (!canBiometric || busy) return;
    setError('');
    setBusy(true);
    try {
      const ok = await verifyBiometricCredential(user.uid);
      if (ok) {
        await executeDelete();
      } else {
        setError('Xác thực sinh trắc học thất bại.');
        setBusy(false);
      }
    } catch {
      setError('Không thể xác thực sinh trắc học. Vui lòng nhập mã PIN 4 số.');
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (hasPin) {
        if (!/^\d{4}$/.test(pin)) {
          setError('Vui lòng nhập đủ 4 chữ số mã PIN.');
          setBusy(false);
          return;
        }
        const hashed = await hashPin(pin);
        if (hashed !== targetPinHash) {
          setError('Mã PIN 4 số không chính xác.');
          setPin('');
          setBusy(false);
          return;
        }
        await executeDelete();
        return;
      }

      // No PIN configured -> verify via Firebase Account Password or Google Re-auth
      await reauthenticateUser(password);
      await executeDelete();
    } catch (err) {
      setError(mapAuthError(err));
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-xs px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-2xl border border-red-200 dark:border-red-900/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <h3 className="text-base font-bold">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {description && (
          <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
            {description}
          </p>
        )}

        {canBiometric && (
          <button
            type="button"
            disabled={busy}
            onClick={handleBiometric}
            className="w-full mb-3 py-3 px-4 rounded-2xl bg-accent-600 hover:bg-accent-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-accent-600/25"
          >
            <Fingerprint className="w-5 h-5" />
            <span>Xác thực Vân tay / Khuôn mặt để xóa</span>
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {hasPin ? (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                <KeyRound className="w-3.5 h-3.5 text-accent-600" />
                <span>
                  {canBiometric
                    ? 'Hoặc nhập mã PIN 4 số dự phòng'
                    : 'Nhập mã PIN 4 số để xác nhận xóa'}
                </span>
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                autoFocus={!canBiometric}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center text-lg tracking-[0.6em] font-bold focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          ) : hasPasswordProvider ? (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                <Lock className="w-3.5 h-3.5 text-red-500" />
                <span>Nhập mật khẩu tài khoản để xác nhận xóa</span>
              </label>
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu đăng nhập của bạn"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bạn chưa thiết lập mã PIN 4 số. Nhấn nút bên dưới để xác thực lại tài khoản Google trước khi xóa.
            </p>
          )}

          {error && (
            <p className="text-xs text-red-500 font-semibold">{error}</p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold"
            >
              {busy
                ? 'Đang xác thực...'
                : !hasPin && !hasPasswordProvider
                ? 'Xác thực Google & Xóa'
                : 'Xác nhận Xóa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
