import {
  Utensils,
  Car,
  Dumbbell,
  Home,
  ShoppingBag,
  Receipt,
  Briefcase,
  TrendingUp,
  Banknote,
  Landmark,
  Smartphone,
} from 'lucide-react';

export const DEFAULT_WALLETS = [
  { id: 'cash', label: 'Tiền mặt' },
  { id: 'bank', label: 'Ngân hàng' },
  { id: 'ewallet', label: 'Ví điện tử' },
];

export const WALLETS = [
  { id: 'cash', label: 'Tiền mặt', icon: Banknote },
  { id: 'bank', label: 'Ngân hàng', icon: Landmark },
  { id: 'ewallet', label: 'Ví điện tử', icon: Smartphone },
];

export const getWalletIcon = (id) => {
  if (id === 'bank') return Landmark;
  if (id === 'ewallet') return Smartphone;
  return Banknote;
};

export const getWalletList = (profileWallets) => {
  const base =
    Array.isArray(profileWallets) && profileWallets.length > 0
      ? profileWallets
      : DEFAULT_WALLETS;
  return base.map((w) => ({
    ...w,
    icon: getWalletIcon(w.id),
  }));
};

export const CATEGORIES = [
  {
    id: 'food',
    label: 'Ăn uống',
    type: 'expense',
    icon: Utensils,
    color: '#f97316',
    bgClass: 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
  },
  {
    id: 'transport',
    label: 'Xăng xe/Ô tô',
    type: 'expense',
    icon: Car,
    color: '#3b82f6',
    bgClass: 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
  },
  {
    id: 'sport',
    label: 'Thể thao',
    type: 'expense',
    icon: Dumbbell,
    color: '#10b981',
    bgClass: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
  },
  {
    id: 'family',
    label: 'Gia đình',
    type: 'expense',
    icon: Home,
    color: '#ec4899',
    bgClass: 'bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400',
  },
  {
    id: 'shopping',
    label: 'Mua sắm',
    type: 'expense',
    icon: ShoppingBag,
    color: '#8b5cf6',
    bgClass: 'bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
  },
  {
    id: 'bills',
    label: 'Hóa đơn',
    type: 'expense',
    icon: Receipt,
    color: '#ef4444',
    bgClass: 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400',
  },
  {
    id: 'work',
    label: 'Công việc',
    type: 'both',
    icon: Briefcase,
    color: '#06b6d4',
    bgClass: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400',
  },
  {
    id: 'income',
    label: 'Thu nhập',
    type: 'income',
    icon: TrendingUp,
    color: '#22c55e',
    bgClass: 'bg-green-100 text-green-600 dark:bg-green-950/60 dark:text-green-400',
  },
];

export const getCategoryById = (id) =>
  CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];

export const getWalletById = (id, profileWallets) => {
  const list = getWalletList(profileWallets);
  return list.find((w) => w.id === id) || list[0];
};
