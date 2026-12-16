import React, { useState } from 'react';
import { authApi, getErrorMessage } from '../../api/client';
import { IconAlert, IconExternal, IconShield } from '../../components/adminIcons';

export default function LoginPage({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await authApi.adminLogin(email, password);
      if (user.role !== 'ADMIN') {
        localStorage.removeItem('adminToken');
        setError('Tài khoản không có quyền Quản trị viên (ADMIN)!');
        return;
      }
      onLoginSuccess(user);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = () => {
    setEmail('admin@flight.com');
    setPassword('admin123');
    setError('');
  };

  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-white lg:grid-cols-12">
      {/* Left Brand Showcase */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-vj-red via-rose-700 to-slate-900 p-12 text-white lg:col-span-7 lg:flex">
        <img
          src="/images/banner-business.png"
          alt="Vi Vu Air"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className="rounded-2xl bg-white/10 px-4 py-2 ring-1 ring-white/20 backdrop-blur-sm">
            <img src="/images/logo-vivuair.png" alt="Vi Vu Air" className="h-8 w-auto object-contain" />
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest backdrop-blur-sm">
            Sàn bán vé · Admin
          </span>
        </div>

        <div className="relative z-10 max-w-xl space-y-4">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Trung tâm điều hành sàn đặt vé Vi Vu Air
          </h2>
          <p className="text-sm leading-relaxed text-rose-100/90">
            Đồng bộ lịch bay thời gian thực từ hãng bay, kiểm soát biểu giá bán lẻ & thuế phí, phát hành voucher khuyến mãi và quản lý toàn bộ vòng đời đơn đặt vé trên một nền tảng duy nhất.
          </p>
          <div className="grid grid-cols-3 gap-3 pt-4">
            {[
              ['Microservices', 'Spring Cloud & Eureka'],
              ['Đồng bộ giá', 'Biên độ sàn & VAT'],
              ['Bảo mật JWT', 'Phân quyền RBAC'],
            ].map(([title, sub]) => (
              <div key={title} className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
                <div className="text-xs font-bold text-white">{title}</div>
                <div className="mt-0.5 text-[11px] text-rose-100/80">{sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-rose-100/70">
          © {new Date().getFullYear()} Vi Vu Air · Hệ thống đặt vé máy bay trực tuyến
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center bg-[#F4F6FA] px-6 py-12 lg:col-span-5 lg:bg-white">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <div className="mb-5 inline-flex rounded-xl bg-vj-red px-3 py-1.5 lg:hidden">
              <img src="/images/logo-vivuair.png" alt="Vi Vu Air" className="h-7 w-auto object-contain" />
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-vj-red">
              <IconShield className="h-3.5 w-3.5" />
              Cổng quản trị sàn
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">Đăng nhập quản trị</h1>
            <p className="mt-1 text-xs text-slate-500">Nhập tài khoản ADMIN để truy cập bảng điều khiển</p>
          </div>

          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <IconAlert className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="adm-label">Email quản trị</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@flight.com"
                className="adm-input w-full py-2.5"
              />
            </div>
            <div>
              <label className="adm-label">Mật khẩu</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="adm-input w-full py-2.5"
              />
            </div>

            <button type="submit" disabled={loading} className="adm-btn-primary w-full py-3">
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập vào hệ thống'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <span>Mẫu: <strong className="text-slate-800">admin@flight.com</strong></span>
            <button type="button" onClick={fillDemoAccount} className="font-bold text-vj-red hover:underline">
              Điền nhanh
            </button>
          </div>

          <div className="mt-5 text-center text-xs text-slate-400">
            Là nhân viên hãng bay?{' '}
            <a href="/airline" className="inline-flex items-center gap-1 font-semibold text-vj-red hover:underline">
              <span>Vào cổng hãng bay</span>
              <IconExternal className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
