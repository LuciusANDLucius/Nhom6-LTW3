import React, { useState } from 'react';
import { authApi, getErrorMessage } from '../../../api/client';
import { useLanguage } from '../../../i18n/LanguageContext';

export default function AuthModal({ mode, onClose, onAuthSuccess, onOpenAdmin }) {
  const { t } = useLanguage();
  const a = t.auth;
  const [tab, setTab] = useState(mode || 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Gọi user-service qua Gateway: đăng nhập hoặc đăng ký, nhận token JWT
      const user =
        tab === 'login'
          ? await authApi.login(email, password)
          : await authApi.register({ email, password, fullName });
      onAuthSuccess(user);
      onClose();
    } catch (err) {
      setError(
        err?.response ? getErrorMessage(err) : 'Không kết nối được máy chủ, vui lòng thử lại sau.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-vj-red text-white px-6 py-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-vj-yellow uppercase">
              {a.memberTag}
            </div>
            <h3 className="text-xl font-extrabold mt-0.5">
              {tab === 'login' ? a.loginTitle : a.registerTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white text-xl font-bold"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-2 border-b border-slate-200 text-sm font-bold">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`py-3 transition ${
              tab === 'login'
                ? 'text-vj-red border-b-2 border-vj-red bg-red-50/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {a.loginTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError('');
            }}
            className={`py-3 transition ${
              tab === 'register'
                ? 'text-vj-red border-b-2 border-vj-red bg-red-50/40'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {a.registerTab}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {tab === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Họ và tên
              </label>
              <input
                type="text"
                required
                placeholder="Nguyễn Văn A"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-vj-red focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-vj-red focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-vj-red focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full vj-yellow-gradient text-vj-dark font-extrabold py-3 rounded-xl shadow hover:brightness-95 transition"
          >
            {loading
              ? '...'
              : tab === 'login'
              ? a.loginBtn
              : a.registerBtn}
          </button>

          {onOpenAdmin && (
            <div className="pt-2 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="text-xs font-semibold text-slate-500 hover:text-vj-red transition"
              >
                {a.adminLink}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
