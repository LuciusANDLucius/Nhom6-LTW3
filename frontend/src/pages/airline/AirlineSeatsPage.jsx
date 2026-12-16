import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import AircraftSeatMap from '../../components/AircraftSeatMap';
import {
  IconCheckCircle,
  IconClock,
  IconLock,
  IconRefresh,
  IconSeat,
  IconShield,
  IconUnlock,
} from '../../components/adminIcons';
import { Badge, Notice, StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

const todayIso = () => new Date().toLocaleDateString('sv-SE');

const SEAT_LABEL = {
  AVAILABLE: 'Còn trống',
  HELD: 'Đang giữ',
  BOOKED: 'Đã đặt',
  BLOCKED: 'Đã khóa',
};

// Quản lý sơ đồ ghế & tồn kho thuộc HÃNG BAY (App Shell Master-Detail: Sơ đồ A320 trái + Bảng thanh tra ghế phải, CLS = 0)
export default function AirlineSeatsPage({ initialDate, initialFlightNumber, canOperate = false }) {
  const [date, setDate] = useState(() => initialDate || todayIso());
  const [flights, setFlights] = useState([]);
  const [flightNumber, setFlightNumber] = useState(() => initialFlightNumber || '');
  const [seats, setSeats] = useState([]);
  const [selectedSeatNum, setSelectedSeatNum] = useState(null);
  const [loadingFlights, setLoadingFlights] = useState(false);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [busySeat, setBusySeat] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (initialDate) setDate(initialDate);
    if (initialFlightNumber) setFlightNumber(initialFlightNumber);
  }, [initialDate, initialFlightNumber]);

  const loadFlights = useCallback(async () => {
    setLoadingFlights(true);
    try {
      const list = await airlineApi.flights({ date });
      setFlights(list || []);
      setFlightNumber((prev) => {
        if (prev && list?.some((f) => f.flightNumber === prev)) return prev;
        return list?.[0]?.flightNumber || '';
      });
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
      setFlights([]);
    } finally {
      setLoadingFlights(false);
    }
  }, [date]);

  useEffect(() => {
    loadFlights();
  }, [loadFlights]);

  const loadSeats = useCallback(async () => {
    if (!flightNumber || !date) {
      setSeats([]);
      return;
    }
    setLoadingSeats(true);
    try {
      const data = await airlineApi.flightSeats(flightNumber, date);
      setSeats(data || []);
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
      setSeats([]);
    } finally {
      setLoadingSeats(false);
    }
  }, [flightNumber, date]);

  useEffect(() => {
    setSelectedSeatNum(null);
    loadSeats();
  }, [loadSeats]);

  const selectedSeat = seats.find((s) => s.seatNumber === selectedSeatNum) || null;

  const handleSetSeatStatus = async (seat, nextStatus) => {
    if (!canOperate || busySeat || !seat || seat.status === nextStatus) return;
    setBusySeat(seat.seatNumber);
    try {
      const res = await airlineApi.updateSeatStatus(flightNumber, date, seat.seatNumber, nextStatus);
      const updated = res?.seat;
      if (updated) {
        setSeats((prev) => prev.map((s) => (s.seatNumber === updated.seatNumber ? updated : s)));
      }
      setNotice(
        res?.warning
          ? { type: 'warning', text: `Ghế ${seat.seatNumber} → ${SEAT_LABEL[nextStatus]}. ${res.warning}` }
          : {
              type: 'success',
              text: `Đã chuyển ghế ${seat.seatNumber} (${flightNumber}) sang ${SEAT_LABEL[nextStatus]} và đồng bộ sang Sàn.`,
            }
      );
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setBusySeat(null);
    }
  };

  const activeFlight = flights.find((f) => f.flightNumber === flightNumber);
  const countByStatus = (st) => seats.filter((s) => s.status === st).length;
  const occupiedCount = countByStatus('BOOKED') + countByStatus('HELD') + countByStatus('BLOCKED');
  const occupiedPct = seats.length ? Math.round((occupiedCount / seats.length) * 100) : 0;

  const bizSeats = seats.filter((s) => s.seatClass === 'BUSINESS');
  const ecoSeats = seats.filter((s) => s.seatClass === 'ECONOMY');
  const bizAvail = bizSeats.filter((s) => s.status === 'AVAILABLE').length;
  const ecoAvail = ecoSeats.filter((s) => s.status === 'AVAILABLE').length;

  return (
    <div className="space-y-5">
      {notice && (
        <div aria-live="polite">
          <Notice type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        </div>
      )}

      {/* Thanh chọn chuyến bay + tóm tắt tồn kho */}
      <div className="occ-card flex flex-wrap items-end justify-between gap-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="occ-seats-date" className="occ-label">
              Ngày bay
            </label>
            <input
              id="occ-seats-date"
              type="date"
              value={date}
              max="2027-02-10"
              onChange={(e) => setDate(e.target.value)}
              className="occ-input font-mono text-xs"
            />
          </div>
          <div>
            <label htmlFor="occ-seats-flight" className="occ-label">
              Chọn chuyến bay
            </label>
            <select
              id="occ-seats-flight"
              value={flightNumber}
              disabled={loadingFlights}
              onChange={(e) => setFlightNumber(e.target.value)}
              className="occ-input min-w-[300px] font-medium"
            >
              {flights.length === 0 && <option value="">Không có chuyến trong ngày</option>}
              {flights.map((f) => (
                <option key={f.flightId} value={f.flightNumber}>
                  {f.flightNumber} ({f.from} → {f.to}) · {formatDateTime(f.departureTime)} · {f.aircraftCode || ''}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={loadSeats} disabled={loadingSeats} className="occ-btn-ghost">
            <IconRefresh className={`h-3.5 w-3.5 ${loadingSeats ? 'animate-spin text-[#1E3A8A]' : ''}`} />
            <span>{loadingSeats ? 'Đang tải...' : 'Làm mới'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold tabular-nums">
          <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-emerald-800">
            Trống: {countByStatus('AVAILABLE')}
          </span>
          <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-amber-900">
            Giữ: {countByStatus('HELD')}
          </span>
          <span className="rounded-lg border border-slate-300 bg-slate-800 px-2.5 py-1.5 text-white">
            Đã đặt: {countByStatus('BOOKED')}
          </span>
          <span className="rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-slate-700">
            Khóa: {countByStatus('BLOCKED')}
          </span>
          <span className="rounded-lg border border-blue-200 bg-[#EFF6FF] px-2.5 py-1.5 text-[#1E3A8A]">
            Lấp đầy: {occupiedPct}%
          </span>
        </div>
      </div>

      {/* Bố cục Master-Detail 12 cột: Sơ đồ A320 (8 cột) + Panel Chi tiết & Điều khiển Ghế cố định (4 cột) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="occ-card p-5 xl:col-span-8">
          {loadingSeats ? (
            <div className="space-y-3 py-12 text-center">
              <div className="occ-skeleton mx-auto h-6 w-56 rounded" />
              <div className="occ-skeleton mx-auto h-56 w-full max-w-2xl rounded-xl" />
            </div>
          ) : seats.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">Chọn một chuyến bay để xem sơ đồ ghế.</div>
          ) : (
            <div role="region" aria-label={`Sơ đồ ghế chuyến ${flightNumber}`}>
              <AircraftSeatMap
                seats={seats}
                mode={canOperate ? 'airline' : 'readonly'}
                orientation="horizontal"
                selectedSeatCode={selectedSeatNum}
                aircraftTitle={`SƠ ĐỒ GHẾ HÃNG · ${activeFlight?.aircraftType?.toUpperCase() || 'A320'}${
                  activeFlight?.flightNumber ? ` · ${activeFlight.flightNumber}` : ''
                }`}
                busySeat={busySeat}
                onSeatClick={(seat) => setSelectedSeatNum(seat.seatNumber)}
              />
            </div>
          )}
        </div>

        {/* Cột phải: Bảng Thanh tra & Điều khiển Ghế (cố định, không gây giật layout CLS) */}
        <aside className="space-y-4 xl:col-span-4">
          {/* Thẻ Chi tiết Ghế đang chọn */}
          <div className="occ-card overflow-hidden">
            <div className="occ-panel-header bg-[#F8FAFC]">
              <div className="flex items-center gap-2">
                <IconSeat className="h-4 w-4 text-[#1E3A8A]" />
                <h2 className="text-sm font-extrabold text-slate-900">Chi tiết &amp; Điều khiển ghế</h2>
              </div>
              {selectedSeat && <span className="occ-code">{selectedSeat.seatNumber}</span>}
            </div>

            {selectedSeat ? (
              <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-2xl font-extrabold text-[#1E3A8A]">{selectedSeat.seatNumber}</div>
                    <div className="text-xs font-medium text-slate-600">
                      Khoang {selectedSeat.seatClass === 'BUSINESS' ? 'Thương gia (Hàng 1–2)' : 'Phổ thông (Hàng 3–10)'}
                    </div>
                  </div>
                  <StatusBadge status={selectedSeat.status} />
                </div>

                {selectedSeat.occupiedByPassenger ? (
                  <div className="space-y-3 rounded-lg border border-rose-200 bg-rose-50/70 p-4">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-rose-900">
                      <IconShield className="h-4 w-4 text-rose-600" />
                      <span>GHẾ CÓ HÀNH KHÁCH ACTIVE — ĐƯỢC BẢO VỆ</span>
                    </div>
                    <div className="space-y-1.5 rounded-lg bg-white p-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Hành khách</span>
                        <strong className="text-slate-900">{selectedSeat.passengerName}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Mã đặt chỗ (PNR)</span>
                        <strong className="font-mono text-[#1E3A8A]">{selectedSeat.bookingCode}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Check-in</span>
                        <StatusBadge status={selectedSeat.checkinStatus || 'NOT_CHECKED_IN'} />
                      </div>
                    </div>
                    <p className="text-[11px] leading-relaxed text-rose-800">
                      Hệ thống khóa thao tác mở bán hoặc khóa đè lên ghế có khách để chống bán trùng ghế. Nếu cần đổi ghế
                      cho hành khách, vui lòng thao tác tại <strong>Quầy Check-in (DCS)</strong>.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600">
                      Ghế chưa có hành khách thanh toán.{' '}
                      {canOperate
                        ? 'Chọn trạng thái đích bên dưới để cập nhật và đồng bộ tức thì sang Sàn:'
                        : 'Tài khoản của bạn ở chế độ chỉ xem.'}
                    </p>
                    {canOperate && (
                      <div className="grid grid-cols-1 gap-2">
                        <button
                          type="button"
                          disabled={busySeat === selectedSeat.seatNumber || selectedSeat.status === 'AVAILABLE'}
                          onClick={() => handleSetSeatStatus(selectedSeat, 'AVAILABLE')}
                          className="occ-btn-ok w-full justify-start px-3.5 py-2"
                        >
                          <IconUnlock className="h-4 w-4" />
                          <span>Mở bán · Còn trống (AVAILABLE)</span>
                        </button>
                        <button
                          type="button"
                          disabled={busySeat === selectedSeat.seatNumber || selectedSeat.status === 'BLOCKED'}
                          onClick={() => handleSetSeatStatus(selectedSeat, 'BLOCKED')}
                          className="occ-btn-danger w-full justify-start px-3.5 py-2"
                        >
                          <IconLock className="h-4 w-4" />
                          <span>Khóa ghế · VIP / Hỏng (BLOCKED)</span>
                        </button>
                        <button
                          type="button"
                          disabled={busySeat === selectedSeat.seatNumber || selectedSeat.status === 'HELD'}
                          onClick={() => handleSetSeatStatus(selectedSeat, 'HELD')}
                          className="occ-btn-warn w-full justify-start px-3.5 py-2"
                        >
                          <IconClock className="h-4 w-4" />
                          <span>Giữ tạm nội bộ (HELD)</span>
                        </button>
                        <button
                          type="button"
                          disabled={busySeat === selectedSeat.seatNumber || selectedSeat.status === 'BOOKED'}
                          onClick={() => handleSetSeatStatus(selectedSeat, 'BOOKED')}
                          className="occ-btn-ghost w-full justify-start px-3.5 py-2"
                        >
                          <IconCheckCircle className="h-4 w-4" />
                          <span>Đánh dấu đã đặt (BOOKED)</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500">
                <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1E3A8A]">
                  <IconSeat className="h-5 w-5" />
                </div>
                <p className="font-semibold text-slate-800">Chưa chọn ghế</p>
                <p className="mt-1">
                  Bấm vào bất kỳ ghế nào trên sơ đồ bên trái để xem thông tin hành khách hoặc điều chỉnh trạng thái trực tiếp.
                </p>
              </div>
            )}
          </div>

          {/* Tóm tắt sức chứa từng khoang */}
          <div className="occ-card p-5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Tỉ lệ lấp đầy theo khoang
            </h3>
            {activeFlight && (
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-[#1E3A8A]">
                  {activeFlight.flightNumber} ({activeFlight.from}→{activeFlight.to})
                </span>
                <Badge tone="gray">{activeFlight.aircraftCode || '—'}</Badge>
              </div>
            )}
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <div className="mb-1 flex justify-between font-medium">
                  <span className="text-slate-700">Thương gia (Business)</span>
                  <span className="font-mono font-bold text-slate-900">
                    Trống {bizAvail} / {bizSeats.length}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#1E3A8A]"
                    style={{
                      width: `${bizSeats.length ? ((bizSeats.length - bizAvail) / bizSeats.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex justify-between font-medium">
                  <span className="text-slate-700">Phổ thông (Economy)</span>
                  <span className="font-mono font-bold text-slate-900">
                    Trống {ecoAvail} / {ecoSeats.length}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#2563EB]"
                    style={{
                      width: `${ecoSeats.length ? ((ecoSeats.length - ecoAvail) / ecoSeats.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
