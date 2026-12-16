import React, { useCallback, useEffect, useState } from 'react';
import { airportApi, bookingApi, flightApi, getErrorMessage, userApi } from '../../api/client';
import { Avatar, Notice } from '../../components/adminUi';
import AirportsPage from './AirportsPage';
import BookingsPage from './BookingsPage';
import DashboardPage from './DashboardPage';
import FlightsPage from './FlightsPage';
import LoginPage from './LoginPage';
import SeatsPage from './SeatsPage';
import UsersPage from './UsersPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: '📊', group: 'Tổng quan', desc: 'Số liệu chung của hệ thống bán vé' },
  { id: 'flights', label: 'Chuyến bay & Sync', icon: '✈️', group: 'Vận hành', desc: 'Lịch bay đồng bộ từ hãng bay (chỉ xem)' },
  { id: 'seats', label: 'Sơ đồ ghế', icon: '💺', group: 'Vận hành', desc: 'Xem và giữ/trả ghế của từng chuyến' },
  { id: 'airports', label: 'Sân bay', icon: '🛫', group: 'Vận hành', desc: 'Danh mục sân bay cất/hạ cánh' },
  { id: 'bookings', label: 'Đơn đặt vé', icon: '🎫', group: 'Kinh doanh', desc: 'Tra cứu và hủy đơn đặt vé' },
  { id: 'users', label: 'Người dùng', icon: '👥', group: 'Kinh doanh', desc: 'Tài khoản khách hàng và quản trị' },
];

const VALID_TABS = new Set(NAV_ITEMS.map((n) => n.id));

function getTabFromUrl() {
  const seg = window.location.pathname.replace(/^\/admin\/?/, '').split('/')[0];
  return VALID_TABS.has(seg) ? seg : 'dashboard';
}

// Trang quản trị Vi Vu Air: đăng nhập admin, điều hướng /admin/<tab> và các trang CMS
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
      const [flightsRes, airportsRes, bookingsRes, usersRes] = await Promise.allSettled([
        flightApi.getAll(),
        airportApi.getAll(),
        bookingApi.getAll(),
        userApi.getAll(),
      ]);

      if (flightsRes.status === 'fulfilled') setFlights(flightsRes.value || []);
      if (airportsRes.status === 'fulfilled') setAirports(airportsRes.value || []);
      if (bookingsRes.status === 'fulfilled') setBookings(bookingsRes.value || []);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value || []);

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
          className="fixed top-4 left-4 z-50 rounded-md bg-vj-red text-white px-4 py-2 text-xs font-bold shadow-lg hover:bg-vj-redDark transition"
        >
          ← Về trang chủ Vi Vu Air
        </button>
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);
  const groups = [...new Set(NAV_ITEMS.map((n) => n.group))];
  const counts = { flights: flights.length, bookings: bookings.length, users: users.length, airports: airports.length };

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Sidebar */}
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col bg-gradient-to-b from-slate-900 to-slate-950 text-slate-300">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-vj-red to-orange-500 text-lg font-bold text-white shadow-lg">
            ✈
          </div>
          <div>
            <div className="font-extrabold leading-tight text-white">Vi Vu Air</div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Sàn bán vé · Admin</div>
          </div>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-4">
          {groups.map((g) => (
            <div key={g}>
              <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">{g}</div>
              <div className="space-y-1">
                {NAV_ITEMS.filter((n) => n.group === g).map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigateTab(item.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'bg-vj-red text-white shadow-lg shadow-red-900/30'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="text-base">{item.icon}</span>
                        <span>{item.label}</span>
                      </span>
                      {counts[item.id] > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            active ? 'bg-white/25' : 'bg-white/10 text-slate-300'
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

        <div className="space-y-3 border-t border-white/10 p-4">
          <a
            href="/airline"
            className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <span>🏢 Cổng quản trị hãng bay</span>
            <span>→</span>
          </a>
          <div className="flex items-center gap-3">
            <Avatar name={adminUser.fullName} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{adminUser.fullName}</div>
              <div className="truncate text-[11px] text-slate-400">{adminUser.email}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-8 py-4 backdrop-blur">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-vj-red">{currentNav?.group}</div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{currentNav?.label}</h1>
            <p className="text-xs text-slate-500">{currentNav?.desc}</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => onBackToHome()} className="adm-btn-ghost">
              ← Trang chủ
            </button>
            <button onClick={loadData} disabled={loading} className="adm-btn-ghost">
              {loading ? 'Đang tải...' : '↻ Làm mới'}
            </button>
            <button onClick={handleLogout} className="adm-btn-danger">
              Đăng xuất
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-5 overflow-y-auto p-8">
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
          {activeTab === 'users' && <UsersPage users={users} bookings={bookings} />}
          {activeTab === 'airports' && (
            <AirportsPage airports={airports} flights={flights} onRefresh={loadData} notify={notify} />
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
        </main>
      </div>
    </div>
  );
}
