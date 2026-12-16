import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import {
  IconAlert,
  IconCalendar,
  IconCheckCircle,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconEdit,
  IconPlane,
  IconPlus,
  IconRefresh,
  IconShield,
  IconSliders,
  IconTrash,
} from '../../components/adminIcons';
import { Badge, EmptyRow, Notice, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';
import AirlineOperationModal from './AirlineOperationModal';
import AirlineSwapAircraftModal from './AirlineSwapAircraftModal';
import { OccKpiCard, OccModal, TableSkeleton } from './AirlineUi';

const todayIso = () => new Date().toLocaleDateString('sv-SE');
const flightDateOf = (flight) => (flight.flightId || '').slice(-10);

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const AIRCRAFT_STATUSES = [
  { id: 'ACTIVE', label: 'ACTIVE · Đang khai thác' },
  { id: 'MAINTENANCE', label: 'MAINTENANCE · Bảo dưỡng' },
  { id: 'AOG', label: 'AOG · Dừng bay khẩn cấp' },
];
const MAINT_TYPES = [
  { id: 'A_CHECK', label: 'A-Check (Bảo dưỡng định kỳ ngắn)' },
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
      title={editing ? `Cập nhật hồ sơ tàu bay ${initial.code}` : 'Thêm tàu bay mới vào đội bay'}
      subtitle="Cấu hình số đăng bạ, căn cứ, ghế Thương gia/Phổ thông và trạng thái kỹ thuật."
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
            <label className="occ-label">Căn cứ (Home Base)</label>
            <select value={form.homeBase} onChange={set('homeBase')} className="occ-input w-full">
              <option value="SGN">SGN · Tân Sơn Nhất</option>
              <option value="HAN">HAN · Nội Bài</option>
              <option value="DAD">DAD · Đà Nẵng</option>
              <option value="PQC">PQC · Phú Quốc</option>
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
          <label className="occ-label">Ghi chú kỹ thuật</label>
          <input type="text" value={form.note} onChange={set('note')} placeholder="VD: Bổ sung đội bay cao điểm Tết" className="occ-input w-full" />
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="occ-btn-ghost px-4 py-2 text-xs">
            Hủy
          </button>
          <button type="submit" disabled={saving} className="occ-btn-primary px-4 py-2 text-xs">
            {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm tàu bay'}
          </button>
        </div>
      </form>
    </OccModal>
  );
}

// Đội tàu bay, quản lý trạng thái AOG/Bảo dưỡng và lịch khai thác hằng ngày / hằng tháng của từng máy bay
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
          ? { type: 'warning', text: `Đã cập nhật tiến trình ${opModalFlight.flightNumber}. ${res.warning}` }
          : {
              type: 'success',
              text: `Đã cập nhật ${opModalFlight.flightNumber} → ${res.operationPhaseLabel} (cổng ${res.gate || '—'}).`,
            }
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
        setNotice({ type: 'success', text: `Đã thêm tàu bay ${payload.code} vào đội bay.` });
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
        text: `Đã chuyển tàu bay ${code} sang trạng thái ${nextStatus}.`,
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
            ? `Đã lưu lịch bảo dưỡng cho ${selectedCode}. Cảnh báo: có ${conflicts.length} chuyến trùng khung giờ cần Aircraft Swap!`
            : `Đã lưu lịch bảo dưỡng ${maintForm.maintenanceType} cho ${selectedCode}.`,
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
    <div className="space-y-5">
      {notice && (
        <div aria-live="polite">
          <Notice type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        </div>
      )}

      {/* Thanh chọn tàu bay theo số đăng bạ */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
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
              className={`cursor-pointer rounded-xl border p-3.5 text-left transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                active
                  ? 'border-[#1E3A8A] bg-[#EFF6FF] shadow-sm ring-1 ring-[#1E3A8A]/20'
                  : acStatus === 'AOG'
                  ? 'border-rose-300 bg-rose-50/40 hover:border-rose-400'
                  : 'border-[#D9E2EC] bg-white hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 font-mono text-sm font-extrabold text-[#1E3A8A]">
                  <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
                  {a.aircraftCode}
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                  {a.homeBase}
                </span>
              </div>
              <div className="mt-1 truncate text-[11px] font-medium text-slate-600">{a.aircraftType}</div>
              <div className="mt-2 flex items-center justify-between gap-1 text-[11px]">
                {acStatus !== 'ACTIVE' ? (
                  <StatusBadge status={acStatus} />
                ) : (
                  <>
                    <span className="font-mono font-semibold text-slate-800">{a.legsOnDate} chặng</span>
                    {a.delayedLegs > 0 ? (
                      <span className="font-bold text-amber-700">{a.delayedLegs} trễ</span>
                    ) : (
                      <span className="font-semibold text-emerald-700">Đúng giờ</span>
                    )}
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Thanh chuyển chế độ Ngày / Tháng / Quản lý Đội bay & Bảo dưỡng */}
      <div className="occ-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'daily'}
            onClick={() => setViewMode('daily')}
            className={`occ-pill-tab ${
              viewMode === 'daily'
                ? 'bg-[#1E3A8A] text-white shadow-sm'
                : 'bg-transparent text-slate-700 hover:bg-white/80 hover:text-slate-950'
            }`}
          >
            <IconCalendar className="h-3.5 w-3.5" />
            <span>Lịch hằng ngày</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'monthly'}
            onClick={() => setViewMode('monthly')}
            className={`occ-pill-tab ${
              viewMode === 'monthly'
                ? 'bg-[#1E3A8A] text-white shadow-sm'
                : 'bg-transparent text-slate-700 hover:bg-white/80 hover:text-slate-950'
            }`}
          >
            <IconCalendar className="h-3.5 w-3.5" />
            <span>Lịch hằng tháng</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'manage'}
            onClick={() => setViewMode('manage')}
            className={`occ-pill-tab ${
              viewMode === 'manage'
                ? 'bg-[#1E3A8A] text-white shadow-sm'
                : 'bg-transparent text-slate-700 hover:bg-white/80 hover:text-slate-950'
            }`}
          >
            <IconShield className="h-3.5 w-3.5" />
            <span>Đội bay &amp; Bảo dưỡng</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'daily' && (
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
              <button
                type="button"
                aria-label="Ngày trước"
                onClick={() => shiftDate(-1)}
                className="cursor-pointer px-2 py-2 text-slate-600 hover:bg-slate-100"
              >
                <IconChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={date}
                max="2027-02-10"
                onChange={(e) => setDate(e.target.value)}
                className="border-x border-slate-200 px-2.5 py-1.5 font-mono text-xs focus:outline-none"
              />
              <button
                type="button"
                aria-label="Ngày sau"
                onClick={() => shiftDate(1)}
                className="cursor-pointer px-2 py-2 text-slate-600 hover:bg-slate-100"
              >
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          {viewMode === 'monthly' && (
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
              <button
                type="button"
                aria-label="Tháng trước"
                onClick={() => shiftMonth(-1)}
                className="cursor-pointer px-2 py-2 text-slate-600 hover:bg-slate-100"
              >
                <IconChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="month"
                value={month}
                max="2027-02"
                onChange={(e) => setMonth(e.target.value)}
                className="border-x border-slate-200 px-2.5 py-1.5 font-mono text-xs focus:outline-none"
              />
              <button
                type="button"
                aria-label="Tháng sau"
                onClick={() => shiftMonth(1)}
                className="cursor-pointer px-2 py-2 text-slate-600 hover:bg-slate-100"
              >
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          {viewMode === 'manage' && isAdmin && (
            <button type="button" onClick={() => setAircraftModal({ mode: 'create' })} className="occ-btn-primary">
              <IconPlus className="h-4 w-4" />
              <span>Thêm tàu bay</span>
            </button>
          )}
          <button type="button" onClick={loadSchedule} disabled={loading} className="occ-btn-ghost">
            <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1E3A8A]' : ''}`} />
            <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
          </button>
        </div>
      </div>

      {/* === CHẾ ĐỘ 1: LỊCH HẰNG NGÀY === */}
      {viewMode === 'daily' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <OccKpiCard
              accent="navy"
              icon={<IconPlane className="h-5 w-5" />}
              label="Tàu bay đang xem"
              value={dailyData?.aircraftCode || selectedCode}
              sub={dailyData?.aircraftType || '—'}
            />
            <OccKpiCard
              accent="sky"
              icon={<IconCalendar className="h-5 w-5" />}
              label={`Số chặng ngày ${date}`}
              value={`${dailyData?.totalLegs ?? 0} chặng`}
              sub="Chuỗi xoay vòng khép kín (quay đầu ≥ 35p)"
            />
            <OccKpiCard
              accent="amber"
              icon={<IconClock className="h-5 w-5" />}
              label="Trễ / Hủy"
              value={`${dailyData?.delayedLegs ?? 0} / ${dailyData?.cancelledLegs ?? 0}`}
              sub={dailyData?.delayedLegs ? 'Có chặng bị trễ giờ' : 'Tất cả chặng đúng giờ'}
            />
            <OccKpiCard
              accent="green"
              icon={<IconSliders className="h-5 w-5" />}
              label="Tiến trình hiện tại"
              value={dailyData?.activeOperationPhaseLabel || 'Đã lên lịch'}
              sub={dailyData?.activeFlightNumber ? `Chuyến ${dailyData.activeFlightNumber}` : 'Chưa vào khai thác'}
            />
          </div>

          <div className="occ-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="occ-table">
                <thead>
                  <tr>
                    <th>Chặng</th>
                    <th>Số hiệu</th>
                    <th>Hành trình</th>
                    <th>Lịch / Thực tế (ATD/ATA)</th>
                    <th>Quay đầu</th>
                    <th>Cổng</th>
                    <th>Trạng thái / Delay</th>
                    <th>Tiến trình OCC</th>
                    {canOperate && <th className="text-right">Điều hành</th>}
                  </tr>
                </thead>
                <tbody>
                  {loading && dailyLegs.length === 0 ? (
                    <TableSkeleton cols={canOperate ? 9 : 8} rows={5} />
                  ) : (
                    dailyLegs.map((leg, idx) => {
                      const gap = idx > 0 ? turnaroundMinutes(dailyLegs[idx - 1], leg) : null;
                      return (
                        <tr key={leg.flightId}>
                          <td className="whitespace-nowrap">
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-extrabold text-slate-800">
                              #{leg.legSequence || idx + 1}
                            </span>
                          </td>
                          <td className="whitespace-nowrap">
                            <span className="occ-code">{leg.flightNumber}</span>
                            {leg.publishStatus === 'DRAFT' && (
                              <div className="mt-1">
                                <StatusBadge status="DRAFT" />
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap font-mono font-bold text-slate-900">
                            {leg.from} → {leg.to}
                            <div className="font-sans text-[11px] font-normal text-slate-500">
                              {durationText(leg.departureTime, leg.arrivalTime)}
                            </div>
                          </td>
                          <td className="whitespace-nowrap font-mono text-xs text-slate-700 tabular-nums">
                            <div>Đi: {formatDateTime(leg.departureTime)}</div>
                            <div>Đến: {formatDateTime(leg.arrivalTime)}</div>
                            {(leg.actualDepartureTime || leg.actualArrivalTime) && (
                              <div className="mt-0.5 text-[10px] font-bold text-[#1E3A8A]">
                                {leg.actualDepartureTime ? `ATD ${leg.actualDepartureTime.slice(11, 16)}` : ''}
                                {leg.actualArrivalTime ? ` · ATA ${leg.actualArrivalTime.slice(11, 16)}` : ''}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap text-xs">
                            {gap === null ? (
                              <span className="text-slate-400">Khởi đầu</span>
                            ) : gap < 35 ? (
                              <Badge tone="red">Vi phạm {gap}p</Badge>
                            ) : gap < 50 ? (
                              <Badge tone="amber">Sát giờ {gap}p</Badge>
                            ) : (
                              <Badge tone="green">Đủ {gap}p</Badge>
                            )}
                          </td>
                          <td className="whitespace-nowrap">
                            <Badge tone="gray">{leg.gate || '—'}</Badge>
                          </td>
                          <td>
                            <StatusBadge status={leg.status} />
                            {leg.delayed && leg.delayMinutes > 0 && (
                              <div className="mt-0.5 font-mono text-[11px] font-bold text-amber-800">
                                +{leg.delayMinutes}p {leg.delayCode ? `[${leg.delayCode}]` : ''}
                              </div>
                            )}
                            {leg.statusReason && (
                              <div className="mt-0.5 max-w-[200px] text-[11px] text-slate-500">{leg.statusReason}</div>
                            )}
                          </td>
                          <td>
                            <StatusBadge status={leg.operationPhase} label={leg.operationPhaseLabel} />
                            {leg.operationNote && (
                              <div className="mt-0.5 max-w-[200px] text-[11px] text-slate-500">{leg.operationNote}</div>
                            )}
                          </td>
                          {canOperate && (
                            <td className="space-x-1.5 whitespace-nowrap text-right">
                              {leg.status !== 'CANCELLED' ? (
                                <>
                                  <button type="button" onClick={() => setOpModalFlight(leg)} className="occ-btn-info">
                                    <IconSliders className="h-3.5 w-3.5" />
                                    <span>Tiến trình</span>
                                  </button>
                                  {!['DEPARTING', 'IN_FLIGHT', 'LANDED'].includes(leg.operationPhase) && !leg.flightClosed && (
                                    <button type="button" onClick={() => setSwapModalFlight(leg)} className="occ-btn-ghost">
                                      <IconRefresh className="h-3.5 w-3.5" />
                                      <span>Đổi tàu</span>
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
                      colSpan={canOperate ? 9 : 8}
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
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <OccKpiCard
              accent="navy"
              icon={<IconCalendar className="h-5 w-5" />}
              label={`Tháng ${month} · ${selectedCode}`}
              value={`${monthlyData?.totalLegs ?? 0} chặng`}
              sub={`${monthlyData?.totalDaysWithFlights ?? 0} ngày khai thác`}
            />
            <OccKpiCard
              accent="sky"
              icon={<IconClock className="h-5 w-5" />}
              label="Tổng giờ bay"
              value={`${monthlyData?.totalFlightHours ?? 0} giờ`}
              sub={`${monthlyData?.totalFlightMinutes ?? 0} phút bay`}
            />
            <OccKpiCard
              accent="green"
              icon={<IconCheckCircle className="h-5 w-5" />}
              label="Tỉ lệ đúng giờ (OTP)"
              value={`${monthlyData?.onTimeRate ?? 100}%`}
              sub={`${monthlyData?.scheduledLegs ?? 0} chặng đúng giờ`}
            />
            <OccKpiCard
              accent="amber"
              icon={<IconAlert className="h-5 w-5" />}
              label="Chặng trễ / hủy"
              value={`${monthlyData?.delayedLegs ?? 0} / ${monthlyData?.cancelledLegs ?? 0}`}
              sub={monthlyData?.aircraftType || '—'}
            />
          </div>

          <div className="occ-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900">
                Lịch khai thác tháng {month} · tàu bay <span className="font-mono text-[#1E3A8A]">{selectedCode}</span>
              </h3>
              <span className="text-xs text-slate-500">Bấm vào một ngày để xem chi tiết chuỗi chặng bên dưới</span>
            </div>
            <div className="grid grid-cols-7 gap-2 text-center font-mono text-[11px] font-bold uppercase text-slate-500">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-2">
              {calendarCells.map((cell, idx) => {
                if (!cell) return <div key={`blank-${idx}`} className="h-20 rounded-lg bg-slate-50/50" />;
                const isSelected = selectedMonthDay?.date === cell.date;
                const hasFlights = cell.totalLegs > 0;
                const hrs = Math.round((cell.totalFlightMinutes / 60) * 10) / 10;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => setSelectedMonthDay(cell)}
                    className={`flex min-h-[84px] cursor-pointer flex-col justify-between rounded-lg border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                      isSelected
                        ? 'border-[#1E3A8A] bg-[#EFF6FF] ring-1 ring-[#1E3A8A]/20'
                        : hasFlights
                        ? 'border-[#D9E2EC] bg-white hover:border-slate-400'
                        : 'border-slate-100 bg-slate-50 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-xs font-extrabold ${isSelected ? 'text-[#1E3A8A]' : 'text-slate-800'}`}>
                        {cell.date.slice(8, 10)}
                      </span>
                      {hasFlights && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                          {cell.totalLegs} ch
                        </span>
                      )}
                    </div>
                    {hasFlights ? (
                      <div className="space-y-1 text-[10px]">
                        <div className="font-mono font-medium text-slate-500">{hrs}h bay</div>
                        <div className="flex flex-wrap gap-1">
                          {cell.delayedLegs > 0 && (
                            <span className="rounded bg-amber-100 px-1 font-bold text-amber-900">{cell.delayedLegs} trễ</span>
                          )}
                          {cell.cancelledLegs > 0 && (
                            <span className="rounded bg-rose-100 px-1 font-bold text-rose-800">{cell.cancelledLegs} hủy</span>
                          )}
                          {cell.delayedLegs === 0 && cell.cancelledLegs === 0 && (
                            <span className="rounded bg-emerald-100 px-1 font-bold text-emerald-800">Đúng giờ</span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-400">Nghỉ / Bảo dưỡng</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedMonthDay && (
            <div className="occ-card overflow-hidden">
              <div className="occ-panel-header">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Chi tiết <span className="font-mono text-[#1E3A8A]">{selectedCode}</span> ngày {selectedMonthDay.date} ({selectedMonthDay.totalLegs} chặng)
                  </h3>
                  <p className="text-xs text-slate-500">Tuyến: {selectedMonthDay.routesSummary || 'Không có lịch bay'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDate(selectedMonthDay.date);
                    setViewMode('daily');
                  }}
                  className="occ-btn-primary text-xs"
                >
                  Mở điều hành ngày {selectedMonthDay.date} →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="occ-table">
                  <thead>
                    <tr>
                      <th>Chặng</th>
                      <th>Số hiệu</th>
                      <th>Hành trình</th>
                      <th>Giờ đi / đến</th>
                      <th>Cổng</th>
                      <th>Trạng thái / Delay</th>
                      <th>Tiến trình</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedMonthDay.legs || []).map((leg) => (
                      <tr key={leg.flightId}>
                        <td className="font-mono font-bold text-slate-700">#{leg.legSequence || '—'}</td>
                        <td>
                          <span className="occ-code">{leg.flightNumber}</span>
                        </td>
                        <td className="font-mono font-bold text-slate-900">
                          {leg.from} → {leg.to}
                        </td>
                        <td className="font-mono text-xs text-slate-600 tabular-nums">
                          {formatDateTime(leg.departureTime)} → {formatDateTime(leg.arrivalTime)}
                        </td>
                        <td>
                          <Badge tone="gray">{leg.gate || '—'}</Badge>
                        </td>
                        <td>
                          <StatusBadge status={leg.status} />
                          {leg.delayed && leg.delayMinutes > 0 && (
                            <span className="ml-1.5 font-mono text-xs font-bold text-amber-800">+{leg.delayMinutes}p</span>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={leg.operationPhase} label={leg.operationPhaseLabel} />
                        </td>
                      </tr>
                    ))}
                    {(!selectedMonthDay.legs || selectedMonthDay.legs.length === 0) && (
                      <EmptyRow colSpan={7} icon={<IconCalendar className="h-5 w-5" />} text="Không có chặng bay nào trong ngày này." />
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* === CHẾ ĐỘ 3: QUẢN LÝ ĐỘI TÀU BAY & LỊCH BẢO DƯỠNG === */}
      {viewMode === 'manage' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="occ-card overflow-hidden xl:col-span-7">
            <div className="occ-panel-header">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Hồ sơ đội tàu bay (bảng aircraft)</h3>
                <p className="text-xs text-slate-500">
                  Tàu trạng thái MAINTENANCE hoặc AOG tự động bị chặn khi tạo lịch mới hoặc Aircraft Swap.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="occ-table">
                <thead>
                  <tr>
                    <th>Tàu bay</th>
                    <th>Loại &amp; Ghế</th>
                    <th>Kỹ thuật</th>
                    {canOperate && <th className="text-right">Sửa</th>}
                  </tr>
                </thead>
                <tbody>
                  {adminFleet.map((ac) => (
                    <tr key={ac.code} className={ac.code === selectedCode ? 'bg-[#EFF6FF]/70' : ''}>
                      <td className="whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedCode(ac.code)}
                          className="occ-code cursor-pointer hover:border-[#1E3A8A]"
                        >
                          {ac.code}
                        </button>
                        <div className="mt-1">
                          <Badge tone="gray">{ac.homeBase}</Badge>
                        </div>
                      </td>
                      <td className="text-xs">
                        <div className="font-bold text-slate-900">{ac.aircraftType}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {ac.businessSeats} BUS · {ac.economySeats} ECO
                        </div>
                        {ac.note && <div className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-500">{ac.note}</div>}
                      </td>
                      <td>
                        {canOperate ? (
                          <select
                            aria-label={`Trạng thái tàu ${ac.code}`}
                            value={ac.status}
                            disabled={saving}
                            onChange={(e) => handleAircraftStatusChange(ac.code, e.target.value)}
                            className="occ-input w-32 font-mono text-[11px] font-semibold"
                          >
                            {AIRCRAFT_STATUSES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.id}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <StatusBadge status={ac.status} />
                        )}
                      </td>
                      {canOperate && (
                        <td className="whitespace-nowrap text-right">
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setAircraftModal({ mode: 'edit', aircraft: ac })}
                              className="occ-btn-ghost px-2.5 py-1 text-[11px]"
                            >
                              <IconEdit className="h-3.5 w-3.5" />
                              <span>Sửa</span>
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {adminFleet.length === 0 && (
                    <EmptyRow colSpan={4} icon={<IconPlane className="h-5 w-5" />} text="Chưa có dữ liệu tàu bay." />
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4 xl:col-span-5">
            <div className="occ-card p-5">
              <div className="mb-3">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Lịch bảo dưỡng tàu bay <span className="font-mono text-[#1E3A8A]">{selectedCode}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Chặn phân bổ chuyến mới trùng khung bảo dưỡng &amp; phát hiện chuyến hiện hữu cần Đổi tàu.
                </p>
              </div>

              {canOperate && (
                <form onSubmit={handleAddMaintenance} className="mb-4 space-y-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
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
                      <label className="occ-label">Từ thời điểm</label>
                      <input
                        type="datetime-local"
                        required
                        value={maintForm.startTime}
                        onChange={(e) => setMaintForm({ ...maintForm, startTime: e.target.value })}
                        className="occ-input w-full font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="occ-label">Đến thời điểm</label>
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
                    placeholder="Ghi chú kỹ thuật (VD: Kiểm tra động cơ Hangar SGN)..."
                    className="occ-input w-full text-xs"
                  />
                  <button type="submit" disabled={saving} className="occ-btn-primary w-full text-xs">
                    <IconPlus className="h-3.5 w-3.5" />
                    <span>{saving ? 'Đang lưu...' : `Lập lịch bảo dưỡng cho ${selectedCode}`}</span>
                  </button>
                </form>
              )}

              {conflictAlert.length > 0 && (
                <div role="alert" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                  <div className="mb-1.5 flex items-center gap-1.5 font-bold text-amber-900">
                    <IconAlert className="h-4 w-4 text-amber-600" />
                    <span>{conflictAlert.length} chuyến trùng khung bảo dưỡng (cần Đổi tàu bay):</span>
                  </div>
                  <div className="space-y-1.5">
                    {conflictAlert.map((f) => (
                      <div key={f.flightId} className="flex items-center justify-between rounded border border-amber-200 bg-white px-2.5 py-1.5">
                        <span className="font-mono">
                          <strong className="text-[#1E3A8A]">{f.flightNumber}</strong> ({f.from}→{f.to}) ·{' '}
                          {formatDateTime(f.departureTime)}
                        </span>
                        {canOperate && (
                          <button
                            type="button"
                            onClick={() => setSwapModalFlight(f)}
                            className="cursor-pointer font-bold text-[#EA580C] hover:underline"
                          >
                            Đổi tàu →
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {maintList.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={m.maintenanceType} />
                        <span className="font-mono font-bold text-[#1E3A8A]">{m.aircraftCode}</span>
                      </div>
                      <div className="font-mono text-slate-600">
                        {formatDateTime(m.startTime)} → {formatDateTime(m.endTime)}
                      </div>
                      {m.note && <div className="text-slate-600">{m.note}</div>}
                    </div>
                    {canOperate && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMaintenance(m.id)}
                        aria-label="Xóa lịch bảo dưỡng"
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                {maintList.length === 0 && (
                  <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                    Tàu bay <strong className="font-mono">{selectedCode}</strong> chưa có lịch bảo dưỡng nào.
                  </div>
                )}
              </div>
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
