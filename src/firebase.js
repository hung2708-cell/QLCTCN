import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyA74_w7_SYf7KlsOvr-lzYqwIMXKjC0VgY",
  authDomain: "qlct-7247c.firebaseapp.com",
  databaseURL: "https://qlct-7247c-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "qlct-7247c",
  storageBucket: "qlct-7247c.firebasestorage.app",
  messagingSenderId: "498946715549",
  appId: "1:498946715549:web:2eb1613429536100bf4974",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
auth.languageCode = 'vi';

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

let db;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch (error) {
  // Fallback if Firestore is already initialized (e.g., during Vite HMR)
  db = getFirestore(app);
}

export { db };
export default app;
