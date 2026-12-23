import React, { useEffect, useState } from 'react';
import { airlineCheckInApi, getAirlineError } from '../../api/airlineClient';
import AircraftSeatMap from '../../components/AircraftSeatMap';
import { IconBuilding, IconCheck, IconHome, IconPlane, IconSeat, IconTicket } from '../../components/adminIcons';
import { Badge, Notice, StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

/**
 * Trang Online Check-in chính thức của HÃNG BAY Vi Vu Air (/airline/checkin hoặc /checkin).
 * Gọi TRỰC TIẾP airline-api (:8084/v1/checkin/**), KHÔNG qua sàn bán vé.
 */
export default function AirlinePublicCheckInPage({ onBackToHome, onOpenAirlineAdmin }) {
  const [bookingCode, setBookingCode] = useState('');
  const [lastName, setLastName] = useState('');
  const [baggageCount, setBaggageCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lookup, setLookup] = useState(null);
  const [seatMapData, setSeatMapData] = useState([]);
  const [chosenSeat, setChosenSeat] = useState('');

  // Tự điền mã đặt chỗ & họ từ query string khi khách chuyển từ sàn bán vé sang trang check-in của hãng
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qCode = params.get('code');
    const qLast = params.get('lastName');
    if (qCode) setBookingCode(qCode.toUpperCase());
    if (qLast) setLastName(qLast);
  }, []);

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLookup(null);
    setSeatMapData([]);
    setChosenSeat('');
    setLoading(true);
    try {
      const res = await airlineCheckInApi.lookup(bookingCode.trim().toUpperCase(), lastName.trim());
      setLookup(res);
      const needsSeat = (res?.passengers || []).some(
        (p) =>
          p.ticketStatus === 'ACTIVE' &&
          p.checkinStatus === 'NOT_CHECKED_IN' &&
          !p.seatNumber &&
          (p.passengerType !== 'INFANT' || p.specialServiceCode === 'EXST' || (p.extraSeatCount || 0) > 0)
      );
      if (needsSeat && res?.passengers?.[0]) {
        const fNum = res.flight?.flightNumber || res.passengers[0].flightNumber;
        const fDate = (res.flight?.departureTime || res.passengers[0].departureTime || '').slice(0, 10);
        if (fNum && fDate) {
          airlineCheckInApi.seats(fNum, fDate).then(setSeatMapData).catch(() => setSeatMapData([]));
        }
      }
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
        bookingCode: bookingCode.trim().toUpperCase(),
        lastName: lastName.trim(),
        checkinRecordId: recordId,
        checkedBaggageCount: Number(baggageCount) || 0,
        seatNumber: chosenSeat || undefined,
      });
      setSuccess(
        `Làm thủ tục Check-in trực tuyến thành công! Đã cấp ${res.length} thẻ lên máy bay điện tử.`
      );
      setChosenSeat('');
      // Tải lại thông tin vé kèm Boarding Pass mới cấp
      const refreshed = await airlineCheckInApi.lookup(bookingCode.trim().toUpperCase(), lastName.trim());
      setLookup(refreshed);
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
  const allowedCabinForCheckIn = unassignedPending
    ? unassignedPending.fareClass?.toLowerCase() === 'business'
      ? 'BUSINESS'
      : 'ECONOMY'
    : null;
  const issuedPasses = passengers.filter(
    (p) => p.checkinStatus === 'CHECKED_IN' || p.checkinStatus === 'BOARDED'
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-slate-900">
      {/* Header Hãng bay */}
      <header className="border-b border-white/10 bg-slate-950/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-vj-red to-orange-500 text-white shadow-lg">
              <IconPlane className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold text-white">Vi Vu Air · Online Check-in</div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-amber-300">
                Cổng làm thủ tục trực tuyến chính thức của Hãng bay
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAirlineAdmin}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <IconBuilding className="h-3.5 w-3.5" />
              <span>Nhân viên hãng</span>
            </button>
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
            >
              <IconHome className="h-3.5 w-3.5" />
              <span>Về sàn đặt vé</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        {/* Form tra cứu check-in của hãng */}
        <div className="rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div>
                <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold uppercase text-vj-red">
                  Hệ thống Check-in Hãng bay (airline-api)
                </span>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                  Làm thủ tục chuyến bay trực tuyến
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Mở từ <strong>24 giờ đến 45 phút</strong> trước giờ khởi hành. Vé đã thanh toán trên sàn bán vé sẽ tự động đồng bộ về hệ thống hãng để làm thủ tục và nhận thẻ lên máy bay.
                </p>
              </div>

              <form onSubmit={handleLookup} className="space-y-3">
                <div>
                  <label className="adm-label">Mã đặt chỗ (PNR)</label>
                  <input
                    type="text"
                    required
                    value={bookingCode}
                    onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
                    placeholder="VD: BK8X92AB"
                    className="adm-input w-full py-2.5 uppercase font-bold"
                  />
                </div>
                <div>
                  <label className="adm-label">Họ hoặc tên hành khách</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="VD: Nguyen"
                    className="adm-input w-full py-2.5"
                  />
                </div>
                <button type="submit" disabled={loading} className="adm-btn-primary w-full py-3">
                  {loading ? 'Đang tra cứu trên hệ thống hãng...' : 'Tra cứu hồ sơ chuyến bay'}
                </button>
              </form>
            </div>

            {/* Cột phải: Kết quả tra cứu & Trạng thái khai thác trực tiếp từ hãng */}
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
                <div className="flex h-full flex-col justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-xs text-slate-600 space-y-3">
                  <div className="text-sm font-bold text-slate-800">Lưu ý khi làm thủ tục với Hãng bay Vi Vu Air</div>
                  <ul className="list-disc space-y-1.5 pl-4">
                    <li>Thủ tục Check-in và cấp Thẻ lên máy bay do <strong>Hãng bay trực tiếp thực hiện</strong>, tách biệt với sàn bán vé.</li>
                    <li>Hệ thống hiển thị trực tiếp số hiệu tàu bay, cổng khởi hành, tình trạng delay và tiến trình khai thác thực tế (nạp nhiên liệu, mở cửa lên tàu bay...).</li>
                    <li>Nếu có hành lý ký gửi, vui lòng mang đến Quầy Bag Drop trước giờ bay tối thiểu 40 phút.</li>
                  </ul>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Thông tin chuyến bay từ hãng */}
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

                  {/* Danh sách hành khách & nút check-in */}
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
                        <IconCheck className="h-3.5 w-3.5" />
                        <span>{checkingIn ? 'Đang làm thủ tục...' : 'Check-in tất cả hành khách'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sơ đồ A320 chọn ghế miễn phí lúc Online Check-in cho vé chưa chọn ghế lúc đặt */}
        {lookup && unassignedPending && lookup.onlineCheckInEligible && seatMapData.length > 0 && (
          <div className="rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <IconSeat className="h-5 w-5 text-vj-red" />
                  <span>Chọn chỗ ngồi khi Check-in (miễn phí)</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Vé của bạn chưa chọn ghế lúc đặt. Hãy bấm chọn 1 ghế trống thuộc hạng{' '}
                  <strong>{allowedCabinForCheckIn === 'BUSINESS' ? 'Thương gia (hàng 1–2)' : 'Phổ thông (hàng 3–10)'}</strong>{' '}
                  rồi bấm <strong>Check-in</strong> (hoặc để trống để hãng tự sắp xếp).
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
              allowedCabin={allowedCabinForCheckIn}
              onSeatClick={(s) => setChosenSeat((prev) => (prev === s.code ? '' : s.code))}
              showPriceLegend={false}
            />
          </div>
        )}

        {/* Thẻ lên máy bay điện tử đã cấp */}
        {issuedPasses.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-white">
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <IconTicket className="h-5 w-5 text-amber-400" />
                <span>Thẻ lên máy bay điện tử (Boarding Pass)</span>
              </h2>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-white/15 px-3.5 py-1.5 text-xs font-bold hover:bg-white/25"
              >
                In thẻ lên máy bay
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {issuedPasses.map((bp) => (
                <div key={bp.id} className="overflow-hidden rounded-3xl bg-white shadow-xl">
                  <div className="flex items-center justify-between bg-gradient-to-r from-vj-red to-orange-500 px-5 py-3.5 text-white">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest opacity-85">
                        Vi Vu Air · Electronic Boarding Pass
                      </div>
                      <div className="text-lg font-extrabold">
                        {bp.flightNumber} · {bp.from} → {bp.to}
                      </div>
                    </div>
                    <Badge tone="green">SEQ #{bp.sequenceNumber || 1}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 p-5 text-xs">
                    <div>
                      <div className="text-slate-400">Hành khách</div>
                      <div className="text-sm font-extrabold text-slate-900">{bp.passengerName}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Mã Boarding Pass</div>
                      <div className="font-mono font-bold text-vj-red">{bp.boardingPassCode}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Số ghế</div>
                      <div className="text-lg font-extrabold text-slate-900">{bp.seatNumber}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Cổng khởi hành</div>
                      <div className="text-lg font-extrabold text-slate-900">{bp.gate || 'G01'}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Giờ lên máy bay</div>
                      <div className="font-bold text-slate-800">{formatDateTime(bp.boardingTime)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Hành lý ký gửi</div>
                      <div className="font-bold text-slate-800">{bp.checkedBaggageCount} kiện</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
