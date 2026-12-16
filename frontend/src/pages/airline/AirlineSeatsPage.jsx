import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import AircraftSeatMap from '../../components/AircraftSeatMap';
import { Notice, StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

const todayIso = () => new Date().toLocaleDateString('sv-SE');

const NEXT_STATUS = {
  AVAILABLE: 'HELD',
  HELD: 'BOOKED',
  BOOKED: 'BLOCKED',
  BLOCKED: 'AVAILABLE',
};

const SEAT_LABEL = {
  AVAILABLE: 'Còn trống',
  HELD: 'Đang giữ',
  BOOKED: 'Đã đặt',
  BLOCKED: 'Đã khóa',
};

// Quản lý sơ đồ ghế & tồn kho thuộc HÃNG BAY (Nguồn sự thật).
// AIRLINE_ADMIN / FLIGHT_OPERATOR được bấm đổi trạng thái ghế và đồng bộ sang Sàn qua RabbitMQ.
// CHECKIN_STAFF chỉ xem.
export default function AirlineSeatsPage({ initialDate, initialFlightNumber, canOperate = false }) {
  const [date, setDate] = useState(() => initialDate || todayIso());
  const [flights, setFlights] = useState([]);
  const [flightNumber, setFlightNumber] = useState(() => initialFlightNumber || '');
  const [seats, setSeats] = useState([]);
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
    loadSeats();
  }, [loadSeats]);

  const handleToggleSeat = async (seat) => {
    if (!canOperate || busySeat) return;
    const next = NEXT_STATUS[seat.status] || 'AVAILABLE';
    setBusySeat(seat.seatNumber);
    try {
      const res = await airlineApi.updateSeatStatus(flightNumber, date, seat.seatNumber, next);
      const updated = res?.seat;
      if (updated) {
        setSeats((prev) => prev.map((s) => (s.seatNumber === updated.seatNumber ? updated : s)));
      }
      setNotice(
        res?.warning
          ? { type: 'warning', text: `Ghế ${seat.seatNumber} → ${SEAT_LABEL[next]}. ${res.warning}` }
          : {
              type: 'success',
              text: `Đã đổi ghế ${seat.seatNumber} (${flightNumber}) sang ${SEAT_LABEL[next]} và đồng bộ sang Sàn.`,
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
  const occupied = seats.length
    ? Math.round(((countByStatus('BOOKED') + countByStatus('HELD') + countByStatus('BLOCKED')) / seats.length) * 100)
    : 0;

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
            {loadingSeats ? 'Đang tải...' : '↻ Làm mới'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-emerald-700">
            Trống: <b className="text-base">{countByStatus('AVAILABLE')}</b>
          </span>
          <span className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-amber-700">
            Giữ: <b className="text-base">{countByStatus('HELD')}</b>
          </span>
          <span className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-red-700">
            Đã đặt: <b className="text-base">{countByStatus('BOOKED')}</b>
          </span>
          <span className="rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-2 text-slate-700">
            Khóa: <b className="text-base">{countByStatus('BLOCKED')}</b>
          </span>
          <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">
            Lấp đầy: <b className="text-base">{occupied}%</b>
          </span>
        </div>
      </div>

      {activeFlight && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
          <span className="font-bold text-vj-red">{activeFlight.flightNumber}</span>
          <span>
            {activeFlight.from} → {activeFlight.to}
          </span>
          <span>· Tàu bay {activeFlight.aircraftCode || '—'}</span>
          <StatusBadge status={activeFlight.status} />
          <span className="ml-auto text-slate-500">
            {canOperate
              ? 'Bấm vào ghế để chuyển: Còn trống → Đang giữ → Đã đặt → Đã khóa (tự đồng bộ sang Sàn)'
              : 'Tài khoản của bạn ở chế độ chỉ xem sơ đồ ghế'}
          </span>
        </div>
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
            aircraftTitle={`SƠ ĐỒ CHỖ NGỒI ${activeFlight?.aircraftType?.toUpperCase() || 'A320'}${
              activeFlight?.flightNumber ? ` · ${activeFlight.flightNumber}` : ''
            }`}
            busySeat={busySeat}
            onSeatClick={handleToggleSeat}
          />
        </div>
      )}
    </div>
  );
}
