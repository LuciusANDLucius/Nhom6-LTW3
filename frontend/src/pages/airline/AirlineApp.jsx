import React, { useEffect, useState } from 'react';
import { AIRLINE_UNAUTHORIZED_EVENT, airlineAuth } from '../../api/airlineClient';
import { Avatar } from '../../components/adminUi';
import AirlineAuditPage from './AirlineAuditPage';
import AirlineFlightsPage from './AirlineFlightsPage';
import AirlineLogin from './AirlineLogin';
import AirlineUsersPage from './AirlineUsersPage';

const TABS = [
  { id: 'flights', label: 'Chuyến bay', icon: '✈️', desc: 'Tạo, sửa, hoãn, hủy chuyến — sàn nhận thay đổi ngay' },
  { id: 'audit', label: 'Nhật ký thao tác', icon: '📋', desc: 'Lịch sử thao tác của nhân viên hãng' },
  { id: 'users', label: 'Tài khoản', icon: '👤', desc: 'Quản lý nhân viên được đăng nhập cổng này' },
];

// Cổng quản trị của HÃNG BAY (/airline): đăng nhập riêng, gọi thẳng airline-api.
// Tách khỏi trang admin của sàn (/admin): sàn chỉ đồng bộ dữ liệu từ hãng, không tự sửa lịch bay.
export default function AirlineApp({ onBackToHome }) {
  const [user, setUser] = useState(() => airlineAuth.currentUser());
  const [tab, setTab] = useState('flights');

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

  if (!user) {
    return <AirlineLogin onLoginSuccess={setUser} onBackToHome={onBackToHome} />;
  }

  const current = TABS.find((t) => t.id === tab);

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col bg-gradient-to-b from-slate-900 to-slate-950 text-slate-300">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-vj-red to-orange-500 text-lg font-bold text-white shadow-lg">
            ✈
          </div>
          <div>
            <div className="font-extrabold leading-tight text-white">Vi Vu Air</div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Cổng hãng bay</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Quản lý</div>
          {TABS.map((t) => (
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
              {t.label}
            </button>
          ))}
        </nav>

        <div className="space-y-3 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={onBackToHome}
            className="flex w-full items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <span>← Về trang chủ</span>
          </button>
          <div className="flex items-center gap-3">
            <Avatar name={user.fullName || user.email} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{user.fullName || 'Nhân viên hãng'}</div>
              <div className="truncate text-[11px] text-slate-400">{user.email}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-8 py-4 backdrop-blur">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-vj-red">Cổng quản trị hãng bay</div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{current?.label}</h1>
            <p className="text-xs text-slate-500">{current?.desc}</p>
          </div>
          <button type="button" onClick={handleLogout} className="adm-btn-danger">
            Đăng xuất
          </button>
        </header>

        <main className="flex-1 space-y-5 overflow-y-auto p-8">
          {tab === 'flights' && <AirlineFlightsPage />}
          {tab === 'audit' && <AirlineAuditPage />}
          {tab === 'users' && <AirlineUsersPage currentEmail={user.email} />}
        </main>
      </div>
    </div>
  );
}
