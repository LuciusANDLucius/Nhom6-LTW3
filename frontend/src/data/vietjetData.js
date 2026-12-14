export const DEFAULT_AIRPORTS = [
  { code: 'SGN', city: 'TP. Hồ Chí Minh', name: 'Sân bay Quốc tế Tân Sơn Nhất', country: 'Việt Nam', region: 'domestic' },
  { code: 'HAN', city: 'Hà Nội', name: 'Sân bay Quốc tế Nội Bài', country: 'Việt Nam', region: 'domestic' },
  { code: 'DAD', city: 'Đà Nẵng', name: 'Sân bay Quốc tế Đà Nẵng', country: 'Việt Nam', region: 'domestic' },
  { code: 'PQC', city: 'Phú Quốc', name: 'Sân bay Quốc tế Phú Quốc', country: 'Việt Nam', region: 'domestic' },
  { code: 'CXR', city: 'Nha Trang', name: 'Sân bay Quốc tế Cam Ranh', country: 'Việt Nam', region: 'domestic' },
  { code: 'DLI', city: 'Đà Lạt', name: 'Sân bay Liên Khương', country: 'Việt Nam', region: 'domestic' },
  { code: 'HPH', city: 'Hải Phòng', name: 'Sân bay Quốc tế Cát Bi', country: 'Việt Nam', region: 'domestic' },
  { code: 'VCA', city: 'Cần Thơ', name: 'Sân bay Quốc tế Cần Thơ', country: 'Việt Nam', region: 'domestic' },
  { code: 'HUI', city: 'Huế', name: 'Sân bay Quốc tế Phú Bài', country: 'Việt Nam', region: 'domestic' },
  { code: 'ICN', city: 'Seoul', name: 'Sân bay Quốc tế Incheon', country: 'Hàn Quốc', region: 'international' },
  { code: 'NRT', city: 'Tokyo', name: 'Sân bay Quốc tế Narita', country: 'Nhật Bản', region: 'international' },
  { code: 'BKK', city: 'Bangkok', name: 'Sân bay Quốc tế Suvarnabhumi', country: 'Thái Lan', region: 'international' },
  { code: 'SIN', city: 'Singapore', name: 'Sân bay Quốc tế Changi', country: 'Singapore', region: 'international' },
  { code: 'SYD', city: 'Sydney', name: 'Sân bay Quốc tế Kingsford Smith', country: 'Úc', region: 'international' },
];

export const HERO_SLIDES = [
  {
    id: 1,
    title: 'Vi Vu Air — Hà Nội ơi, đi chơi thôi! Vé chỉ từ 0đ giờ vàng 12h - 14h mỗi ngày',
    promoCode: 'VIVU0DONG',
    bgImage: '/images/banner-hanoi.png',
  },
  {
    id: 2,
    title: 'TP. Hồ Chí Minh gọi mời — Vi Vu Air thôi! 1,5 triệu vé chỉ từ 0đ',
    promoCode: 'HCM0DONG',
    bgImage: '/images/banner-hcm.png',
  },
  {
    id: 3,
    title: 'Vi Vu Air Business — Bay phong cách người dẫn đầu',
    promoCode: 'VIVUBUSINESS',
    bgImage: '/images/banner-business.png',
  },
];

export const PROMOTIONS = [
  {
    id: 'promo-1',
    tag: 'FLASH SALE',
    title: 'Thứ 6 siêu sale — Vé quốc tế chỉ từ 0 đồng',
    desc: 'Áp dụng cho đường bay Hàn Quốc, Nhật Bản, Đài Loan, Thái Lan, Singapore & Úc.',
    code: 'VJ0DONG',
    validUntil: '31/12/2026',
    gradient: 'from-[#E1251B] via-[#C81018] to-[#8F0B13]',
    accent: 'bg-vj-yellow text-vj-dark',
  },
  {
    id: 'promo-2',
    tag: 'DELUXE DEAL',
    title: 'Giảm 20% hạng vé Deluxe — Trọn gói tiện ích',
    desc: 'Bao gồm 20kg hành lý ký gửi, ưu tiên làm thủ tục & đổi ngày bay miễn phí.',
    code: 'DELUXE20',
    validUntil: '15/01/2027',
    gradient: 'from-[#F59E0B] via-[#EA580C] to-[#C2410C]',
    accent: 'bg-white text-orange-700',
  },
  {
    id: 'promo-3',
    tag: 'BUSINESS',
    title: 'Trải nghiệm hạng Thương gia — Đẳng cấp bầu trời',
    desc: 'Phòng chờ sang trọng, ghế nằm phẳng trên tàu bay A330, ẩm thực tinh hoa.',
    code: 'SKYBOSS15',
    validUntil: '28/02/2027',
    gradient: 'from-[#1E293B] via-[#334155] to-[#0F172A]',
    accent: 'bg-vj-yellow text-vj-dark',
  },
  {
    id: 'promo-4',
    tag: 'VICLUB',
    title: 'Bay nhiều thưởng lớn — Đổi điểm lấy vé máy bay',
    desc: 'Tích lũy ViPoint cho mỗi chuyến bay và đổi quà ẩm thực, du lịch hấp dẫn.',
    code: 'VICLUB2026',
    validUntil: '31/12/2026',
    gradient: 'from-[#9D174D] via-[#BE123C] to-[#E11D48]',
    accent: 'bg-vj-yellow text-vj-dark',
  },
];

