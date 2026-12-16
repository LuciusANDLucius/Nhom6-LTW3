import React, { useEffect, useMemo, useState } from 'react';
import { AIRLINE_UNAUTHORIZED_EVENT, airlineAuth } from '../../api/airlineClient';
import {
  IconBuilding,
  IconCalendar,
  IconClose,
  IconDashboard,
  IconExternal,
  IconFile,
  IconHome,
  IconLogout,
  IconPlane,
  IconSeat,
  IconSliders,
  IconTicket,
  IconUsers,
} from '../../components/adminIcons';
import { Avatar } from '../../components/adminUi';
import AirlineAuditPage from './AirlineAuditPage';
import AirlineDashboardPage from './AirlineDashboardPage';
import AirlineFleetPage from './AirlineFleetPage';
import AirlineFlightsPage from './AirlineFlightsPage';
import AirlineLogin from './AirlineLogin';
import AirlineSeatsPage from './AirlineSeatsPage';
import AirlineStaffCheckInPage from './AirlineStaffCheckInPage';
import AirlineUsersPage from './AirlineUsersPage';

const ROLE_LABEL = {
  AIRLINE_ADMIN: 'Quản trị hãng',
  FLIGHT_OPERATOR: 'Điều hành bay',
  CHECKIN_STAFF: 'Nhân viên Check-in',
};

const ALL_TABS = [
  {
    id: 'dashboard',
    label: 'Tổng quan',
    group: 'Vận hành',
    Icon: IconDashboard,
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'flights',
    label: 'Lịch bay',
    group: 'Vận hành',
    Icon: IconPlane,
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'fleet',
    label: 'Đội tàu bay',
    group: 'Vận hành',
    Icon: IconCalendar,
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'seats',
    label: 'Sơ đồ ghế',
    group: 'Vận hành',
    Icon: IconSeat,
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'checkin',
    label: 'Quầy Check-in',
    group: 'Vận hành',
    Icon: IconTicket,
    roles: ['AIRLINE_ADMIN', 'CHECKIN_STAFF'],
  },
  {
    id: 'audit',
    label: 'Nhật ký',
    group: 'Hệ thống',
    Icon: IconFile,
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR'],
  },
  {
    id: 'users',
    label: 'Nhân viên',
    group: 'Hệ thống',
    Icon: IconUsers,
    roles: ['AIRLINE_ADMIN'],
  },
];

