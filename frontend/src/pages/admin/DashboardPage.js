import React, { useMemo } from 'react';
import { EmptyRow, StatCard, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

export default function DashboardPage({ flights, airports, bookings, users, onNavigate }) {
  const now = new Date();
  const upcomingFlights = flights
    .filter((f) => f.departureTime && new Date(f.departureTime) >= now)
    .sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));

  const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'EXCHANGED');
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + Number(b.totalPrice || 0), 0);
  const airportMap = Object.fromEntries(airports.map((a) => [a.id, a]));

  const flightStatus = useMemo(() => {
    const c = { SCHEDULED: 0, DELAYED: 0, CANCELLED: 0 };
    upcomingFlights.forEach((f) => {
      c[f.status] = (c[f.status] || 0) + 1;
    });
    return c;
  }, [upcomingFlights]);

  // Top tuyến theo số đơn đã xác nhận
  const topRoutes = useMemo(() => {
    const map = {};
    confirmedBookings.forEach((b) => {
      const key = `${b.departureCode} → ${b.arrivalCode}`;
      map[key] = map[key] || { count: 0, revenue: 0 };
      map[key].count += 1;
      map[key].revenue += Number(b.totalPrice || 0);
    });
    return Object.entries(map)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5);
  }, [confirmedBookings]);
  const maxRoute = topRoutes[0]?.[1].count || 1;

  const previewFlights = (upcomingFlights.length > 0 ? upcomingFlights : flights).slice(0, 6);
  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon="✈️"
          label="Chuyến bay sắp tới"
          value={upcomingFlights.length}
          sub={`Tổng ${flights.length} chuyến · ${airports.length} sân bay`}
          onClick={() => onNavigate('flights')}
        />
        <StatCard
          icon="🎫"
          tone="green"
          label="Đơn đặt vé"
          value={bookings.length}
          sub={`${confirmedBookings.length} xác nhận · ${bookings.length - confirmedBookings.length} đã hủy`}
          onClick={() => onNavigate('bookings')}
        />
        <StatCard
          icon="💰"
          tone="amber"
          label="Doanh thu xác nhận"
          value={formatMoney(totalRevenue)}
          sub="Từ các đơn đã xác nhận"
          onClick={() => onNavigate('bookings')}
        />
        <StatCard
          icon="👥"
          tone="indigo"
          label="Người dùng"
          value={users.length}
          sub={`${users.filter((u) => u.role === 'ADMIN').length} quản trị viên`}
          onClick={() => onNavigate('users')}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="adm-card p-5">
          <h3 className="text-sm font-bold text-slate-900">Tình trạng chuyến sắp tới</h3>
          <div className="mt-4 space-y-3">
            {Object.entries(flightStatus).map(([st, n]) => (
              <div key={st}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <StatusBadge status={st} />
                  <span className="font-bold text-slate-700">{n}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      st === 'SCHEDULED' ? 'bg-emerald-500' : st === 'DELAYED' ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${upcomingFlights.length ? (n / upcomingFlights.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="adm-card p-5 lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-900">Top tuyến bán chạy</h3>
          {topRoutes.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-400">Chưa có đơn xác nhận nào.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topRoutes.map(([route, v]) => (
                <div key={route} className="flex items-center gap-4">
                  <span className="w-28 shrink-0 text-sm font-semibold text-slate-800">{route}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-vj-red to-orange-500"
                      style={{ width: `${(v.count / maxRoute) * 100}%` }}
                    />
                  </div>
                  <span className="w-20 shrink-0 text-right text-xs text-slate-500">{v.count} đơn</span>
                  <span className="w-28 shrink-0 text-right text-xs font-bold text-slate-800">
                    {formatMoney(v.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chuyến bay sắp khởi hành */}
      <div className="adm-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Chuyến bay sắp khởi hành</h2>
            <p className="mt-0.5 text-xs text-slate-500">Đồng bộ từ airline-api qua flight-service</p>
          </div>
          <button onClick={() => onNavigate('flights')} className="text-sm font-semibold text-vj-red hover:underline">
            Xem chi tiết →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Số hiệu</th>
                <th>Hành trình</th>
                <th>Khởi hành</th>
                <th>Thời gian bay</th>
                <th>Ghế trống</th>
                <th>Giá vé</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {previewFlights.map((flight) => {
                const dep = airportMap[flight.departureAirportId];
                const arr = airportMap[flight.arrivalAirportId];
                return (
                  <tr key={flight.id}>
                    <td className="whitespace-nowrap">
                      <span className="rounded-md bg-red-50 px-2.5 py-1 text-sm font-bold text-vj-red">
                        {flight.flightNumber}
                      </span>
                      <div className="mt-0.5 text-[11px] text-slate-400">{flight.airline}</div>
                    </td>
                    <td className="whitespace-nowrap font-semibold text-slate-900">
                      {dep?.code || flight.departureAirportCode || flight.departureAirportId} →{' '}
                      {arr?.code || flight.arrivalAirportCode || flight.arrivalAirportId}
                    </td>
                    <td className="whitespace-nowrap text-slate-600">{formatDateTime(flight.departureTime) || '-'}</td>
                    <td className="whitespace-nowrap text-slate-600">
                      {durationText(flight.departureTime, flight.arrivalTime)}
                    </td>
                    <td className="whitespace-nowrap font-semibold text-slate-700">
                      {flight.availableSeats ?? '-'}
                    </td>
                    <td className="whitespace-nowrap font-bold text-slate-900">
                      {formatMoney(Number(flight.price || 0))}
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={flight.status} />
                    </td>
                  </tr>
                );
              })}
              {previewFlights.length === 0 && (
                <EmptyRow colSpan={7} icon="✈️" text="Chưa có chuyến bay. Hãy đồng bộ từ hãng bay." />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Đơn đặt vé gần đây */}
      <div className="adm-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Đơn đặt vé gần đây</h2>
            <p className="mt-0.5 text-xs text-slate-500">Dữ liệu từ booking-service</p>
          </div>
          <button onClick={() => onNavigate('bookings')} className="text-sm font-semibold text-vj-red hover:underline">
            Xem tất cả →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Mã PNR</th>
                <th>Chuyến bay</th>
                <th>Hành khách</th>
                <th>Ngày đặt</th>
                <th>Tổng tiền</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((b) => (
                <tr key={b.id}>
                  <td className="whitespace-nowrap font-bold text-vj-red">{b.bookingCode}</td>
                  <td className="whitespace-nowrap">
                    {b.flightNumber} ({b.departureCode} → {b.arrivalCode})
                  </td>
                  <td className="text-slate-700">
                    {(b.passengers || []).map((p) => p.fullName).join(', ') || b.contactEmail}
                  </td>
                  <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(b.createdAt) || '-'}</td>
                  <td className="whitespace-nowrap font-bold">{formatMoney(Number(b.totalPrice || 0))}</td>
                  <td className="whitespace-nowrap">
                    <StatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && <EmptyRow colSpan={6} icon="🎫" text="Chưa có đơn đặt vé nào." />}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
