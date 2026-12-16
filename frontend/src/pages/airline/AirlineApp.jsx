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
  IconShield,
  IconSliders,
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
import { LiveAviationClock } from './AirlineUi';
import AirlineUsersPage from './AirlineUsersPage';

const ALL_TABS = [
  {
    id: 'dashboard',
    label: 'Tổng quan OCC',
    group: 'Giám sát',
    Icon: IconDashboard,
    desc: 'Chỉ số OTP ngày/tháng, tiến trình khai thác trực tiếp, đội tàu bay và check-in',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'fleet',
    label: 'Đội tàu bay & Bảo dưỡng',
    group: 'Điều hành bay (OCC)',
    Icon: IconCalendar,
    desc: 'Hồ sơ tàu bay (ACTIVE/MAINTENANCE/AOG), lịch bảo dưỡng & xoay vòng ngày/tháng tới 10/02/2027',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'flights',
    label: 'Lịch bay & Điều hành',
    group: 'Điều hành bay (OCC)',
    Icon: IconPlane,
    desc: 'Lịch bay định kỳ, bản nháp DRAFT, đổi tàu bay (Swap), cảnh báo delay dây chuyền & ATD/ATA',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'seats',
    label: 'Tồn kho & Sơ đồ ghế',
    group: 'Điều hành bay (OCC)',
    Icon: IconSeat,
    desc: 'Nguồn sự thật ghế tàu bay A320, bảo vệ ghế đã có khách và đồng bộ sang Sàn qua RabbitMQ',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'checkin',
    label: 'Quầy Check-in (DCS)',
    group: 'Mặt đất & Hành khách',
    Icon: IconTicket,
    desc: 'Cân hành lý & quá cước, Bag Tag, dịch vụ đặc biệt SSR, đổi ghế, quét thẻ & chốt chuyến PPBM',
    roles: ['AIRLINE_ADMIN', 'CHECKIN_STAFF'],
  },
  {
    id: 'audit',
    label: 'Nhật ký vận hành',
    group: 'Quản trị hệ thống',
    Icon: IconFile,
    desc: 'Truy vết toàn bộ thao tác điều hành OCC, check-in DCS và thay đổi phân quyền nhân sự',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR'],
  },
  {
    id: 'users',
    label: 'Nhân viên & Phân quyền',
    group: 'Quản trị hệ thống',
    Icon: IconUsers,
    desc: 'Quản lý vai trò nhân sự hãng, phạm vi trạm sân bay (stationCode) & khóa mềm tài khoản',
    roles: ['AIRLINE_ADMIN'],
  },
];

