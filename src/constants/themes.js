export const ACCENT_THEMES = [
  {
    id: 'blue',
    name: 'Xanh Dương',
    hex: '#2563eb',
    preview: 'bg-blue-600',
  },
  {
    id: 'emerald',
    name: 'Xanh Ngọc Bảo',
    hex: '#059669',
    preview: 'bg-emerald-600',
  },
  {
    id: 'purple',
    name: 'Tím Hiện Đại',
    hex: '#7c3aed',
    preview: 'bg-violet-600',
  },
  {
    id: 'orange',
    name: 'Cam Năng Động',
    hex: '#ea580c',
    preview: 'bg-orange-600',
  },
];

export const getAccentHex = (accentId) => {
  return ACCENT_THEMES.find((t) => t.id === accentId)?.hex || '#2563eb';
};
