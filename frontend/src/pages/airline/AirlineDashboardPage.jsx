import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import { Badge, EmptyRow, Notice, StatCard, StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

const todayIso = () => new Date().toLocaleDateString('sv-SE');

// Dashboard tổng quan vận hành của Hãng bay: số liệu ngày/tháng, tiến trình khai thác, đội tàu bay, check-in, top tuyến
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

  return (
    <div className="space-y-6">
      {/* Bộ lọc ngày & tháng */}
      <div className="adm-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 font-semibold text-slate-600">
            <span>Ngày theo dõi:</span>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (e.target.value) setMonth(e.target.value.slice(0, 7));
              }}
              className="adm-input"
            />
          </label>
          <label className="flex items-center gap-2 font-semibold text-slate-600">
            <span>Tháng tổng hợp:</span>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="adm-input"
            />
          </label>
        </div>
        <button type="button" onClick={load} disabled={loading} className="adm-btn-ghost">
          {loading ? 'Đang tải...' : '↻ Cập nhật số liệu'}
        </button>
      </div>

      {error && <Notice type="error">{error}</Notice>}

      {/* 4 thẻ tổng quan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon="✈️"
          label={`Chuyến ngày ${date}`}
          value={daily ? daily.totalFlights : '—'}
          sub={
            daily
              ? `Đúng giờ ${daily.onTimeRate}% · Trễ ${daily.delayed} · Hủy ${daily.cancelled}`
              : 'Đang tải...'
          }
          onClick={() => onNavigate('flights')}
        />
        <StatCard
          icon="📅"
          tone="indigo"
          label={`Khai thác tháng ${month}`}
          value={monthly ? `${monthly.totalFlights} chuyến` : '—'}
          sub={
            monthly
              ? `${monthly.totalFlightHours} giờ bay · ${monthly.activeDays} ngày · OTP ${monthly.onTimeRate}%`
              : 'Đang tải...'
          }
          onClick={() => onNavigate('fleet')}
        />
        <StatCard
          icon="🛫"
          tone="amber"
          label="Đội tàu bay"
          value={data ? `${data.fleetSize} máy bay` : '—'}
          sub={
            daily?.avgDelayMinutes
              ? `Trễ TB hôm nay ${daily.avgDelayMinutes} phút`
              : 'Hoạt động ổn định · lịch tới 10/02/2027'
          }
          onClick={() => onNavigate('fleet')}
        />
        <StatCard
          icon="🪪"
          tone="green"
          label="Check-in hãng hôm nay"
          value={ci ? `${ci.checkedIn + ci.boarded} / ${ci.totalActiveTickets}` : '—'}
          sub={
            ci
              ? `Đã lên tàu: ${ci.boarded} · Hành lý ký gửi: ${ci.totalCheckedBaggage} kiện`
              : 'Quầy thủ tục của hãng'
          }
          onClick={() => onNavigate('checkin')}
        />
      </div>

      {/* Phân bố tiến trình khai thác + Top tuyến trong tháng */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="adm-card p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Tiến trình khai thác trong ngày</h3>
            <span className="text-[11px] font-medium text-slate-400">{date}</span>
          </div>
          <div className="mt-4 space-y-2.5">
            {phases.map((p) => {
              const pct = daily?.totalFlights ? (p.count / daily.totalFlights) * 100 : 0;
              return (
                <div key={p.phase}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <StatusBadge status={p.phase} label={p.label} />
                    <span className="font-bold text-slate-700">{p.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        p.phase === 'CANCELLED'
                          ? 'bg-red-500'
                          : p.phase === 'REFUELING' || p.phase === 'DEPARTING'
                          ? 'bg-amber-500'
                          : p.phase === 'IN_FLIGHT' || p.phase === 'BOARDING'
                          ? 'bg-sky-500'
                          : p.phase === 'PREPARING_TAKEOFF'
                          ? 'bg-indigo-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="adm-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Top tuyến khai thác tháng {month}</h3>
            <span className="text-xs text-slate-400">Hãng quản lý lịch bay · Sàn quyết định giá + phí + thuế</span>
          </div>
          {topRoutes.length === 0 ? (
            <p className="mt-8 text-center text-sm text-slate-400">Chưa có lịch bay trong tháng {month}.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topRoutes.map((r) => (
                <div key={r.route} className="flex items-center gap-4">
                  <span className="w-28 shrink-0 text-sm font-bold text-slate-800">{r.route}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-vj-red to-orange-500"
                      style={{ width: `${(r.totalFlights / maxRoute) * 100}%` }}
                    />
                  </div>
                  <span className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700">
                    {r.totalFlights} chuyến
                  </span>
                  <span className="w-24 shrink-0 text-right text-xs text-amber-600">
                    Trễ: {r.delayedFlights}
                  </span>
                  <span className="w-20 shrink-0 text-right text-xs font-bold text-emerald-600">
                    OTP {r.onTimeRate}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bảng tình trạng đội tàu bay trực tiếp */}
      <div className="adm-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Tình trạng đội tàu bay ngày {date}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Theo dõi chặng hiện tại, số chặng trễ và tiến trình khai thác của từng máy bay
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fleet')}
            className="text-sm font-semibold text-vj-red hover:underline"
          >
            Xem lịch ngày & tháng →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Tàu bay</th>
                <th>Loại máy bay</th>
                <th>Căn cứ</th>
                <th>Chặng trong ngày</th>
                <th>Delay</th>
                <th>Chuyến đang / kế tiếp</th>
                <th>Tiến trình khai thác</th>
                <th className="text-right">Lịch trình</th>
              </tr>
            </thead>
            <tbody>
              {fleet.map((a) => (
                <tr key={a.aircraftCode}>
                  <td className="whitespace-nowrap font-extrabold text-vj-red">{a.aircraftCode}</td>
                  <td className="whitespace-nowrap text-slate-700">{a.aircraftType}</td>
                  <td className="whitespace-nowrap">
                    <Badge tone="gray">{a.homeBase}</Badge>
                  </td>
                  <td className="whitespace-nowrap font-bold text-slate-800">{a.legsOnDate} chặng</td>
                  <td className="whitespace-nowrap">
                    {a.delayedLegs > 0 ? (
                      <Badge tone="amber">{a.delayedLegs} chặng trễ</Badge>
                    ) : (
                      <Badge tone="green">Đúng giờ</Badge>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-xs text-slate-700">
                    {a.currentFlightNumber ? (
                      <>
                        <span className="font-bold text-slate-900">{a.currentFlightNumber}</span>{' '}
                        <span className="text-slate-500">({a.currentRoute})</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusBadge status={a.currentOperationPhase} label={a.currentOperationPhaseLabel} />
                  </td>
                  <td className="space-x-1.5 whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => onOpenAircraft(a.aircraftCode, 'daily', date)}
                      className="adm-btn-ghost"
                    >
                      Lịch ngày
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAircraft(a.aircraftCode, 'monthly', month)}
                      className="adm-btn-info"
                    >
                      Lịch tháng
                    </button>
                  </td>
                </tr>
              ))}
              {fleet.length === 0 && !loading && (
                <EmptyRow colSpan={8} icon="🛫" text="Chưa có dữ liệu đội tàu bay." />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nhật ký vận hành gần nhất */}
      <div className="adm-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Hoạt động vận hành gần nhất</h2>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="text-xs font-semibold text-vj-red hover:underline"
          >
            Xem toàn bộ nhật ký →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="adm-table">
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
                  <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(e.timestamp)}</td>
                  <td className="text-xs font-semibold text-slate-700">{e.actor}</td>
                  <td className="whitespace-nowrap">
                    <Badge tone="indigo">{e.action}</Badge>
                  </td>
                  <td className="whitespace-nowrap text-xs font-bold text-vj-red">{e.target}</td>
                  <td className="text-xs text-slate-600">{e.detail}</td>
                </tr>
              ))}
              {recentAudit.length === 0 && (
                <EmptyRow colSpan={5} icon="📋" text="Chưa có thao tác nào được ghi nhận." />
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
