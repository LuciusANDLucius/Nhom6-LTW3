import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import { Badge, EmptyRow, Notice, StatCard, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';
import AirlineOperationModal from './AirlineOperationModal';

const todayIso = () => new Date().toLocaleDateString('sv-SE');
const flightDateOf = (flight) => (flight.flightId || '').slice(-10);

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

// Lịch trình hằng ngày & hằng tháng của từng máy bay (kèm trạng thái delay và tiến trình đang khai thác)
export default function AirlineFleetPage({
  initialAircraft = 'VN-A601',
  initialView = 'daily',
  initialDate,
  initialMonth,
  canOperate,
}) {
  const [fleet, setFleet] = useState([]);
  const [selectedCode, setSelectedCode] = useState(initialAircraft || 'VN-A601');
  const [viewMode, setViewMode] = useState(initialView || 'daily'); // 'daily' | 'monthly'
  const [date, setDate] = useState(() => initialDate || todayIso());
  const [month, setMonth] = useState(() => initialMonth || todayIso().slice(0, 7));

  const [dailyData, setDailyData] = useState(null);
  const [monthlyData, setMonthlyData] = useState(null);
  const [selectedMonthDay, setSelectedMonthDay] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [opModalFlight, setOpModalFlight] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialAircraft) setSelectedCode(initialAircraft);
    if (initialView) setViewMode(initialView);
    if (initialDate) setDate(initialDate);
    if (initialMonth) setMonth(initialMonth);
  }, [initialAircraft, initialView, initialDate, initialMonth]);

  useEffect(() => {
    airlineApi
      .aircraft(date)
      .then((list) => {
        setFleet(list || []);
        if (list?.length && !list.some((a) => a.aircraftCode === selectedCode)) {
          setSelectedCode(list[0].aircraftCode);
        }
      })
      .catch((err) => setNotice({ type: 'error', text: getAirlineError(err) }));
  }, [date, selectedCode]);

  const loadSchedule = useCallback(async () => {
    if (!selectedCode) return;
    setLoading(true);
    try {
      if (viewMode === 'daily') {
        const res = await airlineApi.aircraftSchedule(selectedCode, date);
        setDailyData(res);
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
  }, [selectedCode, viewMode, date, month]);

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

  // Đệm đầu tuần (T2 = 0 ... CN = 6) để dựng lưới lịch tháng chuẩn
  const calendarCells = useMemo(() => {
    const days = monthlyData?.days || [];
    if (!days.length) return [];
    const firstDow = new Date(`${days[0].date}T00:00:00`).getDay(); // 0 = CN, 1 = T2 ...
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
          return (
            <button
              key={a.aircraftCode}
              type="button"
              onClick={() => setSelectedCode(a.aircraftCode)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'border-vj-red bg-red-50/70 shadow-md shadow-red-900/10'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-sm font-extrabold ${active ? 'text-vj-red' : 'text-slate-900'}`}>
                  {a.aircraftCode}
                </span>
                <span className="text-[10px] font-bold text-slate-400">{a.homeBase}</span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-500">{a.aircraftType}</div>
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-700">{a.legsOnDate} chặng</span>
                {a.delayedLegs > 0 ? (
                  <span className="font-bold text-amber-600">{a.delayedLegs} trễ</span>
                ) : (
                  <span className="font-semibold text-emerald-600">Đúng giờ</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Thanh chuyển chế độ Ngày / Tháng */}
      <div className="adm-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              viewMode === 'daily' ? 'bg-vj-red text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📅 Lịch hằng ngày
          </button>
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              viewMode === 'monthly' ? 'bg-vj-red text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🗓️ Lịch hằng tháng (tới 10/02/2027)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {viewMode === 'daily' ? (
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
              <button type="button" onClick={() => shiftDate(-1)} className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-100">
                ‹
              </button>
              <input
                type="date"
                value={date}
                max="2027-02-10"
                onChange={(e) => setDate(e.target.value)}
                className="border-x border-slate-200 px-2 py-1.5 text-sm focus:outline-none"
              />
              <button type="button" onClick={() => shiftDate(1)} className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-100">
                ›
              </button>
            </div>
          ) : (
            <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
              <button type="button" onClick={() => shiftMonth(-1)} className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-100">
                ‹
              </button>
              <input
                type="month"
                value={month}
                max="2027-02"
                onChange={(e) => setMonth(e.target.value)}
                className="border-x border-slate-200 px-2 py-1.5 text-sm focus:outline-none"
              />
              <button type="button" onClick={() => shiftMonth(1)} className="px-2.5 py-1.5 text-slate-500 hover:bg-slate-100">
                ›
              </button>
            </div>
          )}

          <button type="button" onClick={loadSchedule} disabled={loading} className="adm-btn-ghost">
            {loading ? 'Đang tải...' : '↻ Làm mới'}
          </button>
        </div>
      </div>

      {/* === CHẾ ĐỘ LỊCH HẰNG NGÀY === */}
      {viewMode === 'daily' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard
              icon="🛫"
              label="Tàu bay đang xem"
              value={dailyData?.aircraftCode || selectedCode}
              sub={dailyData?.aircraftType || '—'}
            />
            <StatCard
              icon="🔁"
              tone="indigo"
              label={`Số chặng ngày ${date}`}
              value={dailyData?.totalLegs ?? 0}
              sub="Chặng liên tiếp khép kín"
            />
            <StatCard
              icon="⏱️"
              tone="amber"
              label="Delay / Hủy"
              value={`${dailyData?.delayedLegs ?? 0} / ${dailyData?.cancelledLegs ?? 0}`}
              sub={dailyData?.delayedLegs ? 'Có chặng bị trễ' : 'Không có chặng trễ'}
            />
            <StatCard
              icon="⚙️"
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
                    <th>Cất cánh / Hạ cánh</th>
                    <th>Thời lượng</th>
                    <th>Cổng</th>
                    <th>Trạng thái / Delay</th>
                    <th>Tiến trình khai thác</th>
                    {canOperate && <th className="text-right">Điều hành</th>}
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
                      </td>
                      <td className="whitespace-nowrap font-semibold text-slate-900">
                        {leg.from} → {leg.to}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-600">
                        <div>Đi: {formatDateTime(leg.departureTime)}</div>
                        <div>Đến: {formatDateTime(leg.arrivalTime)}</div>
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
                            Trễ {leg.delayMinutes} phút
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
                        <td className="whitespace-nowrap text-right">
                          {leg.status !== 'CANCELLED' ? (
                            <button
                              type="button"
                              onClick={() => setOpModalFlight(leg)}
                              className="adm-btn-info"
                            >
                              ⚙ Tiến trình
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Đã hủy</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                  {(!dailyData?.legs || dailyData.legs.length === 0) && !loading && (
                    <EmptyRow colSpan={canOperate ? 9 : 8} icon="✈️" text={`Không có lịch khai thác cho ${selectedCode} ngày ${date}.`} />
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* === CHẾ ĐỘ LỊCH HẰNG THÁNG === */}
      {viewMode === 'monthly' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard
              icon="🗓️"
              label={`Tháng ${month} · ${selectedCode}`}
              value={`${monthlyData?.totalLegs ?? 0} chặng`}
              sub={`${monthlyData?.totalDaysWithFlights ?? 0} ngày có lịch bay`}
            />
            <StatCard
              icon="🕒"
              tone="indigo"
              label="Tổng giờ khai thác"
              value={`${monthlyData?.totalFlightHours ?? 0} giờ`}
              sub={`${monthlyData?.totalFlightMinutes ?? 0} phút bay`}
            />
            <StatCard
              icon="✅"
              tone="green"
              label="Tỉ lệ đúng giờ (OTP)"
              value={`${monthlyData?.onTimeRate ?? 100}%`}
              sub={`${monthlyData?.scheduledLegs ?? 0} chặng đúng giờ`}
            />
            <StatCard
              icon="⏱️"
              tone="amber"
              label="Chặng trễ / hủy"
              value={`${monthlyData?.delayedLegs ?? 0} / ${monthlyData?.cancelledLegs ?? 0}`}
              sub={monthlyData?.aircraftType || '—'}
            />
          </div>

          {/* Lưới lịch tháng 7 cột */}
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
                            <span className="rounded bg-amber-100 px-1 text-amber-800 font-semibold">
                              {cell.delayedLegs} trễ
                            </span>
                          )}
                          {cell.cancelledLegs > 0 && (
                            <span className="rounded bg-red-100 px-1 text-red-700 font-semibold">
                              {cell.cancelledLegs} hủy
                            </span>
                          )}
                          {cell.delayedLegs === 0 && cell.cancelledLegs === 0 && (
                            <span className="rounded bg-emerald-100 px-1 text-emerald-700 font-semibold">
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

          {/* Chi tiết ngày đang chọn trong lịch tháng */}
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
                            <span className="ml-1.5 text-xs font-semibold text-amber-700">
                              +{leg.delayMinutes}p
                            </span>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={leg.operationPhase} label={leg.operationPhaseLabel} />
                        </td>
                      </tr>
                    ))}
                    {(!selectedMonthDay.legs || selectedMonthDay.legs.length === 0) && (
                      <EmptyRow colSpan={7} icon="🗓️" text="Không có chặng bay nào trong ngày này." />
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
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
    </div>
  );
}
