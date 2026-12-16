import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconClose } from '../../components/adminIcons';

/**
 * Hộp thoại chuẩn truy cập (WCAG):
 * - role="dialog", aria-modal="true", đóng bằng phím Escape hoặc bấm nền mờ.
 */
export function OccModal({ title, subtitle, icon, maxWidth = 'max-w-lg', onClose, children }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-notice-in max-h-[92vh] w-full ${maxWidth} flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">{title}</h3>
              {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]/40"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

/**
 * Dải chỉ số thống nhất (Stripe / Linear style):
 * - 1 khung trắng sạch chia bằng đường kẻ mảnh, không viền cầu vồng, không hộp icon rườm rà.
 */
export function OccStatStrip({ items = [] }) {
  const cols =
    items.length === 3
      ? 'sm:grid-cols-3'
      : items.length === 2
      ? 'sm:grid-cols-2'
      : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className={`occ-card grid grid-cols-1 divide-y divide-slate-100 sm:divide-x sm:divide-y-0 ${cols}`}>
      {items.map((item, idx) => {
        const Tag = item.onClick ? 'button' : 'div';
        const toneColor =
          item.tone === 'amber'
            ? 'text-amber-600'
            : item.tone === 'red'
            ? 'text-rose-600'
            : item.tone === 'green'
            ? 'text-emerald-600'
            : 'text-slate-900';
        return (
          <Tag
            key={item.label || idx}
            type={item.onClick ? 'button' : undefined}
            onClick={item.onClick}
            className={`px-5 py-4 text-left transition ${
              item.onClick ? 'cursor-pointer hover:bg-slate-50/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A]/30' : ''
            }`}
          >
            <div className="text-xs font-medium text-slate-500">{item.label}</div>
            <div className={`mt-1.5 font-mono text-2xl font-semibold tracking-tight tabular-nums ${toneColor}`}>
              {item.value}
            </div>
            {item.sub && <div className="mt-1 text-xs text-slate-500">{item.sub}</div>}
          </Tag>
        );
      })}
    </div>
  );
}

/**
 * Thẻ KPI tối giản (giữ export tương thích).
 */
export function OccKpiCard({ label, value, sub, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`occ-card px-5 py-4 text-left transition ${
        onClick ? 'cursor-pointer hover:border-slate-300 hover:bg-slate-50/60' : ''
      }`}
    >
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </Tag>
  );
}

const STATUS_DOT_META = {
  ACTIVE: ['Hoạt động', 'bg-emerald-500', 'text-slate-700'],
  MAINTENANCE: ['Bảo dưỡng', 'bg-amber-500', 'text-amber-800'],
  AOG: ['Dừng bay (AOG)', 'bg-rose-500', 'text-rose-700'],
  SCHEDULED: ['Đúng giờ', 'bg-emerald-500', 'text-slate-700'],
  DELAYED: ['Hoãn chuyến', 'bg-amber-500', 'text-amber-800'],
  CANCELLED: ['Đã hủy', 'bg-rose-500', 'text-rose-700'],
  DRAFT: ['Bản nháp', 'bg-slate-400', 'text-slate-600'],
  CLOSED: ['Đã chốt', 'bg-slate-500', 'text-slate-700'],
  REFUELING: ['Nạp nhiên liệu', 'bg-amber-500', 'text-amber-800'],
  BOARDING: ['Đang lên tàu', 'bg-blue-500', 'text-blue-700'],
  PREPARING_TAKEOFF: ['Chuẩn bị cất cánh', 'bg-indigo-500', 'text-indigo-700'],
  DEPARTING: ['Đang khởi hành', 'bg-orange-500', 'text-orange-700'],
  IN_FLIGHT: ['Đang bay', 'bg-[#1E3A8A]', 'text-[#1E3A8A]'],
  LANDED: ['Đã hạ cánh', 'bg-emerald-500', 'text-emerald-700'],
  NOT_CHECKED_IN: ['Chưa check-in', 'bg-slate-300', 'text-slate-500'],
  CHECKED_IN: ['Đã check-in', 'bg-blue-500', 'text-blue-700'],
  BOARDED: ['Đã lên tàu', 'bg-emerald-500', 'text-emerald-700'],
  LOCKED: ['Đã khóa', 'bg-rose-500', 'text-rose-700'],
  AVAILABLE: ['Còn trống', 'bg-emerald-500', 'text-emerald-700'],
  HELD: ['Đang giữ', 'bg-amber-500', 'text-amber-800'],
  BOOKED: ['Đã đặt', 'bg-slate-700', 'text-slate-800'],
  BLOCKED: ['Đã khóa', 'bg-rose-500', 'text-rose-700'],
};

