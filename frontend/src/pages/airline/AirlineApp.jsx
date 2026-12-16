import React, { useEffect, useMemo, useState } from 'react';
import { AIRLINE_UNAUTHORIZED_EVENT, airlineAuth } from '../../api/airlineClient';
import {
  IconBuilding,
  IconCalendar,
  IconDashboard,
  IconExternal,
  IconFile,
  IconHome,
  IconLogout,
  IconPlane,
  IconSeat,
  IconShield,
  IconTicket,
  IconUsers,
} from '../../components/adminIcons';
import { Avatar, Badge, StatusBadge } from '../../components/adminUi';
import AirlineAuditPage from './AirlineAuditPage';
import AirlineDashboardPage from './AirlineDashboardPage';
import AirlineFleetPage from './AirlineFleetPage';
import AirlineFlightsPage from './AirlineFlightsPage';
import AirlineLogin from './AirlineLogin';
import AirlineSeatsPage from './AirlineSeatsPage';
import AirlineStaffCheckInPage from './AirlineStaffCheckInPage';
import AirlineUsersPage from './AirlineUsersPage';

const ALL_TABS = [
  {
    id: 'dashboard',
    label: 'Tổng quan hãng',
    group: 'Tổng quan',
    Icon: IconDashboard,
    desc: 'Dashboard khai thác ngày/tháng, tiến trình bay, đội tàu bay và check-in',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'fleet',
    label: 'Đội tàu bay & Bảo dưỡng',
    group: 'Điều hành OCC',
    Icon: IconCalendar,
    desc: 'Quản lý tàu bay (ACTIVE/AOG), lịch bảo dưỡng & lịch khai thác ngày/tháng tới 10/02/2027',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'flights',
    label: 'Chuyến bay & Lịch bay',
    group: 'Điều hành OCC',
    Icon: IconPlane,
    desc: 'Điều hành lịch bay, tạo lịch định kỳ, bản nháp DRAFT, đổi tàu bay & tiến trình ATD/ATA',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'seats',
    label: 'Sơ đồ ghế hãng',
    group: 'Điều hành OCC',
    Icon: IconSeat,
    desc: 'Nguồn sự thật tồn kho ghế, bảo vệ ghế đã có khách và đồng bộ sang Sàn qua RabbitMQ',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'checkin',
    label: 'Quầy Check-in (DCS)',
    group: 'Mặt đất & Hành khách',
    Icon: IconTicket,
    desc: 'Thủ tục quầy (cân hành lý, Bag Tag, quá cước, SSR), đổi ghế, quét thẻ & chốt chuyến',
    roles: ['AIRLINE_ADMIN', 'CHECKIN_STAFF'],
  },
  {
    id: 'audit',
    label: 'Nhật ký vận hành',
    group: 'Hệ thống hãng',
    Icon: IconFile,
    desc: 'Lịch sử điều hành OCC, đổi tàu bay, check-in và phân quyền nhân viên hãng',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR'],
  },
  {
    id: 'users',
    label: 'Nhân viên & Phân quyền',
    group: 'Hệ thống hãng',
    Icon: IconUsers,
    desc: 'Phân quyền vai trò, gán sân bay công tác (stationCode) & khóa mềm tài khoản',
    roles: ['AIRLINE_ADMIN'],
  },
];

