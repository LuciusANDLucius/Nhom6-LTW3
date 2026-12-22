import React from 'react';
import { FARE_NAMES } from '../../../data/bookingConstants';
import { useLanguage } from '../../../i18n/LanguageContext';
import { formatDateTime } from '../../../utils/formatters';

// Một đơn đặt vé: mã đặt chỗ, chuyến bay, hành khách, tổng tiền và nút hủy vé
export default function BookingCard({ booking, onCancel, cancelling }) {
  const { formatPrice } = useLanguage();
  const cancelledByAirline = booking.status === 'CANCELLED_BY_AIRLINE';
  const cancelled = booking.status === 'CANCELLED' || cancelledByAirline;
  const canCancel = !cancelled && new Date(booking.departureTime) > new Date();

  return (
    <div
      className={`rounded-xl border p-4 text-sm shadow-xs ${
        cancelled ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-xs text-slate-500">Mã đặt chỗ</span>
          <div className="text-base font-extrabold text-vj-red tracking-wider">
            {booking.bookingCode}
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
            cancelledByAirline
              ? 'bg-red-100 text-red-700'
              : cancelled
                ? 'bg-slate-200 text-slate-600'
                : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {cancelledByAirline ? 'Hãng hủy' : cancelled ? 'Đã hủy' : 'Đã xác nhận'}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3 text-slate-900">
        <strong className="text-lg">{booking.departureCode}</strong>
        <svg className="w-4 h-4 text-vj-red shrink-0" viewBox="0 0 24 24" fill="currentColor">
          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
        </svg>
        <strong className="text-lg">{booking.arrivalCode}</strong>
        <span className="text-xs text-slate-500">
          {booking.flightNumber} · {FARE_NAMES[booking.fareClass] || booking.fareClass}
        </span>
      </div>
      <div className="mt-1 text-xs text-slate-500">
        Khởi hành {formatDateTime(booking.departureTime)}
      </div>

      <div className="mt-3 border-t border-slate-100 pt-2 space-y-0.5 text-xs text-slate-600">
        {(booking.passengers || []).map((p) => (
          <div key={p.id}>
            {p.fullName} ·{' '}
            {p.passengerType === 'INFANT' ? (
              <span>Em bé · ngồi cùng {p.guardianName}</span>
            ) : p.seatNumber ? (
              <>
                Ghế <strong>{p.seatNumber}</strong>
              </>
            ) : (
              <strong className="text-amber-600">Chọn ghế khi Check-in</strong>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <div>
          <strong className="text-slate-900">{formatPrice(Number(booking.totalPrice))}</strong>
          {cancelled && Number(booking.refundAmount || 0) > 0 && (
            <div className="text-[11px] font-medium text-emerald-700">
              Hoàn tiền: {formatPrice(Number(booking.refundAmount))}
            </div>
          )}
          {cancelled && booking.cancelReason && (
            <div className="text-[11px] text-slate-500">Lý do: {booking.cancelReason}</div>
          )}
        </div>
        {canCancel && (
          <button
            type="button"
            disabled={cancelling}
            onClick={() => onCancel(booking)}
            className="rounded-lg border border-red-300 text-vj-red hover:bg-red-50 px-3 py-1.5 text-xs font-bold transition disabled:opacity-50"
          >
            {cancelling ? 'Đang hủy...' : 'Hủy vé'}
          </button>
        )}
      </div>
    </div>
  );
}
