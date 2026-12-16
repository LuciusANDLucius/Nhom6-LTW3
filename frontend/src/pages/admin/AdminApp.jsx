import React, { useCallback, useEffect, useState } from 'react';
import { airportApi, bookingApi, flightApi, getErrorMessage, userApi, voucherApi } from '../../api/client';
import {
  IconBuilding,
  IconDashboard,
  IconExternal,
  IconHome,
  IconLogout,
  IconPlane,
  IconRefresh,
  IconSeat,
  IconTicket,
  IconUsers,
  IconVoucher,
} from '../../components/adminIcons';
import { Avatar, Notice } from '../../components/adminUi';
import BookingsPage from './BookingsPage';
import DashboardPage from './DashboardPage';
import FlightsPage from './FlightsPage';
import LoginPage from './LoginPage';
import SeatsPage from './SeatsPage';
import UsersPage from './UsersPage';
import VouchersPage from './VouchersPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', Icon: IconDashboard, group: 'Tổng quan', desc: 'Báo cáo hiệu suất bán vé & vận hành sàn' },
  { id: 'flights', label: 'Chuyến bay & Giá', Icon: IconPlane, group: 'Vận hành', desc: 'Đồng bộ lịch bay từ hãng & cấu hình giá bán sàn' },
  { id: 'seats', label: 'Sơ đồ ghế', Icon: IconSeat, group: 'Vận hành', desc: 'Theo dõi sơ đồ & tỉ lệ lấp đầy ghế tàu bay' },
  { id: 'bookings', label: 'Đơn đặt vé', Icon: IconTicket, group: 'Kinh doanh', desc: 'Quản lý vòng đời đơn, thanh toán & duyệt hoàn tiền' },
  { id: 'vouchers', label: 'Voucher sàn', Icon: IconVoucher, group: 'Kinh doanh', desc: 'Tạo và điều phối chiến dịch mã giảm giá sàn' },
  { id: 'users', label: 'Người dùng', Icon: IconUsers, group: 'Hệ thống', desc: 'Danh bạ khách hàng, phân quyền & khóa tài khoản' },
];

const VALID_TABS = new Set(NAV_ITEMS.map((n) => n.id));

function getTabFromUrl() {
  const seg = window.location.pathname.replace(/^\/admin\/?/, '').split('/')[0];
  return VALID_TABS.has(seg) ? seg : 'dashboard';
}

