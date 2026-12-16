import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import { IconPlane, IconRefresh } from '../../components/adminIcons';
import { EmptyRow, Notice } from '../../components/adminUi';
import { OccStatStrip, OccStatusDot, OtpGauge, TableSkeleton } from './AirlineUi';

const todayIso = () => new Date().toLocaleDateString('sv-SE');

const PHASE_DOT = {
  SCHEDULED: 'bg-slate-400',
  REFUELING: 'bg-amber-500',
  BOARDING: 'bg-blue-500',
  PREPARING_TAKEOFF: 'bg-indigo-500',
  DEPARTING: 'bg-orange-500',
  IN_FLIGHT: 'bg-[#1E3A8A]',
  LANDED: 'bg-emerald-500',
  CANCELLED: 'bg-rose-500',
};

// Tổng quan vận hành OCC — bố cục tối giản, dễ quét trong 2 giây
export default function AirlineDashboardPage({ onOpenAircraft, onNavigate }) {
  const [date, setDate] = useState(todayIso);
  const [month, setMonth] = useState(() => todayIso().slice(0, 7));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await airlineApi.dashboard({ date, month }));
    } catch (err) {
      setError(getAirlineError(err));
    } finally {
      setLoading(false);
    }
  }, [date, month]);

  useEffect(() => {
    load();
  }, [load]);

  const daily = data?.daily;
  const monthly = data?.monthly;
  const ci = data?.checkInStats;
  const phases = data?.operationPhases || [];
  const activePhases = phases.filter((p) => p.count > 0);
  const fleet = data?.fleet || [];
  const topRoutes = data?.topRoutes || [];
  const maxRoute = topRoutes[0]?.totalFlights || 1;
  const groundedCount = fleet.filter((a) => a.status && a.status !== 'ACTIVE').length;
  const activeCount = Math.max(0, fleet.length - groundedCount);
  const totalDayFlights = daily?.totalFlights || 0;

  return (
    <div className="space-y-6">
      {/* Thanh chọn ngày / tháng đặt trực tiếp trên nền, không đóng khung thừa */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <label htmlFor="occ-dash-date" className="font-medium">
              Ngày
            </label>
            <input
              id="occ-dash-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (e.target.value) setMonth(e.target.value.slice(0, 7));
              }}
              className="occ-input font-mono text-xs"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <label htmlFor="occ-dash-month" className="font-medium">
              Tháng
            </label>
            <input
              id="occ-dash-month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="occ-input font-mono text-xs"
            />
          </div>
        </div>

        <button type="button" onClick={load} disabled={loading} className="occ-btn-ghost">
          <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1E3A8A]' : ''}`} />
          <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
        </button>
      </div>

      {error && (
        <div role="alert">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      {/* Dải 4 chỉ số chính thống nhất */}
      <OccStatStrip
        items={[
          {
            label: 'Chuyến bay trong ngày',
            value: daily ? `${daily.totalFlights}` : '—',
            sub: daily ? `${daily.scheduled} đúng giờ · ${daily.delayed} hoãn · ${daily.cancelled} hủy` : 'Đang tải...',
            onClick: () => onNavigate('flights'),
          },
          {
            label: `Sản lượng tháng ${month}`,
            value: monthly ? `${monthly.totalFlights}` : '—',
            sub: monthly ? `${monthly.totalFlightHours} giờ bay · OTP ${monthly.onTimeRate}%` : 'Đang tải...',
            onClick: () => onNavigate('fleet'),
          },
          {
            label: 'Đội tàu bay sẵn sàng',
            value: data ? `${activeCount} / ${data.fleetSize}` : '—',
            sub: groundedCount > 0 ? `${groundedCount} tàu bảo dưỡng / AOG` : 'Toàn bộ đang hoạt động',
            tone: groundedCount > 0 ? 'amber' : undefined,
            onClick: () => onNavigate('fleet'),
          },
          {
            label: 'Thủ tục Check-in hôm nay',
            value: ci ? `${ci.checkedIn + ci.boarded} / ${ci.totalActiveTickets}` : '—',
            sub: ci ? `${ci.boarded} đã lên tàu · ${ci.totalCheckedBaggage} kiện hành lý` : 'Mở quầy DCS',
            onClick: () => onNavigate('checkin'),
          },
        ]}
      />

      {/* Hàng 2 cột cân đối: OTP & Tiến trình (5) + Top đường bay (7) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="occ-card flex flex-col justify-between p-5 lg:col-span-5" aria-label="Hiệu suất đúng giờ và tiến trình">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Hiệu suất đúng giờ (OTP)</h2>
              <span className="font-mono text-xs text-slate-400">{date}</span>
            </div>

            <div className="mt-4">
              <OtpGauge rate={daily?.onTimeRate ?? 100} target={85} />
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
              <span>
                OTP tháng:{' '}
                <strong className="font-mono font-semibold text-slate-900">
                  {monthly ? `${monthly.onTimeRate}%` : '—'}
                </strong>
              </span>
              <span>
                Trễ TB:{' '}
                <strong className="font-mono font-semibold text-slate-900">
                  {daily?.avgDelayMinutes ? `${daily.avgDelayMinutes}p` : '0p'}
                </strong>
              </span>
              <span>
                Hủy: <strong className="font-mono font-semibold text-slate-900">{daily?.cancelled ?? 0}</strong>
              </span>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">Tiến trình khai thác trong ngày</span>
              <span className="font-mono text-slate-500">{totalDayFlights} chặng</span>
            </div>

            <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
              {activePhases.map((p) => (
                <div
                  key={p.phase}
                  style={{ width: `${totalDayFlights ? (p.count / totalDayFlights) * 100 : 0}%` }}
                  className={PHASE_DOT[p.phase] || 'bg-slate-400'}
                  title={`${p.label}: ${p.count}`}
                />
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {activePhases.map((p) => (
                <div key={p.phase} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-slate-600">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${PHASE_DOT[p.phase] || 'bg-slate-400'}`} />
                    <span className="truncate">{p.label}</span>
                  </span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">{p.count}</span>
                </div>
              ))}
              {activePhases.length === 0 && (
                <span className="col-span-2 text-slate-400">Chưa có chuyến bay nào trong ngày này.</span>
              )}
            </div>
          </div>
        </section>

        <section className="occ-card p-5 lg:col-span-7" aria-label="Top đường bay tháng">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Top đường bay tháng {month}</h2>
            <button
              type="button"
              onClick={() => onNavigate('flights')}
              className="cursor-pointer text-xs font-medium text-[#1E3A8A] hover:underline"
            >
              Xem lịch bay →
            </button>
          </div>

          {topRoutes.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-400">Chưa có dữ liệu lịch bay trong tháng {month}.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {topRoutes.map((r) => (
                <div key={r.route}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-slate-900">{r.route}</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      <strong className="font-semibold text-slate-800">{r.totalFlights}</strong> chuyến · OTP{' '}
                      <strong className="font-semibold text-slate-800">{r.onTimeRate}%</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#1E3A8A]/85"
                      style={{ width: `${(r.totalFlights / maxRoute) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bảng đội tàu bay tinh gọn */}
      <section className="occ-card overflow-hidden">
        <div className="occ-panel-header">
          <h2 className="text-sm font-semibold text-slate-900">Đội tàu bay ngày {date}</h2>
          <button
            type="button"
            onClick={() => onNavigate('fleet')}
            className="cursor-pointer text-xs font-medium text-[#1E3A8A] hover:underline"
          >
            Quản lý đội tàu →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="occ-table">
            <thead>
              <tr>
                <th>Tàu bay</th>
                <th>Trạng thái</th>
                <th>Căn cứ</th>
                <th>Chặng trong ngày</th>
                <th>Chặng hiện tại</th>
                <th className="text-right">Lịch trình</th>
              </tr>
            </thead>
            <tbody>
              {loading && fleet.length === 0 ? (
                <TableSkeleton cols={6} rows={4} />
              ) : (
                fleet.map((a) => (
                  <tr key={a.aircraftCode}>
                    <td className="whitespace-nowrap">
                      <div className="occ-code">{a.aircraftCode}</div>
                      <div className="text-[11px] text-slate-400">{a.aircraftType}</div>
                    </td>
                    <td className="whitespace-nowrap">
                      <OccStatusDot status={a.status || 'ACTIVE'} />
                    </td>
                    <td className="whitespace-nowrap font-mono text-xs text-slate-600">{a.homeBase}</td>
                    <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-800">
                      <span>{a.legsOnDate} chặng</span>
                      {a.delayedLegs > 0 && (
                        <span className="ml-2 text-amber-700">({a.delayedLegs} trễ)</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs">
                      {a.currentFlightNumber ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-medium text-slate-900">{a.currentFlightNumber}</span>
                          <span className="text-slate-400">{a.currentRoute}</span>
                          <span className="text-slate-300">·</span>
                          <OccStatusDot status={a.currentOperationPhase} label={a.currentOperationPhaseLabel} />
                        </div>
                      ) : (
                        <OccStatusDot status={a.currentOperationPhase} label={a.currentOperationPhaseLabel} />
                      )}
                    </td>
                    <td className="space-x-3 whitespace-nowrap text-right text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenAircraft(a.aircraftCode, 'daily', date)}
                        className="cursor-pointer font-medium text-slate-600 hover:text-[#1E3A8A] hover:underline"
                      >
                        Ngày
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAircraft(a.aircraftCode, 'monthly', month)}
                        className="cursor-pointer font-medium text-[#1E3A8A] hover:underline"
                      >
                        Tháng
                      </button>
                    </td>
                  </tr>
                ))
              )}
              {fleet.length === 0 && !loading && (
                <EmptyRow colSpan={6} icon={<IconPlane className="h-5 w-5" />} text="Chưa có dữ liệu đội tàu bay." />
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
