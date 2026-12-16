import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import {
  IconCalendar,
  IconFile,
  IconPlane,
  IconRefresh,
  IconShield,
  IconTicket,
} from '../../components/adminIcons';
import { Badge, EmptyRow, Notice, StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';
import { OccKpiCard, OtpGauge, TableSkeleton } from './AirlineUi';

const todayIso = () => new Date().toLocaleDateString('sv-SE');

const PHASE_COLOR = {
  SCHEDULED: 'bg-slate-400',
  REFUELING: 'bg-amber-500',
  BOARDING: 'bg-[#2563EB]',
  PREPARING_TAKEOFF: 'bg-indigo-600',
  DEPARTING: 'bg-[#EA580C]',
  IN_FLIGHT: 'bg-[#1E3A8A]',
  LANDED: 'bg-emerald-600',
  CANCELLED: 'bg-rose-600',
};

// Dashboard tổng quan vận hành OCC Hãng bay — thiết kế Swiss Data-Dense + OTP Gauge + Bullet Chart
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
  const fleet = data?.fleet || [];
  const topRoutes = data?.topRoutes || [];
  const recentAudit = data?.recentAudit || [];
  const maxRoute = topRoutes[0]?.totalFlights || 1;
  const groundedCount = fleet.filter((a) => a.status && a.status !== 'ACTIVE').length;
  const activeCount = Math.max(0, fleet.length - groundedCount);
  const totalDayFlights = daily?.totalFlights || 0;

  return (
    <div className="space-y-5">
      {/* Thanh bộ lọc ngày & tháng chuẩn App Shell */}
      <div className="occ-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label htmlFor="occ-dash-date" className="flex items-center gap-2 font-semibold text-slate-700">
            <span>Ngày vận hành:</span>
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
          </label>
          <label htmlFor="occ-dash-month" className="flex items-center gap-2 font-semibold text-slate-700">
            <span>Tháng báo cáo:</span>
            <input
              id="occ-dash-month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="occ-input font-mono text-xs"
            />
          </label>
        </div>
        <button type="button" onClick={load} disabled={loading} className="occ-btn-ghost">
          <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1E3A8A]' : ''}`} />
          <span>{loading ? 'Đang tải...' : 'Cập nhật số liệu'}</span>
        </button>
      </div>

      {error && (
        <div role="alert">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      {/* Hàng 4 thẻ KPI chính */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <OccKpiCard
          accent="navy"
          icon={<IconPlane className="h-5 w-5" />}
          label={`Khai thác ngày ${date}`}
          value={daily ? `${daily.totalFlights} chuyến` : '—'}
          sub={
            daily
              ? `Đúng giờ ${daily.scheduled} · Trễ ${daily.delayed} · Hủy ${daily.cancelled}`
              : 'Đang đồng bộ...'
          }
          onClick={() => onNavigate('flights')}
        />
        <OccKpiCard
          accent="sky"
          icon={<IconCalendar className="h-5 w-5" />}
          label={`Sản lượng tháng ${month}`}
          value={monthly ? `${monthly.totalFlights} chuyến` : '—'}
          sub={
            monthly
              ? `${monthly.totalFlightHours} giờ bay · ${monthly.activeDays} ngày · OTP ${monthly.onTimeRate}%`
              : 'Đang đồng bộ...'
          }
          onClick={() => onNavigate('fleet')}
        />
        <OccKpiCard
          accent={groundedCount > 0 ? 'amber' : 'green'}
          icon={<IconShield className="h-5 w-5" />}
          label="Khả dụng đội tàu bay"
          value={data ? `${activeCount} / ${data.fleetSize}` : '—'}
          sub={
            groundedCount > 0
              ? `${groundedCount} tàu bay đang bảo dưỡng / AOG`
              : daily?.avgDelayMinutes
              ? `100% ACTIVE · Trễ TB ${daily.avgDelayMinutes}p`
              : '100% tàu bay ACTIVE sẵn sàng'
          }
          onClick={() => onNavigate('fleet')}
        />
        <OccKpiCard
          accent="orange"
          icon={<IconTicket className="h-5 w-5" />}
          label="Thủ tục DCS hôm nay"
          value={ci ? `${ci.checkedIn + ci.boarded} / ${ci.totalActiveTickets}` : '—'}
          sub={
            ci
              ? `Đã lên tàu: ${ci.boarded} · Hành lý ký gửi: ${ci.totalCheckedBaggage} kiện`
              : 'Quầy thủ tục & cửa khởi hành'
          }
          onClick={() => onNavigate('checkin')}
        />
      </div>

      {/* Hàng Phân tích Bento 12 cột: OTP Gauge (4) + Phase Stacked Bar (4) + Top Routes Bullet Chart (4) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Cột 1: Đồng hồ OTP mục tiêu 85% */}
        <section className="occ-card flex flex-col justify-between p-5 lg:col-span-4" aria-label="Hiệu suất đúng giờ OTP">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Hiệu suất đúng giờ (OTP)</h2>
              <p className="text-[11px] text-slate-500">So sánh thực tế với ngưỡng khai thác ≥ 85%</p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded bg-[#EFF6FF] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1E3A8A]">
              {date}
            </span>
          </div>

          <div className="my-4 flex justify-center">
            <OtpGauge
              rate={daily?.onTimeRate ?? 100}
              target={85}
              label="OTP ngày"
              subtitle={daily?.avgDelayMinutes ? `Độ trễ trung bình: ${daily.avgDelayMinutes} phút` : 'Không ghi nhận trễ'}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
            <div className="rounded-lg bg-slate-50 p-2">
              <div className="text-[10px] font-semibold uppercase text-slate-500">OTP tháng</div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-[#1E3A8A] tabular-nums">
                {monthly ? `${monthly.onTimeRate}%` : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-amber-50/70 p-2">
              <div className="text-[10px] font-semibold uppercase text-amber-800">Chuyến trễ</div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-amber-900 tabular-nums">
                {daily?.delayed ?? 0}
              </div>
            </div>
            <div className="rounded-lg bg-rose-50/70 p-2">
              <div className="text-[10px] font-semibold uppercase text-rose-700">Chuyến hủy</div>
              <div className="mt-0.5 font-mono text-sm font-extrabold text-rose-800 tabular-nums">
                {daily?.cancelled ?? 0}
              </div>
            </div>
          </div>
        </section>

        {/* Cột 2: Tiến trình khai thác trong ngày (Stacked Bar 100% + Bảng định lượng) */}
        <section className="occ-card p-5 lg:col-span-4" aria-label="Phân bố tiến trình khai thác">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Tiến trình khai thác bay</h2>
              <p className="text-[11px] text-slate-500">Phân bổ trực tiếp theo 8 trạng thái OCC</p>
            </div>
            <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">{totalDayFlights} chặng</span>
          </div>

          {/* Thanh stacked bar 100% */}
          <div
            className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label="Biểu đồ thanh tỷ lệ các tiến trình khai thác trong ngày"
          >
            {phases
              .filter((p) => p.count > 0)
              .map((p) => (
                <div
                  key={p.phase}
                  style={{ width: `${totalDayFlights ? (p.count / totalDayFlights) * 100 : 0}%` }}
                  className={`${PHASE_COLOR[p.phase] || 'bg-slate-400'} transition-all duration-300`}
                  title={`${p.label}: ${p.count} chuyến`}
                />
              ))}
          </div>

          <div className="mt-4 space-y-2">
            {phases.map((p) => {
              const pct = totalDayFlights ? Math.round((p.count / totalDayFlights) * 100) : 0;
              return (
                <div key={p.phase} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-sm ${PHASE_COLOR[p.phase] || 'bg-slate-400'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-slate-700">{p.label}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                    <span className="font-bold text-slate-900">{p.count}</span>
                    <span className="w-9 text-right text-[11px] text-slate-400">{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cột 3: Top tuyến khai thác tháng (Bullet-style Progress Bars) */}
        <section className="occ-card p-5 lg:col-span-4" aria-label="Top tuyến khai thác trong tháng">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Top đường bay tháng {month}</h2>
              <p className="text-[11px] text-slate-500">Hãng điều hành lịch · Sàn quyết định giá + thuế</p>
            </div>
          </div>

          {topRoutes.length === 0 ? (
            <p className="mt-10 text-center text-xs text-slate-400">Chưa có lịch bay trong tháng {month}.</p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {topRoutes.map((r) => (
                <div key={r.route} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-slate-900">{r.route}</span>
                    <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                      <span className="font-bold text-slate-800">{r.totalFlights} ch</span>
                      {r.delayedFlights > 0 && (
                        <span className="text-amber-700">trễ {r.delayedFlights}</span>
                      )}
                      <span
                        className={`font-bold ${
                          r.onTimeRate >= 85 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {r.onTimeRate}%
                      </span>
                    </div>
                  </div>
                  <div className="relative h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#1E3A8A] transition-all duration-300"
                      style={{ width: `${(r.totalFlights / maxRoute) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bảng giám sát đội tàu bay trực tiếp */}
      <section className="occ-card overflow-hidden">
        <div className="occ-panel-header">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">Bảng tình trạng đội tàu bay ngày {date}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Trạng thái kỹ thuật (ACTIVE / MAINTENANCE / AOG), chặng hiện tại và tiến trình khai thác từng tàu bay
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fleet')}
            className="occ-btn-info text-xs"
          >
            Quản lý đội tàu &amp; bảo dưỡng →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="occ-table">
            <thead>
              <tr>
                <th>Tàu bay</th>
                <th>Kỹ thuật</th>
                <th>Căn cứ</th>
                <th>Chặng / Delay</th>
                <th>Chặng hiện tại</th>
                <th>Tiến trình OCC</th>
                <th className="text-right">Lịch trình</th>
              </tr>
            </thead>
            <tbody>
              {loading && fleet.length === 0 ? (
                <TableSkeleton cols={7} rows={4} />
              ) : (
                fleet.map((a) => (
                  <tr key={a.aircraftCode}>
                    <td className="whitespace-nowrap">
                      <span className="occ-code">{a.aircraftCode}</span>
                      <div className="mt-0.5 text-[11px] font-medium text-slate-500">{a.aircraftType}</div>
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={a.status || 'ACTIVE'} />
                    </td>
                    <td className="whitespace-nowrap">
                      <Badge tone="gray">{a.homeBase}</Badge>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="font-mono font-bold text-slate-900 tabular-nums">{a.legsOnDate} chặng</div>
                      <div className="mt-0.5">
                        {a.delayedLegs > 0 ? (
                          <Badge tone="amber">{a.delayedLegs} trễ</Badge>
                        ) : (
                          <Badge tone="green">Đúng giờ</Badge>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-700">
                      {a.currentFlightNumber ? (
                        <span className="font-mono">
                          <strong className="text-slate-900">{a.currentFlightNumber}</strong>{' '}
                          <span className="text-slate-500">({a.currentRoute})</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={a.currentOperationPhase} label={a.currentOperationPhaseLabel} />
                    </td>
                    <td className="space-x-1 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => onOpenAircraft(a.aircraftCode, 'daily', date)}
                        className="occ-btn-ghost px-2.5 py-1 text-[11px]"
                      >
                        Ngày
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAircraft(a.aircraftCode, 'monthly', month)}
                        className="occ-btn-info px-2.5 py-1 text-[11px]"
                      >
                        Tháng
                      </button>
                    </td>
                  </tr>
                ))
              )}
              {fleet.length === 0 && !loading && (
                <EmptyRow colSpan={7} icon={<IconPlane className="h-5 w-5" />} text="Chưa có dữ liệu đội tàu bay." />
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Nhật ký điều hành gần nhất */}
      <section className="occ-card overflow-hidden">
        <div className="occ-panel-header">
          <h2 className="text-sm font-extrabold text-slate-900">Nhật ký điều hành gần nhất</h2>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="cursor-pointer text-xs font-bold text-[#1E3A8A] hover:underline"
          >
            Xem toàn bộ nhật ký →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="occ-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Nhân viên</th>
                <th>Hành động</th>
                <th>Đối tượng</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {recentAudit.map((e, idx) => (
                <tr key={`${e.timestamp}-${idx}`}>
                  <td className="whitespace-nowrap font-mono text-xs text-slate-500 tabular-nums">
                    {formatDateTime(e.timestamp)}
                  </td>
                  <td className="text-xs font-semibold text-slate-800">{e.actor}</td>
                  <td className="whitespace-nowrap">
                    <Badge tone="indigo">{e.action}</Badge>
                  </td>
                  <td className="whitespace-nowrap font-mono text-xs font-bold text-[#1E3A8A]">{e.target}</td>
                  <td className="text-xs text-slate-600">{e.detail}</td>
                </tr>
              ))}
              {recentAudit.length === 0 && !loading && (
                <EmptyRow colSpan={5} icon={<IconFile className="h-5 w-5" />} text="Chưa có thao tác nào được ghi nhận." />
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
