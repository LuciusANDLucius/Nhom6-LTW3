import React from 'react';
import { PAYMENT_METHODS } from '../../../data/bookingConstants';
import { SERVICE_GUIDE } from '../../../data/specialServiceRules';

function PaymentLogo({ id }) {
  if (id === 'vnpay') {
    return (
      <div className="w-12 h-9 rounded-lg bg-white border border-slate-200 shadow-2xs flex flex-col items-center justify-center shrink-0 px-1">
        <div className="flex items-center text-[10px] font-black tracking-tight leading-none">
          <span className="text-[#ED1C24]">VN</span>
          <span className="text-[#005BAA]">PAY</span>
        </div>
        <span className="text-[7px] font-extrabold text-[#005BAA] tracking-widest mt-0.5">
          QR PAY
        </span>
      </div>
    );
  }
  if (id === 'card') {
    return (
      <div className="w-12 h-9 rounded-lg bg-white border border-slate-200 shadow-2xs flex flex-col items-center justify-center shrink-0 px-1 gap-0.5">
        <span className="text-[10px] font-black italic tracking-tight text-[#1A1F71] leading-none">
          VISA
        </span>
        <div className="flex items-center -space-x-1.5">
          <span className="w-3 h-3 rounded-full bg-[#EB001B] inline-block" />
          <span className="w-3 h-3 rounded-full bg-[#F79E1B]/90 inline-block" />
        </div>
      </div>
    );
  }
  if (id === 'momo') {
    return (
      <div className="w-12 h-9 rounded-lg bg-white border border-slate-200 shadow-2xs flex items-center justify-center shrink-0 gap-1 px-1">
        <span className="w-6 h-6 rounded-md bg-[#A50064] text-white text-[8px] font-black flex items-center justify-center leading-none">
          Mo
        </span>
        <span className="w-4 h-6 rounded-md bg-[#0068FF] text-white text-[8px] font-black flex items-center justify-center leading-none">
          Z
        </span>
      </div>
    );
  }
  return (
    <div className="w-12 h-9 rounded-lg bg-white border border-slate-200 shadow-2xs flex items-center justify-center shrink-0 p-1">
      <img src="/images/icons/skyjoy.png" alt="Vi Vu Club" className="w-7 h-7 object-contain" />
    </div>
  );
}

export default function StepPayment({
  bookingError,
  confirmedBooking,
  paymentMethod,
  onSelectPaymentMethod,
  formatPrice,
  onBackHome,
}) {
  return (
    <div className="space-y-4 animate-notice-in">
      {bookingError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-5 py-3 text-sm font-medium text-red-700">
          {bookingError}
        </div>
      )}
      {confirmedBooking ? (
        <div className="bg-white rounded-2xl p-7 shadow-md border border-emerald-200 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl">
            ✓
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">Đặt vé thành công!</h2>
          <p className="text-sm text-slate-600">
            Đặt chỗ của bạn đã được lưu. Hãy dùng mã đặt chỗ dưới đây để tra cứu tại mục{' '}
            <strong>Chuyến bay của tôi</strong> (liên hệ: {confirmedBooking.email}).
          </p>
          <div className="max-w-md mx-auto rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Mã đặt chỗ (PNR):</span>
              <strong className="text-vj-red text-lg">{confirmedBooking.pnr}</strong>
            </div>
            {(confirmedBooking.passengers || []).map((p) => {
              const ssr = (p.specialServiceCode || 'NONE').toUpperCase();
              const ssrLabel = ssr !== 'NONE' ? SERVICE_GUIDE[ssr]?.title || ssr : null;
              const isLapInfant =
                p.passengerType === 'INFANT' && ssr !== 'EXST' && !(Number(p.extraSeatCount || 0) > 0);
              return (
                <div key={p.id} className="space-y-0.5">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">{p.fullName}:</span>
                    <strong className="text-right">
                      {isLapInfant
                        ? `Đi cùng ${p.guardianName}`
                        : p.seatNumber || 'Chọn ghế khi Check-in'}
                    </strong>
                  </div>
                  {ssrLabel && (
                    <div className="text-right text-[11px] font-semibold text-amber-800">
                      Hỗ trợ đặc biệt: {ssrLabel} ({ssr})
                      {Number(p.petCount || 0) > 0 ? ` · ${p.petCount} lồng thú cưng` : ''}
                      {Number(p.extraSeatCount || 0) > 0 ? ` · +${p.extraSeatCount} ghế phụ` : ''}
                    </div>
                  )}
                </div>
              );
            })}
            <div className="flex justify-between">
              <span className="text-slate-500">Chuyến bay:</span>
              <strong>
                {confirmedBooking.flightNumber} ({confirmedBooking.route})
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Hạng vé:</span>
              <strong>{confirmedBooking.fareClass}</strong>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2">
              <span className="font-bold text-slate-800">Tổng đã thanh toán:</span>
              <strong className="text-vj-red text-base">
                {formatPrice(confirmedBooking.total)}
              </strong>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackHome}
            className="vj-yellow-gradient text-vj-dark font-extrabold px-8 py-3 rounded-xl shadow"
          >
            Về trang chủ Vi Vu Air
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-5">
          <h2 className="text-base font-extrabold text-slate-900">Chọn phương thức thanh toán</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PAYMENT_METHODS.map((pm) => (
              <label
                key={pm.id}
                className={`rounded-xl border-2 p-3.5 flex items-center gap-3 cursor-pointer transition ${
                  paymentMethod === pm.id
                    ? 'border-vj-red bg-red-50/40 font-bold text-slate-900 shadow-xs'
                    : 'border-slate-200 hover:border-red-200 text-slate-700 font-medium'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === pm.id}
                  onChange={() => onSelectPaymentMethod(pm.id)}
                  className="accent-vj-red shrink-0"
                />
                <PaymentLogo id={pm.id} />
                <span className="text-xs sm:text-sm leading-snug">{pm.label}</span>
              </label>
            ))}
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-slate-700">
            Bấm nút <strong>Thanh toán ngay</strong> ở góc dưới bên phải để xác nhận đặt chỗ và nhận
            mã PNR ngay lập tức.
          </div>
        </div>
      )}
    </div>
  );
}
