import React, { useMemo } from 'react';
import {
  IconExternal,
  IconMoney,
  IconPlane,
  IconTicket,
  IconUsers,
} from '../../components/adminIcons';
import { EmptyRow, StatCard, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

function shortMoney(v) {
  const n = Number(v || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

export default function DashboardPage({ flights, airports, bookings, users, onNavigate }) {
  const upcomingFlights = useMemo(() => {
    const now = new Date();
    return flights
      .filter((f) => f.departureTime && new Date(f.departureTime) >= now)
      .sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
  }, [flights]);

  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'EXCHANGED'),
    [bookings]
  );
  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === 'PENDING_PAYMENT'),
    [bookings]
  );
  const refundPendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'REFUND_PENDING' || b.status === 'CANCELLED_BY_AIRLINE').length,
    [bookings]
  );
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + Number(b.totalPrice || 0), 0);
  const avgOrderValue = confirmedBookings.length ? Math.round(totalRevenue / confirmedBookings.length) : 0;
  const airportMap = useMemo(() => Object.fromEntries(airports.map((a) => [a.id, a])), [airports]);

  // Doanh thu 7 ngày gần nhất từ dữ liệu bookings thật
  const last7Days = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toLocaleDateString('sv-SE');
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      days.push({ iso, label, revenue: 0, count: 0 });
    }
    const byIso = Object.fromEntries(days.map((d) => [d.iso, d]));
    confirmedBookings.forEach((b) => {
      const iso = (b.createdAt || '').slice(0, 10);
      if (byIso[iso]) {
        byIso[iso].revenue += Number(b.totalPrice || 0);
        byIso[iso].count += 1;
      }
    });
    return days;
  }, [confirmedBookings]);
  const maxDayRev = Math.max(...last7Days.map((d) => d.revenue), 1);

  // Phân bổ trạng thái chuyến bay sắp tới (cho biểu đồ Donut SVG)
  const flightStatus = useMemo(() => {
    const c = { SCHEDULED: 0, DELAYED: 0, CANCELLED: 0 };
    upcomingFlights.forEach((f) => {
      c[f.status] = (c[f.status] || 0) + 1;
    });
    return c;
  }, [upcomingFlights]);

  const totalUpcoming = upcomingFlights.length || 1;
  const scheduledPct = Math.round((flightStatus.SCHEDULED / totalUpcoming) * 100);
  const delayedPct = Math.round((flightStatus.DELAYED / totalUpcoming) * 100);
  const cancelledPct = Math.max(0, 100 - scheduledPct - delayedPct);

  // Top chặng bay theo doanh thu xác nhận
  const topRoutes = useMemo(() => {
    const map = {};
    confirmedBookings.forEach((b) => {
      const key = `${b.departureCode} → ${b.arrivalCode}`;
      map[key] = map[key] || { count: 0, revenue: 0 };
      map[key].count += 1;
      map[key].revenue += Number(b.totalPrice || 0);
    });
    return Object.entries(map)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 5);
  }, [confirmedBookings]);

  const previewFlights = (upcomingFlights.length > 0 ? upcomingFlights : flights).slice(0, 6);
  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 6);

  // Thông số vòng tròn Donut SVG (radius = 40, circumference = 251.2)
  const C = 251.2;
  const segScheduled = (flightStatus.SCHEDULED / totalUpcoming) * C;
  const segDelayed = (flightStatus.DELAYED / totalUpcoming) * C;
  const segCancelled = (flightStatus.CANCELLED / totalUpcoming) * C;

  return (
    <div className="space-y-5">
      {/* 4 KPI Metrics — Clean, flat, scannable */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<IconMoney className="h-4 w-4" />}
          tone="red"
          label="Doanh thu xác nhận"
          value={formatMoney(totalRevenue)}
          sub={`TB ${formatMoney(avgOrderValue)} / đơn`}
          onClick={() => onNavigate('bookings')}
        />
        <StatCard
          icon={<IconTicket className="h-4 w-4" />}
          tone="green"
          label="Đơn đặt vé"
          value={bookings.length}
          sub={`${confirmedBookings.length} xác nhận · ${pendingBookings.length} chờ TT · ${refundPendingCount} chờ hoàn`}
          onClick={() => onNavigate('bookings')}
        />
        <StatCard
          icon={<IconPlane className="h-4 w-4" />}
          tone="amber"
          label="Chuyến bay sắp tới"
          value={upcomingFlights.length}
          sub={`Tổng ${flights.length} chuyến · ${airports.length} sân bay`}
          onClick={() => onNavigate('flights')}
        />
        <StatCard
          icon={<IconUsers className="h-4 w-4" />}
          tone="indigo"
          label="Tài khoản"
          value={users.length}
          sub={`${users.filter((u) => u.role === 'ADMIN').length} quản trị · ${users.filter((u) => u.role !== 'ADMIN').length} khách`}
          onClick={() => onNavigate('users')}
        />
      </div>

      {/* Charts Row: 7-Day Revenue Bar Chart + Flight Status Donut */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 7-Day Revenue Chart */}
        <div className="adm-card p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Doanh thu 7 ngày gần nhất</h3>
              <p className="text-xs text-slate-400">Tổng hợp từ các đơn đã xác nhận / đổi vé theo ngày tạo</p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Tổng 7 ngày</div>
              <div className="text-sm font-bold tabular-nums text-slate-900">
                {formatMoney(last7Days.reduce((s, d) => s + d.revenue, 0))}
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="grid h-44 grid-cols-7 items-end gap-3 border-b border-slate-100 pb-2">
              {last7Days.map((d) => {
                const hPct = d.revenue > 0 ? Math.max(8, Math.round((d.revenue / maxDayRev) * 100)) : 2;
                return (
                  <div key={d.iso} className="group flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="text-[10px] font-semibold tabular-nums text-slate-500">
                      {d.revenue > 0 ? shortMoney(d.revenue) : ''}
                    </span>
                    <div
                      title={`${d.label}: ${formatMoney(d.revenue)} (${d.count} đơn)`}
                      className={`w-full max-w-[42px] rounded-t-md transition-all ${
                        d.revenue > 0
                          ? 'bg-vj-red/85 group-hover:bg-vj-red'
                          : 'bg-slate-100'
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-7 gap-3 text-center">
              {last7Days.map((d) => (
                <div key={d.iso}>
                  <div className="text-[11px] font-medium tabular-nums text-slate-500">{d.label}</div>
                  <div className="text-[10px] tabular-nums text-slate-400">{d.count} đơn</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Flight Operations Donut */}
        <div className="adm-card flex flex-col justify-between p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Trạng thái lịch bay</h3>
            <span className="text-xs tabular-nums text-slate-400">{upcomingFlights.length} chuyến</span>
          </div>

          <div className="my-4 flex items-center justify-center gap-6">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#F1F5F9" strokeWidth="11" />
                {upcomingFlights.length > 0 && (
                  <>
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="11"
                      strokeDasharray={`${segScheduled} ${C}`}
                      strokeDashoffset={0}
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="11"
                      strokeDasharray={`${segDelayed} ${C}`}
                      strokeDashoffset={-segScheduled}
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth="11"
                      strokeDasharray={`${segCancelled} ${C}`}
                      strokeDashoffset={-(segScheduled + segDelayed)}
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-extrabold tabular-nums text-slate-900">
                  {upcomingFlights.length ? `${scheduledPct}%` : '—'}
                </span>
                <span className="text-[10px] font-medium text-slate-400">Đúng giờ</span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Đúng giờ
                </span>
                <span className="font-bold tabular-nums text-slate-900">
                  {flightStatus.SCHEDULED} <span className="font-normal text-slate-400">({scheduledPct}%)</span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Hoãn
                </span>
                <span className="font-bold tabular-nums text-slate-900">
                  {flightStatus.DELAYED} <span className="font-normal text-slate-400">({delayedPct}%)</span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Đã hủy
                </span>
                <span className="font-bold tabular-nums text-slate-900">
                  {flightStatus.CANCELLED} <span className="font-normal text-slate-400">({cancelledPct}%)</span>
                </span>
              </div>
            </div>
          </div>

          {/* Top Routes compact list */}
          <div className="border-t border-slate-100 pt-3">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Chặng bán chạy nhất
            </div>
            {topRoutes.length === 0 ? (
              <div className="text-xs text-slate-400">Chưa có dữ liệu đơn xác nhận.</div>
            ) : (
              <div className="space-y-1.5 text-xs">
                {topRoutes.slice(0, 3).map(([route, v]) => (
                  <div key={route} className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">{route}</span>
                    <span className="tabular-nums text-slate-500">
                      {v.count} đơn · <strong className="text-slate-900">{formatMoney(v.revenue)}</strong>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Data Tables: Recent Bookings + Upcoming Flights */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Recent Bookings */}
        <div className="adm-card overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-bold text-slate-900">Đơn đặt vé mới nhất</h2>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-vj-red hover:underline"
            >
              <span>Xem tất cả</span>
              <IconExternal className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>PNR</th>
                  <th>Chặng bay</th>
                  <th>Hành khách</th>
                  <th className="text-right">Tổng tiền</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-vj-red">{b.bookingCode}</span>
                      <div className="text-[11px] tabular-nums text-slate-400">
                        {formatDateTime(b.createdAt) || '-'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-xs">
                      <div className="font-semibold text-slate-800">
                        {b.departureCode} → {b.arrivalCode}
                      </div>
                      <div className="text-[11px] text-slate-400">{b.flightNumber}</div>
                    </td>
                    <td className="max-w-[160px] truncate text-xs text-slate-700">
                      {(b.passengers || []).map((p) => p.fullName).join(', ') || b.contactEmail}
                    </td>
                    <td className="whitespace-nowrap text-right text-xs font-bold tabular-nums text-slate-900">
                      {formatMoney(Number(b.totalPrice || 0))}
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
                {bookings.length === 0 && (
                  <EmptyRow colSpan={5} icon={<IconTicket className="h-5 w-5" />} text="Chưa có đơn đặt vé nào." />
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Flights */}
        <div className="adm-card overflow-hidden xl:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-bold text-slate-900">Chuyến sắp khởi hành</h2>
            <button
              type="button"
              onClick={() => onNavigate('flights')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-vj-red hover:underline"
            >
              <span>Xem tất cả</span>
              <IconExternal className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Chuyến bay</th>
                  <th>Giờ bay</th>
                  <th className="text-right">Giá sàn</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {previewFlights.map((flight) => {
                  const dep = airportMap[flight.departureAirportId];
                  const arr = airportMap[flight.arrivalAirportId];
                  return (
                    <tr key={flight.id}>
                      <td className="whitespace-nowrap text-xs">
                        <div className="font-semibold text-slate-900">
                          <span className="font-mono font-bold text-vj-red">{flight.flightNumber}</span>{' '}
                          {dep?.code || flight.departureAirportCode || flight.departureAirportId}→
                          {arr?.code || flight.arrivalAirportCode || flight.arrivalAirportId}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {durationText(flight.departureTime, flight.arrivalTime)} · {flight.availableSeats ?? '-'} ghế
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-xs tabular-nums text-slate-600">
                        {formatDateTime(flight.departureTime) || '-'}
                      </td>
                      <td className="whitespace-nowrap text-right text-xs font-bold tabular-nums text-slate-900">
                        {formatMoney(Number(flight.price || 0))}
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusBadge status={flight.status} />
                      </td>
                    </tr>
                  );
                })}
                {previewFlights.length === 0 && (
                  <EmptyRow colSpan={4} icon={<IconPlane className="h-5 w-5" />} text="Chưa có chuyến bay." />
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
