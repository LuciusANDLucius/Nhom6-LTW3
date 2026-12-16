import React, { useEffect, useState } from 'react';
import { flightApi, getErrorMessage } from '../../api/client';
import AircraftSeatMap from '../../components/AircraftSeatMap';
import { IconExternal, IconEye } from '../../components/adminIcons';
import { StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-5 py-3.5 text-xs text-amber-900">
        <div className="flex items-center gap-2.5">
          <IconEye className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            <strong>Chế độ chỉ xem:</strong> Tồn kho và trạng thái ghế do <strong>Hãng bay</strong> sở hữu và quản lý. Sàn chỉ đồng bộ hiển thị sơ đồ ghế.
          </span>
        </div>
        <a
          href="/airline"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-1.5 font-semibold text-white transition hover:bg-amber-700"
        >
          <span>Mở Cổng Hãng bay</span>
          <IconExternal className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="adm-card flex flex-wrap items-center justify-between gap-5 p-5">
        <div>
          <label className="adm-label">Chọn chuyến bay xem sơ đồ ghế</label>
          <select
            value={activeFlightId}
            onChange={(e) => onSelectFlight(Number(e.target.value))}
            className="adm-input min-w-[340px] max-w-full font-semibold"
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
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <StatusBadge status={activeFlight.status} />
              <span className="font-semibold text-slate-700">{activeFlight.airline}</span>
              {activeFlight.aircraftCode && <span>· Tàu bay {activeFlight.aircraftCode}</span>}
              {activeFlight.aircraftType && <span>({activeFlight.aircraftType})</span>}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {[
            { label: 'Còn trống', value: countByStatus('AVAILABLE'), cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
            { label: 'Đang giữ', value: countByStatus('HELD'), cls: 'border-amber-200 bg-amber-50 text-amber-800' },
            { label: 'Đã đặt', value: countByStatus('BOOKED'), cls: 'border-slate-800 bg-slate-900 text-white' },
            { label: 'Hãng khóa', value: countByStatus('BLOCKED'), cls: 'border-slate-200 bg-slate-100 text-slate-700' },
            { label: 'Lấp đầy', value: `${occupied}%`, cls: 'border-rose-200 bg-rose-50 text-vj-red' },
          ].map((item) => (
            <div key={item.label} className={`rounded-2xl border px-4 py-2.5 text-center ${item.cls}`}>
              <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">{item.label}</div>
              <div className="mt-0.5 text-xl font-extrabold tabular-nums">{item.value}</div>
            </div>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="adm-card p-12 text-center text-sm text-slate-400">Đang tải sơ đồ ghế...</div>
      ) : seats.length === 0 ? (
        <div className="adm-card p-12 text-center text-sm text-slate-400">Chuyến bay chưa có dữ liệu ghế.</div>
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