// Cổng quản trị của HÃNG BAY (/airline): đăng nhập riêng, phân quyền theo vai trò & sân bay, gọi thẳng airline-api (:8084).
export default function AirlineApp({ onBackToHome, onOpenPublicCheckIn }) {
  const [user, setUser] = useState(() => airlineAuth.currentUser());
  const [tab, setTab] = useState('dashboard');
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

  // Đồng bộ lại thông tin user (stationCode, role, status) khi mở lại trang
  useEffect(() => {
    if (!user) return;
    airlineAuth
      .me()
      .then((fresh) => setUser(fresh))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Token hết hạn hoặc bị khóa: airlineClient đã xóa phiên, quay về màn đăng nhập
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener(AIRLINE_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(AIRLINE_UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const handleLogout = () => {
    airlineAuth.logout();
    setUser(null);
  };

  const handleOpenAircraft = (aircraftCode, view, dateOrMonth) => {
    setFleetNav({
      aircraft: aircraftCode,
      view,
      date: view === 'daily' ? dateOrMonth : null,
      month: view === 'monthly' ? dateOrMonth : null,
    });
    setTab('fleet');
  };

  const handleOpenSeats = (flightNumber, date) => {
    setSeatNav({ flightNumber, date });
    setTab('seats');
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

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F7F8FC] text-slate-800">
      {/* Sidebar — Aviation Navy & Crimson */}
      <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-slate-300">
        <div className="border-b border-white/10 px-4 py-4">
          <button
            type="button"
            onClick={() => setTab('dashboard')}
            className="flex w-full items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-vj-red to-rose-600 px-3.5 py-2.5 text-left shadow-md shadow-rose-950/40 transition hover:brightness-105"
          >
            <div className="min-w-0">
              <img src="/images/logo-vivuair.png" alt="Vi Vu Air" className="h-7 w-auto object-contain" />
              <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-100">
                Hãng bay · OCC & DCS
              </div>
            </div>
            <span className="shrink-0 rounded-lg bg-white/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
              Airline
            </span>
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {groups.map((g) => (
            <div key={g}>
              <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">{g}</div>
              <div className="space-y-1">
                {allowedTabs
                  .filter((t) => t.group === g)
                  .map((t) => {
                    const active = tab === t.id;
                    const NavIcon = t.Icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${
                          active
                            ? 'bg-gradient-to-r from-vj-red to-rose-600 text-white shadow-md shadow-rose-950/40'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-white'
                          }`}
                        >
                          <NavIcon className="h-4 w-4" />
                        </span>
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-2 border-t border-white/10 bg-slate-950/50 p-3.5">
          {onOpenPublicCheckIn && (
            <button
              type="button"
              onClick={onOpenPublicCheckIn}
              className="flex w-full items-center justify-between rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
            >
              <span className="flex items-center gap-2">
                <IconTicket className="h-4 w-4" />
                <span>Online Check-in khách</span>
              </span>
              <IconExternal className="h-3.5 w-3.5 opacity-80" />
            </button>
          )}
          <a
            href="/admin"
            className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <span className="flex items-center gap-2">
              <IconBuilding className="h-4 w-4 text-rose-400" />
              <span>Quản trị sàn vé (/admin)</span>
            </span>
            <IconExternal className="h-3.5 w-3.5 opacity-70" />
          </a>

          <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10">
            <Avatar name={user.fullName || user.email} size="h-8 w-8" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-white">{user.fullName || 'Nhân viên hãng'}</div>
              <div className="truncate text-[11px] text-slate-400">{user.email}</div>
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <StatusBadge status={user.role} />
                {user.stationCode && user.stationCode !== 'ALL' && (
                  <Badge tone="amber">Trạm {user.stationCode}</Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-6 backdrop-blur">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <span>Vi Vu Air</span>
              <span>/</span>
              <span className="font-semibold text-vj-red">{current?.group}</span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900">{current?.label}</h1>
              <span className="hidden truncate text-xs text-slate-400 xl:inline">{current?.desc}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 md:inline-flex">
              <IconShield className="h-3.5 w-3.5" />
              Airline API :8084
              {user.stationCode && user.stationCode !== 'ALL' ? ` · Trạm ${user.stationCode}` : ''}
            </span>
            <button type="button" onClick={onBackToHome} className="adm-btn-ghost">
              <IconHome className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sàn bán vé</span>
            </button>
            <button type="button" onClick={handleLogout} className="adm-btn-danger">
              <IconLogout className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-y-auto p-6">
          <div className="mx-auto max-w-[1440px] space-y-5">
            {tab === 'dashboard' && (
              <AirlineDashboardPage onOpenAircraft={handleOpenAircraft} onNavigate={setTab} />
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
