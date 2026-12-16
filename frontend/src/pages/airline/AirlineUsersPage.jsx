import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import {
  IconClose,
  IconLock,
  IconPlus,
  IconRefresh,
  IconShield,
  IconTrash,
  IconUnlock,
  IconUsers,
} from '../../components/adminIcons';
import { Avatar, Badge, EmptyRow, Notice, StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

const ROLES = [
  { id: 'AIRLINE_ADMIN', label: 'AIRLINE_ADMIN · Quản trị hãng' },
  { id: 'FLIGHT_OPERATOR', label: 'FLIGHT_OPERATOR · Điều hành bay' },
  { id: 'CHECKIN_STAFF', label: 'CHECKIN_STAFF · Nhân viên Check-in' },
];

const STATIONS = [
  { id: 'ALL', label: 'ALL · Toàn mạng bay' },
  { id: 'SGN', label: 'SGN · Tân Sơn Nhất' },
  { id: 'HAN', label: 'HAN · Nội Bài' },
  { id: 'DAD', label: 'DAD · Đà Nẵng' },
  { id: 'PQC', label: 'PQC · Phú Quốc' },
];

// Quản lý tài khoản, phân quyền vai trò, gán sân bay công tác (stationCode) và khóa mềm nhân viên hãng (chỉ AIRLINE_ADMIN)
export default function AirlineUsersPage({ currentEmail }) {
  const [users, setUsers] = useState([]);
  const [notice, setNotice] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'FLIGHT_OPERATOR',
    stationCode: 'ALL',
  });
  const [pwdModalUser, setPwdModalUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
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
    const ok = await run(
      () => airlineApi.createUser(form),
      `Đã tạo tài khoản ${form.email} (${form.role} · trạm ${form.stationCode}).`
    );
    if (ok) {
      setForm({ fullName: '', email: '', password: '', role: 'FLIGHT_OPERATOR', stationCode: 'ALL' });
    }
  };

  const handleRoleChange = (u, nextRole) => {
    if (nextRole === u.role) return;
    run(() => airlineApi.changeRole(u.id, nextRole), `Đã đổi vai trò của ${u.email} sang ${nextRole}.`);
  };

  const handleStationChange = (u, nextStation) => {
    if (nextStation === (u.stationCode || 'ALL')) return;
    run(
      () => airlineApi.changeUserStation(u.id, nextStation),
      `Đã cập nhật phạm vi sân bay của ${u.email} sang ${nextStation}.`
    );
  };

  const handleToggleStatus = (u) => {
    const isLocked = u.status === 'LOCKED';
    const nextStatus = isLocked ? 'ACTIVE' : 'LOCKED';
    const confirmMsg = isLocked
      ? `Mở khóa tài khoản ${u.email}?`
      : `Khóa mềm tài khoản ${u.email}? (Giữ nguyên lịch sử Audit Log, thu hồi quyền đăng nhập ngay lập tức)`;
    if (!window.confirm(confirmMsg)) return;
    run(
      () => airlineApi.changeUserStatus(u.id, nextStatus),
      isLocked ? `Đã mở khóa tài khoản ${u.email}.` : `Đã khóa mềm tài khoản ${u.email}.`
    );
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!pwdModalUser || newPassword.length < 6) return;
    const ok = await run(
      () => airlineApi.changePassword(pwdModalUser.id, newPassword),
      `Đã đặt lại mật khẩu cho ${pwdModalUser.email}.`
    );
    if (ok) {
      setPwdModalUser(null);
      setNewPassword('');
    }
  };

  const handleDelete = (u) => {
    if (window.confirm(`Xóa vĩnh viễn tài khoản ${u.email}? (Khuyên dùng Khóa mềm để giữ trọn vết nhân sự)`)) {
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

      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
        <IconShield className="h-4 w-4 text-vj-red" />
        <span>
          Nhân viên <strong>CHECKIN_STAFF</strong> khi được gán sân bay cụ thể (VD: <strong>SGN</strong>) chỉ được thao tác check-in & chốt chuyến các chuyến bay khởi hành từ sân bay đó. Dùng <strong>Khóa mềm</strong> thay cho Xóa để giữ nguyên vết kiểm toán.
        </span>
      </div>

      <form onSubmit={handleCreate} autoComplete="off" className="adm-card grid grid-cols-1 gap-3 p-5 md:grid-cols-6">
        <input
          required
          placeholder="Họ tên nhân viên"
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          className="adm-input"
        />
        <input
          required
          type="email"
          autoComplete="off"
          placeholder="Email đăng nhập"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="adm-input"
        />
        <input
          required
          type="password"
          minLength={6}
          autoComplete="new-password"
          placeholder="Mật khẩu (≥ 6 ký tự)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="adm-input"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="adm-input"
        >
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        <select
          value={form.stationCode}
          onChange={(e) => setForm({ ...form, stationCode: e.target.value })}
          className="adm-input"
          title="Phạm vi sân bay công tác"
        >
          {STATIONS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <button type="submit" disabled={saving} className="adm-btn-primary">
          <IconPlus className="h-4 w-4" />
          <span>Thêm nhân viên</span>
        </button>
      </form>

      <div className="adm-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <span className="text-xs font-bold text-slate-700">
            Danh sách {users.length} tài khoản nhân viên hãng (airline_users)
          </span>
          <button type="button" onClick={load} className="adm-btn-ghost text-xs">
            <IconRefresh className="h-3.5 w-3.5" />
            <span>Làm mới</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nhân viên</th>
                <th>Trạng thái</th>
                <th>Vai trò</th>
                <th>Sân bay công tác</th>
                <th>Ngày tạo</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.email === currentEmail;
                const isLocked = u.status === 'LOCKED';
                return (
                  <tr key={u.id} className={isLocked ? 'bg-rose-50/30 opacity-80' : ''}>
                    <td className="text-xs text-slate-400">#{u.id}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.fullName} />
                        <div>
                          <div className="font-semibold text-slate-900">
                            {u.fullName}
                            {isSelf && <span className="ml-2 text-xs font-bold text-vj-red">(bạn)</span>}
                          </div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={u.status || 'ACTIVE'} />
                    </td>
                    <td>
                      <div className="space-y-1">
                        <StatusBadge status={u.role} />
                        <div>
                          <select
                            value={u.role}
                            disabled={saving || isSelf}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            className="adm-input mt-1 text-[11px]"
                          >
                            {ROLES.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.id}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <select
                        value={u.stationCode || 'ALL'}
                        disabled={saving}
                        onChange={(e) => handleStationChange(u, e.target.value)}
                        className="adm-input text-xs font-semibold"
                      >
                        {STATIONS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      {u.role === 'CHECKIN_STAFF' && u.stationCode && u.stationCode !== 'ALL' && (
                        <div className="mt-1">
                          <Badge tone="amber">Giới hạn trạm {u.stationCode}</Badge>
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(u.createdAt) || '-'}</td>
                    <td className="space-x-1 whitespace-nowrap text-right">
                      {!isSelf && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleStatus(u)}
                          className={isLocked ? 'adm-btn-ok' : 'adm-btn-warn'}
                        >
                          {isLocked ? <IconUnlock className="h-3.5 w-3.5" /> : <IconLock className="h-3.5 w-3.5" />}
                          <span>{isLocked ? 'Mở khóa' : 'Khóa'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPwdModalUser(u);
                          setNewPassword('');
                        }}
                        className="adm-btn-ghost"
                      >
                        Đổi MK
                      </button>
                      {!isSelf && (
                        <button type="button" onClick={() => handleDelete(u)} className="adm-btn-danger" title="Xóa tài khoản">
                          <IconTrash className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <EmptyRow colSpan={7} icon={<IconUsers className="h-5 w-5" />} text="Chưa có tài khoản." />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal đặt lại mật khẩu */}
      {pwdModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Đặt lại mật khẩu</h3>
              <button type="button" onClick={() => setPwdModalUser(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <IconClose className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-4 text-xs text-slate-500">
              Tài khoản: <strong className="text-slate-800">{pwdModalUser.email}</strong>
            </p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="adm-label">Mật khẩu mới (tối thiểu 6 ký tự)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoFocus
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="adm-input w-full"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => setPwdModalUser(null)} className="adm-btn-ghost px-4 py-2 text-sm">
                  Hủy
                </button>
                <button type="submit" disabled={saving || newPassword.length < 6} className="adm-btn-primary px-4 py-2 text-sm">
                  {saving ? 'Đang lưu...' : 'Cập nhật mật khẩu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
