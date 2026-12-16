import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import AircraftSeatMap from '../../components/AircraftSeatMap';
import {
  IconCheckCircle,
  IconClock,
  IconClose,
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

// Quản lý sơ đồ ghế & tồn kho thuộc HÃNG BAY (Nguồn sự thật).
// - Bấm chọn ghế để xem chi tiết hành khách (nếu BOOKED) và chọn thẳng trạng thái mong muốn (không bấm xoay vòng).
// - Bảo vệ ghế đã có hành khách ACTIVE ngồi: khóa thao tác mở bán/khóa đè chống bán trùng ghế.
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
    if (!canOperate || busySeat || !seat) return;
    if (seat.status === nextStatus) return;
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
              text: `Đã chuyển ghế ${seat.seatNumber} (${flightNumber}) sang ${SEAT_LABEL[nextStatus]} và đồng bộ sang Sàn qua RabbitMQ.`,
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

  return (
    <div className="space-y-5">
      {notice && (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      <div className="adm-card flex flex-wrap items-end justify-between gap-4 p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="adm-label">Ngày bay</label>
            <input
              type="date"
              value={date}
              max="2027-02-10"
              onChange={(e) => setDate(e.target.value)}
              className="adm-input"
            />
          </div>
          <div>
            <label className="adm-label">Chọn chuyến bay</label>
            <select
              value={flightNumber}
              disabled={loadingFlights}
              onChange={(e) => setFlightNumber(e.target.value)}
              className="adm-input min-w-[320px] font-medium"
            >
              {flights.length === 0 && <option value="">Không có chuyến trong ngày</option>}
              {flights.map((f) => (
                <option key={f.flightId} value={f.flightNumber}>
                  {f.flightNumber} ({f.from} → {f.to}) · {formatDateTime(f.departureTime)} · {f.aircraftCode || ''}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={loadSeats} disabled={loadingSeats} className="adm-btn-ghost">
            <IconRefresh className={`h-3.5 w-3.5 ${loadingSeats ? 'animate-spin text-vj-red' : ''}`} />
            <span>{loadingSeats ? 'Đang tải...' : 'Làm mới'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-700">
            Trống: <b className="text-sm">{countByStatus('AVAILABLE')}</b>
          </span>
          <span className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-amber-700">
            Giữ: <b className="text-sm">{countByStatus('HELD')}</b>
          </span>
          <span className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-red-700">
            Đã đặt: <b className="text-sm">{countByStatus('BOOKED')}</b>
          </span>
          <span className="rounded-xl border border-slate-300 bg-slate-100 px-3 py-1.5 text-slate-700">
            Khóa: <b className="text-sm">{countByStatus('BLOCKED')}</b>
          </span>
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-slate-700">
            Lấp đầy: <b className="text-sm">{occupiedPct}%</b>
          </span>
        </div>
      </div>

      {/* Thanh chi tiết ghế đang chọn & điều khiển trực tiếp */}
      {selectedSeat ? (
        <div className="adm-card border-vj-red/30 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-base font-extrabold text-vj-red">
                {selectedSeat.seatNumber}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    Ghế {selectedSeat.seatNumber} · {selectedSeat.seatClass === 'BUSINESS' ? 'Thương gia' : 'Phổ thông'}
                  </span>
                  <StatusBadge status={selectedSeat.status} />
                  {selectedSeat.occupiedByPassenger && (
                    <Badge tone="red">Có hành khách ACTIVE</Badge>
                  )}
                </div>
                {selectedSeat.occupiedByPassenger ? (
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                    <span>
                      Hành khách: <strong className="text-slate-900">{selectedSeat.passengerName}</strong>
                    </span>
                    <span>·</span>
                    <span>
                      Mã đặt chỗ: <strong className="font-mono text-vj-red">{selectedSeat.bookingCode}</strong>
                    </span>
                    {selectedSeat.checkinStatus && (
                      <>
                        <span>·</span>
                        <StatusBadge status={selectedSeat.checkinStatus} />
                      </>
                    )}
                  </div>
                ) : (
                  <div className="mt-0.5 text-xs text-slate-500">
                    Ghế chưa có hành khách thanh toán. {canOperate ? 'Chọn trạng thái trực tiếp bên phải.' : 'Chế độ chỉ xem.'}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedSeat.occupiedByPassenger ? (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                  <IconShield className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>Ghế được bảo vệ chống mở bán/khóa đè. Đổi ghế cho khách tại Quầy Check-in (DCS).</span>
                </div>
              ) : canOperate ? (
                <>
                  <button
                    type="button"
                    disabled={busySeat === selectedSeat.seatNumber || selectedSeat.status === 'AVAILABLE'}
                    onClick={() => handleSetSeatStatus(selectedSeat, 'AVAILABLE')}
                    className="adm-btn-ok"
                  >
                    <IconUnlock className="h-3.5 w-3.5" />
                    <span>Mở bán (Trống)</span>
                  </button>
                  <button
                    type="button"
                    disabled={busySeat === selectedSeat.seatNumber || selectedSeat.status === 'BLOCKED'}
                    onClick={() => handleSetSeatStatus(selectedSeat, 'BLOCKED')}
                    className="adm-btn-danger"
                  >
                    <IconLock className="h-3.5 w-3.5" />
                    <span>Khóa ghế (VIP/Hỏng)</span>
                  </button>
                  <button
                    type="button"
                    disabled={busySeat === selectedSeat.seatNumber || selectedSeat.status === 'HELD'}
                    onClick={() => handleSetSeatStatus(selectedSeat, 'HELD')}
                    className="adm-btn-warn"
                  >
                    <IconClock className="h-3.5 w-3.5" />
                    <span>Giữ tạm</span>
                  </button>
                  {selectedSeat.status !== 'BOOKED' && (
                    <button
                      type="button"
                      disabled={busySeat === selectedSeat.seatNumber}
                      onClick={() => handleSetSeatStatus(selectedSeat, 'BOOKED')}
                      className="adm-btn-ghost"
                    >
                      <IconCheckCircle className="h-3.5 w-3.5" />
                      <span>Đánh dấu đã đặt</span>
                    </button>
                  )}
                </>
              ) : null}
              <button
                type="button"
                onClick={() => setSelectedSeatNum(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="Đóng bảng chọn ghế"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        activeFlight && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
            <IconSeat className="h-4 w-4 text-vj-red" />
            <span className="font-bold text-vj-red">{activeFlight.flightNumber}</span>
            <span>
              {activeFlight.from} → {activeFlight.to}
            </span>
            <span>· Tàu bay {activeFlight.aircraftCode || '—'}</span>
            <StatusBadge status={activeFlight.status} />
            <span className="ml-auto text-slate-500">
              {canOperate
                ? 'Bấm vào một ghế bất kỳ trên sơ đồ để xem tên hành khách hoặc khóa/mở bán trực tiếp.'
                : 'Bấm vào ghế đã đặt để xem thông tin hành khách (chế độ chỉ xem).'}
            </span>
          </div>
        )
      )}

      {loadingSeats ? (
        <div className="adm-card p-10 text-center text-slate-400">Đang tải sơ đồ ghế của hãng...</div>
      ) : seats.length === 0 ? (
        <div className="adm-card p-10 text-center text-slate-400">Chọn một chuyến bay để xem sơ đồ ghế.</div>
      ) : (
        <div className="adm-card p-6">
          <AircraftSeatMap
            seats={seats}
            mode={canOperate ? 'airline' : 'readonly'}
            orientation="horizontal"
            selectedSeatCode={selectedSeatNum}
            aircraftTitle={`SƠ ĐỒ CHỖ NGỒI ${activeFlight?.aircraftType?.toUpperCase() || 'A320'}${
              activeFlight?.flightNumber ? ` · ${activeFlight.flightNumber}` : ''
            }`}
            busySeat={busySeat}
            onSeatClick={(seat) => setSelectedSeatNum(seat.seatNumber)}
          />
        </div>
      )}
    </div>
  );
}
