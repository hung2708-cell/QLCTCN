import React, { useEffect, useState } from 'react';
import { Fingerprint, Delete, ShieldCheck, LogOut } from 'lucide-react';
import {
  hashPin,
  verifyBiometricCredential,
  hasStoredBiometric,
} from '../utils/biometrics';

export default function LockScreen({ user, pinHash, onUnlock, onLogout }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);

  const canUseBiometric = hasStoredBiometric(user?.uid);

  const triggerBiometric = async () => {
    if (!canUseBiometric || biometricBusy) return;
    setBiometricBusy(true);
    setError('');
    try {
      const ok = await verifyBiometricCredential(user.uid);
      if (ok) {
        onUnlock();
      }
    } catch {
      setError('Xác thực sinh trắc học không thành công. Vui lòng nhập mã PIN 4 số.');
    } finally {
      setBiometricBusy(false);
    }
  };

  useEffect(() => {
    if (canUseBiometric) {
      const timer = setTimeout(() => {
        triggerBiometric();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDigit = async (digit) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');

    if (next.length === 4) {
      const hashed = await hashPin(next);
      const localPinHash = localStorage.getItem(`qlct_pin_hash_${user?.uid}`);
      const targetHash = pinHash || localPinHash;

      if (targetHash && hashed === targetHash) {
        onUnlock();
      } else {
        setShake(true);
        setError('Mã PIN không đúng. Vui lòng thử lại.');
        setTimeout(() => {
          setShake(false);
          setPin('');
        }, 400);
      }
    }
  };

  const handleBackspace = () => {
    setPin((p) => p.slice(0, -1));
    setError('');
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] w-full bg-slate-950 text-white flex flex-col justify-between px-6 py-8 safe-top safe-bottom select-none">
      {/* Top Info */}
      <div className="flex flex-col items-center text-center mt-4">
        <div className="w-16 h-16 rounded-3xl bg-accent-600/20 border border-accent-500/40 flex items-center justify-center text-accent-400 mb-4">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold tracking-tight">Ứng dụng đang khóa</h2>
        <p className="text-xs text-slate-400 mt-1">
          {user?.displayName || user?.email}
        </p>

        {/* PIN Dots */}
        <div className={`flex items-center gap-4 mt-7 ${shake ? 'animate-shake' : ''}`}>
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full transition-all duration-150 ${
                idx < pin.length
                  ? 'bg-accent-500 scale-110 shadow-[0_0_12px_rgba(59,130,246,0.6)]'
                  : 'bg-slate-800 border border-slate-700'
              }`}
            />
          ))}
        </div>

        <p className="text-xs text-red-400 mt-3 min-h-[18px]">{error}</p>
      </div>

      {/* Numeric Keypad */}
      <div className="w-full max-w-xs mx-auto">
        <div className="grid grid-cols-3 gap-3.5">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleDigit(k)}
              className="h-16 rounded-2xl bg-slate-900 hover:bg-slate-800 active:bg-accent-600 active:scale-95 text-2xl font-semibold transition-all border border-slate-800/80"
            >
              {k}
            </button>
          ))}

          <button
            type="button"
            onClick={triggerBiometric}
            disabled={!canUseBiometric || biometricBusy}
            className={`h-16 rounded-2xl flex items-center justify-center transition-all border ${
              canUseBiometric
                ? 'bg-accent-600/20 border-accent-500/40 text-accent-400 active:scale-95'
                : 'bg-slate-900/40 border-slate-800/40 text-slate-600 cursor-not-allowed'
            }`}
            aria-label="Mở khóa bằng vân tay hoặc khuôn mặt"
          >
            <Fingerprint className="w-7 h-7" />
          </button>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-16 rounded-2xl bg-slate-900 hover:bg-slate-800 active:bg-accent-600 active:scale-95 text-2xl font-semibold transition-all border border-slate-800/80"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            className="h-16 rounded-2xl bg-slate-900/80 hover:bg-slate-800 active:scale-95 flex items-center justify-center text-slate-300 border border-slate-800/80 transition-all"
            aria-label="Xóa số"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full mt-6 py-2.5 text-xs font-medium text-slate-400 hover:text-white flex items-center justify-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Đăng xuất tài khoản</span>
        </button>
      </div>
    </div>
  );
}
