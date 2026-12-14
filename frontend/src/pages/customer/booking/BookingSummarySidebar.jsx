import React from 'react';
import { formatShortDate, formatTime } from '../../../utils/formatters';

export default function BookingSummarySidebar({
  step,
  fullPassengerName,
  passengerCount,
  fromAirport,
  toAirport,
  searchParams,
  selectedFlight,
  selectedFare,
  tripSubtotalVnd,
  baseFareVnd,
  taxFeeVnd,
  servicesVnd,
  insuranceVnd,
  grandTotalVnd,
  formatPrice,
}) {
  return (
    <aside className="lg:col-span-4 lg:sticky lg:top-6">
      <div className="rounded-lg overflow-hidden bg-white shadow-card border border-slate-200">
        <div className="bg-gradient-to-r from-[#E53935] via-[#EF5350] to-[#FF8A80] text-white px-4 py-3 font-extrabold text-sm uppercase tracking-wide flex items-center justify-between">
          <span>THÔNG TIN ĐẶT CHỖ</span>
          {step >= 3 && (
            <span className="rounded-md bg-white/20 text-white px-3 py-0.5 text-[11px] font-extrabold normal-case">
              Chi Tiết
            </span>
          )}
        </div>

        <div className="p-3.5 space-y-2.5 text-sm">
          <div className="rounded-lg bg-slate-50 border border-slate-100 px-3.5 py-2.5 font-bold text-slate-800 flex items-center justify-between gap-2">
            <span className="truncate">{fullPassengerName || 'Thông tin hành khách'}</span>
            <span className="text-xs font-semibold text-slate-500 shrink-0">
              {passengerCount} khách
            </span>
          </div>

          <div className="rounded-md bg-slate-100 px-3.5 py-2 flex items-center justify-between text-xs sm:text-sm">
            <span className="font-bold text-slate-800">Chuyến đi</span>
            {selectedFlight && (
              <span className="font-extrabold text-vj-red">{formatPrice(tripSubtotalVnd)}</span>
            )}
          </div>

          <div className="px-2 py-1 text-xs space-y-1">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <span>
                {fromAirport?.city || searchParams.from} ({searchParams.from})
              </span>
              <span className="text-vj-red">✈</span>
              <span>
                {toAirport?.city || searchParams.to} ({searchParams.to})
              </span>
            </div>
            {selectedFlight && selectedFare ? (
              <div className="text-slate-500">
                {formatShortDate(searchParams.departDate)} |{' '}
                {formatTime(selectedFlight.departureTime)} -{' '}
                {formatTime(selectedFlight.arrivalTime)} | {selectedFlight.flightNumber} |{' '}
                <strong className="text-slate-700">{selectedFare.label}</strong>
              </div>
            ) : (
              <div className="text-slate-400">Chưa chọn chuyến bay</div>
            )}
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-100 px-3.5 py-2.5 flex items-center justify-between text-xs sm:text-sm">
            <span className="font-bold text-slate-700">Giá vé</span>
            <span className="font-extrabold text-slate-900">
              {selectedFlight ? formatPrice(baseFareVnd) : '0 VND'}
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-100 px-3.5 py-2.5 flex items-center justify-between text-xs sm:text-sm">
            <span className="font-bold text-slate-700">Thuế, phí</span>
            <span className="font-extrabold text-slate-900">
              {selectedFlight ? formatPrice(taxFeeVnd) : '0 VND'}
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-100 px-3.5 py-2.5 flex items-center justify-between text-xs sm:text-sm">
            <span className="font-bold text-slate-700">Dịch vụ</span>
            <span className="font-extrabold text-slate-900">{formatPrice(servicesVnd)}</span>
          </div>

          {step >= 3 && insuranceVnd > 0 && (
            <div className="rounded-lg border border-slate-200 overflow-hidden text-xs">
              <div className="bg-[#EFEFF1] px-3.5 py-2 flex items-center justify-between">
                <span className="font-bold text-slate-700">Dịch vụ bổ sung</span>
                <strong className="text-vj-red font-extrabold">{formatPrice(insuranceVnd)}</strong>
              </div>
              <div className="px-3.5 py-2 bg-white space-y-1">
                <div className="flex items-center justify-between font-bold text-slate-800">
                  <span>Bảo hiểm du lịch Vi Vu Travel Safe</span>
                  <span>{formatPrice(insuranceVnd)}</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  BaoViet Insurance • Cấp kèm vé điện tử
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 px-4 py-4 flex items-center justify-between">
          <span className="font-bold text-sm text-slate-600">Tổng tiền</span>
          <span className="text-xl font-extrabold text-vj-red">{formatPrice(grandTotalVnd)}</span>
        </div>
      </div>
    </aside>
  );
}