// Cổng quản trị & điều hành HÃNG BAY (/airline) — Giao diện tối giản, thoáng, tập trung vào tác vụ
export default function AirlineApp({ onBackToHome, onOpenPublicCheckIn }) {
  const [user, setUser] = useState(() => airlineAuth.currentUser());
  const [tab, setTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [fleetNav, setFleetNav] = useState({ aircraft: 'VN-A601', view: 'daily', date: null, month: null });
  const [seatNav, setSeatNav] = useState({ date: null, flightNumber: null });

  const allowedTabs = useMemo(() => {
    const role = user?.role || 'AIRLINE_ADMIN';
    return ALL_TABS.filter((t) => t.roles.includes(role));
  }, [user]);

  useEffect(() => {
    if (user && !allowedTabs.some((t) => t.id === tab)) {
      setTab(allowedTabs[0]?.id || 'dashboard');
    }
  }, [user, allowedTabs, tab]);

  const hasSession = Boolean(user);
  useEffect(() => {
    if (!hasSession) return;
    let active = true;
    airlineAuth
      .me()
      .then((fresh) => {
        if (active && fresh) setUser(fresh);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [hasSession]);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener(AIRLINE_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(AIRLINE_UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const handleLogout = () => {
    airlineAuth.logout();
    setUser(null);
  };

  const selectTab = (nextTab) => {
    setTab(nextTab);
    setMobileMenuOpen(false);
  };

  const handleOpenAircraft = (aircraftCode, view, dateOrMonth) => {
    setFleetNav({
      aircraft: aircraftCode,
      view,
      date: view === 'daily' ? dateOrMonth : null,
      month: view === 'monthly' ? dateOrMonth : null,
    });
    selectTab('fleet');
  };

  const handleOpenSeats = (flightNumber, date) => {
    setSeatNav({ flightNumber, date });
    selectTab('seats');
  };

  if (!user) {
    return (
      <AirlineLogin
        onLoginSuccess={setUser}
        onBackToHome={onBackToHome}
        onOpenPublicCheckIn={onOpenPublicCheckIn}
      />
    );
  }

  const current = allowedTabs.find((t) => t.id === tab) || allowedTabs[0];
  const groups = [...new Set(allowedTabs.map((t) => t.group))];
  const isAdmin = user.role === 'AIRLINE_ADMIN';
  const canOperate = isAdmin || user.role === 'FLIGHT_OPERATOR';

  const SidebarInner = (
    <div className="flex h-full flex-col bg-white text-slate-700">
      {/* Logo gọn gàng */}
      <div className="flex h-14 items-center justify-between border-b border-slate-100 px-5">
        <button
          type="button"
          onClick={() => selectTab('dashboard')}
          className="flex cursor-pointer items-center gap-2.5 text-left focus-visible:outline-none"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1E3A8A] text-white">
            <IconPlane className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-bold tracking-tight text-slate-900">
            Vi Vu <span className="text-[#1E3A8A]">Air</span>
          </span>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
            OCC
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Đóng menu"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <IconClose className="h-4 w-4" />
        </button>
      </div>

      {/* Điều hướng chính */}
      <nav aria-label="Điều hướng cổng hãng bay" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {groups.map((g) => (
          <div key={g}>
            <div className="mb-1.5 px-3 text-[11px] font-medium text-slate-400">{g}</div>
            <div className="space-y-0.5">
              {allowedTabs
                .filter((t) => t.group === g)
                .map((t) => {
                  const active = tab === t.id;
                  const NavIcon = t.Icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => selectTab(t.id)}
                      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]/30 ${
                        active
                          ? 'bg-[#EFF6FF] font-semibold text-[#1E3A8A]'
                          : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <NavIcon
                        className={`h-4 w-4 shrink-0 ${active ? 'text-[#1E3A8A]' : 'text-slate-400'}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      {/* Liên kết phụ & tài khoản hiện tại */}
      <div className="border-t border-slate-100 px-3 py-3">
        <div className="space-y-0.5 pb-3">
          {onOpenPublicCheckIn && (
            <button
              type="button"
              onClick={onOpenPublicCheckIn}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <span className="flex items-center gap-2">
                <IconTicket className="h-3.5 w-3.5 text-slate-400" />
                <span>Online Check-in</span>
              </span>
              <IconExternal className="h-3 w-3 opacity-60" />
            </button>
          )}
          <a
            href="/admin"
            className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <span className="flex items-center gap-2">
              <IconBuilding className="h-3.5 w-3.5 text-slate-400" />
              <span>Quản trị Sàn vé</span>
            </span>
            <IconExternal className="h-3 w-3 opacity-60" />
          </a>
        </div>

        <div className="flex items-center gap-2.5 border-t border-slate-100 px-2 pt-3">
          <Avatar name={user.fullName || user.email} size="h-8 w-8" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-slate-900">{user.fullName || 'Nhân viên'}</div>
            <div className="truncate text-[11px] text-slate-500">
              {ROLE_LABEL[user.role] || user.role}
              {user.stationCode && user.stationCode !== 'ALL' ? ` · ${user.stationCode}` : ''}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F8FAFC] text-slate-900">
      <a
        href="#airline-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[#1E3A8A] focus:px-4 py-2 text-xs font-semibold text-white"
      >
        Bỏ qua đến nội dung chính
      </a>

      {/* Sidebar Desktop gọn 240px */}
      <aside className="hidden h-full w-60 shrink-0 border-r border-slate-200/80 lg:block">{SidebarInner}</aside>

      {/* Sidebar Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="h-full w-64 max-w-[85vw] shadow-xl">{SidebarInner}</aside>
        </div>
      )}

      {/* Nội dung chính */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <IconSliders className="h-4 w-4" />
            </button>
            <h1 className="whitespace-nowrap text-base font-semibold tracking-tight text-slate-900">
              {current?.label}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <IconHome className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sàn bán vé</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <IconLogout className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main id="airline-main-content" className="min-w-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          <div className="mx-auto max-w-[1280px] space-y-6">
            {tab === 'dashboard' && (
              <AirlineDashboardPage onOpenAircraft={handleOpenAircraft} onNavigate={selectTab} />
            )}
            {tab === 'fleet' && (
              <AirlineFleetPage
                initialAircraft={fleetNav.aircraft}
                initialView={fleetNav.view}
                initialDate={fleetNav.date}
                initialMonth={fleetNav.month}
                canOperate={canOperate}
                isAdmin={isAdmin}
              />
            )}
            {tab === 'flights' && <AirlineFlightsPage canOperate={canOperate} onViewSeats={handleOpenSeats} />}
            {tab === 'seats' && (
              <AirlineSeatsPage
                initialDate={seatNav.date}
                initialFlightNumber={seatNav.flightNumber}
                canOperate={canOperate}
              />
            )}
            {tab === 'checkin' && <AirlineStaffCheckInPage user={user} />}
            {tab === 'audit' && <AirlineAuditPage />}
            {tab === 'users' && <AirlineUsersPage currentEmail={user.email} />}
          </div>
        </main>
      </div>
    </div>
  );
}