export default function AdminApp({ onBackToHome }) {
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const token = localStorage.getItem('adminToken');
      const saved = localStorage.getItem('adminUser');
      if (!token || !saved) return null;
      const parsed = JSON.parse(saved);
      return parsed?.role === 'ADMIN' ? parsed : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState(getTabFromUrl);
  const [flights, setFlights] = useState([]);
  const [airports, setAirports] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [selectedFlightId, setSelectedFlightId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const navigateTab = useCallback((tab) => {
    const safeTab = VALID_TABS.has(tab) ? tab : 'dashboard';
    const nextPath = `/admin/${safeTab}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setActiveTab(safeTab);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname.startsWith('/admin')) {
        setActiveTab(getTabFromUrl());
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const notify = useCallback((type, message) => {
    setAlert({ type, message });
    setTimeout(() => {
      setAlert((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  }, []);

  const loadData = useCallback(async () => {
    if (!adminUser) return;
    setLoading(true);
    try {
      const [flightsRes, airportsRes, bookingsRes, usersRes, vouchersRes] = await Promise.allSettled([
        flightApi.getAll(),
        airportApi.getAll(),
        bookingApi.getAll(),
        userApi.getAll(),
        voucherApi.getAll(),
      ]);

      if (flightsRes.status === 'fulfilled') setFlights(flightsRes.value || []);
      if (airportsRes.status === 'fulfilled') setAirports(airportsRes.value || []);
      if (bookingsRes.status === 'fulfilled') setBookings(bookingsRes.value || []);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value || []);
      if (vouchersRes.status === 'fulfilled') setVouchers(vouchersRes.value || []);

      if (flightsRes.status === 'rejected' && airportsRes.status === 'rejected') {
        notify('error', `Không tải được dữ liệu từ Gateway (:8900): ${getErrorMessage(flightsRes.reason)}`);
      }
    } finally {
      setLoading(false);
    }
  }, [adminUser, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLoginSuccess = (user) => {
    localStorage.setItem('adminUser', JSON.stringify(user));
    setAdminUser(user);
    navigateTab(getTabFromUrl());
  };

  const handleLogout = () => {
    localStorage.removeItem('adminUser');
    localStorage.removeItem('adminToken');
    setAdminUser(null);
    setFlights([]);
    setAirports([]);
    setBookings([]);
    setUsers([]);
    setVouchers([]);
  };

  const handleViewSeats = (flightId) => {
    setSelectedFlightId(flightId);
    navigateTab('seats');
  };

  if (!adminUser) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => onBackToHome()}
          className="fixed left-5 top-5 z-50 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-slate-900/60 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-slate-900/80"
        >
          <IconHome className="h-3.5 w-3.5" />
          Về trang chủ
        </button>
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);
  const groups = [...new Set(NAV_ITEMS.map((n) => n.group))];
  const counts = {
    flights: flights.length,
    bookings: bookings.length,
    vouchers: vouchers.length,
    users: users.length,
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F7F8FC] text-slate-800">
      {/* Vertical Sidebar — Soft Light Red Theme with Real Brand Logo */}
      <aside className="flex h-full w-64 shrink-0 flex-col border-r border-rose-200/80 bg-gradient-to-b from-[#FFF5F5] via-[#FFECEF] to-[#FFE2E6]">
        {/* Brand Logo Header — nền đỏ để chữ trắng "Vi Vu" trong logo nổi rõ */}
        <div className="border-b border-rose-200/70 px-4 py-4">
          <button
            type="button"
            onClick={() => navigateTab('dashboard')}
            className="flex w-full items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-vj-red to-rose-600 px-3.5 py-2.5 text-left shadow-md shadow-rose-500/20 transition hover:brightness-105"
          >
            <div className="min-w-0">
              <img
                src="/images/logo-vivuair.png"
                alt="Vi Vu Air"
                className="h-7 w-auto object-contain"
              />
              <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-100">
                Sàn bán vé · Vi Vu Air
              </div>
            </div>
            <span className="shrink-0 rounded-lg bg-white/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
              Admin
            </span>
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {groups.map((g) => (
            <div key={g}>
              <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-rose-400/90">
                {g}
              </div>
              <div className="space-y-1">
                {NAV_ITEMS.filter((n) => n.group === g).map((item) => {
                  const active = activeTab === item.id;
                  const NavIcon = item.Icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTab(item.id)}
                      className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
                        active
                          ? 'bg-gradient-to-r from-vj-red to-rose-600 text-white shadow-md shadow-rose-500/25'
                          : 'text-rose-950/80 hover:bg-white/75 hover:text-vj-red'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-white/70 text-rose-600 ring-1 ring-rose-200/60 group-hover:bg-rose-50 group-hover:text-vj-red'
                          }`}
                        >
                          <NavIcon className="h-4 w-4" />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {counts[item.id] > 0 && (
                        <span
                          className={`ml-2 shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/25 text-white'
                              : 'bg-white/90 text-rose-700 ring-1 ring-rose-200/70'
                          }`}
                        >
                          {counts[item.id]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="space-y-2.5 border-t border-rose-200/70 bg-white/40 p-3.5 backdrop-blur-sm">
          <a
            href="/airline"
            className="flex items-center justify-between rounded-xl border border-rose-200/80 bg-white/90 px-3 py-2 text-xs font-semibold text-rose-900 shadow-sm transition hover:border-rose-300 hover:bg-white hover:text-vj-red"
          >
            <span className="flex items-center gap-2">
              <IconBuilding className="h-4 w-4 text-vj-red" />
              <span>Cổng hãng bay</span>
            </span>
            <IconExternal className="h-3.5 w-3.5 text-rose-400" />
          </a>

          <div className="flex items-center gap-2.5 rounded-xl bg-white/85 px-3 py-2 ring-1 ring-rose-200/60">
            <Avatar name={adminUser.fullName} size="h-8 w-8" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-slate-900">{adminUser.fullName}</div>
              <div className="truncate text-[11px] text-slate-500">{adminUser.email}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Main Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Clean Light Topbar */}
        <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-6 backdrop-blur">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <span>Vi Vu Air</span>
              <span>/</span>
              <span className="font-semibold text-vj-red">{currentNav?.group}</span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900">{currentNav?.label}</h1>
              <span className="hidden truncate text-xs text-slate-400 xl:inline">{currentNav?.desc}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Gateway :8900
            </span>
            <button type="button" onClick={() => onBackToHome()} className="adm-btn-ghost">
              <IconHome className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Trang chủ</span>
            </button>
            <button type="button" onClick={loadData} disabled={loading} className="adm-btn-ghost">
              <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-vj-red' : ''}`} />
              <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
            </button>
            <button type="button" onClick={handleLogout} className="adm-btn-danger">
              <IconLogout className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 min-w-0 overflow-y-auto p-6">
          <div className="mx-auto max-w-[1440px] space-y-5">
            {alert && (
              <Notice type={alert.type === 'error' ? 'error' : 'success'} onClose={() => setAlert(null)}>
                {alert.message}
              </Notice>
            )}

            {activeTab === 'dashboard' && (
              <DashboardPage
                flights={flights}
                airports={airports}
                bookings={bookings}
                users={users}
                onNavigate={navigateTab}
              />
            )}
            {activeTab === 'flights' && (
              <FlightsPage
                flights={flights}
                airports={airports}
                onRefresh={loadData}
                onViewSeats={handleViewSeats}
                notify={notify}
              />
            )}
            {activeTab === 'bookings' && (
              <BookingsPage bookings={bookings} onRefresh={loadData} notify={notify} />
            )}
            {activeTab === 'vouchers' && (
              <VouchersPage vouchers={vouchers} onRefresh={loadData} notify={notify} />
            )}
            {activeTab === 'users' && (
              <UsersPage
                users={users}
                bookings={bookings}
                currentAdminId={adminUser.id}
                onRefresh={loadData}
                notify={notify}
              />
            )}
            {activeTab === 'seats' && (
              <SeatsPage
                flights={flights}
                airports={airports}
                selectedFlightId={selectedFlightId}
                onSelectFlight={setSelectedFlightId}
                notify={notify}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
