import React, { useEffect, useMemo, useState } from 'react';
import { AIRLINE_UNAUTHORIZED_EVENT, airlineAuth } from '../../api/airlineClient';
import { Avatar, StatusBadge } from '../../components/adminUi';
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
    icon: '📊',
    desc: 'Dashboard khai thác ngày/tháng, tiến trình bay, đội tàu bay và check-in',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'fleet',
    label: 'Đội tàu bay & Lịch',
    icon: '🛫',
    desc: 'Lịch trình hằng ngày & hằng tháng của từng máy bay tới 10/02/2027',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'flights',
    label: 'Chuyến bay',
    icon: '✈️',
    desc: 'Điều hành lịch bay, hoãn/hủy và tiến trình khai thác (sàn quyết định giá bán + phí + thuế)',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'seats',
    label: 'Sơ đồ ghế',
    icon: '💺',
    desc: 'Quản lý tồn kho & trạng thái ghế của hãng bay (tự đồng bộ sang Sàn)',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR', 'CHECKIN_STAFF'],
  },
  {
    id: 'checkin',
    label: 'Quầy Check-in hãng',
    icon: '🪪',
    desc: 'Thủ tục check-in tại quầy hãng, cấp thẻ lên máy bay và xác nhận lên tàu bay',
    roles: ['AIRLINE_ADMIN', 'CHECKIN_STAFF'],
  },
  {
    id: 'audit',
    label: 'Nhật ký thao tác',
    icon: '📋',
    desc: 'Lịch sử điều hành và thao tác của nhân viên hãng',
    roles: ['AIRLINE_ADMIN', 'FLIGHT_OPERATOR'],
  },
  {
    id: 'users',
    label: 'Tài khoản & Vai trò',
    icon: '👤',
    desc: 'Phân quyền AIRLINE_ADMIN, FLIGHT_OPERATOR và CHECKIN_STAFF',
    roles: ['AIRLINE_ADMIN'],
  },
];

// Cổng quản trị của HÃNG BAY (/airline): đăng nhập riêng, phân quyền rõ theo vai trò, gọi thẳng airline-api.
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

  // Token hết hạn: airlineClient đã xóa phiên, quay về màn đăng nhập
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
  const canOperate = user.role === 'AIRLINE_ADMIN' || user.role === 'FLIGHT_OPERATOR';

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-100">
      <aside className="flex h-full w-60 shrink-0 flex-col bg-gradient-to-b from-slate-900 to-slate-950 text-slate-300">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-vj-red to-orange-500 text-lg font-bold text-white shadow-lg">
            ✈
          </div>
          <div>
            <div className="font-extrabold leading-tight text-white">Vi Vu Air</div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Cổng hãng bay</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Vận hành hãng
          </div>
          {allowedTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                tab === t.id
                  ? 'bg-vj-red text-white shadow-lg shadow-red-900/30'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="text-base">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        <div className="space-y-2.5 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={onOpenPublicCheckIn}
            className="flex w-full items-center justify-between rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
          >
            <span>🪪 Online Check-in hãng</span>
            <span>→</span>
          </button>
          <button
            type="button"
            onClick={onBackToHome}
            className="flex w-full items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <span>← Về sàn đặt vé</span>
          </button>
          <div className="flex items-center gap-3 pt-1">
            <Avatar name={user.fullName || user.email} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{user.fullName || 'Nhân viên hãng'}</div>
              <div className="truncate text-[11px] text-slate-400">{user.email}</div>
              <div className="mt-1">
                <StatusBadge status={user.role} />
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-vj-red">
              Cổng quản trị hãng bay · {user.role}
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{current?.label}</h1>
            <p className="text-xs text-slate-500">{current?.desc}</p>
          </div>
          <button type="button" onClick={handleLogout} className="adm-btn-danger">
            Đăng xuất
          </button>
        </header>

        <main className="flex-1 min-w-0 space-y-5 overflow-y-auto p-6">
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
          {tab === 'checkin' && <AirlineStaffCheckInPage />}
          {tab === 'audit' && <AirlineAuditPage />}
          {tab === 'users' && <AirlineUsersPage currentEmail={user.email} />}
        </main>
      </div>
    </div>
  );
}
