import React from 'react';
import { IconAlert, IconCheckCircle, IconChevronLeft, IconChevronRight, IconClose } from './adminIcons';

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  red: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  gray: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  blue: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  indigo: 'bg-violet-50 text-violet-700 ring-violet-600/20',
};
const DOTS = {
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-rose-500',
  gray: 'bg-slate-400',
  blue: 'bg-sky-500',
  indigo: 'bg-violet-500',
};

const STATUS_TONE = {
  SCHEDULED: ['green', 'Đúng giờ'],
  DELAYED: ['amber', 'Hoãn'],
  CANCELLED: ['red', 'Đã hủy'],
  CANCELLED_BY_AIRLINE: ['red', 'Hãng hủy'],
  PENDING_PAYMENT: ['amber', 'Chờ thanh toán'],
  EXPIRED: ['gray', 'Hết hạn TT'],
  CONFIRMED: ['green', 'Đã xác nhận'],
  EXCHANGED: ['indigo', 'Đã đổi vé'],
  REFUND_PENDING: ['amber', 'Chờ hoàn tiền'],
  REFUNDED: ['blue', 'Đã hoàn tiền'],
  AVAILABLE: ['green', 'Còn trống'],
  HELD: ['amber', 'Đang giữ'],
  BOOKED: ['red', 'Đã đặt'],
  BLOCKED: ['gray', 'Đã khóa'],
  ADMIN: ['red', 'Quản trị sàn'],
  AIRLINE_ADMIN: ['red', 'Quản trị hãng'],
  FLIGHT_OPERATOR: ['indigo', 'Điều hành bay'],
  CHECKIN_STAFF: ['blue', 'Nhân viên Check-in'],
  USER: ['gray', 'Khách hàng'],
  NOT_CHECKED_IN: ['gray', 'Chưa check-in'],
  CHECKED_IN: ['blue', 'Đã check-in'],
  BOARDED: ['green', 'Đã lên máy bay'],
  ACTIVE: ['green', 'Hoạt động'],
  LOCKED: ['red', 'Đã khóa'],
  MAINTENANCE: ['amber', 'Bảo dưỡng'],
  AOG: ['red', 'AOG · Dừng bay'],
  DRAFT: ['gray', 'Bản nháp'],
  PUBLISHED: ['green', 'Đã phát hành'],
  CLOSED: ['indigo', 'Đã chốt chuyến'],
  A_CHECK: ['blue', 'A-Check'],
  C_CHECK: ['indigo', 'C-Check'],
  AOG_REPAIR: ['red', 'Sửa khẩn AOG'],
  REFUELING: ['amber', 'Đang nạp nhiên liệu'],
  BOARDING: ['blue', 'Đang lên máy bay'],
  PREPARING_TAKEOFF: ['indigo', 'Chuẩn bị cất cánh'],
  DEPARTING: ['amber', 'Đang khởi hành'],
  IN_FLIGHT: ['blue', 'Đang bay'],
  LANDED: ['green', 'Đã hạ cánh'],
};

export function Badge({ tone = 'gray', children }) {
  return (
    <span className={`adm-badge ${TONES[tone] || TONES.gray}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[tone] || DOTS.gray}`} />
      {children}
    </span>
  );
}

export function StatusBadge({ status, label }) {
  const [tone, text] = STATUS_TONE[status] || ['gray', status];
  return <Badge tone={tone}>{label || text}</Badge>;
}

export function Avatar({ name, size = 'h-9 w-9' }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  return (
    <span
      className={`inline-flex ${size} shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-vj-red to-amber-500 text-xs font-extrabold text-white shadow-sm`}
    >
      {initial}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon, label, value, sub, tone = 'red', onClick }) {
  const iconStyle = {
    red: 'bg-rose-50 text-vj-red',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    indigo: 'bg-slate-100 text-slate-700',
    sky: 'bg-sky-50 text-sky-600',
  }[tone] || 'bg-slate-100 text-slate-600';
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`adm-card flex items-start justify-between gap-3 p-4 text-left ${
        onClick ? 'transition hover:border-slate-300 hover:shadow-sm' : ''
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-slate-500">{label}</span>
        <span className="mt-1.5 block truncate text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {value}
        </span>
        {sub && <span className="mt-1 block truncate text-[11px] text-slate-400">{sub}</span>}
      </span>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconStyle}`}>
        {icon}
      </span>
    </Tag>
  );
}

export function EmptyRow({ colSpan, icon, text }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-6 py-14 text-center">
        {icon && (
          <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            {icon}
          </div>
        )}
        <div className="text-sm font-medium text-slate-400">{text}</div>
      </td>
    </tr>
  );
}

export function Notice({ type = 'success', children, onClose }) {
  const cls = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-rose-200 bg-rose-50 text-rose-800',
  }[type];
  return (
    <div className={`animate-notice-in flex items-center justify-between rounded-2xl border px-4 py-3 text-sm shadow-sm ${cls}`}>
      <span className="flex items-center gap-2.5 font-medium">
        {type === 'success' ? <IconCheckCircle className="h-4 w-4 shrink-0" /> : <IconAlert className="h-4 w-4 shrink-0" />}
        <span>{children}</span>
      </span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="ml-4 rounded-lg p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100"
        >
          <IconClose className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function Pagination({ page, totalPages, total, pageSize, onPage }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5 text-xs text-slate-500">
      <span className="tabular-nums">
        Hiển thị <strong className="text-slate-800">{from}–{to}</strong> / <strong className="text-slate-800">{total}</strong> mục
      </span>
      <div className="flex items-center gap-1.5">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="adm-btn-ghost py-1">
          <IconChevronLeft className="h-3.5 w-3.5" />
          <span>Trước</span>
        </button>
        <span className="rounded-lg bg-white px-2.5 py-1 font-bold tabular-nums text-slate-700 ring-1 ring-slate-200">
          {page} / {totalPages}
        </span>
        <button type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="adm-btn-ghost py-1">
          <span>Sau</span>
          <IconChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

// Đơn đang chờ admin duyệt hoàn tiền: phải có số tiền hoàn > 0
// (đơn hãng hủy khi khách chưa thanh toán có refundAmount = 0, không có gì để hoàn)
export function needsRefund(b) {
  return (b.status === 'REFUND_PENDING' || b.status === 'CANCELLED_BY_AIRLINE') && Number(b.refundAmount || 0) > 0;
}

export function durationText(dep, arr) {
  const min = Math.round((new Date(arr) - new Date(dep)) / 60000);
  if (!Number.isFinite(min) || min <= 0) return '-';
  return `${Math.floor(min / 60)}g ${String(min % 60).padStart(2, '0')}p`;
}
