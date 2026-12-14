export function formatTime(iso) {
  if (!iso) return '--:--';
  const match = String(iso).match(/T(\d{2}:\d{2})/);
  return match ? match[1] : String(iso).slice(11, 16) || '--:--';
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', { hour12: false });
}

// Giá một dòng theo kiểu Việt Nam: 1.518.000₫
export function formatMoney(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))}₫`;
}

export function getFiveDays(baseIso) {
  const base = new Date(baseIso || Date.now());
  const weekdays = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const list = [];
  for (let offset = -2; offset <= 2; offset++) {
    const d = new Date(base);
    d.setDate(base.getDate() + offset);
    const iso = d.toISOString().split('T')[0];
    list.push({
      iso,
      weekday: weekdays[d.getDay()],
      dayMonth: `${String(d.getDate()).padStart(2, '0')} tháng ${d.getMonth() + 1}`,
      samplePrice: offset === -2 ? 290000 : 490000,
    });
  }
  return list;
}