export const POPULAR_DESTINATIONS = [
  {
    id: 'dest-pqc',
    from: 'SGN',
    fromCity: 'TP. Hồ Chí Minh',
    to: 'PQC',
    toCity: 'Phú Quốc',
    country: 'Việt Nam',
    type: 'domestic',
    price: 590000,
    tag: 'Bán chạy',
    image: 'https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'dest-dad',
    from: 'SGN',
    fromCity: 'TP. Hồ Chí Minh',
    to: 'DAD',
    toCity: 'Đà Nẵng',
    country: 'Việt Nam',
    type: 'domestic',
    price: 650000,
    tag: 'Giá tốt nhất',
    image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'dest-han',
    from: 'SGN',
    fromCity: 'TP. Hồ Chí Minh',
    to: 'HAN',
    toCity: 'Hà Nội',
    country: 'Việt Nam',
    type: 'domestic',
    price: 990000,
    tag: 'Phổ biến',
    image: 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'dest-dli',
    from: 'SGN',
    fromCity: 'TP. Hồ Chí Minh',
    to: 'DLI',
    toCity: 'Đà Lạt',
    country: 'Việt Nam',
    type: 'domestic',
    price: 520000,
    tag: 'Cuối tuần',
    image: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'dest-icn',
    from: 'SGN',
    fromCity: 'TP. Hồ Chí Minh',
    to: 'ICN',
    toCity: 'Seoul',
    country: 'Hàn Quốc',
    type: 'international',
    price: 1890000,
    tag: 'Quốc tế hot',
    image: 'https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'dest-nrt',
    from: 'HAN',
    fromCity: 'Hà Nội',
    to: 'NRT',
    toCity: 'Tokyo',
    country: 'Nhật Bản',
    type: 'international',
    price: 2450000,
    tag: 'Bay thẳng',
    image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'dest-bkk',
    from: 'SGN',
    fromCity: 'TP. Hồ Chí Minh',
    to: 'BKK',
    toCity: 'Bangkok',
    country: 'Thái Lan',
    type: 'international',
    price: 1190000,
    tag: 'Siêu rẻ',
    image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'dest-sin',
    from: 'SGN',
    fromCity: 'TP. Hồ Chí Minh',
    to: 'SIN',
    toCity: 'Singapore',
    country: 'Singapore',
    type: 'international',
    price: 1350000,
    tag: 'Ưu đãi',
    image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=900&q=80',
  },
];

export const FLIGHT_SERVICES = [
  {
    id: 'baggage',
    icon: '🧳',
    title: 'Hành lý ký gửi',
    desc: 'Mua trước hành lý từ 20kg – 60kg tiết kiệm đến 50% so với mua tại sân bay.',
    badge: 'Tiết kiệm 50%',
  },
  {
    id: 'seat',
    icon: '💺',
    title: 'Chọn chỗ ngồi yêu thích',
    desc: 'Chủ động chọn chỗ ngồi cạnh cửa sổ, hàng ghế rộng chân hoặc gần cửa ra vào.',
    badge: 'Từ 45.000đ',
  },
  {
    id: 'meal',
    icon: '🍜',
    title: 'Suất ăn nóng E-Menu',
    desc: 'Thưởng thức Phở Thìn, Bánh mì, Cơm gà xối mỡ và trà sữa nóng hổi trên độ cao 10.000m.',
    badge: 'Món ngon',
  },
  {
    id: 'priority',
    icon: '⚡',
    title: 'Ưu tiên làm thủ tục',
    desc: 'Check-in quầy ưu tiên, lối đi riêng và ưu tiên lên tàu bay nhanh chóng.',
    badge: 'Nhanh chóng',
  },
  {
    id: 'insurance',
    icon: '🛡️',
    title: 'Bảo hiểm Sky Care',
    desc: 'An tâm trọn hành trình với gói bảo hiểm du lịch toàn diện cho mọi chuyến bay.',
    badge: 'An tâm bay',
  },
  {
    id: 'hotel',
    icon: '🏨',
    title: 'Khách sạn & Combo bay',
    desc: 'Đặt trọn gói vé máy bay + khách sạn 4-5 sao với ưu đãi giảm thêm đến 30%.',
    badge: 'Combo tiết kiệm',
  },
];

