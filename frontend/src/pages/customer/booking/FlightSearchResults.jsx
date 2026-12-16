import React, { useState } from 'react';
import { FARE_CLASSES, formatVND } from '../../../data/vietjetData';

function formatTime(iso) {
  if (!iso) return '--:--';
  const match = String(iso).match(/T(\d{2}:\d{2})/);
  return match ? match[1] : String(iso).slice(11, 16) || '--:--';
}

export default function FlightSearchResults({
  results,
  searchParams,
  airports,
  usingDemoData,
  onClear,
  onBookingConfirmed,
}) {
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [passengerName, setPassengerName] = useState('');
  const [passengerEmail, setPassengerEmail] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [addBaggage, setAddBaggage] = useState(false);
  const [addMeal, setAddMeal] = useState(false);
  const [addSeat, setAddSeat] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  if (!results) return null;

  const fromAirport = airports.find((a) => a.code === searchParams.from);
  const toAirport = airports.find((a) => a.code === searchParams.to);
  const passengerCount =
    searchParams.adults + searchParams.children + searchParams.infants;
  const promoDiscount = searchParams.promoCode ? 0.1 : 0;

  const openBookingModal = (flight, fareClass) => {
    setSelectedOffer({ flight, fareClass });
    setConfirmedBooking(null);
    setAddBaggage(false);
    setAddMeal(false);
    setAddSeat(false);
  };

  const calculateTotal = () => {
    if (!selectedOffer) return 0;
    const baseFare =
      selectedOffer.flight.basePrice * selectedOffer.fareClass.multiplier;
    const tripMultiplier = searchParams.tripType === 'roundtrip' ? 2 : 1;
    const ticketTotal = baseFare * passengerCount * tripMultiplier * (1 - promoDiscount);
    const extras =
      (addBaggage ? 220000 : 0) +
      (addMeal ? 115000 : 0) +
      (addSeat ? 65000 : 0);
    return ticketTotal + extras * passengerCount;
  };

  const handleConfirmBooking = (e) => {
    e.preventDefault();
    const pnr = 'VJ' + Math.random().toString(36).substring(2, 6).toUpperCase();
    const booking = {
      pnr,
      passengerName: passengerName.trim().toUpperCase(),
      email: passengerEmail.trim(),
      phone: passengerPhone.trim(),
      flightNumber: selectedOffer.flight.flightNumber,
      route: `${selectedOffer.flight.departureCode} → ${selectedOffer.flight.arrivalCode}`,
      date: searchParams.departDate,
      fareClass: selectedOffer.fareClass.name,
      total: calculateTotal(),
      status: 'Đã xác nhận • Thanh toán thành công',
    };
    setConfirmedBooking(booking);
    onBookingConfirmed(booking);
  };

  return (
    <section id="search-results" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      <div className="bg-white rounded-2xl shadow-card border border-slate-200 overflow-hidden">
        {/* Results Header */}
        <div className="bg-gradient-to-r from-vj-red to-vj-redDark text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-vj-yellow uppercase">
              <span>Kết quả tìm kiếm chuyến bay</span>
              {usingDemoData && (
                <span className="rounded-md bg-white/15 text-white px-2 py-0.5 text-[10px]">
                  Dữ liệu minh họa
                </span>
              )}
              {searchParams.promoCode && (
                <span className="rounded-md bg-vj-yellow text-vj-dark px-2 py-0.5 text-[10px]">
                  Mã {searchParams.promoCode}: -10%
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold mt-0.5">
              {fromAirport?.city || searchParams.from} ({searchParams.from}) →{' '}
              {toAirport?.city || searchParams.to} ({searchParams.to})
            </h2>
            <p className="text-xs text-white/85 mt-0.5">
              Ngày đi: <strong>{searchParams.departDate}</strong>
              {searchParams.tripType === 'roundtrip' && searchParams.returnDate
                ? ` • Ngày về: ${searchParams.returnDate}`
                : ' • Một chiều'}{' '}
              • {passengerCount} hành khách
            </p>
          </div>

          <button
            type="button"
            onClick={onClear}
            className="rounded-lg bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold text-white transition"
          >
            ✕ Đóng kết quả
          </button>
        </div>

        {/* Flight Cards */}
        <div className="p-5 sm:p-6 space-y-4">
          {results.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              Không tìm thấy chuyến bay phù hợp cho chặng này. Vui lòng thử ngày khác.
            </div>
          ) : (
            results.map((flight) => (
              <div
                key={flight.id}
                className="rounded-2xl border border-slate-200 hover:border-red-300 transition p-4 sm:p-5 bg-slate-50/40"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  {/* Flight schedule info */}
                  <div className="flex items-center gap-4 sm:gap-6">
                    <div className="w-12 h-12 rounded-xl bg-vj-red text-white flex flex-col items-center justify-center font-extrabold text-xs shrink-0 shadow-sm">
                      <span>VJ</span>
                      <span className="text-[10px] text-vj-yellow">AIR</span>
                    </div>

                    <div className="flex items-center gap-4 sm:gap-6">
                      <div>
                        <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
                          {formatTime(flight.departureTime)}
                        </div>
                        <div className="text-xs font-bold text-slate-500">
                          {flight.departureCode}
                        </div>
                      </div>

                      <div className="flex flex-col items-center min-w-[90px]">
                        <span className="text-[11px] font-semibold text-slate-500">
                          {flight.duration || '2g 05p'}
                        </span>
                        <div className="w-full flex items-center gap-1 my-1">
                          <span className="w-2 h-2 rounded-full bg-vj-red" />
                          <span className="flex-1 h-[2px] bg-slate-300" />
                          <span className="text-vj-red text-xs">✈</span>
                        </div>
                        <span className="text-[11px] font-bold text-vj-red">
                          {flight.flightNumber} • Bay thẳng
                        </span>
                      </div>

                      <div>
                        <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
                          {formatTime(flight.arrivalTime)}
                        </div>
                        <div className="text-xs font-bold text-slate-500">
                          {flight.arrivalCode}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Fare class options */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 lg:max-w-2xl">
                    {FARE_CLASSES.map((fare) => {
                      const price =
                        flight.basePrice * fare.multiplier * (1 - promoDiscount);
                      return (
                        <button
                          key={fare.id}
                          type="button"
                          onClick={() => openBookingModal(flight, fare)}
                          className={`text-left rounded-xl border-2 p-3 hover:shadow-md transition flex flex-col justify-between ${fare.color}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md ${fare.badgeColor}`}
                            >
                              {fare.name}
                            </span>
                            <span className="text-[11px] text-slate-500 font-medium">
                              Còn {flight.seatsAvailable || 12} chỗ
                            </span>
                          </div>
                          <div className="mt-2 text-base font-extrabold text-slate-900">
                            {formatVND(price)}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-600 line-clamp-1">
                            {fare.perks[0]}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Booking & Passenger Modal */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto">
            <div className="bg-vj-red text-white px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <div>
                <div className="text-xs font-bold text-vj-yellow uppercase">
                  Xác nhận đặt vé Vi Vu Air
                </div>
                <h3 className="text-lg font-extrabold">
                  {selectedOffer.flight.flightNumber} •{' '}
                  {selectedOffer.flight.departureCode} →{' '}
                  {selectedOffer.flight.arrivalCode} ({selectedOffer.fareClass.name})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                className="text-white/80 hover:text-white text-xl font-bold"
              >
                ✕
              </button>
            </div>

            {confirmedBooking ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl">
                  ✓
                </div>
                <h4 className="text-xl font-extrabold text-slate-900">
                  Đặt vé thành công!
                </h4>
                <p className="text-sm text-slate-600">
                  Mã đặt chỗ (PNR) của bạn đã được tạo. Bạn có thể dùng mã này tại mục{' '}
                  <strong>Chuyến bay của tôi</strong> hoặc <strong>Online Check-in</strong>.
                </p>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mã đặt chỗ (PNR):</span>
                    <strong className="text-vj-red text-base">{confirmedBooking.pnr}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Hành khách:</span>
                    <strong>{confirmedBooking.passengerName}</strong>
                  </div>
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
                  <div className="flex justify-between border-t border-slate-200 pt-2 mt-2">
                    <span className="text-slate-700 font-bold">Tổng thanh toán:</span>
                    <strong className="text-vj-red text-base">
                      {formatVND(confirmedBooking.total)}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedOffer(null)}
                  className="w-full vj-yellow-gradient text-vj-dark font-extrabold py-3 rounded-xl shadow"
                >
                  Hoàn tất
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="p-6 space-y-4">
                {/* Perks summary */}
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-slate-700">
                  <div className="font-bold text-slate-900 mb-1">
                    Quyền lợi hạng vé {selectedOffer.fareClass.name}:
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {selectedOffer.fareClass.perks.map((perk) => (
                      <li key={perk}>{perk}</li>
                    ))}
                  </ul>
                </div>

                {/* Passenger info */}
                <div className="space-y-3">
                  <div className="text-sm font-bold text-slate-900">
                    Thông tin hành khách đại diện
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Họ và tên (VD: NGUYEN VAN A)"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-vj-red focus:outline-none"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="email"
                      required
                      placeholder="Email nhận vé điện tử"
                      value={passengerEmail}
                      onChange={(e) => setPassengerEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-vj-red focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Số điện thoại"
                      value={passengerPhone}
                      onChange={(e) => setPassengerPhone(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-vj-red focus:outline-none"
                    />
                  </div>
                </div>

                {/* Add-ons */}
                <div className="space-y-2">
                  <div className="text-sm font-bold text-slate-900">
                    Dịch vụ bổ trợ (tùy chọn)
                  </div>
                  <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm cursor-pointer hover:bg-slate-50">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={addBaggage}
                        onChange={(e) => setAddBaggage(e.target.checked)}
                        className="accent-vj-red"
                      />
                      <span>🧳 Mua thêm 20kg hành lý ký gửi</span>
                    </span>
                    <strong className="text-vj-red">+220.000đ</strong>
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm cursor-pointer hover:bg-slate-50">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={addMeal}
                        onChange={(e) => setAddMeal(e.target.checked)}
                        className="accent-vj-red"
                      />
                      <span>🍜 Combo suất ăn nóng + nước suối</span>
                    </span>
                    <strong className="text-vj-red">+115.000đ</strong>
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm cursor-pointer hover:bg-slate-50">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={addSeat}
                        onChange={(e) => setAddSeat(e.target.checked)}
                        className="accent-vj-red"
                      />
                      <span>💺 Chọn chỗ ngồi cửa sổ / lối đi</span>
                    </span>
                    <strong className="text-vj-red">+65.000đ</strong>
                  </label>
                </div>

                {/* Total & Confirm */}
                <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500">
                      Tổng cộng ({passengerCount} khách
                      {searchParams.tripType === 'roundtrip' ? ' • Khứ hồi' : ''})
                    </div>
                    <div className="text-xl font-extrabold text-vj-red">
                      {formatVND(calculateTotal())}
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="vj-yellow-gradient text-vj-dark font-extrabold px-7 py-3 rounded-xl shadow hover:brightness-95 transition"
                  >
                    Xác nhận đặt vé
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
