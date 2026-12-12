import { getCategoryById, getWalletById } from '../constants/categories';
import { formatDateTimeVN } from './format';

const escapeCsv = (val) => {
  const str = String(val ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportTransactionsCSV = (transactions = []) => {
  const headers = [
    'Ngày giờ',
    'Loại',
    'Danh mục',
    'Ví tiền',
    'Số tiền (VNĐ)',
    'Ghi chú',
  ];

  const rows = transactions.map((tx) => {
    const cat = getCategoryById(tx.category);
    const wallet = getWalletById(tx.wallet);
    return [
      formatDateTimeVN(tx.date),
      tx.type === 'income' ? 'Thu nhập' : 'Chi tiêu',
      cat.label,
      wallet.label,
      tx.amount,
      tx.note || '',
    ].map(escapeCsv);
  });

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bao-cao-chi-tieu-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const exportBackupJSON = ({ profile, transactions, tasks }) => {
  const payload = {
    app: 'SoChiTieuNhacViec',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
    transactions,
    tasks,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sao-luu-du-lieu-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
