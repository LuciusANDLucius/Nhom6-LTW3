import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import { Avatar, EmptyRow, Notice, StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

// Quản lý tài khoản nhân viên hãng bay: xem, thêm, đặt lại mật khẩu, xóa.
export default function AirlineUsersPage({ currentEmail }) {
  const [users, setUsers] = useState([]);
  const [notice, setNotice] = useState(null);
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await airlineApi.users());
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action, okText) => {
    setSaving(true);
    try {
      await action();
      setNotice({ type: 'success', text: okText });
      await load();
      return true;
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const ok = await run(() => airlineApi.createUser(form), `Đã tạo tài khoản ${form.email}.`);
    if (ok) setForm({ fullName: '', email: '', password: '' });
  };

  const handleReset = (u) => {
    const password = window.prompt(`Mật khẩu mới cho ${u.email} (tối thiểu 6 ký tự):`);
    if (password) run(() => airlineApi.changePassword(u.id, password), `Đã đổi mật khẩu của ${u.email}.`);
  };

  const handleDelete = (u) => {
    if (window.confirm(`Xóa tài khoản ${u.email}?`)) {
      run(() => airlineApi.deleteUser(u.id), `Đã xóa tài khoản ${u.email}.`);
    }
  };

  return (
    <div className="space-y-5">
      {notice && (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      <form onSubmit={handleCreate} className="adm-card grid grid-cols-1 gap-3 p-5 md:grid-cols-4">
        <input
          required
          placeholder="Họ tên"
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          className="adm-input"
        />
        <input
          required
          type="email"
          placeholder="Email đăng nhập"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="adm-input"
        />
        <input
          required
          type="password"
          minLength={6}
          placeholder="Mật khẩu (≥ 6 ký tự)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="adm-input"
        />
        <button type="submit" disabled={saving} className="adm-btn-primary">
          + Thêm tài khoản
        </button>
      </form>

      <div className="adm-card overflow-hidden">
        <table className="adm-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nhân viên</th>
              <th>Vai trò</th>
              <th>Ngày tạo</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="text-xs text-slate-400">#{u.id}</td>
                <td>
                  <div className="flex items-center gap-3">
                    <Avatar name={u.fullName} />
                    <div>
                      <div className="font-semibold text-slate-900">
                        {u.fullName}
                        {u.email === currentEmail && <span className="ml-2 text-xs font-bold text-vj-red">(bạn)</span>}
                      </div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <StatusBadge status={u.role} />
                </td>
                <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(u.createdAt) || '-'}</td>
                <td className="space-x-1.5 whitespace-nowrap text-right">
                  <button type="button" onClick={() => handleReset(u)} className="adm-btn-ghost">
                    Đổi mật khẩu
                  </button>
                  {u.email !== currentEmail && (
                    <button type="button" onClick={() => handleDelete(u)} className="adm-btn-danger">
                      Xóa
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && <EmptyRow colSpan={5} icon="👤" text="Chưa có tài khoản." />}
          </tbody>
        </table>
      </div>
    </div>
  );
}
