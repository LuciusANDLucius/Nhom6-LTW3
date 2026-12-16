import React from 'react';
import { VIET_FARE_CLASSES } from '../../../data/bookingConstants';
import { formatMoney, formatShortDate, formatTime } from '../../../utils/formatters';
import PriceComparePanel from './PriceComparePanel';

export default function StepSelectFlight({
  results,
  searchParams,
  fiveDays,
  dayMinPrices,
  promoDiscount,
  cheapestFlightId,
  selectedCell,
  fromAirport,
  toAirport,
  user,
  onRequireLogin,
  onShiftDate,
  onPickDate,
  onSelectCell,
}) {
  return (
    <>
      {/* 5-Day Date Strip */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onShiftDate(-1)}
          className="w-8 h-8 rounded-full bg-white hover:bg-vj-red text-slate-700 hover:text-white shadow-xs flex items-center justify-center font-bold transition shrink-0"
        >
          ‹
        </button>

        <div className="flex-1 grid grid-cols-3 sm:grid-cols-5 gap-2 items-center py-2">
          {fiveDays.map((d) => {
            const active = d.iso === searchParams.departDate;
            const activeMin =
              active && (results || []).length
                ? Math.min(...results.map((f) => Number(f.basePrice)))
                : null;
            const dayMin = active ? activeMin ?? dayMinPrices[d.iso] : dayMinPrices[d.iso];
            const displayMin =
              dayMin != null ? Math.round(dayMin * (1 - promoDiscount)) : null;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => onPickDate(d.iso)}
                className={`relative text-center py-2.5 px-2 transition ${
                  active ? 'z-10 scale-[1.03]' : 'rounded-lg hover:bg-white/60'
                }`}
              >
                {active && (
                  <svg
                    viewBox="0 0 180 98"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-2 -inset-y-2.5 w-[calc(100%+16px)] h-[calc(100%+20px)] drop-shadow-[0_4px_6px_rgba(215,25,32,0.28)]"
                  >
                    <defs>
                      <linearGradient id="vjCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#FFE84D" />
                        <stop offset="60%" stopColor="#FFCA18" />
                        <stop offset="100%" stopColor="#FFA700" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M36 84 C16 84 6 70 10 53 C12 42 22 34 34 34 C38 18 54 10 70 14 C80 4 100 4 110 14 C126 10 142 18 146 34 C158 34 168 42 170 53 C174 70 164 84 144 84 C134 91 116 92 104 86 C95 92 85 92 76 86 C64 92 46 91 36 84 Z"
                      fill="#D71920"
                      opacity="0.85"
                      transform="translate(0, 3)"
                    />
                    <path
                      d="M36 84 C16 84 6 70 10 53 C12 42 22 34 34 34 C38 18 54 10 70 14 C80 4 100 4 110 14 C126 10 142 18 146 34 C158 34 168 42 170 53 C174 70 164 84 144 84 C134 91 116 92 104 86 C95 92 85 92 76 86 C64 92 46 91 36 84 Z"
                      fill="url(#vjCloudGrad)"
                    />
                  </svg>
                )}

                <div className="relative z-10">
                  <div
                    className={`text-[11px] ${
                      active ? 'font-extrabold text-slate-900' : 'text-slate-600 font-medium'
                    }`}
                  >
                    {d.weekday}
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">{d.dayMonth}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? 'text-[#C81018] font-extrabold' : 'text-slate-600 font-semibold'
                    }`}
                  >
                    {displayMin != null ? (
                      <>
                        Từ{' '}
                        <strong className={active ? 'text-[13px]' : 'text-xs'}>
                          {formatMoney(displayMin)}
                        </strong>
                      </>
                    ) : (
                      <span className="text-slate-400 font-medium">Xem giá</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onShiftDate(1)}
          className="w-8 h-8 rounded-full bg-white hover:bg-vj-red text-slate-700 hover:text-white shadow-xs flex items-center justify-center font-bold transition shrink-0"
        >
          ›
        </button>
      </div>

      {/* Tính năng mở rộng: giá tham khảo thị trường (tự ẩn khi backend tắt) */}
      <PriceComparePanel
        from={searchParams.from}
        to={searchParams.to}
        date={searchParams.departDate}
        user={user}
        onRequireLogin={onRequireLogin}
      />

      {/* 4 Colored Fare Class Header Tabs */}
      <div className="hidden md:grid grid-cols-12 items-end -mb-3.5">
        <div className="col-span-3" />
        <div className="col-span-9 grid grid-cols-4 gap-1 px-0.5">
          {VIET_FARE_CLASSES.map((fc) => (
            <div
              key={fc.id}
              className={`${fc.headerBg} text-white text-center py-3 px-2 rounded-t-lg font-black italic tracking-wide text-xs sm:text-[14px] shadow-xs select-none`}
            >
              {fc.label}
            </div>
          ))}
        </div>
      </div>

      {/* Flight Rows */}
      {(results || []).length === 0 && (
        <div className="rounded-lg bg-white border border-slate-200 px-6 py-10 text-center text-sm text-slate-500">
          Không có chuyến bay nào cho chặng và ngày này. Vui lòng chọn ngày khác.
        </div>
      )}

      <div className="space-y-3">
        {(results || []).map((flight) => {
          const isRowSelected = selectedCell?.flightId === flight.id;
          const activeFareForRow = isRowSelected
            ? VIET_FARE_CLASSES.find((fc) => fc.id === selectedCell.fareId)
            : null;

          return (
            <div
              key={flight.id}
              className="rounded-lg overflow-hidden shadow-md bg-white border border-slate-200/90"
            >
              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Yellow-Orange Time Box */}
                <div className="md:col-span-3 bg-gradient-to-b from-[#FFE02E] via-[#FFC400] to-[#F59E0B] px-3 py-4 flex flex-col items-center justify-center text-center">
                  <div className="text-[11px] font-bold text-slate-800/80 tracking-wide">
                    {flight.flightNumber}
                  </div>
                  <div className="mt-0.5 flex items-baseline justify-center gap-1.5 text-slate-950">
                    <span className="text-xl font-black">{formatTime(flight.departureTime)}</span>
                    <span className="text-[11px] font-bold text-slate-800">Đến</span>
                    <span className="text-xl font-black">{formatTime(flight.arrivalTime)}</span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-slate-900">
                    {flight.airline || flight.aircraft || 'Airbus A321'} -{' '}
                    <span className="text-[#C81018] font-extrabold">Bay thẳng</span>
                  </div>
                  {flight.status === 'DELAYED' && (
                    <span className="mt-1 rounded-md bg-white/80 text-amber-900 px-2 py-0.5 text-[10px] font-bold">
                      Trễ giờ
                    </span>
                  )}
                  {flight.status === 'CANCELLED' && (
                    <span className="mt-1 rounded-md bg-slate-800/80 text-white px-2 py-0.5 text-[10px] font-bold">
                      Chuyến bị hủy
                    </span>
                  )}
                </div>

                {/* 4 Fare Cells */}
                <div className="md:col-span-9 grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-200">
                  {VIET_FARE_CLASSES.map((fc) => {
                    const isCancelled = flight.status === 'CANCELLED';
                    const seatsLeft =
                      fc.id === 'business'
                        ? flight.businessSeats ?? flight.seatsAvailable
                        : flight.economySeats ?? flight.seatsAvailable;
                    const isSoldOut = isCancelled || seatsLeft === 0;
                    const cellSelected =
                      selectedCell?.flightId === flight.id && selectedCell?.fareId === fc.id;
                    const priceVnd = Math.round(
                      flight.basePrice * fc.multiplier * (1 - promoDiscount)
                    );
                    const isBestPrice =
                      !isSoldOut && fc.id === 'eco' && flight.id === cheapestFlightId;

                    return (
                      <button
                        key={fc.id}
                        type="button"
                        disabled={isSoldOut}
                        onClick={() => onSelectCell(flight, fc, isSoldOut)}
                        className={`py-3 px-2 flex flex-col items-center justify-center transition ${
                          isSoldOut
                            ? 'bg-slate-100/70 text-slate-400 cursor-not-allowed opacity-70'
                            : cellSelected
                            ? `${fc.selectedCellBg} text-slate-900`
                            : 'bg-white hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <span
                          className={`md:hidden text-[10px] font-extrabold text-white px-2 py-0.5 rounded-md mb-1 ${fc.headerBg}`}
                        >
                          {fc.label}
                        </span>

                        {isSoldOut ? (
                          <span className="rounded-md bg-slate-200 text-slate-500 px-2.5 py-1 text-[11px] font-bold">
                            {isCancelled ? 'Đã hủy' : 'Hết chỗ'}
                          </span>
                        ) : (
                          <>
                            <span
                              className={`text-[15px] sm:text-[17px] font-extrabold leading-none ${
                                isBestPrice ? 'text-vj-red' : 'text-slate-900'
                              }`}
                            >
                              {formatMoney(priceVnd)}
                            </span>
                            {isBestPrice && (
                              <span className="mt-1 text-[10px] font-bold text-vj-red">
                                Giá tốt nhất
                              </span>
                            )}
                            <svg
                              className={`w-3.5 h-3.5 mt-1 text-slate-500 transition-transform ${
                                cellSelected ? 'rotate-180 text-slate-900' : ''
                              }`}
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2.5}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Expanded Accordion Panel */}
              {isRowSelected && activeFareForRow && (
                <div
                  className={`${activeFareForRow.panelBg} px-5 py-5 border-t border-black/10 animate-notice-in`}
                >
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-black/10">
                    <div className="text-center sm:text-left">
                      <div className="text-lg font-extrabold text-slate-900">
                        {flight.departureCode}
                      </div>
                      <div className="text-xs font-semibold text-slate-700">
                        {fromAirport?.city || flight.departureCode}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {formatTime(flight.departureTime)},{' '}
                        {formatShortDate(searchParams.departDate)}
                      </div>
                    </div>

                    <div className="flex-1 max-w-xs w-full text-center">
                      <div className="text-xs font-bold text-slate-800">
                        {flight.duration || '2 giờ 05 phút'}
                      </div>
                      <div className="flex items-center gap-1.5 my-1">
                        <span className="flex-1 h-[1.5px] bg-slate-500/50" />
                        <span className="text-vj-red text-sm">✈</span>
                        <span className="flex-1 h-[1.5px] bg-slate-500/50" />
                      </div>
                      <div className="text-[11px] font-semibold text-slate-700">Bay thẳng</div>
                    </div>

                    <div className="text-center sm:text-right">
                      <div className="text-lg font-extrabold text-slate-900">
                        {flight.arrivalCode}
                      </div>
                      <div className="text-xs font-semibold text-slate-700">
                        {toAirport?.city || flight.arrivalCode}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {formatTime(flight.arrivalTime)}, {formatShortDate(searchParams.departDate)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 text-xs sm:text-[13px] text-slate-800">
                    <div>
                      <div className="font-extrabold text-slate-900 mb-1.5">Bao gồm:</div>
                      <ul className="space-y-1">
                        {activeFareForRow.included.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span className="text-emerald-600 font-extrabold">✔</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="font-extrabold text-slate-900 mb-1.5">
                        Chưa bao gồm (Có thể mua thêm với phí):
                      </div>
                      <ul className="space-y-1">
                        {activeFareForRow.excluded.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span className="text-vj-red font-extrabold">✖</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-black/10 flex items-center justify-between text-xs">
                    <span className="text-blue-700 font-semibold underline cursor-pointer">
                      ⓘ Xem quy định giá vé ({activeFareForRow.label})
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-700">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center text-[11px]">
                        ✓
                      </span>
                      <span>Đã chọn</span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
