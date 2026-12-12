import {
  Utensils,
  Car,
  Fuel,
  Trophy,
  Home,
  ShoppingBag,
  Receipt,
  Briefcase,
  HeartPulse,
  Gift,
  Wrench,
  MoreHorizontal,
  Banknote,
  Award,
  RotateCcw,
  TrendingUp,
  Landmark,
  Smartphone,
  CreditCard,
  PiggyBank,
  Wallet,
  Coffee,
  BookOpen,
  Plane,
  Gamepad2,
} from 'lucide-react';

export const ICON_MAP = {
  Utensils,
  Car,
  Fuel,
  Trophy,
  Home,
  ShoppingBag,
  Receipt,
  Briefcase,
  HeartPulse,
  Gift,
  Wrench,
  MoreHorizontal,
  Banknote,
  Award,
  RotateCcw,
  TrendingUp,
  Landmark,
  Smartphone,
  CreditCard,
  PiggyBank,
  Wallet,
  Coffee,
  BookOpen,
  Plane,
  Gamepad2,
};

export const SELECTABLE_WALLET_ICONS = [
  'Banknote',
  'Landmark',
  'Smartphone',
  'CreditCard',
  'PiggyBank',
  'Wallet',
  'Briefcase',
  'Gift',
];

export const SELECTABLE_CATEGORY_ICONS = [
  'Utensils',
  'Car',
  'Trophy',
  'Home',
  'ShoppingBag',
  'Receipt',
  'Briefcase',
  'HeartPulse',
  'Gift',
  'Wrench',
  'Coffee',
  'BookOpen',
  'Plane',
  'Gamepad2',
  'Banknote',
  'Award',
];

