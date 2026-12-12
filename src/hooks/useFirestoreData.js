import { useEffect, useState, useCallback } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { DEFAULT_WALLETS } from '../constants/categories';

const DEFAULT_PROFILE = {
  displayName: '',
  email: '',
  monthlyBudget: 10000000,
  themeMode: 'light',
  accentTheme: 'blue',
  biometricEnabled: false,
  pinHash: '',
  lunarReminderEnabled: true,
  lunarRemindBefore: false,
  lunarReminderTime: '07:30',
  weatherCity: '',
  wallets: [
    { id: 'cash', label: 'Tiền mặt' },
    { id: 'bank', label: 'Ngân hàng' },
    { id: 'ewallet', label: 'Ví điện tử' },
  ],
};

export function useFirestoreData(user, onProfileLoaded) {
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [transactions, setTransactions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [wallets, setWallets] = useState(DEFAULT_WALLETS);
  const [customCategories, setCustomCategories] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [syncState, setSyncState] = useState('synced'); // 'synced' | 'pending' | 'offline'

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setProfile(DEFAULT_PROFILE);
      setTransactions([]);
      setTasks([]);
      setWallets(DEFAULT_WALLETS);
      setCustomCategories([]);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    const uid = user.uid;

    // users/{uid}/profile/main
    const profileRef = doc(db, 'users', uid, 'profile', 'main');
    const unsubProfile = onSnapshot(
      profileRef,
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.exists()) {
          const data = { ...DEFAULT_PROFILE, ...snap.data() };
          setProfile(data);
          onProfileLoaded?.(data);
        } else {
          const initial = {
            ...DEFAULT_PROFILE,
            displayName: user.displayName || 'Người dùng',
            email: user.email || '',
            themeMode: localStorage.getItem('qlct_theme_mode') || 'light',
            accentTheme: localStorage.getItem('qlct_theme_accent') || 'blue',
            createdAt: new Date().toISOString(),
          };
          setProfile(initial);
          setDoc(profileRef, initial, { merge: true }).catch(() => {});
        }
        if (!navigator.onLine) {
          setSyncState('offline');
        } else if (snap.metadata.hasPendingWrites) {
          setSyncState('pending');
        } else {
          setSyncState('synced');
        }
      },
      () => {
        setSyncState(navigator.onLine ? 'synced' : 'offline');
      }
    );

    // users/{uid}/transactions
    const txQuery = query(
      collection(db, 'users', uid, 'transactions'),
      orderBy('date', 'desc')
    );
    const unsubTx = onSnapshot(
      txQuery,
      { includeMetadataChanges: true },
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTransactions(list);
        setLoadingData(false);
        if (!navigator.onLine) {
          setSyncState('offline');
        } else if (snap.metadata.hasPendingWrites) {
          setSyncState('pending');
        } else {
          setSyncState('synced');
        }
      },
      () => {
        setLoadingData(false);
      }
    );

    // users/{uid}/tasks
    const taskQuery = query(
      collection(db, 'users', uid, 'tasks'),
      orderBy('dueDate', 'asc')
    );
    const unsubTasks = onSnapshot(
      taskQuery,
      { includeMetadataChanges: true },
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTasks(list);
      },
      () => {}
    );

    // users/{uid}/wallets
    const walletsQuery = query(
      collection(db, 'users', uid, 'wallets'),
      orderBy('order', 'asc')
    );
    const unsubWallets = onSnapshot(
      walletsQuery,
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.empty) {
          // Seed 5 default wallets into users/{uid}/wallets
          const batch = writeBatch(db);
          DEFAULT_WALLETS.forEach((w) => {
            batch.set(doc(db, 'users', uid, 'wallets', w.id), w, { merge: true });
          });
          batch.commit().catch(() => {});
          setWallets(DEFAULT_WALLETS);
        } else {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setWallets(list);
        }
      },
      () => {}
    );

    // users/{uid}/categories
    const categoriesQuery = query(collection(db, 'users', uid, 'categories'));
    const unsubCategories = onSnapshot(
      categoriesQuery,
      { includeMetadataChanges: true },
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCustomCategories(list);
      },
      () => {}
    );

    return () => {
      unsubProfile();
      unsubTx();
      unsubTasks();
      unsubWallets();
      unsubCategories();
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!isOnline) setSyncState('offline');
    else if (syncState === 'offline') setSyncState('synced');
  }, [isOnline]);

  const updateUserProfile = useCallback(
    async (partial) => {
      if (!user?.uid) return;
      const profileRef = doc(db, 'users', user.uid, 'profile', 'main');
      setProfile((prev) => ({ ...prev, ...partial }));
      await setDoc(profileRef, partial, { merge: true });
    },
    [user?.uid]
  );

  const addTransaction = useCallback(
    async (txData) => {
      if (!user?.uid) return;
      await addDoc(collection(db, 'users', user.uid, 'transactions'), {
        ...txData,
        createdAt: new Date().toISOString(),
      });
    },
    [user?.uid]
  );

  const updateTransaction = useCallback(
    async (id, txData) => {
      if (!user?.uid || !id) return;
      await updateDoc(doc(db, 'users', user.uid, 'transactions', id), {
        ...txData,
        updatedAt: new Date().toISOString(),
      });
    },
    [user?.uid]
  );

  const deleteTransaction = useCallback(
    async (id) => {
      if (!user?.uid || !id) return;
      await deleteDoc(doc(db, 'users', user.uid, 'transactions', id));
    },
    [user?.uid]
  );

  const restoreTransaction = useCallback(
    async (tx) => {
      if (!user?.uid || !tx) return;
      const { id, ...rest } = tx;
      if (id) {
        await setDoc(doc(db, 'users', user.uid, 'transactions', id), rest);
      } else {
        await addDoc(collection(db, 'users', user.uid, 'transactions'), rest);
      }
    },
    [user?.uid]
  );

  const addTask = useCallback(
    async (taskData) => {
      if (!user?.uid) return;
      await addDoc(collection(db, 'users', user.uid, 'tasks'), {
        ...taskData,
        completed: false,
        notified: false,
        createdAt: new Date().toISOString(),
      });
    },
    [user?.uid]
  );

  const updateTask = useCallback(
    async (id, taskData) => {
      if (!user?.uid || !id) return;
      await updateDoc(doc(db, 'users', user.uid, 'tasks', id), {
        ...taskData,
        updatedAt: new Date().toISOString(),
      });
    },
    [user?.uid]
  );

  const deleteTask = useCallback(
    async (id) => {
      if (!user?.uid || !id) return;
      await deleteDoc(doc(db, 'users', user.uid, 'tasks', id));
    },
    [user?.uid]
  );

  const restoreTask = useCallback(
    async (task) => {
      if (!user?.uid || !task) return;
      const { id, ...rest } = task;
      if (id) {
        await setDoc(doc(db, 'users', user.uid, 'tasks', id), rest);
      } else {
        await addDoc(collection(db, 'users', user.uid, 'tasks'), rest);
      }
    },
    [user?.uid]
  );

  const clearAllUserData = useCallback(async () => {
    if (!user?.uid) return;
    const uid = user.uid;
    const [txSnap, taskSnap] = await Promise.all([
      getDocs(collection(db, 'users', uid, 'transactions')),
      getDocs(collection(db, 'users', uid, 'tasks')),
    ]);

    const refs = [
      ...txSnap.docs.map((d) => d.ref),
      ...taskSnap.docs.map((d) => d.ref),
    ];

    // Firestore batch limit is 500 operations per batch
    for (let i = 0; i < refs.length; i += 450) {
      const batch = writeBatch(db);
      refs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  }, [user?.uid]);

  const saveWallet = useCallback(
    async (walletData) => {
      if (!user?.uid) return;
      const uid = user.uid;
      const id = walletData.id || `wallet_${Date.now()}`;
      const payload = {
        id,
        label: walletData.label?.trim() || 'Ví mới',
        iconName: walletData.iconName || 'Wallet',
        colorId: walletData.colorId || 'blue',
        initialBalance: Number(walletData.initialBalance) || 0,
        includeInTotal: walletData.includeInTotal !== false,
        order: walletData.order ?? Date.now(),
      };
      await setDoc(doc(db, 'users', uid, 'wallets', id), payload, { merge: true });
      return payload;
    },
    [user?.uid]
  );

  const deleteWallet = useCallback(
    async (id) => {
      if (!user?.uid || !id) return;
      await deleteDoc(doc(db, 'users', user.uid, 'wallets', id));
    },
    [user?.uid]
  );

  const saveCustomCategory = useCallback(
    async (catData) => {
      if (!user?.uid) return;
      const uid = user.uid;
      const id = catData.id || `cat_${Date.now()}`;
      const payload = {
        id,
        label: catData.label?.trim() || 'Danh mục mới',
        type: catData.type === 'income' ? 'income' : 'expense',
        iconName: catData.iconName || 'MoreHorizontal',
        colorId: catData.colorId || 'blue',
        custom: true,
      };
      await setDoc(doc(db, 'users', uid, 'categories', id), payload, { merge: true });
      return payload;
    },
    [user?.uid]
  );

  const deleteCustomCategory = useCallback(
    async (id) => {
      if (!user?.uid || !id) return;
      await deleteDoc(doc(db, 'users', user.uid, 'categories', id));
    },
    [user?.uid]
  );

  const restoreBackupData = useCallback(
    async (backup) => {
      if (!user?.uid || !backup) throw new Error('Dữ liệu sao lưu không hợp lệ.');
      const uid = user.uid;
      const batch = writeBatch(db);

      if (backup.profile && typeof backup.profile === 'object') {
        const { displayName, monthlyBudget, themeMode, accentTheme } = backup.profile;
        batch.set(
          doc(db, 'users', uid, 'profile', 'main'),
          {
            ...(displayName ? { displayName } : {}),
            ...(monthlyBudget ? { monthlyBudget } : {}),
            ...(themeMode ? { themeMode } : {}),
            ...(accentTheme ? { accentTheme } : {}),
          },
          { merge: true }
        );
      }

      if (Array.isArray(backup.transactions)) {
        backup.transactions.forEach((tx) => {
          const ref = tx.id
            ? doc(db, 'users', uid, 'transactions', tx.id)
            : doc(collection(db, 'users', uid, 'transactions'));
          const { id, ...rest } = tx;
          batch.set(ref, rest, { merge: true });
        });
      }

      if (Array.isArray(backup.tasks)) {
        backup.tasks.forEach((task) => {
          const ref = task.id
            ? doc(db, 'users', uid, 'tasks', task.id)
            : doc(collection(db, 'users', uid, 'tasks'));
          const { id, ...rest } = task;
          batch.set(ref, rest, { merge: true });
        });
      }

      await batch.commit();
    },
    [user?.uid]
  );

  return {
    profile,
    transactions,
    tasks,
    wallets,
    customCategories,
    loadingData,
    isOnline,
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
    deleteCustomCategory,
    restoreBackupData,
  };
}
