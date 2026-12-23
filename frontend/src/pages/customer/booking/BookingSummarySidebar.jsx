import React from 'react';
import { SERVICE_GUIDE } from '../../../data/specialServiceRules';
import { formatShortDate, formatTime } from '../../../utils/formatters';
import { fullName } from './passengers';

export default function BookingSummarySidebar({
  step,
  passengers,
  lines,
  fromAirport,
  toAirport,
  searchParams,
  selectedFlight,
  selectedFare,
  tripSubtotalVnd,
  rawBaseFareVnd,
  baseFareVnd,
  voucherDiscountVnd,
  appliedVoucher,
  voucherInput,
  onVoucherInputChange,
  onApplyVoucher,
  onRemoveVoucher,
  voucherError,
  voucherLoading,
  activeVouchers,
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
            <span className="truncate">{fullName(passengers[0]) || 'Thông tin hành khách'}</span>
            <span className="text-xs font-semibold text-slate-500 shrink-0">
              {passengers.length} khách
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
              {selectedFlight ? formatPrice(rawBaseFareVnd ?? baseFareVnd) : '0 VND'}
            </span>
          </div>

          {lines.length > 0 && passengers.length > 0 && (
            <div className="px-3.5 text-[11px] text-slate-500 space-y-0.5">
              {passengers.map((p, i) => {
                const line = lines[i];
                if (!line) return null;
                const ssr = (p.specialServiceCode || 'NONE').toUpperCase();
                const ssrInfo = ssr !== 'NONE' ? SERVICE_GUIDE[ssr] : null;
                const hasExtraSeat = ssr === 'EXST' || Number(p.extraSeatCount || 0) > 0;
                return (
                  <div key={p.key} className="space-y-0.5">
                    <div className="flex justify-between gap-2">
                      <span className="truncate">{fullName(p) || p.label}</span>
                      <span className="shrink-0">
                        {p.type === 'INFANT' && !hasExtraSeat ? 'Ngồi lòng người lớn' : formatPrice(Number(line.fare))}
                      </span>
                    </div>
                    {ssrInfo && (
                      <div className="flex items-center justify-between gap-2 pl-2 text-[10px] text-amber-800">
                        <span className="truncate">
                          ↳ {ssrInfo.title} ({ssr})
                        </span>
                        <span className="shrink-0 font-semibold">{ssrInfo.price}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {voucherDiscountVnd > 0 && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 flex items-center justify-between text-xs sm:text-sm">
              <span className="font-bold text-emerald-700">
                Voucher ({appliedVoucher?.code})
              </span>
              <span className="font-extrabold text-emerald-700">
                -{formatPrice(voucherDiscountVnd)}
              </span>
            </div>
          )}

          {/* Ô nhập & chọn nhanh Voucher sàn */}
          {onApplyVoucher && (
            <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/50 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>🎟️ Mã giảm giá (Voucher sàn)</span>
                {appliedVoucher?.valid && (
                  <button
                    type="button"
                    onClick={onRemoveVoucher}
                    className="text-[11px] font-semibold text-red-600 hover:underline"
                  >
                    Bỏ mã
                  </button>
                )}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={voucherInput || ''}
                  onChange={(e) => onVoucherInputChange(e.target.value.toUpperCase())}
                  placeholder="Nhập mã (VD: VIVU10)"
                  className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono uppercase focus:border-vj-red focus:outline-none"
                />
                <button
                  type="button"
                  disabled={voucherLoading || !selectedFlight}
                  onClick={() => onApplyVoucher()}
                  className="shrink-0 rounded-md bg-vj-red px-3 py-1.5 text-xs font-bold text-white hover:bg-vj-redDark disabled:opacity-50"
                >
                  {voucherLoading ? '...' : 'Áp dụng'}
                </button>
              </div>
              {voucherError && (
                <div className="text-[11px] font-medium text-red-600">{voucherError}</div>
              )}
              {appliedVoucher?.valid && (
                <div className="text-[11px] font-semibold text-emerald-700">
                  ✓ {appliedVoucher.message}
                </div>
              )}
              {Array.isArray(activeVouchers) && activeVouchers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {activeVouchers.slice(0, 4).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onApplyVoucher(v.code)}
                      title={v.description}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                        appliedVoucher?.code === v.code
                          ? 'border-emerald-500 bg-emerald-100 text-emerald-800'
                          : 'border-amber-300 bg-white text-amber-800 hover:bg-amber-100'
                      }`}
                    >
                      {v.code}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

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
