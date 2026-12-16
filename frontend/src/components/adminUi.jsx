import React from 'react';

// Màu và nhãn trạng thái dùng chung cho cả trang admin sàn và cổng hãng bay
const TONES = {
  green: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  red: 'bg-red-100 text-red-700',
  gray: 'bg-slate-100 text-slate-600',
  blue: 'bg-sky-100 text-sky-700',
  indigo: 'bg-indigo-100 text-indigo-700',
};
const DOTS = {
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  gray: 'bg-slate-400',
  blue: 'bg-sky-500',
  indigo: 'bg-indigo-500',
};

const STATUS_TONE = {
  SCHEDULED: ['green', 'Đúng giờ'],
  DELAYED: ['amber', 'Hoãn'],
  CANCELLED: ['red', 'Đã hủy'],
  CANCELLED_BY_AIRLINE: ['red', 'Hãng hủy'],
  PENDING_PAYMENT: ['amber', 'Chờ thanh toán (10p)'],
  EXPIRED: ['gray', 'Hết hạn thanh toán'],
  CONFIRMED: ['green', 'Đã xác nhận'],
  EXCHANGED: ['indigo', 'Đã đổi vé'],
  REFUND_PENDING: ['amber', 'Chờ hoàn tiền'],
  REFUNDED: ['blue', 'Đã hoàn tiền'],
  AVAILABLE: ['green', 'Còn trống'],
  HELD: ['amber', 'Đang giữ'],
  BOOKED: ['red', 'Đã đặt'],
  ADMIN: ['red', 'Quản trị sàn'],
  AIRLINE_ADMIN: ['red', 'Quản trị hãng'],
  FLIGHT_OPERATOR: ['indigo', 'Điều hành bay'],
  CHECKIN_STAFF: ['blue', 'Nhân viên Check-in'],
  USER: ['gray', 'Khách hàng'],
  // Trạng thái check-in hãng
  NOT_CHECKED_IN: ['gray', 'Chưa check-in'],
  CHECKED_IN: ['blue', 'Đã check-in'],
  BOARDED: ['green', 'Đã lên máy bay'],
  ACTIVE: ['green', 'Còn hiệu lực'],
  LOCKED: ['red', 'Đã khóa'],
  // Tiến trình khai thác máy bay
  REFUELING: ['amber', 'Đang nạp nhiên liệu'],
  BOARDING: ['blue', 'Đang lên máy bay'],
  PREPARING_TAKEOFF: ['indigo', 'Chuẩn bị cất cánh'],
  DEPARTING: ['amber', 'Đang khởi hành'],
  IN_FLIGHT: ['blue', 'Đang bay'],
  LANDED: ['green', 'Đã hạ cánh'],
};

export function Badge({ tone = 'gray', children }) {
  return (
    <span className={`adm-badge ${TONES[tone]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[tone]}`} />
      {children}
    </span>
  );
}

export function StatusBadge({ status, label }) {
  const [tone, text] = STATUS_TONE[status] || ['gray', status];
  return <Badge tone={tone}>{label || text}</Badge>;
}

// Chữ cái đầu trong vòng tròn màu cho người dùng
export function Avatar({ name, size = 'h-9 w-9' }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  return (
    <span
      className={`inline-flex ${size} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-vj-red to-orange-500 text-sm font-bold text-white shadow-sm`}
    >
      {initial}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon, label, value, sub, tone = 'red', onClick }) {
  const ring = {
    red: 'bg-red-50 text-vj-red',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    sky: 'bg-sky-50 text-sky-600',
  }[tone];
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`adm-card flex items-center gap-4 p-5 text-left ${
        onClick ? 'transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg' : ''
      }`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${ring}`}>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <span className="mt-0.5 block truncate text-2xl font-extrabold text-slate-900">{value}</span>
        {sub && <span className="block truncate text-xs text-slate-400">{sub}</span>}
      </span>
    </Tag>
  );
}

export function EmptyRow({ colSpan, icon = '📭', text }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-5 py-12 text-center">
        <div className="text-3xl opacity-60">{icon}</div>
        <div className="mt-1 text-sm text-slate-400">{text}</div>
      </td>
    </tr>
  );
}

export function Notice({ type = 'success', children, onClose }) {
  const cls = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    error: 'border-red-200 bg-red-50 text-red-700',
  }[type];
  const icon = { success: '✓', warning: '!', error: '✕' }[type];
  return (
    <div className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm shadow-sm ${cls}`}>
      <span className="flex items-center gap-2.5">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/70 text-xs font-bold">
          {icon}
        </span>
        {children}
      </span>
      {onClose && (
        <button type="button" onClick={onClose} className="ml-4 text-lg font-bold leading-none opacity-60 hover:opacity-100">
          ×
        </button>
      )}
    </div>
  );
}

// Thanh phân trang đơn giản (client-side)
export function Pagination({ page, totalPages, total, pageSize, onPage }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-600">
      <span>
        Hiển thị {from}–{to} / {total}
      </span>
      <div className="flex items-center gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="adm-btn-ghost">
          ← Trước
        </button>
        <span className="font-semibold">
          Trang {page} / {totalPages}
        </span>
        <button type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="adm-btn-ghost">
          Sau →
        </button>
      </div>
    </div>
  );
}

// Thời lượng bay (phút) từ hai mốc ISO
export function durationText(dep, arr) {
  const min = Math.round((new Date(arr) - new Date(dep)) / 60000);
  if (!Number.isFinite(min) || min <= 0) return '-';
  return `${Math.floor(min / 60)}g ${String(min % 60).padStart(2, '0')}p`;
}
