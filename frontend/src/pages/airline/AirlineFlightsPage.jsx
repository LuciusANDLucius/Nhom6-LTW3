import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import {
  IconAlert,
  IconCalendar,
  IconCancel,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconEdit,
  IconPlane,
  IconPlay,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSeat,
  IconSliders,
  IconTrash,
} from '../../components/adminIcons';
import { EmptyRow, Notice, durationText } from '../../components/adminUi';
import { formatMoney } from '../../utils/formatters';
import AirlineBatchFlightModal from './AirlineBatchFlightModal';
import AirlineFlightModal from './AirlineFlightModal';
import AirlineOperationModal from './AirlineOperationModal';
import AirlineStatusModal from './AirlineStatusModal';
import AirlineSwapAircraftModal from './AirlineSwapAircraftModal';
import { OccRowMenu, OccStatusDot, TableSkeleton } from './AirlineUi';

const defaultDate = () => new Date().toLocaleDateString('sv-SE');
const flightDateOf = (flight) => flight.flightId.slice(-10);

const QUICK_FILTERS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'SCHEDULED', label: 'Đúng giờ' },
  { id: 'DELAYED', label: 'Hoãn' },
  { id: 'CANCELLED', label: 'Đã hủy' },
  { id: 'DRAFT', label: 'Bản nháp' },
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
        ? 'Đã lưu chuyến bay bản nháp (DRAFT).'
        : 'Đã tạo và phát hành chuyến bay sang Sàn.'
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
      `Đã phát hành chuyến ${flight.flightNumber} sang Sàn bán vé.`
    );

  const handleDeleteDraft = (flight) => {
    if (!window.confirm(`Xóa bản nháp ${flight.flightId}?`)) return;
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
            text: `Đã hoãn ${flight.flightNumber} và tự động dời dây chuyền ${res.affectedLegs.length} chặng sau cùng tàu bay ${flight.aircraftCode}.`,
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
  const chipCount = (id) => (id === 'ALL' ? flights.length : id === 'DRAFT' ? draftCount : count(id));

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

      {rotationalWarning && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <div className="font-semibold text-amber-900">
                  Cảnh báo trễ dây chuyền · tàu bay <span className="font-mono">{rotationalWarning.sourceFlight.aircraftCode}</span>
                </div>
                <p className="mt-0.5 text-amber-800">
                  Hoãn <b>{rotationalWarning.sourceFlight.flightNumber}</b> làm {rotationalWarning.legs.length} chặng sau
                  không đủ 35 phút quay đầu:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {rotationalWarning.legs.map((leg) => (
                    <span
                      key={leg.flightId}
                      className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-white px-2.5 py-1 font-mono text-slate-800"
                    >
                      <strong>{leg.flightNumber}</strong>
                      <span className="text-slate-500">
                        {leg.from}→{leg.to} ({(leg.departureTime || '').slice(11, 16)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setModal({ type: 'swap', flight: leg })}
                        className="cursor-pointer font-sans font-semibold text-[#1E3A8A] hover:underline"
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
              className="cursor-pointer text-xs font-medium text-amber-800 hover:underline"
            >
              Ẩn
            </button>
          </div>
        </div>
      )}

      {/* Hàng đầu: Chọn ngày + thống kê tóm tắt + nút tạo mới */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
            <button
              type="button"
              aria-label="Ngày trước"
              onClick={() => shiftDate(-1)}
              className="cursor-pointer px-2 py-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            >
              <IconChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={date}
              max="2027-02-11"
              onChange={(e) => setDate(e.target.value)}
              className="border-x border-slate-100 px-2.5 py-1.5 font-mono text-xs focus:outline-none"
            />
            <button
              type="button"
              aria-label="Ngày sau"
              onClick={() => shiftDate(1)}
              className="cursor-pointer px-2 py-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            >
              <IconChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="text-xs text-slate-500">
            <strong className="font-mono font-semibold text-slate-900">{flights.length}</strong> chuyến ·{' '}
            <strong className="font-mono font-semibold text-slate-900">{count('SCHEDULED')}</strong> đúng giờ ·{' '}
            <strong className="font-mono font-semibold text-amber-700">{count('DELAYED')}</strong> hoãn ·{' '}
            <strong className="font-mono font-semibold text-rose-600">{count('CANCELLED')}</strong> hủy
          </span>
        </div>

        {canOperate && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBatchResult(null);
                setModal({ type: 'batch' });
              }}
              className="occ-btn-ghost"
            >
              <IconCalendar className="h-3.5 w-3.5" />
              <span>Tạo lịch định kỳ</span>
            </button>
            <button type="button" onClick={() => setModal({ type: 'create' })} className="occ-btn-primary">
              <IconPlus className="h-3.5 w-3.5" />
              <span>Tạo chuyến bay</span>
            </button>
          </div>
        )}
      </div>

      {/* Khối bảng chính kèm bộ lọc tích hợp gọn */}
      <div className="occ-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          {/* Tab trạng thái tối giản */}
          <div className="flex flex-wrap items-center gap-1">
            {QUICK_FILTERS.map((f) => {
              const active = quickFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setQuickFilter(f.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {f.label} <span className={`ml-1 font-mono text-[11px] ${active ? 'text-slate-300' : 'text-slate-400'}`}>{chipCount(f.id)}</span>
                </button>
              );
            })}
          </div>

          {/* Bộ lọc phụ gọn */}
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Lọc tàu bay" value={aircraftCode} onChange={(e) => setAircraftCode(e.target.value)} className="occ-input text-xs">
              <option value="">Mọi tàu bay</option>
              {fleet.map((a) => (
                <option key={a.aircraftCode} value={a.aircraftCode}>
                  {a.aircraftCode}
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
                placeholder="Số hiệu, tàu..."
                className="occ-input w-36 pl-8 text-xs"
              />
            </div>
            <button type="button" onClick={load} disabled={loading} aria-label="Làm mới" className="occ-btn-ghost px-2.5">
              <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1E3A8A]' : ''}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="occ-table">
            <thead>
              <tr>
                <th>Chuyến bay</th>
                <th>Hành trình</th>
                <th>Giờ bay</th>
                <th className="text-right">Giá gốc</th>
                <th>Trạng thái</th>
                <th>Tiến trình</th>
                <th className="text-right">Thao tác</th>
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
                  const editable = canChange(f);

                  const menuItems = isDraft
                    ? canOperate
                      ? [
                          {
                            label: 'Sửa bản nháp',
                            icon: <IconEdit className="h-3.5 w-3.5" />,
                            onClick: () => setModal({ type: 'edit', flight: f }),
                          },
                          {
                            label: 'Xóa bản nháp',
                            icon: <IconTrash className="h-3.5 w-3.5" />,
                            danger: true,
                            disabled: saving,
                            onClick: () => handleDeleteDraft(f),
                          },
                        ]
                      : []
                    : [
                        onViewSeats && {
                          label: 'Sơ đồ ghế',
                          icon: <IconSeat className="h-3.5 w-3.5" />,
                          onClick: () => onViewSeats(f.flightNumber, flightDateOf(f)),
                        },
                        editable &&
                          !['DEPARTING', 'IN_FLIGHT', 'LANDED'].includes(f.operationPhase) && {
                            label: 'Đổi tàu bay (Swap)',
                            icon: <IconRefresh className="h-3.5 w-3.5" />,
                            onClick: () => setModal({ type: 'swap', flight: f }),
                          },
                        editable && {
                          label: 'Sửa giờ / giá gốc',
                          icon: <IconEdit className="h-3.5 w-3.5" />,
                          onClick: () => setModal({ type: 'edit', flight: f }),
                        },
                        editable && {
                          label: 'Hoãn chuyến',
                          icon: <IconClock className="h-3.5 w-3.5" />,
                          warn: true,
                          onClick: () => setModal({ type: 'status', flight: f, target: 'DELAYED' }),
                        },
                        editable &&
                          f.status === 'DELAYED' && {
                            label: 'Khôi phục đúng giờ',
                            icon: <IconPlay className="h-3.5 w-3.5" />,
                            onClick: () => setModal({ type: 'status', flight: f, target: 'SCHEDULED' }),
                          },
                        editable && {
                          label: 'Hủy chuyến',
                          icon: <IconCancel className="h-3.5 w-3.5" />,
                          danger: true,
                          onClick: () => setModal({ type: 'status', flight: f, target: 'CANCELLED' }),
                        },
                      ];

                  return (
                    <tr key={f.flightId} className={isDraft ? 'bg-slate-50/60' : ''}>
                      <td className="whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="occ-code">{f.flightNumber}</span>
                          {isDraft && (
                            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              Nháp
                            </span>
                          )}
                          {f.flightClosed && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              Đã chốt
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                          {f.aircraftCode || '—'} · Cổng {f.gate || '—'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-slate-900">
                          {f.from} → {f.to}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {durationText(f.departureTime, f.arrivalTime)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-800">
                        <div>
                          {depHm} – {arrHm}
                        </div>
                        {(f.actualDepartureTime || f.actualArrivalTime) && (
                          <div className="mt-0.5 text-[11px] text-[#1E3A8A]">
                            {f.actualDepartureTime ? `ATD ${f.actualDepartureTime.slice(11, 16)}` : ''}
                            {f.actualArrivalTime ? ` · ATA ${f.actualArrivalTime.slice(11, 16)}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-right font-mono text-xs font-medium tabular-nums text-slate-800">
                        {formatMoney(f.baseFare)}
                      </td>
                      <td className="whitespace-nowrap">
                        <OccStatusDot status={f.status} />
                        {f.delayed && f.delayMinutes > 0 && (
                          <div className="mt-0.5 font-mono text-[11px] text-amber-700">
                            +{f.delayMinutes}p {f.delayCode ? `(${f.delayCode})` : ''}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        <OccStatusDot status={f.operationPhase} label={f.operationPhaseLabel} />
                      </td>
                      <td className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {isDraft ? (
                            canOperate && (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handlePublish(f)}
                                className="occ-btn-ok px-2.5 py-1 text-xs"
                              >
                                Phát hành
                              </button>
                            )
                          ) : (
                            canOperate &&
                            f.status !== 'CANCELLED' && (
                              <button
                                type="button"
                                onClick={() => setModal({ type: 'operation', flight: f })}
                                className="occ-btn-ghost px-2.5 py-1 text-xs"
                              >
                                <IconSliders className="h-3 w-3 text-slate-400" />
                                <span>Tiến trình</span>
                              </button>
                            )
                          )}
                          <OccRowMenu items={menuItems} label={`Thao tác chuyến ${f.flightNumber}`} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
              {visible.length === 0 && !loading && (
                <EmptyRow colSpan={7} icon={<IconPlane className="h-5 w-5" />} text="Không có chuyến bay nào." />
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-4 py-2.5 text-xs text-slate-400">
          Hiển thị {visible.length} / {flights.length} chuyến bay ngày {date}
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
