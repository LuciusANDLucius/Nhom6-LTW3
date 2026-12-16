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
  IconSeat,
  IconSliders,
  IconTrash,
} from '../../components/adminIcons';
import { Badge, EmptyRow, Notice, StatCard, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';
import AirlineBatchFlightModal from './AirlineBatchFlightModal';
import AirlineFlightModal from './AirlineFlightModal';
import AirlineOperationModal from './AirlineOperationModal';
import AirlineStatusModal from './AirlineStatusModal';
import AirlineSwapAircraftModal from './AirlineSwapAircraftModal';

const defaultDate = () => new Date().toLocaleDateString('sv-SE');
const flightDateOf = (flight) => flight.flightId.slice(-10);

export default function AirlineFlightsPage({ canOperate = true, onViewSeats }) {
  const [date, setDate] = useState(defaultDate);
  const [status, setStatus] = useState('');
  const [publishStatus, setPublishStatus] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [aircraftCode, setAircraftCode] = useState('');
  const [search, setSearch] = useState('');
  const [flights, setFlights] = useState([]);
  const [airports, setAirports] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [rotationalWarning, setRotationalWarning] = useState(null); // { sourceFlight, legs }

  const [modal, setModal] = useState(null); // create | batch | edit | status | operation | swap
  const [batchResult, setBatchResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { date };
      if (status) params.status = status;
      if (publishStatus && publishStatus !== 'ALL') params.publishStatus = publishStatus;
      if (from) params.from = from;
      if (to) params.to = to;
      if (aircraftCode) params.aircraftCode = aircraftCode;
      setFlights(await airlineApi.flights(params));
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setLoading(false);
    }
  }, [date, status, publishStatus, from, to, aircraftCode]);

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
    run(async () => {
      const created = await airlineApi.createFlight(payload);
      setDate(created.departureTime.slice(0, 10));
      return created;
    }, payload.publishStatus === 'DRAFT' ? 'Đã lưu chuyến bay bản nháp (DRAFT — chưa mở bán lên Sàn).' : 'Đã tạo & phát hành chuyến bay sang Sàn.');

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
      `Đã phát hành chuyến ${flight.flightNumber} (PUBLISHED) và đồng bộ lên Sàn bán vé.`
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
    return flights.filter(
      (f) =>
        !q ||
        f.flightNumber.toLowerCase().includes(q) ||
        f.aircraftCode?.toLowerCase().includes(q) ||
        f.airline?.toLowerCase().includes(q)
    );
  }, [flights, search]);

  const count = (st) => flights.filter((f) => f.status === st).length;
  const draftCount = flights.filter((f) => f.publishStatus === 'DRAFT').length;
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

      {/* Cảnh báo Delay dây chuyền (Rotational Delay) */}
      {rotationalWarning && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <IconAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <div className="font-extrabold text-amber-900">
                  Cảnh báo Delay dây chuyền (Rotational Delay) trên tàu bay {rotationalWarning.sourceFlight.aircraftCode}
                </div>
                <p className="mt-0.5 text-amber-800">
                  Do hoãn chuyến <b>{rotationalWarning.sourceFlight.flightNumber}</b>, {rotationalWarning.legs.length} chặng
                  tiếp theo bị vi phạm thời gian quay đầu tối thiểu 35 phút. Bạn nên <b>Đổi tàu bay (Aircraft Swap)</b> hoặc
                  <b> Hoãn</b> các chặng này:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {rotationalWarning.legs.map((leg) => (
                    <span
                      key={leg.flightId}
                      className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-white px-2.5 py-1 font-semibold text-slate-800"
                    >
                      <span className="text-vj-red">{leg.flightNumber}</span>
                      <span>
                        {leg.from}→{leg.to} ({(leg.departureTime || '').slice(11, 16)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setModal({ type: 'swap', flight: leg })}
                        className="font-bold text-sky-700 hover:underline"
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
              className="text-xs font-bold text-amber-700 hover:underline"
            >
              Ẩn
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          icon={<IconPlane className="h-5 w-5" />}
          label="Chuyến trong ngày"
          value={flights.length}
          sub={`${date}${draftCount > 0 ? ` · ${draftCount} bản nháp DRAFT` : ''}`}
        />
        <StatCard icon={<IconCheckCircle className="h-5 w-5" />} tone="green" label="Đúng giờ" value={count('SCHEDULED')} />
        <StatCard
          icon={<IconClock className="h-5 w-5" />}
          tone="amber"
          label="Hoãn / Hủy"
          value={`${count('DELAYED')} / ${count('CANCELLED')}`}
        />
        <StatCard
          icon={<IconMoney className="h-5 w-5" />}
          tone="indigo"
          label="Giá gốc hãng TB"
          value={flights.length ? formatMoney(avgFare) : '—'}
          sub="Sàn quyết định giá bán lẻ + phí + thuế"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
            <button type="button" onClick={() => shiftDate(-1)} className="px-2 py-2 text-slate-500 hover:bg-slate-100">
              <IconChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={date}
              max="2027-02-10"
              onChange={(e) => setDate(e.target.value)}
              className="border-x border-slate-200 px-2 py-2 text-sm focus:outline-none"
            />
            <button type="button" onClick={() => shiftDate(1)} className="px-2 py-2 text-slate-500 hover:bg-slate-100">
              <IconChevronRight className="h-4 w-4" />
            </button>
          </div>
          <select value={aircraftCode} onChange={(e) => setAircraftCode(e.target.value)} className="adm-input">
            <option value="">Mọi tàu bay</option>
            {fleet.map((a) => (
              <option key={a.aircraftCode} value={a.aircraftCode}>
                {a.aircraftCode} ({a.aircraftType})
              </option>
            ))}
          </select>
          <select value={from} onChange={(e) => setFrom(e.target.value)} className="adm-input">
            <option value="">Mọi điểm đi</option>
            {airports.map((a) => (
              <option key={a.code} value={a.code}>
                Đi: {a.code}
              </option>
            ))}
          </select>
          <select value={to} onChange={(e) => setTo(e.target.value)} className="adm-input">
            <option value="">Mọi điểm đến</option>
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
          <select value={publishStatus} onChange={(e) => setPublishStatus(e.target.value)} className="adm-input">
            <option value="ALL">Tất cả phát hành</option>
            <option value="PUBLISHED">Đã phát hành</option>
            <option value="DRAFT">Bản nháp (DRAFT)</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm số hiệu, tàu bay..."
            className="adm-input w-40"
          />
          <button type="button" onClick={load} disabled={loading} className="adm-btn-ghost">
            <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-vj-red' : ''}`} />
            <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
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
              className="adm-btn-info"
            >
              <IconCalendar className="h-4 w-4" />
              <span>Tạo lịch định kỳ</span>
            </button>
            <button type="button" onClick={() => setModal({ type: 'create' })} className="adm-btn-primary">
              <IconPlus className="h-4 w-4" />
              <span>Tạo chuyến bay</span>
            </button>
          </div>
        )}
      </div>

      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Chuyến bay</th>
                <th>Tàu bay / Cổng</th>
                <th>Hành trình</th>
                <th>Lịch & Thực tế</th>
                <th>Thời lượng</th>
                <th className="text-right">Giá gốc hãng</th>
                <th>Trạng thái / Delay</th>
                <th>Tiến trình bay</th>
                <th className="text-right">Thao tác OCC</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((f) => {
                const isDraft = f.publishStatus === 'DRAFT';
                return (
                  <tr key={f.flightId} className={isDraft ? 'bg-slate-50/70' : ''}>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-block rounded-md bg-red-50 px-2.5 py-1 font-bold text-vj-red">
                          {f.flightNumber}
                        </span>
                        {isDraft && <StatusBadge status="DRAFT" />}
                        {f.flightClosed && <StatusBadge status="CLOSED" />}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">{f.flightId}</div>
                    </td>
                    <td className="whitespace-nowrap text-xs">
                      <div className="font-bold text-slate-800">{f.aircraftCode || '—'}</div>
                      <div className="text-[11px] text-slate-500">
                        {f.aircraftType || '—'} · <Badge tone="gray">{f.gate || '—'}</Badge>
                      </div>
                    </td>
                    <td className="whitespace-nowrap font-semibold text-slate-900">
                      {f.from} → {f.to}
                      {f.legSequence ? <div className="text-[10px] text-slate-400">Chặng #{f.legSequence}</div> : null}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-600">
                      <div>Đi: {formatDateTime(f.departureTime)}</div>
                      <div>Đến: {formatDateTime(f.arrivalTime)}</div>
                      {(f.actualDepartureTime || f.actualArrivalTime) && (
                        <div className="mt-0.5 text-[10px] font-semibold text-sky-700">
                          {f.actualDepartureTime ? `ATD ${f.actualDepartureTime.slice(11, 16)}` : ''}
                          {f.actualArrivalTime ? ` · ATA ${f.actualArrivalTime.slice(11, 16)}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-600">
                      {durationText(f.departureTime, f.arrivalTime)}
                    </td>
                    <td className="whitespace-nowrap text-right font-bold tabular-nums text-slate-900">
                      {formatMoney(f.baseFare)}
                    </td>
                    <td>
                      <StatusBadge status={f.status} />
                      {f.delayed && f.delayMinutes > 0 && (
                        <div className="mt-0.5 text-[11px] font-semibold text-amber-700">
                          Trễ {f.delayMinutes}p {f.delayCode ? `[${f.delayCode}]` : ''}
                        </div>
                      )}
                      {f.statusReason && (
                        <div className="mt-0.5 max-w-[180px] text-[11px] text-slate-500">{f.statusReason}</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={f.operationPhase} label={f.operationPhaseLabel} />
                    </td>
                    <td className="space-x-1 whitespace-nowrap text-right">
                      {isDraft ? (
                        canOperate && (
                          <>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handlePublish(f)}
                              className="adm-btn-ok"
                            >
                              <IconPlay className="h-3.5 w-3.5" />
                              <span>Phát hành</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setModal({ type: 'edit', flight: f })}
                              className="adm-btn-ghost"
                            >
                              <IconEdit className="h-3.5 w-3.5" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDeleteDraft(f)}
                              className="adm-btn-danger"
                            >
                              <IconTrash className="h-3.5 w-3.5" />
                              <span>Xóa nháp</span>
                            </button>
                          </>
                        )
                      ) : (
                        <>
                          {onViewSeats && (
                            <button
                              type="button"
                              onClick={() => onViewSeats(f.flightNumber, flightDateOf(f))}
                              className="adm-btn-ghost"
                            >
                              <IconSeat className="h-3.5 w-3.5" />
                              <span>Ghế</span>
                            </button>
                          )}
                          {canOperate && f.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => setModal({ type: 'operation', flight: f })}
                              className="adm-btn-info"
                            >
                              <IconSliders className="h-3.5 w-3.5" />
                              <span>Tiến trình</span>
                            </button>
                          )}
                          {canChange(f) && (
                            <>
                              {!['DEPARTING', 'IN_FLIGHT', 'LANDED'].includes(f.operationPhase) && (
                                <button
                                  type="button"
                                  onClick={() => setModal({ type: 'swap', flight: f })}
                                  className="adm-btn-ghost"
                                  title="Đổi tàu bay (Aircraft Swap)"
                                >
                                  <IconRefresh className="h-3.5 w-3.5" />
                                  <span>Đổi tàu</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setModal({ type: 'edit', flight: f })}
                                className="adm-btn-ghost"
                              >
                                <IconEdit className="h-3.5 w-3.5" />
                                <span>Sửa</span>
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
                                <IconCancel className="h-3.5 w-3.5" />
                                <span>Hủy</span>
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 && !loading && (
                <EmptyRow colSpan={9} icon={<IconPlane className="h-5 w-5" />} text="Không có chuyến bay nào theo bộ lọc này." />
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-500">
          {visible.length} chuyến ngày {date}. Chuyến <strong>DRAFT</strong> chỉ hiển thị nội bộ hãng; chuyến{' '}
          <strong>PUBLISHED</strong> không thể xóa cứng (chỉ Hủy chuyến để giữ lịch sử và thông báo sang Sàn).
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
