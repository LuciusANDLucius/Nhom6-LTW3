import React, { useState } from 'react';
import { authApi, getErrorMessage } from '../../../api/client';

const INPUT =
  'w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-vj-red focus:outline-none';
const PRIMARY =
  'w-full vj-yellow-gradient text-vj-dark font-extrabold py-3 rounded-xl shadow hover:brightness-95 transition disabled:opacity-60';
const LINK = 'text-xs font-semibold text-slate-500 hover:text-vj-red transition';

function Message({ error, info }) {
  if (error) {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
        {error}
      </div>
    );
  }
  return info ? (
    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 font-medium">
      {info}
    </div>
  ) : null;
}

function CodeInput({ value, onChange }) {
  return (
    <div>
      <label htmlFor="email-code" className="block text-xs font-bold text-slate-700 mb-1">
        Mã 6 số trong email
      </label>
      <input
        id="email-code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        pattern="[0-9]{6}"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        className={`${INPUT} text-center text-lg font-extrabold tracking-[0.4em]`}
      />
    </div>
  );
}

// Chạy một lời gọi API, giữ trạng thái đang tải và thông báo
function useRequest(initialInfo = '', initialError = '') {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [info, setInfo] = useState(initialInfo);
  const run = async (action) => {
    setLoading(true);
    setError('');
    setInfo('');
    try {
      await action(setInfo);
    } catch (err) {
      setError(err?.response ? getErrorMessage(err) : 'Không kết nối được máy chủ, vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };
  return { loading, error, info, run };
}

export function ForgotPasswordForm({ initialEmail, onDone, onBack }) {
  const [email, setEmail] = useState(initialEmail || '');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const { loading, error, info, run } = useRequest();

  const requestCode = () =>
    run(async (setInfo) => {
      const res = await authApi.forgotPassword(email);
      setCodeSent(true);
      setInfo(res.message);
    });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!codeSent) {
      requestCode();
      return;
    }
    run(async () => {
      const res = await authApi.resetPassword(email, code, password);
      onDone(email, res.message);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      <Message error={error} info={info} />
      <div>
        <label htmlFor="forgot-email" className="block text-xs font-bold text-slate-700 mb-1">
          Email đã đăng ký
        </label>
        <input
          id="forgot-email"
          type="email"
          required
          readOnly={codeSent}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${INPUT} read-only:bg-slate-50 read-only:text-slate-500`}
        />
      </div>
      {codeSent && (
        <>
          <CodeInput value={code} onChange={setCode} />
          <div>
            <label htmlFor="new-password" className="block text-xs font-bold text-slate-700 mb-1">
              Mật khẩu mới (ít nhất 6 ký tự)
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT}
            />
          </div>
        </>
      )}
      <button type="submit" disabled={loading} className={PRIMARY}>
        {loading ? '...' : codeSent ? 'Đổi mật khẩu' : 'Gửi mã'}
      </button>
      <div className="flex justify-between">
        <button type="button" onClick={onBack} className={LINK}>
          ← Quay lại đăng nhập
        </button>
        {codeSent && (
          <button type="button" disabled={loading} onClick={requestCode} className={LINK}>
            Gửi lại mã (sau 60 giây)
          </button>
        )}
      </div>
    </form>
  );
}

export function VerifyEmailForm({ email, initialInfo, initialError, onVerified, onSkip }) {
  const [code, setCode] = useState('');
  const { loading, error, info, run } = useRequest(initialInfo, initialError);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => onVerified(await authApi.verifyEmail(code)));
      }}
      className="p-6 space-y-4"
    >
      <Message error={error} info={info} />
      <p className="text-sm text-slate-600">
        Xác minh <strong className="text-slate-900">{email}</strong> để nhận vé, thông báo đổi giờ và nhắc lịch bay
        qua email.
      </p>
      <CodeInput value={code} onChange={setCode} />
      <button type="submit" disabled={loading} className={PRIMARY}>
        {loading ? '...' : 'Xác minh'}
      </button>
      <div className="flex justify-between">
        <button type="button" onClick={onSkip} className={LINK}>
          Để sau
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => run(async (setInfo) => setInfo((await authApi.sendVerification()).message))}
          className="text-xs font-bold text-vj-red hover:underline"
        >
          Gửi mã
        </button>
      </div>
    </form>
  );
}
