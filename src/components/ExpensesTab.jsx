import React, { useMemo, useState } from 'react';
import {
  Search,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Filter,
  Wallet as WalletIcon,
  ArrowRightLeft,
  ArrowDownRight,
  ArrowUpRight,
  Trash2,
  Plus,
  EyeOff,
} from 'lucide-react';
import SwipeToDeleteItem from './SwipeToDeleteItem';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import {
  getAllCategories,
  getCategoryById,
  getWalletById,
  getWalletList,
} from '../constants/categories';
import {
  formatVND,
  formatDateTimeVN,
  getMonthKey,
  formatMonthLabel,
} from '../utils/format';
import { formatLunarShort } from '../utils/lunarCalendar';

const getPrevMonthKey = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return '';
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
};

export default function ExpensesTab({
  transactions,
  monthlyBudget,
  wallets: firestoreWallets,
  customCategories = [],
  onEditTransaction,
  onDeleteTransaction,
  onOpenWalletModal,
  onQuickAdd,
}) {
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthKey(new Date()));
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const walletList = useMemo(() => getWalletList(firestoreWallets), [firestoreWallets]);
  const allCategories = useMemo(
    () => getAllCategories(customCategories),
    [customCategories]
  );

  const availableMonths = useMemo(() => {
    const set = new Set([getMonthKey(new Date())]);
    transactions.forEach((tx) => {
      const mk = getMonthKey(tx.date);
      if (mk) set.add(mk);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  // Individual wallet balances (initialBalance + transactions) + total net balance
  const { totalBalance, walletBalances } = useMemo(() => {
    const balances = {};
    walletList.forEach((w) => {
      balances[w.id] = Number(w.initialBalance) || 0;
    });

    transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      const wId = tx.wallet || 'cash';
      if (tx.type === 'income') {
        balances[wId] = (balances[wId] || 0) + amt;
      } else if (tx.type === 'transfer') {
        const destId = tx.toWallet || 'bank';
        balances[wId] = (balances[wId] || 0) - amt;
        balances[destId] = (balances[destId] || 0) + amt;
      } else {
        balances[wId] = (balances[wId] || 0) - amt;
      }
    });

    const total = walletList.reduce((sum, w) => {
      if (w.includeInTotal === false) return sum;
      return sum + (balances[w.id] || 0);
    }, 0);

    return { totalBalance: total, walletBalances: balances };
  }, [transactions, walletList]);

  const monthTransactions = useMemo(() => {
    return transactions.filter((tx) => getMonthKey(tx.date) === selectedMonth);
  }, [transactions, selectedMonth]);

  // Monthly Income & Expense (excluding internal transfers)
  const { monthIncome, monthExpense } = useMemo(() => {
    return monthTransactions.reduce(
      (acc, tx) => {
        if (tx.type === 'transfer') return acc;
        const amt = Number(tx.amount) || 0;
        if (tx.type === 'income') acc.monthIncome += amt;
        else acc.monthExpense += amt;
        return acc;
      },
      { monthIncome: 0, monthExpense: 0 }
    );
  }, [monthTransactions]);

  // Compare with same period last month
  const momComparison = useMemo(() => {
    const prevKey = getPrevMonthKey(selectedMonth);
    if (!prevKey) return null;

    const currentMonthKey = getMonthKey(new Date());
    const isCurrentMonth = selectedMonth === currentMonthKey;
    const cutoffDay = isCurrentMonth ? new Date().getDate() : 31;

    const prevExpense = transactions
      .filter((tx) => {
        if (tx.type !== 'expense' || getMonthKey(tx.date) !== prevKey) return false;
        if (!isCurrentMonth) return true;
        const d = new Date(tx.date);
        return !Number.isNaN(d.getTime()) && d.getDate() <= cutoffDay;
      })
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    if (prevExpense <= 0) return null;
    const diffPct = Math.round(((monthExpense - prevExpense) / prevExpense) * 100);
    return {
      diffPct,
      prevExpense,
    };
  }, [transactions, selectedMonth, monthExpense]);

  const budgetLimit = Number(monthlyBudget) || 0;
  const budgetPercent =
    budgetLimit > 0 ? Math.min(100, Math.round((monthExpense / budgetLimit) * 100)) : 0;
  const isOverBudget = budgetLimit > 0 && monthExpense > budgetLimit;
  const isNearBudget = budgetLimit > 0 && !isOverBudget && budgetPercent >= 80;

  const pieData = useMemo(() => {
    const map = {};
    monthTransactions
      .filter((tx) => tx.type === 'expense')
      .forEach((tx) => {
        const catId = tx.category || 'food';
        map[catId] = (map[catId] || 0) + (Number(tx.amount) || 0);
      });

    return Object.entries(map)
      .map(([catId, value]) => {
        const cat = getCategoryById(catId, customCategories);
        return {
          id: catId,
          name: cat.label,
          value,
          color: cat.color,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [monthTransactions, customCategories]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthTransactions.filter((tx) => {
      if (selectedCategory !== 'all' && tx.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const cat =
        tx.type === 'transfer'
          ? 'chuyển tiền'
          : getCategoryById(tx.category, customCategories).label.toLowerCase();
      const wallet = getWalletById(tx.wallet, firestoreWallets).label.toLowerCase();
      const toWallet = tx.toWallet
        ? getWalletById(tx.toWallet, firestoreWallets).label.toLowerCase()
        : '';
      const note = (tx.note || '').toLowerCase();
      return (
        cat.includes(q) ||
        wallet.includes(q) ||
        toWallet.includes(q) ||
        note.includes(q)
      );
    });
  }, [monthTransactions, selectedCategory, searchQuery, firestoreWallets, customCategories]);

  const searchTotals = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, tx) => {
        const amt = Number(tx.amount) || 0;
        if (tx.type === 'income') acc.income += amt;
        else if (tx.type === 'expense') acc.expense += amt;
        return acc;
      },
      { income: 0, expense: 0 }
    );
  }, [filteredTransactions]);

  const isFiltering = Boolean(searchQuery.trim() || selectedCategory !== 'all');

  return (
    <div className="space-y-4 pb-6">
      {/* Overview Card */}
      <div className="rounded-3xl bg-gradient-to-br from-accent-600 via-accent-600 to-accent-800 text-white p-5 shadow-lg shadow-accent-600/25">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-white/80 flex items-center gap-1.5">
              <WalletIcon className="w-3.5 h-3.5" />
              <span>Tổng số dư các ví</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
              {formatVND(totalBalance)}
            </h2>
          </div>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-white/15 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-xl border border-white/20 focus:outline-none"
            aria-label="Chọn tháng"
          >
            {availableMonths.map((mk) => (
              <option key={mk} value={mk} className="text-slate-900">
                {formatMonthLabel(mk)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="rounded-2xl bg-white/12 backdrop-blur-sm p-3 border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-200 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Tổng thu tháng</span>
            </div>
            <p className="text-base font-bold mt-1 truncate">{formatVND(monthIncome)}</p>
          </div>

          <div className="rounded-2xl bg-white/12 backdrop-blur-sm p-3 border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-rose-200 font-medium">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Tổng chi tháng</span>
            </div>
            <p className="text-base font-bold mt-1 truncate">{formatVND(monthExpense)}</p>
          </div>
        </div>

        {/* Month-over-Month Comparison Badge */}
        {momComparison && (
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold">
            {momComparison.diffPct < 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-100 border border-emerald-300/30">
                <ArrowDownRight className="w-3.5 h-3.5" />
                Giảm {Math.abs(momComparison.diffPct)}% so với cùng kỳ tháng trước
              </span>
            ) : momComparison.diffPct > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-400/20 text-rose-100 border border-rose-300/30">
                <ArrowUpRight className="w-3.5 h-3.5" />
                Tăng {momComparison.diffPct}% so với cùng kỳ tháng trước
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 text-white/90">
                Chi tiêu tương đương cùng kỳ tháng trước
              </span>
            )}
          </div>
        )}

        {/* Budget Progress Bar */}
        {budgetLimit > 0 && (
          <div className="mt-4 pt-3 border-t border-white/15">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-white/85 font-medium flex items-center gap-1">
                {(isOverBudget || isNearBudget) && (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                )}
                Hạn mức tháng: {formatVND(budgetLimit)}
              </span>
              <span className="font-bold">
                {Math.round((monthExpense / budgetLimit) * 100)}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-black/25 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isOverBudget
                    ? 'bg-red-400'
                    : isNearBudget
                    ? 'bg-amber-300'
                    : 'bg-emerald-300'
                }`}
                style={{ width: `${budgetPercent}%` }}
              />
            </div>
            {isOverBudget && (
              <p className="text-[11px] text-red-200 font-medium mt-1.5">
                Cảnh báo: Bạn đã chi vượt hạn mức {formatVND(monthExpense - budgetLimit)}!
              </p>
            )}
            {isNearBudget && (
              <p className="text-[11px] text-amber-200 font-medium mt-1.5">
                Lưu ý: Bạn sắp chạm hạn mức chi tiêu tháng này.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Multi-Wallet Balances Strip */}
      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
        {walletList.map((w) => {
          const Icon = w.icon;
          const bal = walletBalances[w.id] || 0;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => onOpenWalletModal?.(w)}
              className="shrink-0 min-w-[140px] text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 shadow-xs hover:border-accent-300 dark:hover:border-accent-700 transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 min-w-0">
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: w.color }} />
                  <span className="truncate">{w.label}</span>
                </span>
                {!w.includeInTotal && (
                  <EyeOff className="w-3 h-3 text-slate-400 shrink-0" title="Ẩn khỏi tổng số dư" />
                )}
              </div>
              <p
                className={`text-sm font-extrabold mt-1 truncate ${
                  bal < 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatVND(bal)}
              </p>
            </button>
          );
        })}

        {onOpenWalletModal && (
          <button
            type="button"
            onClick={() => onOpenWalletModal(null)}
            className="shrink-0 h-[62px] px-3.5 rounded-2xl border border-dashed border-accent-400 bg-accent-50/40 dark:bg-accent-950/20 text-accent-600 dark:text-accent-400 text-xs font-bold flex items-center gap-1.5 hover:bg-accent-50 dark:hover:bg-accent-950/40 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm ví mới</span>
          </button>
        )}
      </div>

      {/* Expense Breakdown Pie Chart */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
          Cơ cấu chi tiêu ({formatMonthLabel(selectedMonth)})
        </h3>

        {pieData.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-xs text-slate-400">Chưa có khoản chi nào trong tháng này.</p>
            <button
              type="button"
              onClick={onQuickAdd}
              className="mt-2.5 text-xs font-semibold text-accent-600 dark:text-accent-400 hover:underline"
            >
              + Thêm giao dịch đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={70}
                    paddingAngle={3}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatVND(value)}
                    contentStyle={{
                      borderRadius: '12px',
                      border: 'none',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2">
              {pieData.map((item) => {
                const pct =
                  monthExpense > 0 ? Math.round((item.value / monthExpense) * 100) : 0;
                return (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="text-slate-400">{pct}%</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatVND(item.value)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm ghi chú, danh mục, ví tiền..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-accent-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1 ${
              selectedCategory === 'all'
                ? 'bg-accent-600 text-white border-accent-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            <Filter className="w-3 h-3" />
            <span>Tất cả</span>
          </button>

          {allCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                selectedCategory === cat.id
                  ? 'bg-accent-600 text-white border-accent-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Results Summary Total */}
        {isFiltering && (
          <div className="rounded-2xl bg-accent-50 dark:bg-accent-950/40 border border-accent-200/70 dark:border-accent-800/50 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-accent-800 dark:text-accent-200">
              Kết quả: {filteredTransactions.length} giao dịch
            </span>
            <div className="flex items-center gap-2 font-bold">
              {searchTotals.expense > 0 && (
                <span className="text-red-600 dark:text-red-400">
                  Chi: {formatVND(searchTotals.expense)}
                </span>
              )}
              {searchTotals.income > 0 && (
                <span className="text-emerald-600 dark:text-emerald-400">
                  Thu: {formatVND(searchTotals.income)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Lịch sử giao dịch
          </h3>
          <span className="text-xs text-slate-400">
            {filteredTransactions.length} giao dịch
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Không tìm thấy giao dịch phù hợp.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTransactions.map((tx) => {
              const isTransfer = tx.type === 'transfer';
              const isIncome = tx.type === 'income';
              const cat = getCategoryById(tx.category, customCategories);
              const fromWallet = getWalletById(tx.wallet, firestoreWallets);
              const destWallet = tx.toWallet
                ? getWalletById(tx.toWallet, firestoreWallets)
                : null;
              const Icon = isTransfer ? ArrowRightLeft : cat.icon;

              return (
                <SwipeToDeleteItem
                  key={tx.id}
                  onDelete={() => onDeleteTransaction?.(tx)}
                >
                  <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3.5 flex items-center gap-3 hover:border-accent-300 dark:hover:border-accent-700 transition-all">
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left active:scale-[0.99] transition-transform"
                    >
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                          isTransfer
                            ? 'bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400'
                            : cat.bgClass
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {tx.note || (isTransfer ? 'Chuyển tiền nội bộ' : cat.label)}
                          </p>
                          <span
                            className={`text-sm font-extrabold shrink-0 ${
                              isTransfer
                                ? 'text-sky-600 dark:text-sky-400'
                                : isIncome
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {isTransfer ? '' : isIncome ? '+' : '-'}
                            {formatVND(tx.amount)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-slate-400">
                          <span className="truncate">
                            {isTransfer
                              ? `${fromWallet.label} → ${destWallet?.label || ''}`
                              : `${cat.label} • ${fromWallet.label}`}
                          </span>
                          <span className="shrink-0">
                            {formatDateTimeVN(tx.date)} • {formatLunarShort(tx.date)}
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteTransaction?.(tx);
                      }}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
                      title="Xóa nhanh"
                      aria-label="Xóa giao dịch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </SwipeToDeleteItem>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