export const FARE_CLASSES = [
  {
    id: 'eco',
    name: 'Eco',
    multiplier: 1,
    color: 'border-emerald-500 bg-emerald-50/40',
    badgeColor: 'bg-emerald-600 text-white',
    perks: ['7kg hành lý xách tay', 'Đổi ngày/chặng (thu phí)', 'Tích điểm ViPoint'],
  },
  {
    id: 'deluxe',
    name: 'Deluxe',
    multiplier: 1.45,
    color: 'border-amber-400 bg-amber-50/40',
    badgeColor: 'bg-amber-500 text-white',
    perks: ['7kg xách tay + 20kg ký gửi', 'Chọn chỗ ngồi miễn phí', 'Miễn phí đổi chuyến bay'],
  },
  {
    id: 'skyboss',
    name: 'SkyBoss',
    multiplier: 2.3,
    color: 'border-red-500 bg-red-50/40',
    badgeColor: 'bg-vj-red text-white',
    perks: ['10kg xách tay + 30kg ký gửi', 'Phòng chờ sang trọng & ưu tiên', 'Suất ăn nóng miễn phí'],
  },
];

export function formatVND(amount) {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount || 0)) + ' VND';
}

export function getDemoBasePrice(fromCode, toCode, date) {
  const isIntl =
    ['ICN', 'NRT', 'BKK', 'SIN', 'SYD'].includes(toCode) ||
    ['ICN', 'NRT', 'BKK', 'SIN', 'SYD'].includes(fromCode);
  const base = isIntl ? 1650000 : 690000;

  // Hệ số biến động theo thứ trong tuần (cuối tuần đắt hơn, giữa tuần rẻ hơn)
  const d = new Date(date || Date.now());
  const dow = Number.isNaN(d.getTime()) ? 3 : d.getDay(); // 0=CN, 5=T6, 6=T7
  const dowDelta = [140000, -40000, -110000, -90000, 10000, 130000, 190000][dow] || 0;

  // Biến động ổn định theo ngày & chặng bay (bội số 10.000đ)
  const seedStr = `${fromCode || ''}-${toCode || ''}-${date || ''}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 997;
  }
  const stepCount = (hash % 15) - 6; // -6 .. +8 => -60k .. +80k
  const dateDelta = stepCount * 10000;

  const minFloor = isIntl ? 1290000 : 490000;
  return Math.max(minFloor, base + dowDelta + dateDelta);
}

export function getDemoMinPrice(fromCode, toCode, date) {
  const isIntl =
    ['ICN', 'NRT', 'BKK', 'SIN', 'SYD'].includes(toCode) ||
    ['ICN', 'NRT', 'BKK', 'SIN', 'SYD'].includes(fromCode);
  const base = getDemoBasePrice(fromCode, toCode, date);
  const minFloor = isIntl ? 1190000 : 420000;
  return Math.max(minFloor, base - 90000);
}

export function generateDemoFlights(fromCode, toCode, date) {
  const isIntl =
    ['ICN', 'NRT', 'BKK', 'SIN', 'SYD'].includes(toCode) ||
    ['ICN', 'NRT', 'BKK', 'SIN', 'SYD'].includes(fromCode);
  const base = getDemoBasePrice(fromCode, toCode, date);
  const minPrice = getDemoMinPrice(fromCode, toCode, date);
  const durationText = isIntl ? '4g 15p' : '2g 05p';

  return [
    {
      id: `demo-${fromCode}-${toCode}-${date}-1`,
      flightNumber: 'VJ120',
      departureCode: fromCode,
      arrivalCode: toCode,
      departureTime: `${date}T06:15:00`,
      arrivalTime: `${date}T08:20:00`,
      duration: durationText,
      aircraft: 'Airbus A321neo',
      basePrice: base,
      seatsAvailable: 18,
      status: 'SCHEDULED',
      isDemo: true,
    },
    {
      id: `demo-${fromCode}-${toCode}-${date}-2`,
      flightNumber: 'VJ136',
      departureCode: fromCode,
      arrivalCode: toCode,
      departureTime: `${date}T10:30:00`,
      arrivalTime: `${date}T12:35:00`,
      duration: durationText,
      aircraft: 'Airbus A321',
      basePrice: base + 140000,
      seatsAvailable: 9,
      status: 'SCHEDULED',
      isDemo: true,
    },
    {
      id: `demo-${fromCode}-${toCode}-${date}-3`,
      flightNumber: 'VJ154',
      departureCode: fromCode,
      arrivalCode: toCode,
      departureTime: `${date}T15:45:00`,
      arrivalTime: `${date}T17:50:00`,
      duration: durationText,
      aircraft: 'Airbus A330-300',
      basePrice: base + 220000,
      seatsAvailable: 26,
      status: 'SCHEDULED',
      isDemo: true,
    },
    {
      id: `demo-${fromCode}-${toCode}-${date}-4`,
      flightNumber: 'VJ198',
      departureCode: fromCode,
      arrivalCode: toCode,
      departureTime: `${date}T20:10:00`,
      arrivalTime: `${date}T22:15:00`,
      duration: durationText,
      aircraft: 'Airbus A320',
      basePrice: minPrice,
      seatsAvailable: 5,
      status: 'SCHEDULED',
      isDemo: true,
    },
  ];
}
