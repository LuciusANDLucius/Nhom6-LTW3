import React, { useMemo, useState } from 'react';
import { getErrorMessage, userApi } from '../../api/client';
import { FARE_NAMES } from '../../data/bookingConstants';
import { Avatar, EmptyRow, StatusBadge } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

const EMPTY_FORM = { fullName: '', email: '', phone: '', role: 'USER', password: '' };

export default function UsersPage({ users, bookings = [], currentAdminId, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [userBookingStatus, setUserBookingStatus] = useState('ALL');

  // Nhóm đơn đặt vé và thống kê theo từng người dùng
  const { statsByUser, bookingsByUser } = useMemo(() => {
    const stats = {};
    const grouped = {};
    bookings.forEach((b) => {
      const uid = b.userId;
      const s = (stats[uid] = stats[uid] || { count: 0, confirmed: 0, spent: 0, refunded: 0 });
      s.count += 1;
      if (b.status === 'CONFIRMED' || b.status === 'EXCHANGED') {
        s.confirmed += 1;
        s.spent += Number(b.totalPrice || 0);
      }
      if (Number(b.refundAmount || 0) > 0) {
        s.refunded += Number(b.refundAmount || 0);
      }
      (grouped[uid] = grouped[uid] || []).push(b);
    });
    Object.values(grouped).forEach((list) =>
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    );
    return { statsByUser: stats, bookingsByUser: grouped };
  }, [bookings]);

  const viewingUserBookings = useMemo(() => {
    if (!viewingUser) return [];
    const list = bookingsByUser[viewingUser.id] || [];
    if (userBookingStatus === 'ALL') return list;
    return list.filter((b) => b.status === userBookingStatus);
  }, [viewingUser, bookingsByUser, userBookingStatus]);

  const openUserOrders = (user) => {
    setViewingUser(user);
    setUserBookingStatus('ALL');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const status = u.status || 'ACTIVE';
      const matchesSearch =
        !q ||
        u.fullName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q);
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchesStatus = statusFilter === 'ALL' || status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
        password: form.password,
      };
      await userApi.create(payload);
      notify('success', `Đã thêm tài khoản ${payload.email} (${payload.role}).`);
      setShowModal(false);
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async (user) => {
    const isLocked = (user.status || 'ACTIVE') === 'LOCKED';
    const nextStatus = isLocked ? 'ACTIVE' : 'LOCKED';
    const actionLabel = isLocked ? 'mở khóa' : 'khóa';
    if (!window.confirm(`Xác nhận ${actionLabel} tài khoản ${user.fullName} (${user.email})?`)) return;
    setBusyId(user.id);
    try {
      await userApi.updateStatus(user.id, nextStatus);
      notify('success', `Đã ${actionLabel} tài khoản ${user.email}.`);
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const isSelf = (u) => currentAdminId != null && u.id === currentAdminId;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm họ tên, email, SĐT..."
            className="adm-input w-64 max-w-full"
          />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="adm-input">
            <option value="ALL">Tất cả vai trò</option>
            <option value="USER">Khách hàng</option>
            <option value="ADMIN">Quản trị</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adm-input">
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Hoạt động</option>
            <option value="LOCKED">Đã khóa</option>
          </select>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-500">
            Tổng cộng: <strong className="text-slate-800">{filtered.length}</strong> tài khoản
          </div>
          <button type="button" onClick={openCreate} className="adm-btn-primary">
            + Thêm người dùng
          </button>
        </div>
      </div>

      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Người dùng</th>
                <th>SĐT</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th className="text-right">Đơn đặt</th>
                <th className="text-right">Chi tiêu</th>
                <th>Ngày tạo</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const s = statsByUser[u.id] || { count: 0, spent: 0 };
                const self = isSelf(u);
                const status = u.status || 'ACTIVE';
                const isLocked = status === 'LOCKED';
                return (
                  <tr key={u.id}>
                    <td className="text-xs text-slate-400">#{u.id}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.fullName} />
                        <div>
                          <div className="font-semibold text-slate-900">
                            {u.fullName}
                            {self && <span className="ml-2 text-xs font-bold text-vj-red">(bạn)</span>}
                          </div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-600">{u.phone || '-'}</td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={u.role} />
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={status} label={isLocked ? 'Đã khóa' : 'Hoạt động'} />
                    </td>
                    <td className="text-right font-semibold text-slate-700">
                      <button
                        type="button"
                        onClick={() => openUserOrders(u)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold text-vj-red transition hover:bg-red-50 hover:underline"
                        title="Xem danh sách đơn hàng chi tiết"
                      >
                        {s.count}
                      </button>
                    </td>
                    <td className="whitespace-nowrap text-right font-bold text-slate-900">
                      {s.spent > 0 ? formatMoney(s.spent) : '—'}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(u.createdAt) || '-'}</td>
                    <td className="space-x-1.5 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => openUserOrders(u)}
                        className="adm-btn-info"
                      >
                        Đơn hàng
                      </button>
                      {!self && (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => handleToggleLock(u)}
                          className={isLocked ? 'adm-btn-ok' : 'adm-btn-warn'}
                        >
                          {isLocked ? 'Mở khóa' : 'Khóa'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <EmptyRow colSpan={9} icon="👥" text="Không tìm thấy người dùng nào." />}
            </tbody>
          </table>
        </div>
      </div>

      {viewingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
          onClick={() => setViewingUser(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header khách hàng */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div className="flex items-center gap-3">
                <Avatar name={viewingUser.fullName} size="h-11 w-11" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">{viewingUser.fullName}</h3>
                    <StatusBadge status={viewingUser.role} />
                    <StatusBadge
                      status={viewingUser.status || 'ACTIVE'}
                      label={(viewingUser.status || 'ACTIVE') === 'LOCKED' ? 'Đã khóa' : 'Hoạt động'}
                    />
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {viewingUser.email} · {viewingUser.phone || 'Chưa có SĐT'} · User #{viewingUser.id}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="adm-btn-ghost px-3 py-1.5 text-xs"
              >
                ✕ Đóng
              </button>
            </div>

            {/* Thống kê tổng quan của khách */}
            {(() => {
              const allOfUser = bookingsByUser[viewingUser.id] || [];
              const st = statsByUser[viewingUser.id] || { count: 0, confirmed: 0, spent: 0, refunded: 0 };
              const distinctStatuses = [...new Set(allOfUser.map((b) => b.status))];
              return (
                <>
                  <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-white px-6 py-3.5 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                      <div className="text-[11px] font-medium text-slate-500">Tổng số đơn</div>
                      <div className="mt-0.5 text-lg font-extrabold text-slate-900">{st.count}</div>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5">
                      <div className="text-[11px] font-medium text-emerald-700">Đã xác nhận / Đổi vé</div>
                      <div className="mt-0.5 text-lg font-extrabold text-emerald-800">{st.confirmed}</div>
                    </div>
                    <div className="rounded-xl border border-red-200 bg-red-50/60 px-3.5 py-2.5">
                      <div className="text-[11px] font-medium text-vj-red">Tổng chi tiêu</div>
                      <div className="mt-0.5 text-lg font-extrabold text-vj-red">{formatMoney(st.spent)}</div>
                    </div>
                    <div className="rounded-xl border border-sky-200 bg-sky-50/60 px-3.5 py-2.5">
                      <div className="text-[11px] font-medium text-sky-700">Hoàn / Chờ hoàn</div>
                      <div className="mt-0.5 text-lg font-extrabold text-sky-800">{formatMoney(st.refunded)}</div>
                    </div>
                  </div>

                  {/* Lọc nhanh theo trạng thái đơn của khách */}
                  {allOfUser.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-6 py-2.5">
                      <button
                        type="button"
                        onClick={() => setUserBookingStatus('ALL')}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                          userBookingStatus === 'ALL'
                            ? 'border-vj-red bg-vj-red text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Tất cả ({allOfUser.length})
                      </button>
                      {distinctStatuses.map((statusKey) => {
                        const cnt = allOfUser.filter((b) => b.status === statusKey).length;
                        const active = userBookingStatus === statusKey;
                        return (
                          <button
                            key={statusKey}
                            type="button"
                            onClick={() => setUserBookingStatus(statusKey)}
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                              active
                                ? 'border-vj-red bg-vj-red text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {statusKey} ({cnt})
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Danh sách đơn hàng chi tiết */}
                  <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-6">
                    {viewingUserBookings.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
                        Khách hàng này chưa có đơn đặt vé nào phù hợp.
                      </div>
                    ) : (
                      viewingUserBookings.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-md bg-red-50 px-2.5 py-0.5 text-sm font-extrabold text-vj-red">
                                  {b.bookingCode}
                                </span>
                                <StatusBadge status={b.status} />
                                <span className="text-xs font-semibold text-slate-700">
                                  {b.flightNumber} ({b.departureCode} → {b.arrivalCode})
                                </span>
                                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                  {FARE_NAMES[b.fareClass] || b.fareClass}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-500">
                                <span>Đặt lúc: {formatDateTime(b.createdAt) || '-'}</span>
                                <span>Khởi hành: {formatDateTime(b.departureTime) || '-'}</span>
                                {b.exchangedFromFlightNumber && (
                                  <span className="font-medium text-indigo-600">
                                    Đổi từ {b.exchangedFromFlightNumber}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-base font-extrabold text-slate-900">
                                {formatMoney(Number(b.totalPrice || 0))}
                              </div>
                              {Number(b.refundAmount || 0) > 0 && (
                                <div className="text-xs font-semibold text-sky-700">
                                  {b.status === 'REFUNDED' ? 'Đã hoàn' : 'Hoàn dự kiến'}:{' '}
                                  {formatMoney(Number(b.refundAmount))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                            {/* Hành khách & ghế */}
                            <div className="rounded-lg bg-slate-50 p-3">
                              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Hành khách & Ghế ({(b.passengers || []).length})
                              </div>
                              <div className="space-y-1 text-slate-700">
                                {(b.passengers || []).map((p) => (
                                  <div key={p.id} className="flex items-center justify-between gap-2">
                                    <span>
                                      <strong>{p.fullName}</strong>
                                      {p.idNumber && <span className="ml-1.5 text-slate-400">({p.idNumber})</span>}
                                    </span>
                                    <span className="rounded bg-white px-2 py-0.5 font-bold text-slate-800 shadow-2xs">
                                      {p.seatNumber ? `Ghế ${p.seatNumber}` : 'Chọn khi Check-in'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Bảng kê giá & thanh toán */}
                            <div className="rounded-lg bg-slate-50 p-3 space-y-1 text-slate-600">
                              <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Chi tiết thanh toán
                              </div>
                              {b.baseTicketPrice != null && (
                                <div className="flex justify-between">
                                  <span>Giá vé sàn:</span>
                                  <strong className="text-slate-800">{formatMoney(Number(b.baseTicketPrice))}</strong>
                                </div>
                              )}
                              {(b.serviceFeeAmount != null || b.airportFeeAmount != null) && (
                                <div className="flex justify-between">
                                  <span>Phí sàn + sân bay:</span>
                                  <strong className="text-slate-800">
                                    {formatMoney(
                                      Number(b.serviceFeeAmount || 0) + Number(b.airportFeeAmount || 0)
                                    )}
                                  </strong>
                                </div>
                              )}
                              {b.taxAmount != null && (
                                <div className="flex justify-between">
                                  <span>Thuế VAT:</span>
                                  <strong className="text-slate-800">{formatMoney(Number(b.taxAmount))}</strong>
                                </div>
                              )}
                              {Number(b.servicesAmount || 0) > 0 && (
                                <div className="flex justify-between">
                                  <span>Dịch vụ thêm:</span>
                                  <strong className="text-slate-800">{formatMoney(Number(b.servicesAmount))}</strong>
                                </div>
                              )}
                              {b.paymentMethod && (
                                <div className="flex justify-between border-t border-slate-200 pt-1 text-[11px]">
                                  <span>Phương thức: {b.paymentMethod}</span>
                                  <span className="font-mono text-slate-500">{b.paymentReference || ''}</span>
                                </div>
                              )}
                              {b.status === 'PENDING_PAYMENT' && b.holdExpiresAt && (
                                <div className="text-[11px] font-medium text-amber-700">
                                  Hạn giữ chỗ: {formatDateTime(b.holdExpiresAt)}
                                </div>
                              )}
                              {b.refundReference && (
                                <div className="text-[11px] font-mono text-sky-700">
                                  Mã GD hoàn tiền: {b.refundReference}
                                </div>
                              )}
                              {b.cancelReason && (
                                <div className="text-[11px] text-red-600">Lý do hủy: {b.cancelReason}</div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-extrabold text-slate-900">Thêm người dùng mới</h3>
            <form onSubmit={handleCreate} autoComplete="off" className="space-y-4">
              <div>
                <label className="adm-label">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Nguyễn Văn A"
                  className="adm-input w-full"
                />
              </div>
              <div>
                <label className="adm-label">Email đăng nhập</label>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="user@example.com"
                  className="adm-input w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="adm-label">Số điện thoại</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="0901234567"
                    className="adm-input w-full"
                  />
                </div>
                <div>
                  <label className="adm-label">Vai trò</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="adm-input w-full"
                  >
                    <option value="USER">Khách hàng (USER)</option>
                    <option value="ADMIN">Quản trị (ADMIN)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="adm-label">Mật khẩu (tối thiểu 6 ký tự)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Nhập mật khẩu..."
                  className="adm-input w-full"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="adm-btn-ghost px-4 py-2 text-sm"
                >
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="adm-btn-primary">
                  {saving ? 'Đang lưu...' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
