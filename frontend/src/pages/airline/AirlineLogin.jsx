import React, { useState } from 'react';
import { airlineAuth, getAirlineError } from '../../api/airlineClient';
import {
  IconAlert,
  IconCheckCircle,
  IconExternal,
  IconHome,
  IconPlane,
  IconShield,
  IconSliders,
  IconTicket,
} from '../../components/adminIcons';

const DEMO_ROLES = [
  {
    role: 'Quản trị hãng',
    code: 'AIRLINE_ADMIN',
    email: 'admin@vivuair.vn',
    pass: 'airline123',
    desc: 'Toàn quyền OCC, đội tàu bay, DCS & nhân sự',
  },
  {
    role: 'Điều hành bay',
    code: 'FLIGHT_OPERATOR',
    email: 'operator@vivuair.vn',
    pass: 'operator123',
    desc: 'Lịch bay, bảo dưỡng, swap tàu & tiến trình bay',
  },
  {
    role: 'Quầy Check-in',
    code: 'CHECKIN_STAFF',
    email: 'checkin@vivuair.vn',
    pass: 'checkin123',
    desc: 'Thủ tục DCS, cân hành lý, quét thẻ & chốt chuyến',
  },
];

// Màn hình đăng nhập nhân viên Hãng bay — thiết kế Split-Screen Swiss Aviation OCC (UI/UX Pro Max)
export default function AirlineLogin({ onLoginSuccess, onBackToHome, onOpenPublicCheckIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await airlineAuth.login(email.trim(), password);
      onLoginSuccess(user);
    } catch (err) {
      setError(getAirlineError(err));
    } finally {
      setLoading(false);
    }
  };

  const applyDemo = (demo) => {
    setEmail(demo.email);
    setPassword(demo.pass);
    setError('');
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F3F6FA] lg:grid-cols-12">
      {/* Cột trái: Bảng định danh Trung tâm Điều hành Hãng bay (OCC & DCS) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0B1736] p-10 text-slate-200 lg:col-span-5 lg:flex xl:col-span-5">
        {/* Lưới tọa độ hàng không tinh giản */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #93C5FD 1px, transparent 1px), linear-gradient(to bottom, #93C5FD 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2563EB]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#EA580C]/15 blur-3xl" />

        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 backdrop-blur-sm">
            <img src="/images/logo-vivuair.png" alt="Vi Vu Air" className="h-7 w-auto object-contain" />
            <span className="h-5 w-px bg-white/20" aria-hidden="true" />
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-sky-300">
              OCC · DCS Portal
            </span>
          </div>

          <div className="space-y-3 pt-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              AIRLINE-API :8084 · HỆ THỐNG ĐỘC LẬP
            </div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
              Trung tâm Điều hành Khai thác &amp; Thủ tục Hãng bay
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-slate-300">
              Hệ thống nội bộ tách biệt hoàn toàn khỏi Sàn bán vé. Hãng bay trực tiếp quản trị đội tàu bay, lịch bay
              định kỳ, tồn kho ghế nguồn sự thật và quầy thủ tục DCS.
            </p>
          </div>

          {/* 3 trụ cột nghiệp vụ */}
          <div className="grid grid-cols-1 gap-3 pt-2">
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/25 text-sky-300">
                <IconPlane className="h-4 w-4" />
              </span>
              <div className="text-xs">
                <div className="font-bold text-white">OCC · Điều hành &amp; Đội tàu bay</div>
                <div className="mt-0.5 text-slate-400">
                  Ràng buộc quay đầu 35 phút, cảnh báo delay dây chuyền, Aircraft Swap &amp; AOG/Bảo dưỡng.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                <IconTicket className="h-4 w-4" />
              </span>
              <div className="text-xs">
                <div className="font-bold text-white">DCS · Quầy Check-in &amp; Cửa khởi hành</div>
                <div className="mt-0.5 text-slate-400">
                  Cân hành lý, tự tính quá cước, cấp Bag Tag, quét thẻ lên tàu và kiểm tra an ninh PPBM.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
                <IconSliders className="h-4 w-4" />
              </span>
              <div className="text-xs">
                <div className="font-bold text-white">RBAC · Phân quyền vai trò &amp; trạm sân bay</div>
                <div className="mt-0.5 text-slate-400">
                  Tách biệt quyền Quản trị hãng, Điều hành bay và Nhân viên quầy theo từng sân bay (SGN/HAN/DAD/PQC).
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-5 text-xs text-slate-400">
          <span className="font-mono">VI VU AIR OPERATIONS CONTROL</span>
          <span>Sàn bán vé quản lý giá + thuế tại /admin</span>
        </div>
      </aside>

      {/* Cột phải: Biểu mẫu đăng nhập chuẩn Swiss High-Contrast */}
      <main className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          {/* Header mobile */}
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2 rounded-xl bg-[#0B1736] px-3 py-2">
              <img src="/images/logo-vivuair.png" alt="Vi Vu Air" className="h-6 w-auto" />
              <span className="font-mono text-[11px] font-bold text-sky-300">OCC · DCS</span>
            </div>
            <button type="button" onClick={onBackToHome} className="occ-btn-ghost text-xs">
              <IconHome className="h-3.5 w-3.5" />
              <span>Về sàn vé</span>
            </button>
          </div>

          <div className="occ-card p-7 sm:p-8">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-[#EFF6FF] px-2.5 py-1 font-mono text-[11px] font-bold text-[#1E3A8A]">
                <IconShield className="h-3.5 w-3.5" />
                XÁC THỰC NHÂN VIÊN HÃNG BAY
              </div>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">Đăng nhập Cổng Hãng</h2>
              <p className="mt-1 text-xs text-slate-600">
                Sử dụng tài khoản nội bộ <code className="font-mono font-semibold text-slate-800">airline_users</code> để
                truy cập bảng điều hành.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="airline-login-email" className="occ-label">
                  Email nhân viên
                </label>
                <input
                  id="airline-login-email"
                  type="email"
                  required
                  autoFocus
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@vivuair.vn"
                  className="occ-input w-full py-2.5"
                />
              </div>

              <div>
                <label htmlFor="airline-login-password" className="occ-label">
                  Mật khẩu
                </label>
                <input
                  id="airline-login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu nội bộ..."
                  className="occ-input w-full py-2.5"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                >
                  <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" disabled={loading} className="occ-btn-primary w-full py-2.5 text-sm">
                {loading ? 'Đang xác thực...' : 'Đăng nhập hệ thống OCC'}
              </button>
            </form>

            {/* Chọn nhanh tài khoản demo theo vai trò */}
            <div className="mt-6 border-t border-slate-200 pt-5">
              <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span>Điền nhanh tài khoản theo vai trò</span>
                <span className="font-normal normal-case text-slate-400">Bấm để tự điền</span>
              </div>
              <div className="space-y-2">
                {DEMO_ROLES.map((d) => {
                  const selected = email === d.email;
                  return (
                    <button
                      key={d.code}
                      type="button"
                      onClick={() => applyDemo(d)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] ${
                        selected
                          ? 'border-[#1E3A8A] bg-[#EFF6FF]'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                          <span>{d.role}</span>
                          <span className="font-mono text-[10px] font-semibold text-[#1E3A8A]">{d.code}</span>
                        </div>
                        <div className="truncate text-[11px] text-slate-500">{d.desc}</div>
                      </div>
                      {selected ? (
                        <IconCheckCircle className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
                      ) : (
                        <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-500">
                          {d.email.split('@')[0]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Liên kết điều hướng nhanh */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-slate-600 transition hover:text-[#1E3A8A]"
            >
              <IconHome className="h-4 w-4" />
              <span>Về sàn đặt vé Vi Vu Air</span>
            </button>
            {onOpenPublicCheckIn && (
              <button
                type="button"
                onClick={onOpenPublicCheckIn}
                className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#EA580C] transition hover:underline"
              >
                <IconTicket className="h-4 w-4" />
                <span>Online Check-in hành khách</span>
                <IconExternal className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
