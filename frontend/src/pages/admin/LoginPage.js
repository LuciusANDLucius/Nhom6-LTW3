import React, { useState } from 'react';
import { authApi, getErrorMessage } from '../../api/client';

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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-red-950 to-slate-900 px-4">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-vj-red/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-orange-500/20 blur-3xl" />

      <div className="relative w-full max-w-md rounded-3xl bg-white p-9 shadow-2xl">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-vj-red to-orange-500 text-3xl font-bold text-white shadow-lg shadow-red-900/30">
            ✈
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Vi Vu Air Admin</h1>
          <p className="mt-1 text-sm text-slate-500">Cổng quản trị sàn bán vé máy bay</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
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
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-slate-500">
          <span>Tài khoản mẫu: admin@flight.com</span>
          <button type="button" onClick={fillDemoAccount} className="font-semibold text-vj-red hover:underline">
            Điền nhanh
          </button>
        </div>
        <div className="mt-3 text-center text-xs text-slate-400">
          Là nhân viên hãng bay?{' '}
          <a href="/airline" className="font-semibold text-vj-red hover:underline">
            Vào cổng hãng bay
          </a>
        </div>
      </div>
    </div>
  );
}
