import React, { useEffect, useMemo, useState } from 'react';
import { bookingApi, getErrorMessage } from '../../api/client';
import { FARE_NAMES } from '../../data/bookingConstants';
import { EmptyRow, Pagination, StatusBadge } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

const PAGE_SIZE = 15;

export default function BookingsPage({ bookings, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [cancellingId, setCancellingId] = useState(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings
      .filter((b) => {
        const passengerText = (b.passengers || []).map((p) => p.fullName).join(' ').toLowerCase();
        const matchesSearch =
          !q ||
          b.bookingCode?.toLowerCase().includes(q) ||
          b.flightNumber?.toLowerCase().includes(q) ||
          b.contactEmail?.toLowerCase().includes(q) ||
          b.contactPhone?.toLowerCase().includes(q) ||
          passengerText.includes(q);
        const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [bookings, search, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const confirmedRevenue = useMemo(
    () => filtered.filter((b) => b.status === 'CONFIRMED').reduce((sum, b) => sum + Number(b.totalPrice || 0), 0),
    [filtered]
  );
  const refunded = useMemo(
    () => filtered.reduce((sum, b) => sum + Number(b.refundAmount || 0), 0),
    [filtered]
  );

  const handleCancel = async (booking) => {
    if (!window.confirm(`Xác nhận hủy đơn đặt vé ${booking.bookingCode}?`)) return;
    setCancellingId(booking.id);
    try {
      await bookingApi.cancel(booking.id);
      notify('success', `Đã hủy đơn đặt vé ${booking.bookingCode} và trả lại ghế.`);
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã PNR, chuyến bay, hành khách, email, SĐT..."
            className="adm-input w-80"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adm-input">
            <option value="ALL">Tất cả trạng thái</option>
            <option value="CONFIRMED">Đã xác nhận</option>
            <option value="CANCELLED">Đã hủy</option>
            <option value="CANCELLED_BY_AIRLINE">Hãng hủy</option>
          </select>
        </div>

        <div className="flex gap-3">
          <div className="adm-card px-4 py-2 text-xs text-slate-500">
            Doanh thu xác nhận <strong className="ml-1 text-sm text-vj-red">{formatMoney(confirmedRevenue)}</strong>
          </div>
          <div className="adm-card px-4 py-2 text-xs text-slate-500">
            Đã hoàn tiền <strong className="ml-1 text-sm text-slate-800">{formatMoney(refunded)}</strong>
          </div>
        </div>
      </div>

      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Mã PNR</th>
                <th>Ngày đặt</th>
                <th>Chuyến bay</th>
                <th>Hành khách & Ghế</th>
                <th>Liên hệ</th>
                <th>Hạng vé</th>
                <th className="text-right">Dịch vụ thêm</th>
                <th className="text-right">Tổng tiền</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((b) => {
                const isCancelled = b.status === 'CANCELLED' || b.status === 'CANCELLED_BY_AIRLINE';
                const canCancel = !isCancelled && (!b.departureTime || new Date(b.departureTime) > new Date());
                return (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap">
                      <span className="inline-block rounded-md bg-red-50 px-2.5 py-1 font-bold text-vj-red">
                        {b.bookingCode}
                      </span>
                      <div className="mt-0.5 text-[11px] text-slate-400">User #{b.userId ?? '-'}</div>
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-600">{formatDateTime(b.createdAt) || '-'}</td>
                    <td className="whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {b.flightNumber} · {b.departureCode} → {b.arrivalCode}
                      </div>
                      <div className="text-xs text-slate-500">{formatDateTime(b.departureTime)}</div>
                    </td>
                    <td className="text-xs text-slate-700">
                      {(b.passengers || []).map((p) => (
                        <div key={p.id}>
                          <strong>{p.fullName}</strong> · Ghế {p.seatNumber}
                        </div>
                      ))}
                    </td>
                    <td className="text-xs text-slate-600">
                      <div>{b.contactEmail}</div>
                      <div>{b.contactPhone}</div>
                    </td>
                    <td className="whitespace-nowrap text-xs font-semibold text-slate-700">
                      {FARE_NAMES[b.fareClass] || b.fareClass}
                    </td>
                    <td className="whitespace-nowrap text-right text-slate-600">
                      {Number(b.servicesAmount || 0) > 0 ? formatMoney(Number(b.servicesAmount)) : '—'}
                    </td>
                    <td className="whitespace-nowrap text-right font-bold text-slate-900">
                      {formatMoney(Number(b.totalPrice || 0))}
                      {isCancelled && Number(b.refundAmount || 0) > 0 && (
                        <div className="text-[11px] font-medium text-slate-500">
                          Hoàn {formatMoney(Number(b.refundAmount))}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={b.status} />
                      {isCancelled && b.cancelReason && (
                        <div className="mt-0.5 max-w-[160px] truncate text-[11px] text-slate-400" title={b.cancelReason}>
                          {b.cancelReason}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      {canCancel ? (
                        <button
                          type="button"
                          disabled={cancellingId === b.id}
                          onClick={() => handleCancel(b)}
                          className="adm-btn-danger"
                        >
                          {cancellingId === b.id ? 'Đang hủy...' : 'Hủy vé'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {paged.length === 0 && <EmptyRow colSpan={10} icon="🎫" text="Chưa có đơn đặt vé nào phù hợp." />}
            </tbody>
          </table>
        </div>
        <Pagination page={safePage} totalPages={totalPages} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
      </div>
    </div>
  );
}
