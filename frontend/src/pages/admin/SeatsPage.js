import React, { useEffect, useState } from 'react';
import { flightApi, getErrorMessage } from '../../api/client';
import AircraftSeatMap from '../../components/AircraftSeatMap';
import { StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

// Sơ đồ ghế Airbus A320 ở Sàn bán vé (CHỈ XEM): trạng thái ghế do Hãng bay quản lý tại /airline và đồng bộ sang Sàn.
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

  const countByStatus = (status) => seats.filter((s) => s.status === status).length;
  const occupied = seats.length
    ? Math.round(((countByStatus('BOOKED') + countByStatus('HELD') + countByStatus('BLOCKED')) / seats.length) * 100)
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <div>
          <strong>Chế độ chỉ xem (Read-only):</strong> Tồn kho và trạng thái ghế do <strong>Hãng bay</strong> sở hữu
          và quản lý. Sàn bán vé chỉ đồng bộ hiển thị sơ đồ ghế, không được tự ý thay đổi trạng thái ghế.
        </div>
        <a
          href="/airline"
          className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white transition hover:bg-amber-700"
        >
          Mở Cổng Hãng bay →
        </a>
      </div>

      <div className="adm-card flex flex-wrap items-center justify-between gap-5 p-5">
        <div>
          <label className="adm-label">Chọn chuyến bay xem sơ đồ ghế</label>
          <select
            value={activeFlightId}
            onChange={(e) => onSelectFlight(Number(e.target.value))}
            className="adm-input min-w-[320px] max-w-full font-medium"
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
              {activeFlight.aircraftCode && <span>· Tàu bay {activeFlight.aircraftCode}</span>}
              {activeFlight.aircraftType && <span>({activeFlight.aircraftType})</span>}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-emerald-700">
            Còn trống: <b className="text-base">{countByStatus('AVAILABLE')}</b>
          </span>
          <span className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-amber-700">
            Đang giữ: <b className="text-base">{countByStatus('HELD')}</b>
          </span>
          <span className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-white">
            Đã đặt: <b className="text-base">{countByStatus('BOOKED')}</b>
          </span>
          <span className="rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-2 text-slate-700">
            Hãng khóa: <b className="text-base">{countByStatus('BLOCKED')}</b>
          </span>
          <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">
            Lấp đầy: <b className="text-base">{occupied}%</b>
          </span>
        </div>
      </div>

      {loading ? (
        <div className="adm-card p-10 text-center text-slate-400">Đang tải sơ đồ ghế...</div>
      ) : seats.length === 0 ? (
        <div className="adm-card p-10 text-center text-slate-400">Chuyến bay chưa có dữ liệu ghế.</div>
      ) : (
        <div className="adm-card p-6">
          <AircraftSeatMap
            seats={seats}
            mode="readonly"
            orientation="horizontal"
            aircraftTitle={`SƠ ĐỒ CHỖ NGỒI ${activeFlight?.aircraftType?.toUpperCase() || 'A320'}${
              activeFlight?.flightNumber ? ` · ${activeFlight.flightNumber}` : ''
            }`}
          />
        </div>
      )}
    </div>
  );
}