export const COLOR_PALETTE = [
  {
    id: 'orange',
    label: 'Cam',
    hex: '#f97316',
    bgClass: 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
  },
  {
    id: 'blue',
    label: 'Xanh dương',
    hex: '#3b82f6',
    bgClass: 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
  },
  {
    id: 'green',
    label: 'Xanh lá',
    hex: '#16a34a',
    bgClass: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
  },
  {
    id: 'rose',
    label: 'Hồng đỏ',
    hex: '#f43f5e',
    bgClass: 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
  },
  {
    id: 'purple',
    label: 'Tím',
    hex: '#8b5cf6',
    bgClass: 'bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
  },
  {
    id: 'amber',
    label: 'Vàng hổ phách',
    hex: '#d97706',
    bgClass: 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
  },
  {
    id: 'indigo',
    label: 'Xanh chàm',
    hex: '#4f46e5',
    bgClass: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
  },
  {
    id: 'red',
    label: 'Đỏ tươi',
    hex: '#ef4444',
    bgClass: 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400',
  },
  {
    id: 'pink',
    label: 'Hồng phấn',
    hex: '#ec4899',
    bgClass: 'bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400',
  },
  {
    id: 'teal',
    label: 'Xanh ngọc',
    hex: '#0d9488',
    bgClass: 'bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
  },
  {
    id: 'slate',
    label: 'Xám xanh',
    hex: '#64748b',
    bgClass: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
];

export const getColorById = (colorId) =>
  COLOR_PALETTE.find((c) => c.id === colorId || c.hex === colorId) || COLOR_PALETTE[0];

export const getIconComponent = (iconName, fallback = Wallet) =>
  ICON_MAP[iconName] || fallback;

export const DEFAULT_WALLETS = [
  {
    id: 'cash',
    label: 'Tiền mặt',
    iconName: 'Banknote',
    colorId: 'green',
    initialBalance: 0,
    includeInTotal: true,
    order: 1,
  },
  {
    id: 'bank',
    label: 'Tài khoản Ngân hàng',
    iconName: 'Landmark',
    colorId: 'blue',
    initialBalance: 0,
    includeInTotal: true,
    order: 2,
  },
  {
    id: 'ewallet',
    label: 'Ví điện tử',
    iconName: 'Smartphone',
    colorId: 'purple',
    initialBalance: 0,
    includeInTotal: true,
    order: 3,
  },
  {
    id: 'credit',
    label: 'Thẻ tín dụng',
    iconName: 'CreditCard',
    colorId: 'orange',
    initialBalance: 0,
    includeInTotal: true,
    order: 4,
  },
  {
    id: 'savings',
    label: 'Quỹ tiết kiệm',
    iconName: 'PiggyBank',
    colorId: 'amber',
    initialBalance: 0,
    includeInTotal: true,
    order: 5,
  },
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  { id: 'food', label: 'Ăn uống', type: 'expense', iconName: 'Utensils', colorId: 'orange' },
  { id: 'transport', label: 'Xăng xe/Ô tô', type: 'expense', iconName: 'Car', colorId: 'blue' },
  { id: 'sport', label: 'Thể thao', type: 'expense', iconName: 'Trophy', colorId: 'green' },
  { id: 'family', label: 'Gia đình', type: 'expense', iconName: 'Home', colorId: 'rose' },
  { id: 'shopping', label: 'Mua sắm', type: 'expense', iconName: 'ShoppingBag', colorId: 'purple' },
  { id: 'bills', label: 'Hóa đơn', type: 'expense', iconName: 'Receipt', colorId: 'amber' },
  { id: 'work', label: 'Công việc', type: 'expense', iconName: 'Briefcase', colorId: 'indigo' },
  { id: 'health', label: 'Y tế/Sức khỏe', type: 'expense', iconName: 'HeartPulse', colorId: 'red' },
  { id: 'gift', label: 'Hiếu hỉ/Quà tặng', type: 'expense', iconName: 'Gift', colorId: 'pink' },
  { id: 'repair', label: 'Bảo dưỡng/Sửa chữa', type: 'expense', iconName: 'Wrench', colorId: 'slate' },
  { id: 'other_expense', label: 'Khác', type: 'expense', iconName: 'MoreHorizontal', colorId: 'slate', isOther: true },
];

export const DEFAULT_INCOME_CATEGORIES = [
  { id: 'salary', label: 'Lương', type: 'income', iconName: 'Banknote', colorId: 'green' },
  { id: 'bonus', label: 'Thưởng', type: 'income', iconName: 'Award', colorId: 'amber' },
  { id: 'debt_return', label: 'Thu nợ/Hoàn tiền', type: 'income', iconName: 'RotateCcw', colorId: 'teal' },
  { id: 'interest', label: 'Lãi tiết kiệm', type: 'income', iconName: 'TrendingUp', colorId: 'blue' },
  { id: 'other_income', label: 'Khác', type: 'income', iconName: 'MoreHorizontal', colorId: 'slate', isOther: true },
];

export const CATEGORIES = [
  ...DEFAULT_EXPENSE_CATEGORIES,
  ...DEFAULT_INCOME_CATEGORIES,
];

const hydrateCategory = (cat) => {
  const colorObj = getColorById(cat.colorId || cat.color);
  return {
    ...cat,
    icon: getIconComponent(cat.iconName, MoreHorizontal),
    color: colorObj.hex,
    bgClass: colorObj.bgClass,
  };
};

export const getCategoriesForType = (type, customCategories = []) => {
  const builtIn =
    type === 'income' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;
  const nonOtherBuiltIn = builtIn.filter((c) => !c.isOther);
  const otherItem = builtIn.find((c) => c.isOther);

  const customFiltered = (customCategories || []).filter((c) => c.type === type);
  const combined = [...nonOtherBuiltIn, ...customFiltered];
  if (otherItem) combined.push(otherItem);

  return combined.map(hydrateCategory);
};

export const getAllCategories = (customCategories = []) => {
  const map = new Map();
  [...CATEGORIES, ...(customCategories || [])].forEach((c) => {
    map.set(c.id, hydrateCategory(c));
  });
  return Array.from(map.values());
};

export const getCategoryById = (id, customCategories = []) => {
  if (id === 'income') {
    return hydrateCategory(DEFAULT_INCOME_CATEGORIES[0]);
  }
  const found =
    (customCategories || []).find((c) => c.id === id) ||
    CATEGORIES.find((c) => c.id === id);
  return hydrateCategory(found || DEFAULT_EXPENSE_CATEGORIES[0]);
};

export const getWalletList = (walletsFromFirestore = []) => {
  const source =
    Array.isArray(walletsFromFirestore) && walletsFromFirestore.length > 0
      ? walletsFromFirestore
      : DEFAULT_WALLETS;
  return source.map((w) => {
    const colorObj = getColorById(w.colorId || 'blue');
    return {
      ...w,
      initialBalance: Number(w.initialBalance) || 0,
      includeInTotal: w.includeInTotal !== false,
      icon: getIconComponent(w.iconName, Wallet),
      color: colorObj.hex,
      bgClass: colorObj.bgClass,
    };
  });
};

export const getWalletById = (id, walletsFromFirestore = []) => {
  const list = getWalletList(walletsFromFirestore);
  return list.find((w) => w.id === id) || list[0];
};
