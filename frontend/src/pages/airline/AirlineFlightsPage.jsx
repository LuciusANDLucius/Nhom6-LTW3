import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import { EmptyRow, Notice, StatCard, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';
import AirlineFlightModal from './AirlineFlightModal';
import AirlineStatusModal from './AirlineStatusModal';

// Ngày mặc định là NGÀY MAI (YYYY-MM-DD): chuyến hôm nay thường đã khởi hành nên không còn sửa được
const defaultDate = () => new Date(Date.now() + 24 * 3600 * 1000).toLocaleDateString('sv-SE');

// Ngày bay gốc nằm cuối flightId (VD: VV101-2026-12-13): airline-api dùng ngày này để tìm chuyến
const flightDateOf = (flight) => flight.flightId.slice(-10);

export default function AirlineFlightsPage() {
  const [date, setDate] = useState(defaultDate);
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [flights, setFlights] = useState([]);
  const [airports, setAirports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  const [modal, setModal] = useState(null); // { type: 'create' } | { type: 'edit', flight } | { type: 'status', flight, target }
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { date };
      if (status) params.status = status;
      if (from) params.from = from;
      if (to) params.to = to;
      setFlights(await airlineApi.flights(params));
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setLoading(false);
    }
  }, [date, status, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    airlineApi
      .airports()
      .then(setAirports)
      .catch((err) => setNotice({ type: 'error', text: getAirlineError(err) }));
  }, []);

  // Chạy một thao tác ghi, báo kết quả (kèm cảnh báo RabbitMQ nếu có) rồi tải lại danh sách
  const run = async (action, successText) => {
    setSaving(true);
    try {
      const res = await action();
      setModal(null);
      setNotice(
        res?.warning
          ? { type: 'warning', text: `${successText} ${res.warning}` }
          : { type: 'success', text: successText }
      );
      await load();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = (payload) =>
    run(async () => {
      const created = await airlineApi.createFlight(payload);
      // Ngày của chuyến mới có thể khác ngày đang lọc: chuyển bộ lọc sang ngày đó để thấy ngay chuyến vừa tạo
      setDate(created.departureTime.slice(0, 10));
      return created;
    }, 'Đã tạo chuyến bay, sàn đã nhận thông tin chuyến mới.');

  const handleUpdate = (flight, payload) =>
    run(
      () => airlineApi.updateFlight(flight.flightNumber, flightDateOf(flight), payload),
      `Đã cập nhật chuyến ${flight.flightNumber}, sàn đã nhận giờ và giá mới.`
    );

  const handleStatus = (flight, target, payload) =>
    run(
      () => airlineApi.changeStatus(flight.flightNumber, flightDateOf(flight), payload),
      `Đã đổi trạng thái chuyến ${flight.flightNumber}.`
    );

  const canChange = (f) => f.status !== 'CANCELLED' && new Date(f.departureTime).getTime() > Date.now();

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return flights.filter((f) => !q || f.flightNumber.toLowerCase().includes(q) || f.airline?.toLowerCase().includes(q));
  }, [flights, search]);

  const count = (st) => flights.filter((f) => f.status === st).length;
  const avgFare = flights.length ? flights.reduce((s, f) => s + Number(f.baseFare || 0), 0) / flights.length : 0;

  const shiftDate = (days) => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + days);
    setDate(d.toLocaleDateString('sv-SE'));
  };

  return (
    <div className="space-y-5">
      {notice && (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon="✈️" label="Chuyến trong ngày" value={flights.length} sub={date} />
        <StatCard icon="✅" tone="green" label="Đúng giờ" value={count('SCHEDULED')} />
        <StatCard icon="⏱️" tone="amber" label="Hoãn / Hủy" value={`${count('DELAYED')} / ${count('CANCELLED')}`} />
        <StatCard icon="💰" tone="indigo" label="Giá cơ bản TB" value={flights.length ? formatMoney(avgFare) : '—'} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
            <button type="button" onClick={() => shiftDate(-1)} className="px-2.5 py-2 text-slate-500 hover:bg-slate-100">
              ‹
            </button>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border-x border-slate-200 px-2 py-2 text-sm focus:outline-none"
            />
            <button type="button" onClick={() => shiftDate(1)} className="px-2.5 py-2 text-slate-500 hover:bg-slate-100">
              ›
            </button>
          </div>
          <select value={from} onChange={(e) => setFrom(e.target.value)} className="adm-input">
            <option value="">Mọi sân bay đi</option>
            {airports.map((a) => (
              <option key={a.code} value={a.code}>
                Đi: {a.code}
              </option>
            ))}
          </select>
          <select value={to} onChange={(e) => setTo(e.target.value)} className="adm-input">
            <option value="">Mọi sân bay đến</option>
            {airports.map((a) => (
              <option key={a.code} value={a.code}>
                Đến: {a.code}
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="adm-input">
            <option value="">Mọi trạng thái</option>
            <option value="SCHEDULED">Đúng giờ</option>
            <option value="DELAYED">Hoãn</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm số hiệu..."
            className="adm-input w-36"
          />
          <button type="button" onClick={load} disabled={loading} className="adm-btn-ghost">
            {loading ? 'Đang tải...' : '↻ Làm mới'}
          </button>
        </div>
        <button type="button" onClick={() => setModal({ type: 'create' })} className="adm-btn-primary">
          + Tạo chuyến bay
        </button>
      </div>

      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Mã chuyến</th>
                <th>Chuyến bay</th>
                <th>Hành trình</th>
                <th>Cất cánh / Hạ cánh</th>
                <th>Thời gian bay</th>
                <th className="text-right">Giá cơ bản</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((f) => (
                <tr key={f.flightId}>
                  <td className="whitespace-nowrap text-[11px] text-slate-400">{f.flightId}</td>
                  <td className="whitespace-nowrap">
                    <span className="inline-block rounded-md bg-red-50 px-2.5 py-1 font-bold text-vj-red">
                      {f.flightNumber}
                    </span>
                    <div className="mt-0.5 text-[11px] text-slate-400">{f.airline}</div>
                  </td>
                  <td className="whitespace-nowrap font-semibold text-slate-900">
                    {f.from} → {f.to}
                  </td>
                  <td className="whitespace-nowrap text-xs text-slate-600">
                    <div>Đi: {formatDateTime(f.departureTime)}</div>
                    <div>Đến: {formatDateTime(f.arrivalTime)}</div>
                  </td>
                  <td className="whitespace-nowrap text-slate-600">{durationText(f.departureTime, f.arrivalTime)}</td>
                  <td className="whitespace-nowrap text-right font-bold text-slate-900">{formatMoney(f.baseFare)}</td>
                  <td>
                    <StatusBadge status={f.status} />
                    {f.statusReason && (
                      <div className="mt-0.5 max-w-[220px] text-[11px] text-slate-500">{f.statusReason}</div>
                    )}
                  </td>
                  <td className="space-x-1.5 whitespace-nowrap text-right">
                    {canChange(f) ? (
                      <>
                        <button type="button" onClick={() => setModal({ type: 'edit', flight: f })} className="adm-btn-ghost">
                          ✏️ Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal({ type: 'status', flight: f, target: 'DELAYED' })}
                          className="adm-btn-warn"
                        >
                          Hoãn
                        </button>
                        {f.status === 'DELAYED' && (
                          <button
                            type="button"
                            onClick={() => setModal({ type: 'status', flight: f, target: 'SCHEDULED' })}
                            className="adm-btn-ok"
                          >
                            Khôi phục
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setModal({ type: 'status', flight: f, target: 'CANCELLED' })}
                          className="adm-btn-danger"
                        >
                          Hủy
                        </button>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {f.status === 'CANCELLED' ? 'Đã hủy (trạng thái cuối)' : 'Đã khởi hành'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {visible.length === 0 && !loading && (
                <EmptyRow colSpan={8} icon="✈️" text="Không có chuyến bay nào theo bộ lọc này." />
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-500">
          {visible.length} chuyến ngày {date}. Chỉ sửa, hoãn, hủy được chuyến chưa khởi hành và chưa bị hủy.
        </div>
      </div>

      {modal?.type === 'create' && (
        <AirlineFlightModal
          flight={null}
          airports={airports}
          saving={saving}
          onSave={handleCreate}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'edit' && (
        <AirlineFlightModal
          flight={modal.flight}
          airports={airports}
          saving={saving}
          onSave={(payload) => handleUpdate(modal.flight, payload)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'status' && (
        <AirlineStatusModal
          flight={modal.flight}
          target={modal.target}
          saving={saving}
          onSave={(payload) => handleStatus(modal.flight, modal.target, payload)}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
