// Phân tích câu nói tiếng Việt tự nhiên thành dữ liệu giao dịch
// VD: "Đổ xăng 70 nghìn", "Ăn sáng 35k", "Nhận lương 15 triệu", "Trà sữa 45.000"

const CATEGORY_KEYWORDS = [
  {
    id: 'salary',
    keywords: ['lương', 'thu nhập'],
  },
  {
    id: 'bonus',
    keywords: ['thưởng'],
  },
  {
    id: 'debt_return',
    keywords: ['hoàn tiền', 'thu nợ', 'trả nợ'],
  },
  {
    id: 'interest',
    keywords: ['lãi tiết kiệm', 'tiền lãi'],
  },
  {
    id: 'transport',
    keywords: ['xăng', 'đổ xăng', 'gửi xe', 'grab', 'be', 'xanh sm', 'taxi', 'vé xe', 'ô tô', 'xe máy', 'cầu đường'],
  },
  {
    id: 'repair',
    keywords: ['sửa xe', 'bảo dưỡng', 'rửa xe', 'sửa chữa', 'thay nhớt'],
  },
  {
    id: 'food',
    keywords: ['ăn', 'uống', 'cơm', 'phở', 'bún', 'bánh', 'cà phê', 'cafe', 'trà sữa', 'nước', 'nhậu', 'bia', 'lẩu', 'nướng', 'sáng', 'trưa', 'tối'],
  },
  {
    id: 'bills',
    keywords: ['điện', 'nước', 'internet', 'wifi', 'mạng', 'hóa đơn', 'tiền nhà', 'thuê nhà', 'điện thoại', 'nạp thẻ', '4g', 'rác', 'phí dịch vụ'],
  },
  {
    id: 'shopping',
    keywords: ['mua', 'sắm', 'áo', 'quần', 'giày', 'dép', 'túi', 'mỹ phẩm', 'shopee', 'lazada', 'tiktok', 'điện tử', 'đồ dùng'],
  },
  {
    id: 'sport',
    keywords: ['thể thao', 'gym', 'tập', 'bóng đá', 'cầu lông', 'tennis', 'bơi', 'chạy bộ', 'yoga', 'pickleball'],
  },
  {
    id: 'health',
    keywords: ['thuốc', 'khám bệnh', 'bệnh viện', 'y tế', 'sức khỏe', 'nha khoa'],
  },
  {
    id: 'gift',
    keywords: ['hiếu', 'hỉ', 'đám cưới', 'mừng', 'quà', 'tặng', 'biếu'],
  },
  {
    id: 'family',
    keywords: ['gia đình', 'con', 'học phí', 'sữa', 'bỉm', 'bố mẹ', 'siêu thị', 'đi chợ'],
  },
  {
    id: 'work',
    keywords: ['công việc', 'văn phòng', 'tiếp khách', 'công tác', 'tài liệu', 'in ấn', 'phần mềm'],
  },
];

const INCOME_TRIGGERS = [
  'nhận',
  'lương',
  'thưởng',
  'thu nhập',
  'tiền về',
  'hoàn tiền',
  'được cho',
  'được tặng',
  'bán',
  'lãi',
  'thu nợ',
];

export function parseVietnameseAmount(text) {
  const lower = text.toLowerCase().replace(/,/g, '.');

  // Pattern like "1 triệu 5" or "1tr5" or "2 củ 3"
  const compoundMillion = lower.match(/(\d+(?:\.\d+)?)\s*(?:triệu|tr|củ)\s*(\d+)/);
  if (compoundMillion) {
    const main = parseFloat(compoundMillion[1]);
    const subRaw = compoundMillion[2];
    const sub = Number(subRaw) * Math.pow(10, 6 - subRaw.length);
    return Math.round(main * 1_000_000 + sub);
  }

  // Pattern with unit: "70 nghìn", "35k", "15 triệu", "2 lít"
  const unitMatch = lower.match(
    /(\d+(?:[.\s]\d{3})*(?:[.,]\d+)?)\s*(tỷ|tỉ|triệu|tr|củ|nghìn|ngàn|k|lít|đồng|đ|vnd)?\b/
  );
  if (!unitMatch) return 0;

  let numStr = unitMatch[1].replace(/\s/g, '');
  const unit = unitMatch[2] || '';

  // Handle thousand-separator dots like "350.000" when no decimal unit
  if (/^\d{1,3}(\.\d{3})+$/.test(numStr)) {
    numStr = numStr.replace(/\./g, '');
  }

  const num = parseFloat(numStr);
  if (Number.isNaN(num)) return 0;

  if (unit === 'tỷ' || unit === 'tỉ') return Math.round(num * 1_000_000_000);
  if (unit === 'triệu' || unit === 'tr' || unit === 'củ') return Math.round(num * 1_000_000);
  if (unit === 'lít') return Math.round(num * 100_000);
  if (unit === 'nghìn' || unit === 'ngàn' || unit === 'k') return Math.round(num * 1_000);
  return Math.round(num);
}

export function parseVoiceTransaction(transcript) {
  const raw = String(transcript || '').trim();
  const lower = raw.toLowerCase();

  const amount = parseVietnameseAmount(lower);
  const isIncome = INCOME_TRIGGERS.some((kw) => lower.includes(kw));
  const type = isIncome ? 'income' : 'expense';

  let category = type === 'income' ? 'salary' : 'food';
  for (const group of CATEGORY_KEYWORDS) {
    if (group.keywords.some((kw) => lower.includes(kw))) {
      category = group.id;
      break;
    }
  }

  if (
    type === 'income' &&
    !['salary', 'bonus', 'debt_return', 'interest', 'other_income'].includes(category)
  ) {
    category = 'salary';
  }

  const note = raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : '';

  return {
    type,
    amount,
    category,
    note,
  };
}

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}
