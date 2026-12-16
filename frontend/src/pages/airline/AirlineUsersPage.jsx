import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import {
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
import { OccModal } from './AirlineUi';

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

// Quản lý tài khoản, phân quyền vai trò, gán sân bay công tác (stationCode) và khóa mềm nhân viên hãng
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
        <div aria-live="polite">
          <Notice type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        </div>
      )}

      <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-2.5 text-xs text-[#1E3A8A]">
        <IconShield className="h-4 w-4 shrink-0" />
        <span>
          Nhân viên <strong>CHECKIN_STAFF</strong> gán trạm cụ thể (VD: <strong className="font-mono">SGN</strong>) chỉ được thao tác check-in &amp; chốt chuyến khởi hành từ sân bay đó. Dùng <strong>Khóa mềm</strong> thay cho Xóa để giữ nguyên vết kiểm toán.
        </span>
      </div>

      <form onSubmit={handleCreate} autoComplete="off" className="occ-card grid grid-cols-1 gap-3 p-4 md:grid-cols-6">
        <input
          required
          placeholder="Họ tên nhân viên"
          value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          className="occ-input"
        />
        <input
          required
          type="email"
          autoComplete="off"
          placeholder="Email đăng nhập"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="occ-input"
        />
        <input
          required
          type="password"
          minLength={6}
          autoComplete="new-password"
          placeholder="Mật khẩu (≥ 6 ký tự)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="occ-input"
        />
        <select
          aria-label="Vai trò nhân viên mới"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="occ-input"
        >
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Phạm vi sân bay công tác"
          value={form.stationCode}
          onChange={(e) => setForm({ ...form, stationCode: e.target.value })}
          className="occ-input"
        >
          {STATIONS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <button type="submit" disabled={saving} className="occ-btn-primary">
          <IconPlus className="h-4 w-4" />
          <span>Thêm nhân viên</span>
        </button>
      </form>

      <div className="occ-card overflow-hidden">
        <div className="occ-panel-header">
          <span className="text-xs font-extrabold text-slate-800">
            Danh sách <span className="font-mono text-[#1E3A8A]">{users.length}</span> tài khoản nhân viên hãng (airline_users)
          </span>
          <button type="button" onClick={load} className="occ-btn-ghost text-xs">
            <IconRefresh className="h-3.5 w-3.5" />
            <span>Làm mới</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="occ-table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Trạng thái</th>
                <th>Vai trò</th>
                <th>Trạm sân bay</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.email === currentEmail;
                const isLocked = u.status === 'LOCKED';
                return (
                  <tr key={u.id} className={isLocked ? 'bg-rose-50/40' : ''}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.fullName} size="h-8 w-8" />
                        <div className="min-w-0">
                          <div className="truncate font-bold text-slate-900">
                            {u.fullName}
                            {isSelf && <span className="ml-1.5 font-mono text-[10px] font-bold text-[#1E3A8A]">(bạn)</span>}
                          </div>
                          <div className="truncate font-mono text-[11px] text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={u.status || 'ACTIVE'} />
                      {u.createdAt && (
                        <div className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
                          {formatDateTime(u.createdAt)}
                        </div>
                      )}
                    </td>
                    <td>
                      <select
                        aria-label={`Vai trò của ${u.email}`}
                        value={u.role}
                        disabled={saving || isSelf}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="occ-input w-40 px-2 py-1 font-mono text-[11px] font-semibold"
                      >
                        {ROLES.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.id}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap">
                      <select
                        aria-label={`Sân bay công tác của ${u.email}`}
                        value={u.stationCode || 'ALL'}
                        disabled={saving}
                        onChange={(e) => handleStationChange(u, e.target.value)}
                        className="occ-input w-36 px-2 py-1 font-mono text-[11px] font-semibold"
                      >
                        {STATIONS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      {u.role === 'CHECKIN_STAFF' && u.stationCode && u.stationCode !== 'ALL' && (
                        <div className="mt-1">
                          <Badge tone="amber">Trạm {u.stationCode}</Badge>
                        </div>
                      )}
                    </td>
                    <td className="space-x-1 whitespace-nowrap text-right">
                      {!isSelf && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleStatus(u)}
                          className={`${isLocked ? 'occ-btn-ok' : 'occ-btn-warn'} px-2 py-1 text-[11px]`}
                        >
                          {isLocked ? <IconUnlock className="h-3.5 w-3.5" /> : <IconLock className="h-3.5 w-3.5" />}
                          <span>{isLocked ? 'Mở' : 'Khóa'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPwdModalUser(u);
                          setNewPassword('');
                        }}
                        className="occ-btn-ghost px-2 py-1 text-[11px]"
                      >
                        Đổi MK
                      </button>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          aria-label={`Xóa tài khoản ${u.email}`}
                          className="occ-btn-danger px-2 py-1 text-[11px]"
                        >
                          <IconTrash className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <EmptyRow colSpan={5} icon={<IconUsers className="h-5 w-5" />} text="Chưa có tài khoản." />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal đặt lại mật khẩu */}
      {pwdModalUser && (
        <OccModal
          title="Đặt lại mật khẩu nhân viên"
          subtitle={`Tài khoản: ${pwdModalUser.email}`}
          icon={<IconLock className="h-4 w-4" />}
          maxWidth="max-w-sm"
          onClose={() => setPwdModalUser(null)}
        >
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label htmlFor="occ-new-pwd" className="occ-label">
                Mật khẩu mới (tối thiểu 6 ký tự)
              </label>
              <input
                id="occ-new-pwd"
                type="password"
                required
                minLength={6}
                autoFocus
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="occ-input w-full"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button type="button" onClick={() => setPwdModalUser(null)} className="occ-btn-ghost px-4 py-2 text-xs">
                Hủy
              </button>
              <button type="submit" disabled={saving || newPassword.length < 6} className="occ-btn-primary px-4 py-2 text-xs">
                {saving ? 'Đang lưu...' : 'Cập nhật mật khẩu'}
              </button>
            </div>
          </form>
        </OccModal>
      )}
    </div>
  );
}
