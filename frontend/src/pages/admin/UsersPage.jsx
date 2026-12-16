import React, { useMemo, useState } from 'react';
import { Avatar, EmptyRow, StatusBadge } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

export default function UsersPage({ users, bookings = [] }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Thống kê đặt vé theo từng người dùng (số đơn, tổng chi tiêu các đơn đã xác nhận)
  const statsByUser = useMemo(() => {
    const map = {};
    bookings.forEach((b) => {
      const s = (map[b.userId] = map[b.userId] || { count: 0, spent: 0 });
      s.count += 1;
      if (b.status === 'CONFIRMED') s.spent += Number(b.totalPrice || 0);
    });
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.fullName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q);
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm họ tên, email, số điện thoại..."
            className="adm-input w-80"
          />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="adm-input">
            <option value="ALL">Tất cả vai trò</option>
            <option value="USER">Khách hàng</option>
            <option value="ADMIN">Quản trị</option>
          </select>
        </div>
        <div className="text-xs text-slate-500">
          Tổng cộng: <strong className="text-slate-800">{filtered.length}</strong> tài khoản
        </div>
      </div>

      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Người dùng</th>
                <th>Số điện thoại</th>
                <th>Vai trò</th>
                <th className="text-right">Số đơn đặt</th>
                <th className="text-right">Tổng chi tiêu</th>
                <th>Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const s = statsByUser[u.id] || { count: 0, spent: 0 };
                return (
                  <tr key={u.id}>
                    <td className="text-xs text-slate-400">#{u.id}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.fullName} />
                        <div>
                          <div className="font-semibold text-slate-900">{u.fullName}</div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-600">{u.phone || '-'}</td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={u.role} />
                    </td>
                    <td className="text-right font-semibold text-slate-700">{s.count}</td>
                    <td className="whitespace-nowrap text-right font-bold text-slate-900">
                      {s.spent > 0 ? formatMoney(s.spent) : '—'}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(u.createdAt) || '-'}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <EmptyRow colSpan={7} icon="👥" text="Không tìm thấy người dùng nào." />}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
