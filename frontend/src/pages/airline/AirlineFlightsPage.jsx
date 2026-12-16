import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import {
  IconAlert,
  IconCalendar,
  IconCancel,
  IconCheckCircle,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconEdit,
  IconMoney,
  IconPlane,
  IconPlay,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSeat,
  IconSliders,
  IconTrash,
} from '../../components/adminIcons';
import { Badge, EmptyRow, Notice, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';
import AirlineBatchFlightModal from './AirlineBatchFlightModal';
import AirlineFlightModal from './AirlineFlightModal';
import AirlineOperationModal from './AirlineOperationModal';
import AirlineStatusModal from './AirlineStatusModal';
import AirlineSwapAircraftModal from './AirlineSwapAircraftModal';
import { OccKpiCard, TableSkeleton } from './AirlineUi';

const defaultDate = () => new Date().toLocaleDateString('sv-SE');
const flightDateOf = (flight) => flight.flightId.slice(-10);

const QUICK_FILTERS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'SCHEDULED', label: 'Đúng giờ' },
  { id: 'DELAYED', label: 'Hoãn' },
  { id: 'CANCELLED', label: 'Đã hủy' },
  { id: 'DRAFT', label: 'Bản nháp (DRAFT)' },
];

export default function AirlineFlightsPage({ canOperate = true, onViewSeats }) {
  const [date, setDate] = useState(defaultDate);
  const [quickFilter, setQuickFilter] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [aircraftCode, setAircraftCode] = useState('');
  const [search, setSearch] = useState('');
  const [flights, setFlights] = useState([]);
  const [airports, setAirports] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [rotationalWarning, setRotationalWarning] = useState(null);

  const [modal, setModal] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { date };
      if (from) params.from = from;
      if (to) params.to = to;
      if (aircraftCode) params.aircraftCode = aircraftCode;
      setFlights(await airlineApi.flights(params));
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setLoading(false);
    }
  }, [date, from, to, aircraftCode]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    airlineApi.airports().then(setAirports).catch(() => {});
    airlineApi.aircraft(date).then(setFleet).catch(() => {});
  }, [date]);

  const run = async (action, successText, onDone) => {
    setSaving(true);
    try {
      const res = await action();
      setModal(null);
      if (onDone) onDone(res);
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
    run(
      async () => {
        const created = await airlineApi.createFlight(payload);
        setDate(created.departureTime.slice(0, 10));
        return created;
      },
      payload.publishStatus === 'DRAFT'
        ? 'Đã lưu chuyến bay bản nháp (DRAFT — chưa mở bán lên Sàn).'
        : 'Đã tạo & phát hành chuyến bay sang Sàn.'
    );

  const handleBatchCreate = async (payload) => {
    setSaving(true);
    try {
      const res = await airlineApi.batchCreateFlights(payload);
      setBatchResult(res);
      if (res?.flights?.length > 0) {
        setDate(res.flights[0].departureTime.slice(0, 10));
      }
      await load();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = (flight) =>
    run(
      () => airlineApi.publishFlight(flight.flightNumber, flightDateOf(flight)),
      `Đã phát hành chuyến ${flight.flightNumber} (PUBLISHED) và đẩy sang Sàn bán vé.`
    );

  const handleDeleteDraft = (flight) => {
    if (!window.confirm(`Xóa bản nháp ${flight.flightId}? (Chỉ bản nháp mới xóa được)`)) return;
    run(
      () => airlineApi.deleteDraftFlight(flight.flightNumber, flightDateOf(flight)),
      `Đã xóa bản nháp chuyến ${flight.flightNumber}.`
    );
  };

  const handleUpdate = (flight, payload) =>
    run(
      () => airlineApi.updateFlight(flight.flightNumber, flightDateOf(flight), payload),
      `Đã cập nhật chuyến ${flight.flightNumber}.`
    );

  const handleSwapAircraft = (flight, payload) =>
    run(
      () => airlineApi.swapAircraft(flight.flightNumber, flightDateOf(flight), payload),
      `Đã đổi tàu bay chuyến ${flight.flightNumber} sang ${payload.newAircraftCode}.`
    );

  const handleStatus = (flight, target, payload) =>
    run(
      () => airlineApi.changeStatus(flight.flightNumber, flightDateOf(flight), payload),
      `Đã đổi trạng thái chuyến ${flight.flightNumber}.`,
      (res) => {
        if (res?.affectedLegs?.length > 0 && !res.cascaded) {
          setRotationalWarning({ sourceFlight: flight, legs: res.affectedLegs });
        } else if (res?.affectedLegs?.length > 0 && res.cascaded) {
          setRotationalWarning(null);
          setNotice({
            type: 'warning',
            text: `Đã hoãn ${flight.flightNumber} và tự động dời dây chuyền (ROTATIONAL) ${res.affectedLegs.length} chặng sau cùng tàu bay ${flight.aircraftCode}: ${res.affectedLegs.map((l) => l.flightNumber).join(', ')}.`,
          });
        } else {
          setRotationalWarning(null);
        }
      }
    );

  const handleOperation = (flight, payload) =>
    run(
      () => airlineApi.updateOperation(flight.flightNumber, flightDateOf(flight), payload),
      `Đã cập nhật tiến trình khai thác chuyến ${flight.flightNumber}.`
    );

  const canChange = (f) =>
    canOperate && !f.flightClosed && f.status !== 'CANCELLED' && new Date(f.departureTime).getTime() > Date.now();

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return flights.filter((f) => {
      if (quickFilter === 'DRAFT' && f.publishStatus !== 'DRAFT') return false;
      if (['SCHEDULED', 'DELAYED', 'CANCELLED'].includes(quickFilter) && f.status !== quickFilter) return false;
      if (!q) return true;
      return (
        f.flightNumber.toLowerCase().includes(q) ||
        f.aircraftCode?.toLowerCase().includes(q) ||
        f.airline?.toLowerCase().includes(q)
      );
    });
  }, [flights, search, quickFilter]);

  const count = (st) => flights.filter((f) => f.status === st).length;
  const draftCount = flights.filter((f) => f.publishStatus === 'DRAFT').length;
  const avgFare = flights.length ? flights.reduce((s, f) => s + Number(f.baseFare || 0), 0) / flights.length : 0;

  const chipCount = (id) => {
    if (id === 'ALL') return flights.length;
    if (id === 'DRAFT') return draftCount;
    return count(id);
  };

  const shiftDate = (days) => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + days);
    setDate(d.toLocaleDateString('sv-SE'));
  };

  return (
    <div className="space-y-5">
      {notice && (
        <div aria-live="polite">
          <Notice type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        </div>
      )}

      {/* Cảnh báo Delay dây chuyền (Rotational Delay) */}
      {rotationalWarning && (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <IconAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <div className="font-extrabold text-amber-900">
                  Cảnh báo Delay dây chuyền (Rotational Delay) · tàu bay{' '}
                  <span className="font-mono">{rotationalWarning.sourceFlight.aircraftCode}</span>
                </div>
                <p className="mt-0.5 text-amber-800">
                  Do hoãn <b>{rotationalWarning.sourceFlight.flightNumber}</b>, {rotationalWarning.legs.length} chặng
                  sau vi phạm thời gian quay đầu tối thiểu 35 phút. Nên <b>Đổi tàu bay (Swap)</b> hoặc <b>Hoãn</b>:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {rotationalWarning.legs.map((leg) => (
                    <span
                      key={leg.flightId}
                      className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-white px-2.5 py-1 font-mono font-semibold text-slate-800"
                    >
                      <span className="text-[#1E3A8A]">{leg.flightNumber}</span>
                      <span>
                        {leg.from}→{leg.to} ({(leg.departureTime || '').slice(11, 16)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setModal({ type: 'swap', flight: leg })}
                        className="cursor-pointer font-sans font-bold text-[#EA580C] hover:underline"
                      >
                        Đổi tàu
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRotationalWarning(null)}
              className="cursor-pointer text-xs font-bold text-amber-800 hover:underline"
            >
              Ẩn
            </button>
          </div>
        </div>
      )}

      {/* Hàng 4 thẻ KPI */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <OccKpiCard
          accent="navy"
          icon={<IconPlane className="h-5 w-5" />}
          label="Chuyến trong ngày"
          value={flights.length}
          sub={`${date}${draftCount > 0 ? ` · ${draftCount} bản nháp DRAFT` : ''}`}
        />
        <OccKpiCard accent="green" icon={<IconCheckCircle className="h-5 w-5" />} label="Đúng giờ" value={count('SCHEDULED')} sub="Khai thác bình thường" />
        <OccKpiCard
          accent="amber"
          icon={<IconClock className="h-5 w-5" />}
          label="Hoãn / Hủy"
          value={`${count('DELAYED')} / ${count('CANCELLED')}`}
          sub="Tự đồng bộ sang Sàn"
        />
        <OccKpiCard
          accent="sky"
          icon={<IconMoney className="h-5 w-5" />}
          label="Giá gốc hãng TB"
          value={flights.length ? formatMoney(avgFare) : '—'}
          sub="Giá bán lẻ + phí + thuế do Sàn quyết định"
        />
      </div>

      {/* Thanh công cụ lọc & chip trạng thái (App Shell Filter Bar — wrap an toàn) */}
      <div className="occ-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
              <button type="button" aria-label="Ngày trước" onClick={() => shiftDate(-1)} className="cursor-pointer px-2 py-2 text-slate-600 hover:bg-slate-100">
                <IconChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={date}
                max="2027-02-10"
                onChange={(e) => setDate(e.target.value)}
                className="border-x border-slate-200 px-2.5 py-1.5 font-mono text-xs focus:outline-none"
              />
              <button type="button" aria-label="Ngày sau" onClick={() => shiftDate(1)} className="cursor-pointer px-2 py-2 text-slate-600 hover:bg-slate-100">
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>

            <select aria-label="Lọc tàu bay" value={aircraftCode} onChange={(e) => setAircraftCode(e.target.value)} className="occ-input text-xs">
              <option value="">Mọi tàu bay</option>
              {fleet.map((a) => (
                <option key={a.aircraftCode} value={a.aircraftCode}>
                  {a.aircraftCode} ({a.aircraftType})
                </option>
              ))}
            </select>
            <select aria-label="Lọc sân bay đi" value={from} onChange={(e) => setFrom(e.target.value)} className="occ-input text-xs">
              <option value="">Đi: Tất cả</option>
              {airports.map((a) => (
                <option key={a.code} value={a.code}>
                  Đi: {a.code}
                </option>
              ))}
            </select>
            <select aria-label="Lọc sân bay đến" value={to} onChange={(e) => setTo(e.target.value)} className="occ-input text-xs">
              <option value="">Đến: Tất cả</option>
              {airports.map((a) => (
                <option key={a.code} value={a.code}>
                  Đến: {a.code}
                </option>
              ))}
            </select>
            <div className="relative">
              <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm số hiệu, tàu..."
                className="occ-input w-40 pl-8 text-xs"
              />
            </div>
            <button type="button" onClick={load} disabled={loading} className="occ-btn-ghost">
              <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1E3A8A]' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>

          {canOperate && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBatchResult(null);
                  setModal({ type: 'batch' });
                }}
                className="occ-btn-info"
              >
                <IconCalendar className="h-4 w-4" />
                <span>Tạo lịch định kỳ</span>
              </button>
              <button type="button" onClick={() => setModal({ type: 'create' })} className="occ-btn-primary">
                <IconPlus className="h-4 w-4" />
                <span>Tạo chuyến bay</span>
              </button>
            </div>
          )}
        </div>

        {/* Chip lọc nhanh trạng thái (UI/UX Pro Max: flex-wrap) */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
          {QUICK_FILTERS.map((f) => {
            const active = quickFilter === f.id;
            const c = chipCount(f.id);
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setQuickFilter(f.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                  active
                    ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`rounded px-1.5 py-0.2 font-mono text-[10px] font-bold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  {c}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bảng dữ liệu lịch bay chính */}
      <div className="occ-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="occ-table">
            <thead>
              <tr>
                <th>Chuyến / Tàu bay</th>
                <th>Hành trình</th>
                <th>Giờ bay &amp; Thực tế</th>
                <th className="text-right">Giá gốc</th>
                <th>Trạng thái</th>
                <th>Tiến trình</th>
                <th className="text-right">Thao tác OCC</th>
              </tr>
            </thead>
            <tbody>
              {loading && flights.length === 0 ? (
                <TableSkeleton cols={7} rows={6} />
              ) : (
                visible.map((f) => {
                  const isDraft = f.publishStatus === 'DRAFT';
                  const depHm = (f.departureTime || '').slice(11, 16);
                  const arrHm = (f.arrivalTime || '').slice(11, 16);
                  return (
                    <tr key={f.flightId} className={isDraft ? 'bg-slate-50/80' : ''}>
                      <td className="whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="occ-code">{f.flightNumber}</span>
                          {isDraft && <StatusBadge status="DRAFT" />}
                          {f.flightClosed && <StatusBadge status="CLOSED" />}
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-slate-600">
                          <strong className="text-slate-800">{f.aircraftCode || '—'}</strong> · Cổng{' '}
                          <strong>{f.gate || '—'}</strong>
                        </div>
                      </td>
                      <td className="whitespace-nowrap font-mono font-bold text-slate-900">
                        {f.from} → {f.to}
                        <div className="font-sans text-[11px] font-normal text-slate-500">
                          {durationText(f.departureTime, f.arrivalTime)}
                          {f.legSequence ? ` · #${f.legSequence}` : ''}
                        </div>
                      </td>
                      <td className="whitespace-nowrap font-mono text-xs text-slate-800 tabular-nums">
                        <div className="font-bold">
                          {depHm} → {arrHm}
                        </div>
                        <div className="text-[10px] text-slate-400">{(f.departureTime || '').slice(0, 10)}</div>
                        {(f.actualDepartureTime || f.actualArrivalTime) && (
                          <div className="mt-0.5 text-[10px] font-bold text-[#1E3A8A]">
                            {f.actualDepartureTime ? `ATD ${f.actualDepartureTime.slice(11, 16)}` : ''}
                            {f.actualArrivalTime ? ` · ATA ${f.actualArrivalTime.slice(11, 16)}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-right font-mono text-xs font-bold tabular-nums text-slate-900">
                        {formatMoney(f.baseFare)}
                      </td>
                      <td>
                        <StatusBadge status={f.status} />
                        {f.delayed && f.delayMinutes > 0 && (
                          <div className="mt-0.5 font-mono text-[11px] font-bold text-amber-800">
                            +{f.delayMinutes}p {f.delayCode ? `[${f.delayCode}]` : ''}
                          </div>
                        )}
                        {f.statusReason && (
                          <div className="mt-0.5 max-w-[140px] truncate text-[11px] text-slate-500" title={f.statusReason}>
                            {f.statusReason}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusBadge status={f.operationPhase} label={f.operationPhaseLabel} />
                      </td>
                      <td className="text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          {isDraft ? (
                            canOperate && (
                              <>
                                <button type="button" disabled={saving} onClick={() => handlePublish(f)} className="occ-btn-ok px-2 py-1 text-[11px]">
                                  <IconPlay className="h-3 w-3" />
                                  <span>Phát hành</span>
                                </button>
                                <button type="button" onClick={() => setModal({ type: 'edit', flight: f })} className="occ-btn-ghost px-2 py-1 text-[11px]">
                                  <IconEdit className="h-3 w-3" />
                                  <span>Sửa</span>
                                </button>
                                <button type="button" disabled={saving} onClick={() => handleDeleteDraft(f)} className="occ-btn-danger px-2 py-1 text-[11px]">
                                  <IconTrash className="h-3 w-3" />
                                  <span>Xóa</span>
                                </button>
                              </>
                            )
                          ) : (
                            <>
                              {onViewSeats && (
                                <button
                                  type="button"
                                  onClick={() => onViewSeats(f.flightNumber, flightDateOf(f))}
                                  className="occ-btn-ghost px-2 py-1 text-[11px]"
                                  title="Xem & quản lý sơ đồ ghế"
                                >
                                  <IconSeat className="h-3 w-3" />
                                  <span>Ghế</span>
                                </button>
                              )}
                              {canOperate && f.status !== 'CANCELLED' && (
                                <button
                                  type="button"
                                  onClick={() => setModal({ type: 'operation', flight: f })}
                                  className="occ-btn-info px-2 py-1 text-[11px]"
                                >
                                  <IconSliders className="h-3 w-3" />
                                  <span>Tiến trình</span>
                                </button>
                              )}
                              {canChange(f) && (
                                <>
                                  {!['DEPARTING', 'IN_FLIGHT', 'LANDED'].includes(f.operationPhase) && (
                                    <button
                                      type="button"
                                      onClick={() => setModal({ type: 'swap', flight: f })}
                                      className="occ-btn-ghost px-2 py-1 text-[11px]"
                                      title="Đổi tàu bay (Aircraft Swap)"
                                    >
                                      <IconRefresh className="h-3 w-3" />
                                      <span>Swap</span>
                                    </button>
                                  )}
                                  <button type="button" onClick={() => setModal({ type: 'edit', flight: f })} className="occ-btn-ghost px-2 py-1 text-[11px]">
                                    <IconEdit className="h-3 w-3" />
                                    <span>Sửa</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setModal({ type: 'status', flight: f, target: 'DELAYED' })}
                                    className="occ-btn-warn px-2 py-1 text-[11px]"
                                  >
                                    Hoãn
                                  </button>
                                  {f.status === 'DELAYED' && (
                                    <button
                                      type="button"
                                      onClick={() => setModal({ type: 'status', flight: f, target: 'SCHEDULED' })}
                                      className="occ-btn-ok px-2 py-1 text-[11px]"
                                    >
                                      Khôi phục
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setModal({ type: 'status', flight: f, target: 'CANCELLED' })}
                                    className="occ-btn-danger px-2 py-1 text-[11px]"
                                  >
                                    <IconCancel className="h-3 w-3" />
                                    <span>Hủy</span>
                                  </button>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
              {visible.length === 0 && !loading && (
                <EmptyRow colSpan={7} icon={<IconPlane className="h-5 w-5" />} text="Không có chuyến bay nào theo bộ lọc này." />
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs text-slate-600">
          Hiển thị <strong className="font-mono text-slate-900">{visible.length}</strong> / {flights.length} chuyến ngày{' '}
          <strong className="font-mono">{date}</strong>. Bản nháp <strong>DRAFT</strong> giữ nội bộ; chuyến{' '}
          <strong>PUBLISHED</strong> không xóa cứng (chỉ Hủy chuyến để thông báo sang Sàn).
        </div>
      </div>

      {modal?.type === 'create' && (
        <AirlineFlightModal
          flight={null}
          airports={airports}
          fleet={fleet}
          saving={saving}
          onSave={handleCreate}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'batch' && (
        <AirlineBatchFlightModal
          airports={airports}
          fleet={fleet}
          saving={saving}
          result={batchResult}
          onSave={handleBatchCreate}
          onClose={() => {
            setModal(null);
            setBatchResult(null);
          }}
        />
      )}
      {modal?.type === 'edit' && (
        <AirlineFlightModal
          flight={modal.flight}
          airports={airports}
          fleet={fleet}
          saving={saving}
          onSave={(payload) => handleUpdate(modal.flight, payload)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'swap' && (
        <AirlineSwapAircraftModal
          flight={modal.flight}
          fleet={fleet}
          saving={saving}
          onSave={(payload) => handleSwapAircraft(modal.flight, payload)}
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
      {modal?.type === 'operation' && (
        <AirlineOperationModal
          flight={modal.flight}
          saving={saving}
          onSave={(payload) => handleOperation(modal.flight, payload)}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
