import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import {
  IconAlert,
  IconCalendar,
  IconCheckCircle,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconClose,
  IconEdit,
  IconPlane,
  IconPlus,
  IconRefresh,
  IconShield,
  IconSliders,
  IconTrash,
} from '../../components/adminIcons';
import { Badge, EmptyRow, Notice, StatCard, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';
import AirlineOperationModal from './AirlineOperationModal';
import AirlineSwapAircraftModal from './AirlineSwapAircraftModal';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900">
            {editing ? `Cập nhật tàu bay ${initial.code}` : 'Thêm tàu bay mới vào đội bay'}
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="adm-label">Số đăng bạ tàu bay</label>
              <input
                type="text"
                required
                disabled={editing}
                value={form.code}
                onChange={set('code')}
                placeholder="VN-A607"
                className="adm-input w-full uppercase disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="adm-label">Căn cứ (Home Base)</label>
              <select value={form.homeBase} onChange={set('homeBase')} className="adm-input w-full">
                <option value="SGN">SGN · Tân Sơn Nhất</option>
                <option value="HAN">HAN · Nội Bài</option>
                <option value="DAD">DAD · Đà Nẵng</option>
                <option value="PQC">PQC · Phú Quốc</option>
              </select>
            </div>
          </div>
          <div>
            <label className="adm-label">Dòng máy bay</label>
            <input
              type="text"
              required
              value={form.aircraftType}
              onChange={set('aircraftType')}
              placeholder="Airbus A321neo / Boeing 787-9"
              className="adm-input w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="adm-label">Ghế Thương gia</label>
              <input type="number" min="0" required value={form.businessSeats} onChange={set('businessSeats')} className="adm-input w-full" />
            </div>
            <div>
              <label className="adm-label">Ghế Phổ thông</label>
              <input type="number" min="1" required value={form.economySeats} onChange={set('economySeats')} className="adm-input w-full" />
            </div>
          </div>
          <div>
            <label className="adm-label">Trạng thái kỹ thuật</label>
            <select value={form.status} onChange={set('status')} className="adm-input w-full">
              {AIRCRAFT_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="adm-label">Ghi chú kỹ thuật</label>
            <input type="text" value={form.note} onChange={set('note')} placeholder="VD: Bổ sung đội bay cao điểm Tết" className="adm-input w-full" />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} className="adm-btn-ghost px-4 py-2 text-sm">
              Hủy
            </button>
            <button type="submit" disabled={saving} className="adm-btn-primary px-4 py-2 text-sm">
              {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm tàu bay'}
            </button>
          </div>
        </form>
      </div>
    </div>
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
  const [viewMode, setViewMode] = useState(initialView || 'daily'); // 'daily' | 'monthly' | 'manage'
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
  const [aircraftModal, setAircraftModal] = useState(null); // null | { mode: 'create' } | { mode: 'edit', aircraft }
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
            ? `Đã lưu lịch bảo dưỡng cho ${selectedCode}. Cảnh báo: có ${conflicts.length} chuyến bay trùng khung giờ cần thực hiện Đổi tàu bay (Aircraft Swap)!`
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

  return (
    <div className="space-y-5">
      {notice && (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      {/* Chọn tàu bay */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {fleet.map((a) => {
          const active = a.aircraftCode === selectedCode;
          const acStatus = a.status || 'ACTIVE';
          return (
            <button
              key={a.aircraftCode}
              type="button"
              onClick={() => setSelectedCode(a.aircraftCode)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'border-vj-red bg-red-50/70 shadow-md shadow-red-900/10'
                  : acStatus === 'AOG'
                  ? 'border-rose-300 bg-rose-50/40 hover:border-rose-400'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-sm font-extrabold ${active ? 'text-vj-red' : 'text-slate-900'}`}>
                  {a.aircraftCode}
                </span>
                <span className="text-[10px] font-bold text-slate-400">{a.homeBase}</span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-500">{a.aircraftType}</div>
              <div className="mt-2 flex items-center justify-between gap-1 text-[11px]">
                {acStatus !== 'ACTIVE' ? (
                  <StatusBadge status={acStatus} />
                ) : (
                  <>
                    <span className="font-semibold text-slate-700">{a.legsOnDate} chặng</span>
                    {a.delayedLegs > 0 ? (
                      <span className="font-bold text-amber-600">{a.delayedLegs} trễ</span>
                    ) : (
                      <span className="font-semibold text-emerald-600">Đúng giờ</span>
                    )}
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Thanh chuyển chế độ Ngày / Tháng / Quản lý Đội bay & Bảo dưỡng */}
      <div className="adm-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              viewMode === 'daily' ? 'bg-vj-red text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <IconCalendar className="h-3.5 w-3.5" />
            <span>Lịch hằng ngày</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              viewMode === 'monthly' ? 'bg-vj-red text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <IconCalendar className="h-3.5 w-3.5" />
            <span>Lịch hằng tháng</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('manage')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              viewMode === 'manage' ? 'bg-vj-red text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <IconShield className="h-3.5 w-3.5" />
            <span>Đội bay & Bảo dưỡng</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {viewMode === 'daily' && (
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
              <button type="button" onClick={() => shiftDate(-1)} className="px-2 py-1.5 text-slate-500 hover:bg-slate-100">
                <IconChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={date}
                max="2027-02-10"
                onChange={(e) => setDate(e.target.value)}
                className="border-x border-slate-200 px-2 py-1.5 text-sm focus:outline-none"
              />
              <button type="button" onClick={() => shiftDate(1)} className="px-2 py-1.5 text-slate-500 hover:bg-slate-100">
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          {viewMode === 'monthly' && (
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
              <button type="button" onClick={() => shiftMonth(-1)} className="px-2 py-1.5 text-slate-500 hover:bg-slate-100">
                <IconChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="month"
                value={month}
                max="2027-02"
                onChange={(e) => setMonth(e.target.value)}
                className="border-x border-slate-200 px-2 py-1.5 text-sm focus:outline-none"
              />
              <button type="button" onClick={() => shiftMonth(1)} className="px-2 py-1.5 text-slate-500 hover:bg-slate-100">
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          {viewMode === 'manage' && isAdmin && (
            <button
              type="button"
              onClick={() => setAircraftModal({ mode: 'create' })}
              className="adm-btn-primary"
            >
              <IconPlus className="h-4 w-4" />
              <span>Thêm tàu bay</span>
            </button>
          )}
          <button type="button" onClick={loadSchedule} disabled={loading} className="adm-btn-ghost">
            <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-vj-red' : ''}`} />
            <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
          </button>
        </div>
      </div>

      {/* === CHẾ ĐỘ 1: LỊCH HẰNG NGÀY === */}
      {viewMode === 'daily' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard
              icon={<IconPlane className="h-5 w-5" />}
              label="Tàu bay đang xem"
              value={dailyData?.aircraftCode || selectedCode}
              sub={dailyData?.aircraftType || '—'}
            />
            <StatCard
              icon={<IconCalendar className="h-5 w-5" />}
              tone="indigo"
              label={`Số chặng ngày ${date}`}
              value={dailyData?.totalLegs ?? 0}
              sub="Chuỗi chặng liên tiếp (quay đầu ≥ 35p)"
            />
            <StatCard
              icon={<IconClock className="h-5 w-5" />}
              tone="amber"
              label="Delay / Hủy"
              value={`${dailyData?.delayedLegs ?? 0} / ${dailyData?.cancelledLegs ?? 0}`}
              sub={dailyData?.delayedLegs ? 'Có chặng bị trễ' : 'Không có chặng trễ'}
            />
            <StatCard
              icon={<IconSliders className="h-5 w-5" />}
              tone="green"
              label="Tiến trình hiện tại"
              value={dailyData?.activeOperationPhaseLabel || 'Đã lên lịch'}
              sub={dailyData?.activeFlightNumber ? `Chuyến ${dailyData.activeFlightNumber}` : '—'}
            />
          </div>

          <div className="adm-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Chặng</th>
                    <th>Số hiệu</th>
                    <th>Hành trình</th>
                    <th>Lịch / Thực tế (ATD/ATA)</th>
                    <th>Thời lượng</th>
                    <th>Cổng</th>
                    <th>Trạng thái / Delay</th>
                    <th>Tiến trình khai thác</th>
                    {canOperate && <th className="text-right">Điều hành OCC</th>}
                  </tr>
                </thead>
                <tbody>
                  {(dailyData?.legs || []).map((leg) => (
                    <tr key={leg.flightId}>
                      <td className="whitespace-nowrap">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-extrabold text-slate-700">
                          {leg.legSequence || '—'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        <span className="rounded-md bg-red-50 px-2.5 py-1 font-bold text-vj-red">
                          {leg.flightNumber}
                        </span>
                        {leg.publishStatus === 'DRAFT' && (
                          <div className="mt-1">
                            <StatusBadge status="DRAFT" />
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap font-semibold text-slate-900">
                        {leg.from} → {leg.to}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-600">
                        <div>Đi: {formatDateTime(leg.departureTime)}</div>
                        <div>Đến: {formatDateTime(leg.arrivalTime)}</div>
                        {(leg.actualDepartureTime || leg.actualArrivalTime) && (
                          <div className="mt-0.5 text-[10px] font-semibold text-sky-700">
                            {leg.actualDepartureTime ? `ATD ${leg.actualDepartureTime.slice(11, 16)}` : ''}
                            {leg.actualArrivalTime ? ` · ATA ${leg.actualArrivalTime.slice(11, 16)}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-600">
                        {durationText(leg.departureTime, leg.arrivalTime)}
                      </td>
                      <td className="whitespace-nowrap">
                        <Badge tone="gray">{leg.gate || '—'}</Badge>
                      </td>
                      <td>
                        <StatusBadge status={leg.status} />
                        {leg.delayed && leg.delayMinutes > 0 && (
                          <div className="mt-0.5 text-[11px] font-semibold text-amber-700">
                            Trễ {leg.delayMinutes}p {leg.delayCode ? `· ${leg.delayCode}` : ''}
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
                              <button
                                type="button"
                                onClick={() => setOpModalFlight(leg)}
                                className="adm-btn-info"
                              >
                                <IconSliders className="h-3.5 w-3.5" />
                                <span>Tiến trình</span>
                              </button>
                              {!['DEPARTING', 'IN_FLIGHT', 'LANDED'].includes(leg.operationPhase) && !leg.flightClosed && (
                                <button
                                  type="button"
                                  onClick={() => setSwapModalFlight(leg)}
                                  className="adm-btn-ghost"
                                >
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
                  ))}
                  {(!dailyData?.legs || dailyData.legs.length === 0) && !loading && (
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
            <StatCard
              icon={<IconCalendar className="h-5 w-5" />}
              label={`Tháng ${month} · ${selectedCode}`}
              value={`${monthlyData?.totalLegs ?? 0} chặng`}
              sub={`${monthlyData?.totalDaysWithFlights ?? 0} ngày có lịch bay`}
            />
            <StatCard
              icon={<IconClock className="h-5 w-5" />}
              tone="indigo"
              label="Tổng giờ khai thác"
              value={`${monthlyData?.totalFlightHours ?? 0} giờ`}
              sub={`${monthlyData?.totalFlightMinutes ?? 0} phút bay`}
            />
            <StatCard
              icon={<IconCheckCircle className="h-5 w-5" />}
              tone="green"
              label="Tỉ lệ đúng giờ (OTP)"
              value={`${monthlyData?.onTimeRate ?? 100}%`}
              sub={`${monthlyData?.scheduledLegs ?? 0} chặng đúng giờ`}
            />
            <StatCard
              icon={<IconAlert className="h-5 w-5" />}
              tone="amber"
              label="Chặng trễ / hủy"
              value={`${monthlyData?.delayedLegs ?? 0} / ${monthlyData?.cancelledLegs ?? 0}`}
              sub={monthlyData?.aircraftType || '—'}
            />
          </div>

          <div className="adm-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Lịch khai thác tháng {month} của máy bay {selectedCode}
              </h3>
              <span className="text-xs text-slate-500">Bấm vào từng ngày để xem chi tiết các chặng</span>
            </div>
            <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase text-slate-400">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-2">
              {calendarCells.map((cell, idx) => {
                if (!cell) return <div key={`blank-${idx}`} className="h-20 rounded-xl bg-slate-50/40" />;
                const isSelected = selectedMonthDay?.date === cell.date;
                const hasFlights = cell.totalLegs > 0;
                const hrs = Math.round((cell.totalFlightMinutes / 60) * 10) / 10;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => setSelectedMonthDay(cell)}
                    className={`flex min-h-[86px] flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                      isSelected
                        ? 'border-vj-red bg-red-50/70 ring-2 ring-vj-red/20'
                        : hasFlights
                        ? 'border-slate-200 bg-white hover:border-slate-300'
                        : 'border-slate-100 bg-slate-50/70 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-extrabold ${isSelected ? 'text-vj-red' : 'text-slate-800'}`}>
                        {cell.date.slice(8, 10)}
                      </span>
                      {hasFlights && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {cell.totalLegs} chặng
                        </span>
                      )}
                    </div>
                    {hasFlights ? (
                      <div className="space-y-0.5 text-[10px]">
                        <div className="font-medium text-slate-500">{hrs} giờ bay</div>
                        <div className="flex flex-wrap gap-1">
                          {cell.delayedLegs > 0 && (
                            <span className="rounded bg-amber-100 px-1 font-semibold text-amber-800">
                              {cell.delayedLegs} trễ
                            </span>
                          )}
                          {cell.cancelledLegs > 0 && (
                            <span className="rounded bg-red-100 px-1 font-semibold text-red-700">
                              {cell.cancelledLegs} hủy
                            </span>
                          )}
                          {cell.delayedLegs === 0 && cell.cancelledLegs === 0 && (
                            <span className="rounded bg-emerald-100 px-1 font-semibold text-emerald-700">
                              Đúng giờ
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-400">Nghỉ / bảo dưỡng</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedMonthDay && (
            <div className="adm-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Chi tiết {selectedCode} ngày {selectedMonthDay.date} ({selectedMonthDay.totalLegs} chặng)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tuyến: {selectedMonthDay.routesSummary || 'Không có lịch bay'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDate(selectedMonthDay.date);
                    setViewMode('daily');
                  }}
                  className="adm-btn-primary text-xs"
                >
                  Mở điều hành ngày {selectedMonthDay.date} →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="adm-table">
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
                        <td className="font-bold text-slate-700">#{leg.legSequence || '—'}</td>
                        <td className="font-bold text-vj-red">{leg.flightNumber}</td>
                        <td className="font-semibold text-slate-800">
                          {leg.from} → {leg.to}
                        </td>
                        <td className="text-xs text-slate-600">
                          {formatDateTime(leg.departureTime)} → {formatDateTime(leg.arrivalTime)}
                        </td>
                        <td>
                          <Badge tone="gray">{leg.gate || '—'}</Badge>
                        </td>
                        <td>
                          <StatusBadge status={leg.status} />
                          {leg.delayed && leg.delayMinutes > 0 && (
                            <span className="ml-1.5 text-xs font-semibold text-amber-700">+{leg.delayMinutes}p</span>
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
          {/* Danh sách tàu bay */}
          <div className="adm-card overflow-hidden xl:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Hồ sơ đội tàu bay (bảng aircraft)</h3>
                <p className="text-xs text-slate-500">
                  Tàu ở trạng thái MAINTENANCE hoặc AOG sẽ tự động bị chặn khi lập lịch hoặc đổi tàu bay.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Mã tàu</th>
                    <th>Loại & Ghế</th>
                    <th>Căn cứ</th>
                    <th>Trạng thái kỹ thuật</th>
                    {canOperate && <th className="text-right">Thao tác</th>}
                  </tr>
                </thead>
                <tbody>
                  {adminFleet.map((ac) => (
                    <tr
                      key={ac.code}
                      className={ac.code === selectedCode ? 'bg-rose-50/40' : ''}
                    >
                      <td className="whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedCode(ac.code)}
                          className="font-extrabold text-vj-red hover:underline"
                        >
                          {ac.code}
                        </button>
                      </td>
                      <td className="text-xs">
                        <div className="font-semibold text-slate-800">{ac.aircraftType}</div>
                        <div className="text-slate-500">
                          {ac.businessSeats} Thương gia · {ac.economySeats} Phổ thông ({ac.totalSeats} ghế)
                        </div>
                        {ac.note && <div className="mt-0.5 text-[11px] text-slate-400">{ac.note}</div>}
                      </td>
                      <td>
                        <Badge tone="gray">{ac.homeBase}</Badge>
                      </td>
                      <td>
                        {canOperate ? (
                          <select
                            value={ac.status}
                            disabled={saving}
                            onChange={(e) => handleAircraftStatusChange(ac.code, e.target.value)}
                            className="adm-input text-xs font-semibold"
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
                              className="adm-btn-ghost"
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
                    <EmptyRow colSpan={5} icon={<IconPlane className="h-5 w-5" />} text="Chưa có dữ liệu tàu bay." />
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Lịch bảo dưỡng của tàu đang chọn */}
          <div className="space-y-4 xl:col-span-5">
            <div className="adm-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Lịch bảo dưỡng tàu bay <span className="text-vj-red">{selectedCode}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chặn phân bổ chuyến mới trùng khung bảo dưỡng & cảnh báo chuyến hiện hữu cần Aircraft Swap.
                  </p>
                </div>
              </div>

              {canOperate && (
                <form onSubmit={handleAddMaintenance} className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div>
                    <label className="adm-label">Loại bảo dưỡng</label>
                    <select
                      value={maintForm.maintenanceType}
                      onChange={(e) => setMaintForm({ ...maintForm, maintenanceType: e.target.value })}
                      className="adm-input w-full text-xs"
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
                      <label className="adm-label">Từ thời điểm</label>
                      <input
                        type="datetime-local"
                        required
                        value={maintForm.startTime}
                        onChange={(e) => setMaintForm({ ...maintForm, startTime: e.target.value })}
                        className="adm-input w-full text-xs"
                      />
                    </div>
                    <div>
                      <label className="adm-label">Đến thời điểm</label>
                      <input
                        type="datetime-local"
                        required
                        value={maintForm.endTime}
                        onChange={(e) => setMaintForm({ ...maintForm, endTime: e.target.value })}
                        className="adm-input w-full text-xs"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={maintForm.note}
                    onChange={(e) => setMaintForm({ ...maintForm, note: e.target.value })}
                    placeholder="Ghi chú kỹ thuật (VD: Kiểm tra động cơ tại Hangar SGN)..."
                    className="adm-input w-full text-xs"
                  />
                  <button type="submit" disabled={saving} className="adm-btn-primary w-full text-xs">
                    <IconPlus className="h-3.5 w-3.5" />
                    <span>{saving ? 'Đang lưu...' : `Lập lịch bảo dưỡng cho ${selectedCode}`}</span>
                  </button>
                </form>
              )}

              {conflictAlert.length > 0 && (
                <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                  <div className="mb-1.5 flex items-center gap-1.5 font-bold text-amber-900">
                    <IconAlert className="h-4 w-4 text-amber-600" />
                    <span>{conflictAlert.length} chuyến đang trùng khung bảo dưỡng (cần Đổi tàu bay):</span>
                  </div>
                  <div className="space-y-1.5">
                    {conflictAlert.map((f) => (
                      <div key={f.flightId} className="flex items-center justify-between rounded-lg bg-white/80 px-2.5 py-1.5">
                        <span>
                          <strong className="text-vj-red">{f.flightNumber}</strong> ({f.from}→{f.to}) ·{' '}
                          {formatDateTime(f.departureTime)}
                        </span>
                        {canOperate && (
                          <button
                            type="button"
                            onClick={() => setSwapModalFlight(f)}
                            className="font-bold text-sky-700 hover:underline"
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
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={m.maintenanceType} />
                        <span className="font-bold text-slate-800">{m.aircraftCode}</span>
                      </div>
                      <div className="text-slate-600">
                        {formatDateTime(m.startTime)} → {formatDateTime(m.endTime)}
                      </div>
                      {m.note && <div className="text-slate-500">{m.note}</div>}
                    </div>
                    {canOperate && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMaintenance(m.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Xóa lịch bảo dưỡng"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                {maintList.length === 0 && (
                  <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                    Tàu bay {selectedCode} chưa có lịch bảo dưỡng nào.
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
