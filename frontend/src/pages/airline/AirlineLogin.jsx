import React, { useState } from 'react';
import { airlineAuth, getAirlineError } from '../../api/airlineClient';
import { IconAlert, IconExternal, IconHome, IconPlane, IconTicket } from '../../components/adminIcons';

// Đăng nhập của nhân viên hãng bay (tài khoản riêng của airline-api, không phải tài khoản của sàn)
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

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-red-950 p-4">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-vj-red/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-orange-500/20 blur-3xl" />

      <div className="relative w-full max-w-sm rounded-3xl bg-white p-9 shadow-2xl">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-vj-red to-orange-500 text-white shadow-lg shadow-red-900/30">
            <IconPlane className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Cổng quản trị hãng bay</h1>
          <p className="mt-1 text-xs text-slate-500">Vi Vu Air · OCC & DCS dành cho nhân viên hãng</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="adm-label">Email nhân viên</label>
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@vivuair.vn"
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
              className="adm-input w-full py-2.5"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="adm-btn-primary w-full py-3">
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập cổng hãng'}
          </button>
        </form>

        <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
          <div className="font-bold text-slate-700">Tài khoản mẫu theo vai trò:</div>
          <div>
            • Quản trị hãng: <code className="text-slate-700">admin@vivuair.vn</code> / <code>airline123</code>
          </div>
          <div>
            • Điều hành bay: <code className="text-slate-700">operator@vivuair.vn</code> / <code>operator123</code>
          </div>
          <div>
            • Quầy Check-in: <code className="text-slate-700">checkin@vivuair.vn</code> / <code>checkin123</code>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {onOpenPublicCheckIn && (
            <button
              type="button"
              onClick={onOpenPublicCheckIn}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              <IconTicket className="h-4 w-4" />
              <span>Trang Online Check-in hành khách</span>
              <IconExternal className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-vj-red"
          >
            <IconHome className="h-3.5 w-3.5" />
            <span>Về sàn đặt vé Vi Vu Air</span>
          </button>
        </div>
      </div>
    </div>
  );
}
