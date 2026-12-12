import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

const AuthContext = createContext(null);

export const mapAuthError = (error) => {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Địa chỉ email không hợp lệ.';
    case 'auth/user-disabled':
      return 'Tài khoản này đã bị vô hiệu hóa.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email hoặc mật khẩu không chính xác.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký tài khoản khác.';
    case 'auth/weak-password':
      return 'Mật khẩu quá yếu (cần tối thiểu 6 ký tự).';
    case 'auth/popup-closed-by-user':
      return 'Bạn đã đóng cửa sổ đăng nhập Google.';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng. Vui lòng kiểm tra internet.';
    case 'auth/too-many-requests':
      return 'Thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.';
    case 'auth/operation-not-allowed':
      return 'Phương thức đăng nhập Email/Mật khẩu chưa được bật trên Firebase Console (Authentication → Sign-in method).';
    case 'auth/unauthorized-domain':
      return 'Tên miền/IP hiện tại chưa được cấp phép trong Firebase Console (Authentication → Settings → Authorized domains).';
    default:
      return error?.message || 'Đã xảy ra lỗi xác thực. Vui lòng thử lại.';
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsub;
  }, []);

  const loginWithEmail = (email, password) =>
    signInWithEmailAndPassword(auth, email.trim(), password);

  const registerWithEmail = async (fullName, email, password) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (fullName?.trim()) {
      await updateProfile(cred.user, { displayName: fullName.trim() });
    }
    return cred;
  };

  const loginWithGoogle = () => signInWithPopup(auth, googleProvider);

  const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim());

  const logout = () => signOut(auth);

  const hasPasswordProvider = Boolean(
    auth.currentUser?.providerData?.some((p) => p.providerId === 'password')
  );

  const reauthenticateUser = async (password) => {
    const current = auth.currentUser;
    if (!current) throw new Error('Chưa đăng nhập.');
    const usesPassword = current.providerData?.some((p) => p.providerId === 'password');
    if (usesPassword) {
      if (!password) throw new Error('Vui lòng nhập mật khẩu tài khoản.');
      const cred = EmailAuthProvider.credential(current.email, password);
      await reauthenticateWithCredential(current, cred);
      return true;
    }
    await reauthenticateWithPopup(current, googleProvider);
    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        hasPasswordProvider,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        reauthenticateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