/**
 * Chỉ báo trạng thái tối giản dạng chấm tròn + chữ (không đóng khung màu gây rối bảng).
 */
export function OccStatusDot({ status, label }) {
  const [fallbackLabel, dotCls, textCls] = STATUS_DOT_META[status] || [status || '—', 'bg-slate-400', 'text-slate-600'];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${textCls}`}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${dotCls}`} aria-hidden="true" />
      <span>{label || fallbackLabel}</span>
    </span>
  );
}

/**
 * Menu thao tác gọn (⋯) cho dòng bảng — render qua Portal + fixed nên không bao giờ bị cắt bởi overflow-x-auto.
 */
export function OccRowMenu({ items = [], label = 'Thao tác khác' }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target) &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScrollOrResize = () => setOpen(false);
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  const visibleItems = items.filter(Boolean);
  if (visibleItems.length === 0) return null;

  const toggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const menuW = 180;
      const estH = visibleItems.length * 34 + 12;
      const openUp = window.innerHeight - rect.bottom < estH + 12 && rect.top > estH + 12;
      const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, rect.right - menuW));
      const top = openUp ? rect.top - 6 : rect.bottom + 6;
      setCoords({ top, left, openUp });
    }
    setOpen((v) => !v);
  };

  return (
    <div className="relative inline-block text-left">
      <button
        ref={btnRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={toggle}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]/40"
      >
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="4" cy="10" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="16" cy="10" r="1.5" />
        </svg>
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 180,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
            }}
            className="z-[70] rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
          >
            {visibleItems.map((item, idx) => (
              <button
                key={item.label || idx}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  item.danger
                    ? 'text-rose-600 hover:bg-rose-50'
                    : item.warn
                    ? 'text-amber-700 hover:bg-amber-50'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-950'
                }`}
              >
                {item.icon && <span className="shrink-0 opacity-75">{item.icon}</span>}
                <span>{item.label}</span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}

/**
 * Thanh chỉ số OTP gọn (dùng trong Dashboard tối giản).
 */
export function OtpGauge({ rate = 100, target = 85 }) {
  const safeRate = Math.max(0, Math.min(100, Number(rate) || 0));
  const ok = safeRate >= target;
  const barColor = ok ? 'bg-emerald-600' : safeRate >= 70 ? 'bg-amber-500' : 'bg-rose-600';
  const textColor = ok ? 'text-emerald-700' : safeRate >= 70 ? 'text-amber-700' : 'text-rose-700';

  return (
    <div role="img" aria-label={`OTP ${safeRate.toFixed(1)}%, mục tiêu ${target}%`}>
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {safeRate.toFixed(1)}%
          </span>
          <span className={`text-xs font-medium ${textColor}`}>
            {ok ? `Đạt chuẩn (≥ ${target}%)` : `Dưới ngưỡng ${target}%`}
          </span>
        </div>
      </div>
      <div className="relative mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${safeRate}%` }}
        />
        <span
          className="absolute inset-y-0 w-0.5 bg-slate-400/80"
          style={{ left: `${target}%` }}
          title={`Ngưỡng mục tiêu ${target}%`}
        />
      </div>
    </div>
  );
}

/**
 * Khung xương tải dữ liệu cho bảng.
 */
export function TableSkeleton({ cols = 6, rows = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={`sk-${r}`} aria-hidden="true">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={`sk-${r}-${c}`}>
              <div className="occ-skeleton h-3.5 w-full max-w-[120px] rounded" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
