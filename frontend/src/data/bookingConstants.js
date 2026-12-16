export const VIET_FARE_CLASSES = [
  {
    id: 'business',
    label: 'THƯƠNG GIA',
    headerBg: 'bg-[#A68200]',
    accent: 'border-[#A68200]',
    selectedCellBg: 'bg-[#F7E8B0]',
    panelBg: 'bg-[#FBF2CE]',
    multiplier: 3.1,
    included: [
      'Hành lý xách tay: 14Kg.',
      'Hành lý ký gửi: 40Kg miễn phí.',
      'Phòng chờ Thương gia & ưu tiên làm thủ tục.',
      'Suất ăn nóng & đồ uống phục vụ suốt chuyến bay.',
      'Miễn phí chọn trước chỗ ngồi rộng chân.',
    ],
    excluded: ['Chênh lệch tiền vé khi thay đổi hành trình (nếu có).'],
  },
  {
    id: 'premium',
    label: 'CAO CẤP',
    headerBg: 'bg-[#D71920]',
    accent: 'border-[#D71920]',
    selectedCellBg: 'bg-[#FBD5D7]',
    panelBg: 'bg-[#FDE6E7]',
    multiplier: 2.2,
    included: [
      'Hành lý xách tay: 10Kg.',
      'Hành lý ký gửi: 30Kg miễn phí.',
      'Ưu tiên làm thủ tục & phòng chờ sang trọng.',
      'Suất ăn nóng miễn phí trên chuyến bay.',
    ],
    excluded: [
      'Bộ tiện ích 3 trong 1.',
      'Chênh lệch tiền vé khi thay đổi (nếu có).',
    ],
  },
  {
    id: 'deluxe',
    label: 'TIỆN ÍCH',
    headerBg: 'bg-[#F7941D]',
    accent: 'border-[#F7941D]',
    selectedCellBg: 'bg-[#FEF0C3]',
    panelBg: 'bg-[#FFF6DA]',
    multiplier: 1.35,
    included: [
      'Hành lý xách tay: 07Kg.',
      'Hành lý ký gửi: 20Kg miễn phí.',
      'Miễn phí chọn trước chỗ ngồi yêu thích.',
      'Miễn phí thay đổi chuyến bay, ngày bay.',
    ],
    excluded: [
      'Suất ăn nóng (có thể mua thêm).',
      'Bộ tiện ích 3 trong 1.',
      'Chênh lệch tiền vé khi thay đổi (nếu có).',
    ],
  },
  {
    id: 'eco',
    label: 'TIẾT KIỆM',
    headerBg: 'bg-[#65B32E]',
    accent: 'border-[#65B32E]',
    selectedCellBg: 'bg-[#D6F2C4]',
    panelBg: 'bg-[#E6F8DA]',
    multiplier: 1,
    included: ['Hành lý xách tay: 07Kg.'],
    excluded: [
      'Hành lý ký gửi (tùy chọn)',
      'Suất ăn',
      'Bộ tiện ích 3 trong 1',
      'Chọn trước chỗ ngồi',
      'Thay đổi chuyến bay, ngày bay, hành trình',
      'Chênh lệch tiền vé khi thay đổi (nếu có)',
    ],
  },
];

export const COUNTRIES = [
  'Việt Nam',
  'Hàn Quốc',
  'Nhật Bản',
  'Thái Lan',
  'Singapore',
  'Úc',
  'Hoa Kỳ',
];

export const PAYMENT_METHODS = [
  { id: 'vnpay', label: 'VNPAY-QR / Ứng dụng Ngân hàng' },
  { id: 'card', label: 'Thẻ Visa / Mastercard / JCB' },
  { id: 'momo', label: 'Ví điện tử MoMo / ZaloPay' },
  { id: 'skyjoy', label: 'Đổi điểm ViPoint (Vi Vu Club)' },
];

export const FARE_NAMES = {
  business: 'Thương gia',
  premium: 'Cao cấp',
  deluxe: 'Tiện ích',
  eco: 'Tiết kiệm',
};