// Cổng quản trị & điều hành HÃNG BAY (/airline) — App Shell chuẩn UI/UX Pro Max (Swiss Aviation OCC & DCS)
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

  // Đồng bộ lại phiên đăng nhập từ /v1/auth/me một lần lúc tải trang để cập nhật vai trò/trạm/trạng thái khóa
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
    <div className="flex h-full flex-col bg-[#0B1736] text-slate-300">
      {/* Đầu sidebar: Định danh Hãng bay Vi Vu Air OCC */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
        <button
          type="button"
          onClick={() => selectTab('dashboard')}
          className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#14244D] px-3 py-2 text-left transition hover:border-sky-400/40 hover:bg-[#192D5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <div className="min-w-0">
            <img src="/images/logo-vivuair.png" alt="Vi Vu Air" className="h-6 w-auto object-contain" />
            <div className="mt-1 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
              OCC · DCS Control
            </div>
          </div>
          <span className="shrink-0 rounded-md bg-[#E1251B] px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-wider text-white">
            HÃNG
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Đóng menu điều hướng"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <IconClose className="h-4 w-4" />
        </button>
      </div>

      {/* Điều hướng theo nhóm nghiệp vụ */}
      <nav aria-label="Điều hướng cổng hãng bay" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((g) => (
          <div key={g}>
            <div className="mb-1.5 px-3 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400/80">
              {g}
            </div>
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
                      className={`group relative flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                        active
                          ? 'bg-[#1E3A8A] text-white shadow-sm ring-1 ring-sky-400/30'
                          : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      {active && (
                        <span
                          className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-[#EA580C]"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition ${
                          active
                            ? 'bg-white/15 text-sky-200'
                            : 'bg-white/[0.04] text-slate-400 group-hover:bg-white/10 group-hover:text-sky-200'
                        }`}
                        aria-hidden="true"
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

      {/* Chân sidebar: chuyển cổng & hồ sơ nhân sự */}
      <div className="space-y-2 border-t border-white/10 bg-[#081129] p-3.5">
        {onOpenPublicCheckIn && (
          <button
            type="button"
            onClick={onOpenPublicCheckIn}
            className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-orange-400/30 bg-[#EA580C]/15 px-3 py-2 text-xs font-semibold text-orange-200 transition hover:bg-[#EA580C]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            <span className="flex items-center gap-2">
              <IconTicket className="h-4 w-4 text-orange-300" />
              <span>Online Check-in khách</span>
            </span>
            <IconExternal className="h-3.5 w-3.5 opacity-80" />
          </button>
        )}
        <a
          href="/admin"
          className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <span className="flex items-center gap-2">
            <IconBuilding className="h-4 w-4 text-sky-400" />
            <span>Quản trị Sàn vé (/admin)</span>
          </span>
          <IconExternal className="h-3.5 w-3.5 opacity-70" />
        </a>

        <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#112046] px-3 py-2.5">
          <Avatar name={user.fullName || user.email} size="h-8 w-8" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold text-white">{user.fullName || 'Nhân viên hãng'}</div>
            <div className="truncate font-mono text-[10px] text-slate-400">{user.email}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <StatusBadge status={user.role} />
              {user.stationCode && user.stationCode !== 'ALL' && (
                <Badge tone="amber">Trạm {user.stationCode}</Badge>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F3F6FA] text-slate-900">
      {/* Skip-to-content link cho điều hướng bàn phím (WCAG 2.2) */}
      <a
        href="#airline-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[#1E3A8A] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:shadow-lg"
      >
        Bỏ qua đến nội dung chính
      </a>

      {/* Sidebar Desktop cố định (256px) */}
      <aside className="hidden h-full w-64 shrink-0 border-r border-slate-800 lg:block">{SidebarInner}</aside>

      {/* Sidebar Drawer trên màn hình nhỏ (< 1024px) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-[2px] lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="h-full w-72 max-w-[85vw] shadow-2xl">{SidebarInner}</aside>
        </div>
      )}

      {/* Vùng làm việc bên phải */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar Swiss Operations (56px) */}
        <header className="z-20 flex min-h-[60px] shrink-0 items-center justify-between gap-3 border-b border-[#D9E2EC] bg-white px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu điều hướng"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <IconSliders className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <span className="font-mono font-bold text-[#1E3A8A]">VI VU AIR</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-slate-700">{current?.group}</span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <h1 className="shrink-0 whitespace-nowrap text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  {current?.label}
                </h1>
                <span className="hidden truncate text-xs text-slate-500 2xl:inline">{current?.desc}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LiveAviationClock />
            <span className="hidden items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800 md:inline-flex">
              <IconShield className="h-3.5 w-3.5 text-emerald-600" />
              :8084 LIVE
              {user.stationCode && user.stationCode !== 'ALL' ? ` · ${user.stationCode}` : ''}
            </span>
            <button type="button" onClick={onBackToHome} className="occ-btn-ghost">
              <IconHome className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sàn bán vé</span>
            </button>
            <button type="button" onClick={handleLogout} className="occ-btn-danger">
              <IconLogout className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main id="airline-main-content" className="flex-1 min-w-0 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="mx-auto max-w-[1440px] space-y-5">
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
