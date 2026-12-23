import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import {
  IconAlert,
  IconCalendar,
  IconChevronLeft,
  IconChevronRight,
  IconEdit,
  IconPlane,
  IconPlus,
  IconRefresh,
  IconSliders,
  IconTrash,
} from '../../components/adminIcons';
import { EmptyRow, Notice, durationText } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';
import AirlineOperationModal from './AirlineOperationModal';
import AirlineSwapAircraftModal from './AirlineSwapAircraftModal';
import { OccModal, OccStatStrip, OccStatusDot, TableSkeleton } from './AirlineUi';

const todayIso = () => new Date().toLocaleDateString('sv-SE');
const flightDateOf = (flight) => (flight.flightId || '').slice(-10);

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const AIRCRAFT_STATUSES = [
  { id: 'ACTIVE', label: 'ACTIVE · Đang khai thác' },
  { id: 'MAINTENANCE', label: 'MAINTENANCE · Bảo dưỡng' },
  { id: 'AOG', label: 'AOG · Dừng bay khẩn cấp' },
];
const MAINT_TYPES = [
  { id: 'A_CHECK', label: 'A-Check (Bảo dưỡng định kỳ)' },
  { id: 'C_CHECK', label: 'C-Check (Đại tu kỹ thuật)' },
  { id: 'AOG_REPAIR', label: 'AOG Repair (Sửa chữa khẩn cấp)' },
];

function turnaroundMinutes(prevLeg, currLeg) {
  if (!prevLeg || !currLeg || !prevLeg.arrivalTime || !currLeg.departureTime) return null;
  const diff = Math.round((new Date(currLeg.departureTime) - new Date(prevLeg.arrivalTime)) / 60000);
  return Number.isFinite(diff) ? diff : null;
}

