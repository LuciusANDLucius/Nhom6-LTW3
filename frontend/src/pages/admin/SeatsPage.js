import React, { useEffect, useState } from 'react';
import { flightApi, getErrorMessage } from '../../api/client';
import { StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

const NEXT_STATUS = {
  AVAILABLE: 'HELD',
  HELD: 'BOOKED',
  BOOKED: 'AVAILABLE',
};

const SEAT_STYLE = {
  AVAILABLE: 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
  HELD: 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100',
  BOOKED: 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100',
};

export default function SeatsPage({ flights, airports, selectedFlightId, onSelectFlight, notify }) {
  const [seats, setSeats] = useState([]);
  const [loading, setLoading] = useState(false);

  const airportMap = Object.fromEntries(airports.map((a) => [a.id, a]));
  const activeFlightId = selectedFlightId || flights[0]?.id || '';
  const activeFlight = flights.find((f) => f.id === activeFlightId);

  useEffect(() => {
    if (!activeFlightId) {
      setSeats([]);
      return;
    }
    let cancelled = false;
    const loadSeats = async () => {
      setLoading(true);
      try {
        const data = await flightApi.getSeats(activeFlightId);
        if (!cancelled) setSeats(data);
      } catch (err) {
        if (!cancelled) notify('error', getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadSeats();
    return () => {
      cancelled = true;
    };
  }, [activeFlightId, notify]);

  const handleToggleSeat = async (seat) => {
    const next = NEXT_STATUS[seat.status] || 'AVAILABLE';
    try {
      const updated = await flightApi.updateSeatStatus(seat.id, next);
      setSeats((prev) => prev.map((s) => (s.id === seat.id ? updated : s)));
      notify('success', `Ghế ${seat.seatNumber} đã đổi sang ${next}`);
    } catch (err) {
      notify('error', getErrorMessage(err));
    }
  };

  const businessSeats = seats.filter((s) => s.seatClass === 'BUSINESS');
  const economySeats = seats.filter((s) => s.seatClass !== 'BUSINESS');
  const countByStatus = (status) => seats.filter((s) => s.status === status).length;
  const occupied = seats.length ? Math.round(((countByStatus('BOOKED') + countByStatus('HELD')) / seats.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="adm-card flex flex-wrap items-center justify-between gap-5 p-5">
        <div>
          <label className="adm-label">Chọn chuyến bay xem sơ đồ ghế</label>
          <select
            value={activeFlightId}
            onChange={(e) => onSelectFlight(Number(e.target.value))}
            className="adm-input min-w-[320px] font-medium"
          >
            {flights.map((f) => {
              const dep = airportMap[f.departureAirportId]?.code || f.departureAirportId;
              const arr = airportMap[f.arrivalAirportId]?.code || f.arrivalAirportId;
              return (
                <option key={f.id} value={f.id}>
                  {f.flightNumber} ({dep} → {arr}) · {formatDateTime(f.departureTime)}
                </option>
              );
            })}
          </select>
          {activeFlight && (
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <StatusBadge status={activeFlight.status} />
              <span>{activeFlight.airline}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-emerald-700">
            Còn trống: <b className="text-base">{countByStatus('AVAILABLE')}</b>
          </span>
          <span className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-amber-700">
            Đang giữ: <b className="text-base">{countByStatus('HELD')}</b>
          </span>
          <span className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-red-700">
            Đã đặt: <b className="text-base">{countByStatus('BOOKED')}</b>
          </span>
          <span className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700">
            Lấp đầy: <b className="text-base">{occupied}%</b>
          </span>
        </div>
      </div>

      {loading ? (
        <div className="adm-card p-10 text-center text-slate-400">Đang tải sơ đồ ghế...</div>
      ) : seats.length === 0 ? (
        <div className="adm-card p-10 text-center text-slate-400">Chuyến bay chưa có dữ liệu ghế.</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[
            { title: '👑 Hạng Thương gia', list: businessSeats },
            { title: '💺 Hạng Phổ thông', list: economySeats },
          ].map((group) => (
            <div key={group.title} className="adm-card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {group.title} <span className="font-normal text-slate-400">({group.list.length} ghế)</span>
                </h3>
                <span className="text-xs text-slate-400">Bấm vào ghế để đổi trạng thái</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {group.list.map((seat) => (
                  <button
                    key={seat.id}
                    type="button"
                    onClick={() => handleToggleSeat(seat)}
                    className={`rounded-xl border-2 p-2.5 text-center transition ${
                      SEAT_STYLE[seat.status] || 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="text-base font-extrabold">{seat.seatNumber}</div>
                    <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wide">{seat.status}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
