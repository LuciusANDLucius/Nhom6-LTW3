import React, { useState } from 'react';
import { airlineCheckInApi, getAirlineError } from '../../../api/airlineClient';
import AircraftSeatMap from '../../../components/AircraftSeatMap';
import { Notice, StatusBadge } from '../../../components/adminUi';
import { formatDateTime } from '../../../utils/formatters';

/**
 * Online Check-in ngay tại chỗ trên trang khách hàng (không chuyển trang sang /airline).
 * Gọi trực tiếp airline-api (:8084/v1/checkin/**) để tra cứu, chọn ghế A320 miễn phí và cấp Thẻ lên máy bay.
 */
export default function OnlineCheckInView({
  code,
  lastName,
  onCodeChange,
  onLastNameChange,
}) {
  const [baggageCount, setBaggageCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lookup, setLookup] = useState(null);
  const [seatMapData, setSeatMapData] = useState([]);
  const [chosenSeat, setChosenSeat] = useState('');

  const loadSeatMapIfNeeded = (res) => {
    const needsSeat = (res?.passengers || []).some(
      (p) => p.ticketStatus === 'ACTIVE' && p.checkinStatus === 'NOT_CHECKED_IN' && !p.seatNumber && p.passengerType !== 'INFANT'
    );
    if (needsSeat && res?.passengers?.[0]) {
      const fNum = res.flight?.flightNumber || res.passengers[0].flightNumber;
      const fDate = (res.flight?.departureTime || res.passengers[0].departureTime || '').slice(0, 10);
      if (fNum && fDate) {
        airlineCheckInApi.seats(fNum, fDate).then(setSeatMapData).catch(() => setSeatMapData([]));
        return;
      }
    }
    setSeatMapData([]);
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLookup(null);
    setSeatMapData([]);
    setChosenSeat('');
    setLoading(true);
    try {
      const res = await airlineCheckInApi.lookup(code.trim().toUpperCase(), lastName.trim());
      setLookup(res);
      loadSeatMapIfNeeded(res);
    } catch (err) {
      setError(getAirlineError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (recordId = null) => {
    setError('');
    setSuccess('');
    setCheckingIn(true);
    try {
      const res = await airlineCheckInApi.onlineCheckIn({
        bookingCode: code.trim().toUpperCase(),
        lastName: lastName.trim(),
        checkinRecordId: recordId,
        checkedBaggageCount: Number(baggageCount) || 0,
        seatNumber: chosenSeat || undefined,
      });
      setSuccess(
        `Làm thủ tục Check-in trực tuyến thành công! Đã cấp ${res.length} thẻ lên máy bay điện tử.`
      );
      setChosenSeat('');
      const refreshed = await airlineCheckInApi.lookup(code.trim().toUpperCase(), lastName.trim());
      setLookup(refreshed);
      loadSeatMapIfNeeded(refreshed);
    } catch (err) {
      setError(getAirlineError(err));
    } finally {
      setCheckingIn(false);
    }
  };

  const flight = lookup?.flight;
  const passengers = lookup?.passengers || [];
  const hasPendingCheckIn = passengers.some(
    (p) => p.ticketStatus === 'ACTIVE' && p.checkinStatus === 'NOT_CHECKED_IN'
  );
  const unassignedPending = passengers.find(
    (p) => p.ticketStatus === 'ACTIVE' && p.checkinStatus === 'NOT_CHECKED_IN' && !p.seatNumber && p.passengerType !== 'INFANT'
  );
  const allowedCabin = unassignedPending
    ? unassignedPending.fareClass?.toLowerCase() === 'business'
      ? 'BUSINESS'
      : 'ECONOMY'
    : null;
  const issuedPasses = passengers.filter(
    (p) => p.checkinStatus === 'CHECKED_IN' || p.checkinStatus === 'BOARDED'
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white bg-white/95 px-6 py-8 shadow-[0_14px_44px_rgba(15,23,42,0.1)] backdrop-blur-xs sm:px-10 sm:py-10">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Cột trái: Form tra cứu Check-in */}
          <div className="space-y-4 lg:col-span-5">
            <div>
              <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold uppercase text-vj-red">
                Online Check-in trực tuyến
              </span>
              <h2 className="mt-2 text-xl font-extrabold uppercase tracking-tight text-slate-800">
                LÀM THỦ TỤC CHUYẾN BAY
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                Mở từ <strong>24 giờ đến 45 phút</strong> trước giờ khởi hành. Nhập mã đặt chỗ (PNR) và họ/tên hành
                khách để chọn ghế miễn phí (nếu chưa chọn lúc đặt) và nhận <strong>Thẻ lên máy bay điện tử</strong> ngay
                tại đây.
              </p>
            </div>

            <form onSubmit={handleLookup} className="space-y-3 pt-1">
              <input
                type="text"
                required
                placeholder="Mã đặt chỗ (PNR)*"
                value={code}
                onChange={(e) => onCodeChange(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold uppercase text-slate-900 placeholder:font-normal placeholder:text-slate-400 shadow-2xs transition focus:border-vj-red focus:outline-none"
              />

              <input
                type="text"
                required
                placeholder="Họ hoặc tên hành khách*"
                value={lastName}
                onChange={(e) => onLastNameChange(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 shadow-2xs transition focus:border-vj-red focus:outline-none"
              />

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] px-6 py-3 text-sm font-extrabold text-slate-900 shadow-sm transition hover:brightness-95 disabled:opacity-60"
                >
                  {loading ? 'Đang tra cứu hồ sơ chuyến bay...' : 'Tra cứu & Làm thủ tục Check-in'}
                </button>
              </div>
            </form>
          </div>

          {/* Cột phải: Kết quả tra cứu & nút Check-in */}
          <div className="space-y-4 lg:col-span-7">
            {error && (
              <Notice type="error" onClose={() => setError('')}>
                {error}
              </Notice>
            )}
            {success && (
              <Notice type="success" onClose={() => setSuccess('')}>
                {success}
              </Notice>
            )}

            {!lookup ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50/40 p-5 text-xs leading-relaxed text-slate-700 space-y-2.5 sm:text-[13px]">
                <div className="font-extrabold text-slate-900">Lưu ý khi làm thủ tục Check-in trực tuyến:</div>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Hệ thống kết nối trực tiếp với <strong>Hãng bay Vi Vu Air</strong> để kiểm tra giờ bay thực tế, số
                    hiệu tàu bay, cổng khởi hành và cấp Thẻ lên máy bay.
                  </li>
                  <li>
                    Nếu lúc đặt vé bạn <strong>chưa chọn ghế</strong>, sơ đồ máy bay Airbus A320 sẽ hiện ra ngay bên
                    dưới để bạn chọn ghế trống miễn phí theo hạng vé.
                  </li>
                  <li>
                    Nếu có hành lý ký gửi, vui lòng mang đến Quầy Bag Drop tại sân bay trước giờ cất cánh tối thiểu 40
                    phút.
                  </li>
                </ul>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Thông tin chuyến bay */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded-md bg-vj-red px-2.5 py-1 text-xs font-extrabold text-white">
                        {flight?.flightNumber || passengers[0]?.flightNumber}
                      </span>
                      <span className="ml-2 text-base font-extrabold text-slate-900">
                        {flight?.from || passengers[0]?.from} → {flight?.to || passengers[0]?.to}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {flight && <StatusBadge status={flight.status} />}
                      {flight?.operationPhase && (
                        <StatusBadge status={flight.operationPhase} label={flight.operationPhaseLabel} />
                      )}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4">
                    <div>
                      <div className="text-[10px] text-slate-400">Giờ khởi hành</div>
                      <div className="font-bold text-slate-800">
                        {formatDateTime(flight?.departureTime || passengers[0]?.departureTime)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Tàu bay</div>
                      <div className="font-bold text-slate-800">
                        {flight?.aircraftCode || '—'} {flight?.aircraftType ? `(${flight.aircraftType})` : ''}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Cổng dự kiến</div>
                      <div className="font-bold text-slate-800">{flight?.gate || passengers[0]?.gate || 'G01'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Tình trạng giờ bay</div>
                      <div className="font-bold text-slate-800">
                        {flight?.delayed ? `Trễ ${flight.delayMinutes} phút` : 'Đúng giờ'}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${
                      lookup.onlineCheckInEligible
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {lookup.eligibilityMessage}
                  </div>
                </div>

                {/* Danh sách hành khách */}
                <div className="space-y-2.5">
                  {passengers.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{p.passengerName}</div>
                        <div className="text-slate-500">
                          {p.passengerType === 'INFANT' ? (
                            <span className="font-semibold text-slate-700">Em bé · ngồi cùng {p.guardianName}</span>
                          ) : p.seatNumber ? (
                            <>
                              Ghế <strong className="text-slate-800">{p.seatNumber}</strong>
                            </>
                          ) : (
                            <span className="font-semibold text-amber-700">
                              {chosenSeat ? `Sẽ chọn ghế ${chosenSeat}` : 'Chưa chọn ghế (chọn bên dưới hoặc tự gán)'}
                            </span>
                          )}{' '}
                          · Hạng <span className="uppercase">{p.fareClass || 'ECO'}</span> {p.idNumber && <> · CCCD: {p.idNumber}</>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={p.checkinStatus} />
                        {lookup.onlineCheckInEligible &&
                          p.ticketStatus === 'ACTIVE' &&
                          p.checkinStatus === 'NOT_CHECKED_IN' && (
                            <button
                              type="button"
                              disabled={checkingIn}
                              onClick={() => handleCheckIn(p.id)}
                              className="adm-btn-primary"
                            >
                              {checkingIn ? 'Đang xử lý...' : 'Check-in'}
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>

                {lookup.onlineCheckInEligible && hasPendingCheckIn && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <label className="flex items-center gap-2 font-semibold text-slate-700">
                      <span>Số kiện hành lý ký gửi:</span>
                      <input
                        type="number"
                        min="0"
                        max="5"
                        value={baggageCount}
                        onChange={(e) => setBaggageCount(e.target.value)}
                        className="adm-input w-20"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={checkingIn}
                      onClick={() => handleCheckIn(null)}
                      className="adm-btn-primary"
                    >
                      {checkingIn ? 'Đang làm thủ tục...' : '✓ Xác nhận Check-in'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sơ đồ A320 chọn ghế miễn phí ngay tại trang khách nếu vé chưa có ghế */}
      {lookup && unassignedPending && lookup.onlineCheckInEligible && seatMapData.length > 0 && (
        <div className="rounded-2xl border border-white bg-white/95 p-6 shadow-[0_14px_44px_rgba(15,23,42,0.1)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                💺 Chọn chỗ ngồi khi Check-in (miễn phí)
              </h3>
              <p className="text-xs text-slate-500">
                Vé của bạn chưa chọn ghế lúc đặt. Bấm chọn 1 ghế trống thuộc hạng{' '}
                <strong>{allowedCabin === 'BUSINESS' ? 'Thương gia (hàng 1–2)' : 'Phổ thông (hàng 3–10)'}</strong> rồi
                bấm <strong>Check-in</strong> ở trên (hoặc để trống để hệ thống tự sắp xếp).
              </p>
            </div>
            {chosenSeat && (
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-900">
                  Đang chọn: Ghế {chosenSeat}
                </span>
                <button
                  type="button"
                  onClick={() => setChosenSeat('')}
                  className="text-xs font-semibold text-slate-500 hover:text-vj-red"
                >
                  Bỏ chọn
                </button>
              </div>
            )}
          </div>
          <AircraftSeatMap
            seats={seatMapData}
            mode="booking"
            orientation="horizontal"
            aircraftTitle={`CHỌN GHẾ CHECK-IN · ${flight?.flightNumber || passengers[0]?.flightNumber || ''}`}
            selectedSeatCode={chosenSeat}
            allowedCabin={allowedCabin}
            onSeatClick={(s) => setChosenSeat((prev) => (prev === s.code ? '' : s.code))}
            showPriceLegend={false}
          />
        </div>
      )}

      {/* Thẻ lên máy bay điện tử (Boarding Pass) đã cấp */}
      {issuedPasses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">
              🎫 Thẻ lên máy bay điện tử (Boarding Pass)
            </h3>
            <button type="button" onClick={() => window.print()} className="adm-btn-ghost text-xs">
              🖨️ In thẻ lên máy bay
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {issuedPasses.map((bp) => (
              <div
                key={bp.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
              >
                <div className="flex items-center justify-between bg-gradient-to-r from-vj-red to-orange-500 px-5 py-3.5 text-white">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest opacity-85">
                      Vi Vu Air · Boarding Pass
                    </div>
                    <div className="text-lg font-extrabold">{bp.flightNumber}</div>
                  </div>
                  <span className="rounded-lg bg-white/20 px-2.5 py-1 font-mono text-xs font-bold">
                    {bp.boardingPassCode}
                  </span>
                </div>
                <div className="space-y-3 p-5 text-xs">
                  <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-3">
                    <div>
                      <div className="text-xl font-extrabold text-slate-900">{bp.from}</div>
                      <div className="text-[10px] text-slate-500">Khởi hành</div>
                    </div>
                    <div className="text-lg text-vj-red">✈</div>
                    <div className="text-right">
                      <div className="text-xl font-extrabold text-slate-900">{bp.to}</div>
                      <div className="text-[10px] text-slate-500">Điểm đến</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-slate-400">Hành khách</div>
                      <div className="font-bold text-slate-900">{bp.passengerName}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Mã đặt chỗ (PNR)</div>
                      <div className="font-bold text-vj-red">{bp.bookingCode}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Ghế / Cổng</div>
                      <div className="font-bold text-slate-900">
                        {bp.seatNumber} · Cổng {bp.gate || 'G01'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Giờ lên máy bay</div>
                      <div className="font-bold text-slate-900">{formatDateTime(bp.boardingTime)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Số thứ tự (SEQ)</div>
                      <div className="font-bold text-slate-900">#{bp.sequenceNumber || 1}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Hành lý ký gửi</div>
                      <div className="font-bold text-slate-900">{bp.checkedBaggageCount || 0} kiện</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
