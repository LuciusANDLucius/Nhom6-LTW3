import React, { useEffect, useState } from 'react';
import { IconClock, IconClose } from '../../components/adminIcons';

/**
 * Hộp thoại chuẩn truy cập (WCAG / UI-UX Pro Max):
 * - role="dialog", aria-modal="true", đóng bằng phím Escape hoặc bấm nền mờ.
 * - Tối ưu khoảng cách & độ tương phản Swiss Minimalism.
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-notice-in max-h-[92vh] w-full ${maxWidth} flex flex-col overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-6 py-4">
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200/80 bg-[#EFF6FF] text-[#1E3A8A]">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <h3 className="text-base font-extrabold tracking-tight text-slate-900">{title}</h3>
              {subtitle && <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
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
 * Thẻ KPI chuẩn Swiss Aviation OCC:
 * - Đường nhấn mảnh trên đỉnh phân loại ngữ nghĩa, số liệu monospace tabular-nums chống giật layout (CLS = 0).
 */
export function OccKpiCard({ label, value, sub, icon, accent = 'navy', onClick }) {
  const accentMap = {
    navy: { bar: 'bg-[#1E3A8A]', iconBg: 'bg-[#EFF6FF] text-[#1E3A8A] border-blue-200/70' },
    sky: { bar: 'bg-[#2563EB]', iconBg: 'bg-sky-50 text-sky-700 border-sky-200/70' },
    green: { bar: 'bg-emerald-600', iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200/70' },
    amber: { bar: 'bg-amber-500', iconBg: 'bg-amber-50 text-amber-800 border-amber-200/70' },
    red: { bar: 'bg-rose-600', iconBg: 'bg-rose-50 text-rose-700 border-rose-200/70' },
    orange: { bar: 'bg-[#EA580C]', iconBg: 'bg-orange-50 text-[#EA580C] border-orange-200/70' },
  };
  const style = accentMap[accent] || accentMap.navy;
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`occ-card group relative overflow-hidden p-4 text-left transition duration-200 ${
        onClick
          ? 'cursor-pointer hover:border-[#93C5FD] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]'
          : ''
      }`}
    >
      <span className={`absolute inset-x-0 top-0 h-[3px] ${style.bar}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</div>
          <div className="mt-1.5 truncate font-mono text-xl font-bold tracking-tight text-slate-900 tabular-nums xl:text-[22px]">
            {value}
          </div>
          {sub && <div className="mt-1 truncate text-xs text-slate-600">{sub}</div>}
        </div>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${style.iconBg}`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
    </Tag>
  );
}

/**
 * Biểu đồ Gauge SVG đo tỉ lệ đúng giờ (OTP) so với ngưỡng mục tiêu 85% (UI-UX Pro Max Chart #1).
 * Có đầy đủ nhãn văn bản + ngưỡng tham chiếu (không dùng màu đơn lẻ).
 */
export function OtpGauge({ rate = 100, target = 85, label = 'OTP Hôm nay', subtitle }) {
  const safeRate = Math.max(0, Math.min(100, Number(rate) || 0));
  const radius = 44;
  const circumference = Math.PI * radius; // nửa vòng tròn 180°
  const strokeDashoffset = circumference - (safeRate / 100) * circumference;

  const status =
    safeRate >= target
      ? { color: '#15803D', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200', text: 'Đạt chuẩn OTP' }
      : safeRate >= 70
      ? { color: '#D97706', badge: 'bg-amber-50 text-amber-900 border-amber-200', text: 'Cần theo dõi' }
      : { color: '#DC2626', badge: 'bg-rose-50 text-rose-800 border-rose-200', text: 'Cảnh báo trễ cao' };

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[84px] w-[144px]" role="img" aria-label={`${label}: ${safeRate}%, mục tiêu ${target}%`}>
        <svg viewBox="0 0 120 70" className="h-full w-full overflow-visible">
          {/* Nền thanh đo */}
          <path
            d="M 16 60 A 44 44 0 0 1 104 60"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Giá trị OTP hiện tại */}
          <path
            d="M 16 60 A 44 44 0 0 1 104 60"
            fill="none"
            stroke={status.color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <div className="font-mono text-2xl font-extrabold leading-none text-slate-900 tabular-nums">
            {safeRate.toFixed(1)}%
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Mục tiêu ≥ {target}%
          </div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <span className="text-xs font-bold text-slate-800">{label}</span>
        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${status.badge}`}>{status.text}</span>
      </div>
      {subtitle && <div className="mt-0.5 text-[11px] text-slate-500">{subtitle}</div>}
    </div>
  );
}

/**
 * Đồng hồ điều hành hàng không (Giờ Việt Nam ICT + Giờ chuẩn hàng không UTC/Zulu).
 */
export function LiveAviationClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (n) => String(n).padStart(2, '0');
  const localTime = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const utcTime = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}Z`;

  return (
    <div
      className="hidden items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 tabular-nums lg:inline-flex"
      title="Giờ địa phương (ICT UTC+7) và Giờ hàng không quốc tế (UTC/Zulu)"
    >
      <IconClock className="h-3.5 w-3.5 text-[#1E3A8A]" />
      <span className="text-slate-900">{localTime}</span>
      <span className="text-slate-300">|</span>
      <span className="text-[#2563EB]">{utcTime}</span>
    </div>
  );
}

/**
 * Khung xương tải dữ liệu cho bảng (Progressive Loading — tránh nhấp nháy & giật CLS).
 */
export function TableSkeleton({ cols = 6, rows = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={`sk-${r}`} aria-hidden="true">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={`sk-${r}-${c}`}>
              <div className="occ-skeleton h-4 w-full max-w-[140px] rounded" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