function AircraftFormModal({ initial, saving, onSave, onClose }) {
  const editing = Boolean(initial);
  const [form, setForm] = useState(() =>
    editing
      ? {
          code: initial.code,
          aircraftType: initial.aircraftType,
          homeBase: initial.homeBase,
          businessSeats: initial.businessSeats,
          economySeats: initial.economySeats,
          status: initial.status || 'ACTIVE',
          note: initial.note || '',
        }
      : {
          code: '',
          aircraftType: 'Airbus A321neo',
          homeBase: 'SGN',
          businessSeats: 12,
          economySeats: 48,
          status: 'ACTIVE',
          note: '',
        }
  );
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    onSave({
      code: form.code.trim().toUpperCase(),
      aircraftType: form.aircraftType.trim(),
      homeBase: form.homeBase.trim().toUpperCase(),
      businessSeats: Number(form.businessSeats),
      economySeats: Number(form.economySeats),
      status: form.status,
      note: form.note.trim(),
    });
  };
  return (
    <OccModal
      title={editing ? `Cập nhật tàu bay ${initial.code}` : 'Thêm tàu bay mới'}
      subtitle="Cấu hình số đăng bạ, căn cứ, ghế và trạng thái kỹ thuật."
      icon={<IconPlane className="h-4 w-4" />}
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="occ-label">Số đăng bạ</label>
            <input
              type="text"
              required
              autoFocus={!editing}
              disabled={editing}
              value={form.code}
              onChange={set('code')}
              placeholder="VN-A607"
              className="occ-input w-full font-mono uppercase"
            />
          </div>
          <div>
            <label className="occ-label">Căn cứ</label>
            <select value={form.homeBase} onChange={set('homeBase')} className="occ-input w-full">
              <option value="SGN">SGN · Tân Sơn Nhất (TP.HCM)</option>
              <option value="HAN">HAN · Nội Bài (Hà Nội)</option>
              <option value="DAD">DAD · Đà Nẵng</option>
              <option value="PQC">PQC · Phú Quốc</option>
              <option value="CXR">CXR · Cam Ranh (Nha Trang)</option>
              <option value="DLI">DLI · Liên Khương (Đà Lạt)</option>
              <option value="HPH">HPH · Cát Bi (Hải Phòng)</option>
              <option value="VCA">VCA · Cần Thơ</option>
            </select>
          </div>
        </div>
        <div>
          <label className="occ-label">Dòng máy bay</label>
          <input
            type="text"
            required
            value={form.aircraftType}
            onChange={set('aircraftType')}
            placeholder="Airbus A321neo / Boeing 787-9"
            className="occ-input w-full"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="occ-label">Ghế Thương gia</label>
            <input type="number" min="0" required value={form.businessSeats} onChange={set('businessSeats')} className="occ-input w-full font-mono" />
          </div>
          <div>
            <label className="occ-label">Ghế Phổ thông</label>
            <input type="number" min="1" required value={form.economySeats} onChange={set('economySeats')} className="occ-input w-full font-mono" />
          </div>
        </div>
        <div>
          <label className="occ-label">Trạng thái kỹ thuật</label>
          <select value={form.status} onChange={set('status')} className="occ-input w-full">
            {AIRCRAFT_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="occ-label">Ghi chú</label>
          <input type="text" value={form.note} onChange={set('note')} placeholder="Ghi chú kỹ thuật (nếu có)" className="occ-input w-full" />
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="occ-btn-ghost">
            Hủy
          </button>
          <button type="submit" disabled={saving} className="occ-btn-primary">
            {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm tàu bay'}
          </button>
        </div>
      </form>
    </OccModal>
  );
}

export default function AirlineFleetPage({
  initialAircraft = 'VN-A601',
  initialView = 'daily',
  initialDate,
  initialMonth,
  canOperate,
  isAdmin = false,
}) {
  const [fleet, setFleet] = useState([]);
  const [adminFleet, setAdminFleet] = useState([]);
  const [maintList, setMaintList] = useState([]);
  const [selectedCode, setSelectedCode] = useState(initialAircraft || 'VN-A601');
  const [viewMode, setViewMode] = useState(initialView || 'daily');
  const [date, setDate] = useState(() => initialDate || todayIso());
  const [month, setMonth] = useState(() => initialMonth || todayIso().slice(0, 7));

  const [dailyData, setDailyData] = useState(null);
  const [monthlyData, setMonthlyData] = useState(null);
  const [selectedMonthDay, setSelectedMonthDay] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [conflictAlert, setConflictAlert] = useState([]);

  const [opModalFlight, setOpModalFlight] = useState(null);
  const [swapModalFlight, setSwapModalFlight] = useState(null);
  const [aircraftModal, setAircraftModal] = useState(null);
  const [saving, setSaving] = useState(false);

  const [maintForm, setMaintForm] = useState({
    maintenanceType: 'A_CHECK',
    startTime: `${todayIso()}T22:00`,
    endTime: `${todayIso()}T23:59`,
    note: '',
  });

  useEffect(() => {
    if (initialAircraft) setSelectedCode(initialAircraft);
    if (initialView) setViewMode(initialView);
    if (initialDate) setDate(initialDate);
    if (initialMonth) setMonth(initialMonth);
  }, [initialAircraft, initialView, initialDate, initialMonth]);

  const loadFleet = useCallback(async () => {
    try {
      const [summaryList, adminList] = await Promise.all([
        airlineApi.aircraft(date),
        airlineApi.adminAircraft().catch(() => []),
      ]);
      setFleet(summaryList || []);
      setAdminFleet(adminList || []);
      if (summaryList?.length && !summaryList.some((a) => a.aircraftCode === selectedCode)) {
        setSelectedCode(summaryList[0].aircraftCode);
      }
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    }
  }, [date, selectedCode]);

  useEffect(() => {
    loadFleet();
  }, [loadFleet]);

  const loadMaintenance = useCallback(async () => {
    if (!selectedCode) return;
    try {
      setMaintList(await airlineApi.aircraftMaintenance(selectedCode));
    } catch {
      setMaintList([]);
    }
  }, [selectedCode]);

  const loadSchedule = useCallback(async () => {
    if (!selectedCode) return;
    if (viewMode === 'manage') {
      await Promise.all([loadFleet(), loadMaintenance()]);
      return;
    }
    setLoading(true);
    try {
      if (viewMode === 'daily') {
        setDailyData(await airlineApi.aircraftSchedule(selectedCode, date));
      } else {
        const res = await airlineApi.aircraftMonthlySchedule(selectedCode, month);
        setMonthlyData(res);
        setSelectedMonthDay((prev) => {
          if (prev && res.days?.some((d) => d.date === prev.date)) {
            return res.days.find((d) => d.date === prev.date);
          }
          return res.days?.find((d) => d.totalLegs > 0) || null;
        });
      }
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setLoading(false);
    }
  }, [selectedCode, viewMode, date, month, loadFleet, loadMaintenance]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const handleSaveOperation = async (payload) => {
    if (!opModalFlight) return;
    setSaving(true);
    try {
      const res = await airlineApi.updateOperation(opModalFlight.flightNumber, flightDateOf(opModalFlight), payload);
      setOpModalFlight(null);
      setNotice(
        res?.warning
          ? { type: 'warning', text: `Đã cập nhật ${opModalFlight.flightNumber}. ${res.warning}` }
          : { type: 'success', text: `Đã cập nhật ${opModalFlight.flightNumber} → ${res.operationPhaseLabel}.` }
      );
      await loadSchedule();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleSwapAircraft = async (payload) => {
    if (!swapModalFlight) return;
    setSaving(true);
    try {
      const res = await airlineApi.swapAircraft(swapModalFlight.flightNumber, flightDateOf(swapModalFlight), payload);
      setSwapModalFlight(null);
      setNotice({
        type: res?.warning ? 'warning' : 'success',
        text: `Đã đổi tàu bay chuyến ${swapModalFlight.flightNumber} sang ${res.aircraftCode}.${res?.warning ? ` ${res.warning}` : ''}`,
      });
      await Promise.all([loadFleet(), loadSchedule()]);
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAircraft = async (payload) => {
    setSaving(true);
    try {
      if (aircraftModal?.mode === 'edit') {
        await airlineApi.updateAircraft(aircraftModal.aircraft.code, payload);
        setNotice({ type: 'success', text: `Đã cập nhật tàu bay ${aircraftModal.aircraft.code}.` });
      } else {
        await airlineApi.createAircraft(payload);
        setNotice({ type: 'success', text: `Đã thêm tàu bay ${payload.code}.` });
        setSelectedCode(payload.code);
      }
      setAircraftModal(null);
      await loadFleet();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleAircraftStatusChange = async (code, nextStatus) => {
    setSaving(true);
    try {
      await airlineApi.changeAircraftStatus(code, { status: nextStatus });
      setNotice({
        type: nextStatus === 'AOG' ? 'warning' : 'success',
        text: `Đã chuyển tàu bay ${code} sang ${nextStatus}.`,
      });
      await loadFleet();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleAddMaintenance = async (e) => {
    e.preventDefault();
    setSaving(true);
    setConflictAlert([]);
    try {
      const res = await airlineApi.addMaintenance(selectedCode, {
        maintenanceType: maintForm.maintenanceType,
        startTime: maintForm.startTime,
        endTime: maintForm.endTime,
        note: maintForm.note.trim(),
      });
      const conflicts = res?.conflictingFlights || [];
      setConflictAlert(conflicts);
      setNotice({
        type: conflicts.length > 0 ? 'warning' : 'success',
        text:
          conflicts.length > 0
            ? `Đã lưu lịch bảo dưỡng ${selectedCode}. Có ${conflicts.length} chuyến trùng giờ cần đổi tàu bay.`
            : `Đã lưu lịch bảo dưỡng cho ${selectedCode}.`,
      });
      setMaintForm((prev) => ({ ...prev, note: '' }));
      await loadMaintenance();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMaintenance = async (id) => {
    if (!window.confirm('Xóa lịch bảo dưỡng này?')) return;
    try {
      await airlineApi.deleteMaintenance(id);
      setNotice({ type: 'success', text: 'Đã xóa lịch bảo dưỡng.' });
      await loadMaintenance();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    }
  };

  const shiftDate = (delta) => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + delta);
    setDate(d.toLocaleDateString('sv-SE'));
  };

  const shiftMonth = (delta) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const calendarCells = useMemo(() => {
    const days = monthlyData?.days || [];
    if (!days.length) return [];
    const firstDow = new Date(`${days[0].date}T00:00:00`).getDay();
    const leadingBlanks = (firstDow + 6) % 7;
    return [...Array(leadingBlanks).fill(null), ...days];
  }, [monthlyData]);

  const dailyLegs = dailyData?.legs || [];

  return (
    <div className="space-y-6">
      {notice && (
        <div aria-live="polite">
          <Notice type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        </div>
      )}

      {/* Thanh chọn chế độ & ngày đặt thẳng trên nền */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1" role="tablist">
          {[
            { id: 'daily', label: 'Lịch ngày' },
            { id: 'monthly', label: 'Lịch tháng' },
            { id: 'manage', label: 'Đội bay & Bảo dưỡng' },
          ].map((t) => {
            const active = viewMode === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(t.id)}
                className={`occ-pill-tab ${
                  active ? 'bg-slate-900 text-white' : 'bg-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'daily' && (
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
              <button type="button" aria-label="Ngày trước" onClick={() => shiftDate(-1)} className="cursor-pointer px-2 py-2 text-slate-500 hover:bg-slate-50">
                <IconChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={date}
                max="2027-02-11"
                onChange={(e) => setDate(e.target.value)}
                className="border-x border-slate-100 px-2.5 py-1.5 font-mono text-xs focus:outline-none"
              />
              <button type="button" aria-label="Ngày sau" onClick={() => shiftDate(1)} className="cursor-pointer px-2 py-2 text-slate-500 hover:bg-slate-50">
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          {viewMode === 'monthly' && (
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
              <button type="button" aria-label="Tháng trước" onClick={() => shiftMonth(-1)} className="cursor-pointer px-2 py-2 text-slate-500 hover:bg-slate-50">
                <IconChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="month"
                value={month}
                max="2027-02"
                onChange={(e) => setMonth(e.target.value)}
                className="border-x border-slate-100 px-2.5 py-1.5 font-mono text-xs focus:outline-none"
              />
              <button type="button" aria-label="Tháng sau" onClick={() => shiftMonth(1)} className="cursor-pointer px-2 py-2 text-slate-500 hover:bg-slate-50">
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          {viewMode === 'manage' && isAdmin && (
            <button type="button" onClick={() => setAircraftModal({ mode: 'create' })} className="occ-btn-primary">
              <IconPlus className="h-3.5 w-3.5" />
              <span>Thêm tàu bay</span>
            </button>
          )}
          <button type="button" onClick={loadSchedule} disabled={loading} className="occ-btn-ghost">
            <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1E3A8A]' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Dải chọn nhanh đội tàu bay tối giản */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {fleet.map((a) => {
          const active = a.aircraftCode === selectedCode;
          const acStatus = a.status || 'ACTIVE';
          const dotColor =
            acStatus === 'AOG' ? 'bg-rose-500' : acStatus === 'MAINTENANCE' ? 'bg-amber-500' : 'bg-emerald-500';
          return (
            <button
              key={a.aircraftCode}
              type="button"
              onClick={() => setSelectedCode(a.aircraftCode)}
              className={`cursor-pointer rounded-xl border px-3.5 py-3 text-left transition ${
                active
                  ? 'border-[#1E3A8A] bg-white ring-1 ring-[#1E3A8A]/20'
                  : 'border-slate-200/90 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-900">
                  <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
                  {a.aircraftCode}
                </span>
                <span className="font-mono text-[11px] text-slate-400">{a.homeBase}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                <span>{acStatus !== 'ACTIVE' ? acStatus : `${a.legsOnDate} chặng`}</span>
                {a.delayedLegs > 0 && <span className="font-medium text-amber-700">{a.delayedLegs} trễ</span>}
              </div>
            </button>
          );
        })}
      </div>

      {/* === CHẾ ĐỘ 1: LỊCH HẰNG NGÀY === */}
      {viewMode === 'daily' && (
        <div className="space-y-5">
          <OccStatStrip
            items={[
              {
                label: 'Tàu bay đang xem',
                value: dailyData?.aircraftCode || selectedCode,
                sub: dailyData?.aircraftType || '—',
              },
              {
                label: `Số chặng ngày ${date}`,
                value: `${dailyData?.totalLegs ?? 0}`,
                sub: 'Quay đầu tối thiểu 35 phút',
              },
              {
                label: 'Trễ / Hủy',
                value: `${dailyData?.delayedLegs ?? 0} / ${dailyData?.cancelledLegs ?? 0}`,
                sub: dailyData?.delayedLegs ? 'Có chặng bị trễ giờ' : 'Tất cả chặng đúng giờ',
                tone: dailyData?.delayedLegs ? 'amber' : undefined,
              },
              {
                label: 'Tiến trình hiện tại',
                value: dailyData?.activeFlightNumber || '—',
                sub: dailyData?.activeOperationPhaseLabel || 'Chưa vào khai thác',
              },
            ]}
          />

          <div className="occ-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="occ-table">
                <thead>
                  <tr>
                    <th>Chặng</th>
                    <th>Hành trình</th>
                    <th>Giờ bay</th>
                    <th>Quay đầu</th>
                    <th>Trạng thái</th>
                    <th>Tiến trình</th>
                    {canOperate && <th className="text-right">Thao tác</th>}
                  </tr>
                </thead>
                <tbody>
                  {loading && dailyLegs.length === 0 ? (
                    <TableSkeleton cols={canOperate ? 7 : 6} rows={5} />
                  ) : (
                    dailyLegs.map((leg, idx) => {
                      const gap = idx > 0 ? turnaroundMinutes(dailyLegs[idx - 1], leg) : null;
                      return (
                        <tr key={leg.flightId}>
                          <td className="whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-slate-400">#{leg.legSequence || idx + 1}</span>
                              <span className="occ-code">{leg.flightNumber}</span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-400">Cổng {leg.gate || '—'}</div>
                          </td>
                          <td className="whitespace-nowrap">
                            <div className="font-mono text-xs font-semibold text-slate-900">
                              {leg.from} → {leg.to}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {durationText(leg.departureTime, leg.arrivalTime)}
                            </div>
                          </td>
                          <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-800">
                            <div>
                              {(leg.departureTime || '').slice(11, 16)} – {(leg.arrivalTime || '').slice(11, 16)}
                            </div>
                            {(leg.actualDepartureTime || leg.actualArrivalTime) && (
                              <div className="mt-0.5 text-[11px] text-[#1E3A8A]">
                                {leg.actualDepartureTime ? `ATD ${leg.actualDepartureTime.slice(11, 16)}` : ''}
                                {leg.actualArrivalTime ? ` · ATA ${leg.actualArrivalTime.slice(11, 16)}` : ''}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap font-mono text-xs">
                            {gap === null ? (
                              <span className="text-slate-400">—</span>
                            ) : gap < 35 ? (
                              <span className="font-semibold text-rose-600">Thiếu ({gap}p)</span>
                            ) : gap < 50 ? (
                              <span className="font-medium text-amber-700">{gap}p</span>
                            ) : (
                              <span className="text-slate-600">{gap}p</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap">
                            <OccStatusDot status={leg.status} />
                            {leg.delayed && leg.delayMinutes > 0 && (
                              <div className="mt-0.5 font-mono text-[11px] text-amber-700">+{leg.delayMinutes}p</div>
                            )}
                          </td>
                          <td className="whitespace-nowrap">
                            <OccStatusDot status={leg.operationPhase} label={leg.operationPhaseLabel} />
                          </td>
                          {canOperate && (
                            <td className="space-x-2 whitespace-nowrap text-right">
                              {leg.status !== 'CANCELLED' ? (
                                <>
                                  <button type="button" onClick={() => setOpModalFlight(leg)} className="occ-btn-ghost px-2.5 py-1 text-xs">
                                    <IconSliders className="h-3 w-3 text-slate-400" />
                                    <span>Tiến trình</span>
                                  </button>
                                  {!['DEPARTING', 'IN_FLIGHT', 'LANDED'].includes(leg.operationPhase) && !leg.flightClosed && (
                                    <button
                                      type="button"
                                      onClick={() => setSwapModalFlight(leg)}
                                      className="cursor-pointer text-xs font-medium text-[#1E3A8A] hover:underline"
                                    >
                                      Đổi tàu
                                    </button>
                                  )}
                                </>
                              ) : (
                                <span className="text-xs text-slate-400">Đã hủy</span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                  {dailyLegs.length === 0 && !loading && (
                    <EmptyRow
                      colSpan={canOperate ? 7 : 6}
                      icon={<IconPlane className="h-5 w-5" />}
                      text={`Không có lịch khai thác cho ${selectedCode} ngày ${date}.`}
                    />
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* === CHẾ ĐỘ 2: LỊCH HẰNG THÁNG === */}
      {viewMode === 'monthly' && (
        <div className="space-y-5">
          <OccStatStrip
            items={[
              {
                label: `Chặng tháng ${month}`,
                value: `${monthlyData?.totalLegs ?? 0}`,
                sub: `${monthlyData?.totalDaysWithFlights ?? 0} ngày khai thác`,
              },
              {
                label: 'Tổng giờ bay',
                value: `${monthlyData?.totalFlightHours ?? 0}h`,
                sub: `${monthlyData?.totalFlightMinutes ?? 0} phút bay`,
              },
              {
                label: 'Tỉ lệ đúng giờ (OTP)',
                value: `${monthlyData?.onTimeRate ?? 100}%`,
                sub: `${monthlyData?.scheduledLegs ?? 0} chặng đúng giờ`,
              },
              {
                label: 'Trễ / Hủy',
                value: `${monthlyData?.delayedLegs ?? 0} / ${monthlyData?.cancelledLegs ?? 0}`,
                sub: monthlyData?.aircraftType || '—',
              },
            ]}
          />

          <div className="occ-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Lịch bay tháng {month} · <span className="font-mono">{selectedCode}</span>
              </h3>
              <span className="text-xs text-slate-400">Chọn một ngày để xem chi tiết</span>
            </div>
            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-medium text-slate-400">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-2">
              {calendarCells.map((cell, idx) => {
                if (!cell) return <div key={`blank-${idx}`} className="h-20 rounded-lg bg-slate-50/40" />;
                const isSelected = selectedMonthDay?.date === cell.date;
                const hasFlights = cell.totalLegs > 0;
                const hrs = Math.round((cell.totalFlightMinutes / 60) * 10) / 10;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => setSelectedMonthDay(cell)}
                    className={`flex min-h-[78px] cursor-pointer flex-col justify-between rounded-lg border p-2.5 text-left transition ${
                      isSelected
                        ? 'border-[#1E3A8A] bg-[#EFF6FF]/60 ring-1 ring-[#1E3A8A]/20'
                        : hasFlights
                        ? 'border-slate-200/80 bg-white hover:border-slate-300'
                        : 'border-slate-100 bg-slate-50/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-xs font-semibold ${isSelected ? 'text-[#1E3A8A]' : 'text-slate-700'}`}>
                        {cell.date.slice(8, 10)}
                      </span>
                      {hasFlights && (
                        <span className="font-mono text-[11px] font-medium text-slate-500">{cell.totalLegs}ch</span>
                      )}
                    </div>
                    {hasFlights ? (
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-mono text-slate-400">{hrs}h</span>
                        {cell.delayedLegs > 0 ? (
                          <span className="font-medium text-amber-700">{cell.delayedLegs} trễ</span>
                        ) : cell.cancelledLegs > 0 ? (
                          <span className="font-medium text-rose-600">{cell.cancelledLegs} hủy</span>
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Đúng giờ" />
                        )}
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-400">Nghỉ</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedMonthDay && (
            <div className="occ-card overflow-hidden">
              <div className="occ-panel-header">
                <h3 className="text-sm font-semibold text-slate-900">
                  Chi tiết <span className="font-mono">{selectedCode}</span> ngày {selectedMonthDay.date} ({selectedMonthDay.totalLegs} chặng)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setDate(selectedMonthDay.date);
                    setViewMode('daily');
                  }}
                  className="cursor-pointer text-xs font-medium text-[#1E3A8A] hover:underline"
                >
                  Mở điều hành ngày này →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="occ-table">
                  <thead>
                    <tr>
                      <th>Số hiệu</th>
                      <th>Hành trình</th>
                      <th>Giờ bay</th>
                      <th>Cổng</th>
                      <th>Trạng thái</th>
                      <th>Tiến trình</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedMonthDay.legs || []).map((leg) => (
                      <tr key={leg.flightId}>
                        <td className="occ-code">{leg.flightNumber}</td>
                        <td className="font-mono text-xs font-semibold text-slate-900">
                          {leg.from} → {leg.to}
                        </td>
                        <td className="font-mono text-xs text-slate-600 tabular-nums">
                          {(leg.departureTime || '').slice(11, 16)} – {(leg.arrivalTime || '').slice(11, 16)}
                        </td>
                        <td className="font-mono text-xs text-slate-600">{leg.gate || '—'}</td>
                        <td>
                          <OccStatusDot status={leg.status} />
                        </td>
                        <td>
                          <OccStatusDot status={leg.operationPhase} label={leg.operationPhaseLabel} />
                        </td>
                      </tr>
                    ))}
                    {(!selectedMonthDay.legs || selectedMonthDay.legs.length === 0) && (
                      <EmptyRow colSpan={6} icon={<IconCalendar className="h-5 w-5" />} text="Không có chặng bay nào." />
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* === CHẾ ĐỘ 3: QUẢN LÝ ĐỘI TÀU BAY & BẢO DƯỠNG === */}
      {viewMode === 'manage' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="occ-card overflow-hidden xl:col-span-7">
            <div className="occ-panel-header">
              <h3 className="text-sm font-semibold text-slate-900">Hồ sơ đội tàu bay</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="occ-table">
                <thead>
                  <tr>
                    <th>Tàu bay</th>
                    <th>Dòng máy bay</th>
                    <th>Kỹ thuật</th>
                    {canOperate && <th className="text-right">Thao tác</th>}
                  </tr>
                </thead>
                <tbody>
                  {adminFleet.map((ac) => (
                    <tr key={ac.code} className={ac.code === selectedCode ? 'bg-slate-50/90' : ''}>
                      <td className="whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedCode(ac.code)}
                          className="occ-code cursor-pointer hover:text-[#1E3A8A]"
                        >
                          {ac.code}
                        </button>
                        <div className="font-mono text-[11px] text-slate-400">Căn cứ {ac.homeBase}</div>
                      </td>
                      <td className="text-xs">
                        <div className="font-medium text-slate-900">{ac.aircraftType}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {ac.businessSeats} BUS · {ac.economySeats} ECO
                        </div>
                      </td>
                      <td>
                        {canOperate ? (
                          <select
                            aria-label={`Trạng thái tàu ${ac.code}`}
                            value={ac.status}
                            disabled={saving}
                            onChange={(e) => handleAircraftStatusChange(ac.code, e.target.value)}
                            className="occ-input w-32 font-mono text-xs"
                          >
                            {AIRCRAFT_STATUSES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.id}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <OccStatusDot status={ac.status} />
                        )}
                      </td>
                      {canOperate && (
                        <td className="whitespace-nowrap text-right">
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setAircraftModal({ mode: 'edit', aircraft: ac })}
                              className="occ-btn-ghost px-2.5 py-1 text-xs"
                            >
                              <IconEdit className="h-3.5 w-3.5 text-slate-400" />
                              <span>Sửa</span>
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {adminFleet.length === 0 && (
                    <EmptyRow colSpan={4} icon={<IconPlane className="h-5 w-5" />} text="Chưa có tàu bay." />
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="occ-card p-5 xl:col-span-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Lịch bảo dưỡng · <span className="font-mono text-[#1E3A8A]">{selectedCode}</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">Chặn phân bổ lịch bay mới trùng khung giờ bảo dưỡng.</p>

            {canOperate && (
              <form onSubmit={handleAddMaintenance} className="mt-4 space-y-3 border-b border-slate-100 pb-5">
                <div>
                  <label className="occ-label">Loại bảo dưỡng</label>
                  <select
                    value={maintForm.maintenanceType}
                    onChange={(e) => setMaintForm({ ...maintForm, maintenanceType: e.target.value })}
                    className="occ-input w-full text-xs"
                  >
                    {MAINT_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="occ-label">Từ</label>
                    <input
                      type="datetime-local"
                      required
                      value={maintForm.startTime}
                      onChange={(e) => setMaintForm({ ...maintForm, startTime: e.target.value })}
                      className="occ-input w-full font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="occ-label">Đến</label>
                    <input
                      type="datetime-local"
                      required
                      value={maintForm.endTime}
                      onChange={(e) => setMaintForm({ ...maintForm, endTime: e.target.value })}
                      className="occ-input w-full font-mono text-xs"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={maintForm.note}
                  onChange={(e) => setMaintForm({ ...maintForm, note: e.target.value })}
                  placeholder="Ghi chú kỹ thuật..."
                  className="occ-input w-full text-xs"
                />
                <button type="submit" disabled={saving} className="occ-btn-primary w-full">
                  <IconPlus className="h-3.5 w-3.5" />
                  <span>{saving ? 'Đang lưu...' : `Lập lịch bảo dưỡng ${selectedCode}`}</span>
                </button>
              </form>
            )}

            {conflictAlert.length > 0 && (
              <div role="alert" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-900">
                  <IconAlert className="h-4 w-4 text-amber-600" />
                  <span>{conflictAlert.length} chuyến trùng khung bảo dưỡng:</span>
                </div>
                <div className="space-y-1.5">
                  {conflictAlert.map((f) => (
                    <div key={f.flightId} className="flex items-center justify-between rounded bg-white px-2.5 py-1.5">
                      <span className="font-mono">
                        <strong>{f.flightNumber}</strong> ({f.from}→{f.to}) · {formatDateTime(f.departureTime)}
                      </span>
                      {canOperate && (
                        <button
                          type="button"
                          onClick={() => setSwapModalFlight(f)}
                          className="cursor-pointer font-semibold text-[#1E3A8A] hover:underline"
                        >
                          Đổi tàu →
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2">
              {maintList.map((m) => (
                <div key={m.id} className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{m.maintenanceType}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {formatDateTime(m.startTime)} → {formatDateTime(m.endTime)}
                    </div>
                    {m.note && <div className="mt-1 text-slate-600">{m.note}</div>}
                  </div>
                  {canOperate && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMaintenance(m.id)}
                      aria-label="Xóa lịch bảo dưỡng"
                      className="cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <IconTrash className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {maintList.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">Chưa có lịch bảo dưỡng nào.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {opModalFlight && (
        <AirlineOperationModal
          flight={opModalFlight}
          saving={saving}
          onSave={handleSaveOperation}
          onClose={() => setOpModalFlight(null)}
        />
      )}
      {swapModalFlight && (
        <AirlineSwapAircraftModal
          flight={swapModalFlight}
          fleet={fleet}
          saving={saving}
          onSave={handleSwapAircraft}
          onClose={() => setSwapModalFlight(null)}
        />
      )}
      {aircraftModal && (
        <AircraftFormModal
          initial={aircraftModal.mode === 'edit' ? aircraftModal.aircraft : null}
          saving={saving}
          onSave={handleSaveAircraft}
          onClose={() => setAircraftModal(null)}
        />
      )}
    </div>
  );
}
