import React, { useEffect, useMemo, useState } from 'react';
import { bookingApi, getErrorMessage } from '../../api/client';
import {
  IconCancel,
  IconCheckCircle,
  IconClock,
  IconClose,
  IconEye,
  IconMoney,
  IconRefund,
  IconSearch,
  IconTicket,
} from '../../components/adminIcons';
import { EmptyRow, Pagination, StatCard, StatusBadge } from '../../components/adminUi';
import { FARE_NAMES } from '../../data/bookingConstants';
import { formatDateTime, formatMoney } from '../../utils/formatters';

const PAGE_SIZE = 15;

const STATUS_OPTIONS = [
  { id: 'ALL', label: 'Tất cả trạng thái' },
  { id: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { id: 'CONFIRMED', label: 'Đã xác nhận' },
  { id: 'EXCHANGED', label: 'Đã đổi vé' },
  { id: 'EXPIRED', label: 'Hết hạn TT' },
  { id: 'REFUND_PENDING', label: 'Chờ hoàn tiền' },
  { id: 'REFUNDED', label: 'Đã hoàn tiền' },
  { id: 'CANCELLED', label: 'Đã hủy' },
  { id: 'CANCELLED_BY_AIRLINE', label: 'Hãng hủy' },
];

const QUICK_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'CONFIRMED', label: 'Đã xác nhận' },
  { id: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { id: 'REFUND_PENDING', label: 'Chờ hoàn' },
  { id: 'CANCELLED', label: 'Đã hủy' },
];

export default function BookingsPage({ bookings, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [busyId, setBusyId] = useState(null);
  const [page, setPage] = useState(1);
  const [detailBooking, setDetailBooking] = useState(null);

  const statusCounts = useMemo(() => {
    const counts = { ALL: bookings.length };
    bookings.forEach((b) => {
      counts[b.status] = (counts[b.status] || 0) + 1;
    });
    return counts;
  }, [bookings]);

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
    () =>
      filtered
        .filter((b) => b.status === 'CONFIRMED' || b.status === 'EXCHANGED')
        .reduce((sum, b) => sum + Number(b.totalPrice || 0), 0),
    [filtered]
  );
  const pendingRefundTotal = useMemo(
    () =>
      filtered
        .filter((b) => b.status === 'REFUND_PENDING' || b.status === 'CANCELLED_BY_AIRLINE')
        .reduce((sum, b) => sum + Number(b.refundAmount || 0), 0),
    [filtered]
  );
  const refundedTotal = useMemo(
    () =>
      filtered
        .filter((b) => b.status === 'REFUNDED')
        .reduce((sum, b) => sum + Number(b.refundAmount || 0), 0),
    [filtered]
  );

  const handleConfirmPayment = async (booking) => {
    if (!window.confirm(`Xác nhận đã thu tiền cho đơn giữ chỗ ${booking.bookingCode}?`)) return;
    setBusyId(booking.id);
    try {
      await bookingApi.pay(booking.id, { paymentMethod: 'ADMIN_CONFIRM' });
      notify('success', `Đã xác nhận thanh toán cho đơn ${booking.bookingCode} và chốt ghế.`);
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (booking) => {
    const isPaid = booking.status === 'CONFIRMED' || booking.status === 'EXCHANGED';
    const reason = window.prompt(
      isPaid
        ? `Hủy đơn đã thanh toán ${booking.bookingCode} (sẽ chuyển sang Chờ hoàn tiền 80% và trả ghế).\nNhập lý do hủy:`
        : `Hủy đơn giữ chỗ ${booking.bookingCode}.\nNhập lý do hủy:`,
      'Quản trị viên hủy đơn theo yêu cầu'
    );
    if (reason === null) return;
    setBusyId(booking.id);
    try {
      await bookingApi.cancel(booking.id, reason.trim());
      notify(
        'success',
        isPaid
          ? `Đã hủy đơn ${booking.bookingCode}, trả ghế và chuyển sang Chờ hoàn tiền.`
          : `Đã hủy đơn giữ chỗ ${booking.bookingCode} và nhả ghế.`
      );
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveRefund = async (booking) => {
    const ref = window.prompt(
      `Duyệt hoàn tiền ${formatMoney(Number(booking.refundAmount || booking.totalPrice || 0))} cho đơn ${
        booking.bookingCode
      }.\nNhập mã giao dịch hoàn tiền (để trống để tự sinh):`,
      ''
    );
    if (ref === null) return;
    setBusyId(booking.id);
    try {
      const updated = await bookingApi.approveRefund(booking.id, ref.trim());
      notify(
        'success',
        `Đã duyệt hoàn tiền cho đơn ${booking.bookingCode} (Mã GD: ${updated.refundReference || '—'}).`
      );
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={<IconMoney className="h-5 w-5" />}
          tone="red"
          label="Doanh thu xác nhận"
          value={formatMoney(confirmedRevenue)}
          sub={`${(statusCounts.CONFIRMED || 0) + (statusCounts.EXCHANGED || 0)} đơn xác nhận / đổi vé`}
        />
        <StatCard
          icon={<IconClock className="h-5 w-5" />}
          tone="amber"
          label="Chờ duyệt hoàn tiền"
          value={formatMoney(pendingRefundTotal)}
          sub={`${(statusCounts.REFUND_PENDING || 0) + (statusCounts.CANCELLED_BY_AIRLINE || 0)} đơn đang chờ xử lý`}
        />
        <StatCard
          icon={<IconCheckCircle className="h-5 w-5" />}
          tone="sky"
          label="Đã hoàn tiền"
          value={formatMoney(refundedTotal)}
          sub={`${statusCounts.REFUNDED || 0} đơn đã hoàn tất`}
        />
      </div>

      {/* Unified Filter Bar */}
      <div className="adm-card flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {QUICK_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const cnt = statusCounts[tab.id] || 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                    active ? 'bg-red-50 text-vj-red' : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {cnt}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64 max-w-full">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm PNR, chuyến, khách, SĐT..."
              className="adm-input w-full pl-8"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adm-input">
            {STATUS_OPTIONS.map((st) => (
              <option key={st.id} value={st.id}>
                {st.label} ({statusCounts[st.id] || 0})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bookings Table — Balanced 7 columns, zero horizontal clipping */}
      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Mã PNR / Ngày đặt</th>
                <th>Chuyến bay</th>
                <th>Hành khách & Liên hệ</th>
                <th>Hạng vé</th>
                <th className="text-right">Tổng tiền</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((b) => {
                const notDeparted = !b.departureTime || new Date(b.departureTime) > new Date();
                const isPending = b.status === 'PENDING_PAYMENT';
                const isActivePaid = b.status === 'CONFIRMED' || b.status === 'EXCHANGED';
                const canCancel = (isPending || isActivePaid) && notDeparted;
                const canApproveRefund =
                  b.status === 'REFUND_PENDING' || b.status === 'CANCELLED_BY_AIRLINE';

                return (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-red-50 px-2 py-0.5 font-mono text-xs font-extrabold text-vj-red">
                          {b.bookingCode}
                        </span>
                        <span className="text-[11px] text-slate-400">#{b.userId ?? '-'}</span>
                      </div>
                      <div className="mt-1 text-[11px] tabular-nums text-slate-400">
                        {formatDateTime(b.createdAt) || '-'}
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {b.flightNumber} · {b.departureCode} → {b.arrivalCode}
                      </div>
                      <div className="text-[11px] tabular-nums text-slate-500">{formatDateTime(b.departureTime)}</div>
                      {b.exchangedFromFlightNumber && (
                        <div className="mt-0.5 text-[11px] font-medium text-indigo-600">
                          Đổi từ {b.exchangedFromFlightNumber}
                        </div>
                      )}
                    </td>

                    <td className="text-xs">
                      {(b.passengers || []).map((p) => (
                        <div key={p.id} className="font-semibold text-slate-800">
                          {p.fullName}{' '}
                          <span
                            className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              p.seatNumber
                                ? 'bg-slate-100 text-slate-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {p.seatNumber ? `Ghế ${p.seatNumber}` : 'Check-in chọn'}
                          </span>
                        </div>
                      ))}
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {b.contactEmail}
                        {b.contactPhone ? ` · ${b.contactPhone}` : ''}
                      </div>
                    </td>

                    <td className="whitespace-nowrap text-xs">
                      <div className="font-semibold text-slate-700">{FARE_NAMES[b.fareClass] || b.fareClass}</div>
                      {Number(b.servicesAmount || 0) > 0 && (
                        <div className="text-[11px] text-slate-400">DV: {formatMoney(Number(b.servicesAmount))}</div>
                      )}
                      {b.voucherCode && (
                        <div className="mt-0.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                          {b.voucherCode}
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap text-right tabular-nums">
                      <div className="font-bold text-slate-900">{formatMoney(Number(b.totalPrice || 0))}</div>
                      {Number(b.discountAmount || 0) > 0 && (
                        <div className="text-[11px] font-medium text-emerald-600">
                          -{formatMoney(Number(b.discountAmount))}
                        </div>
                      )}
                      {Number(b.refundAmount || 0) > 0 && (
                        <div
                          className={`text-[11px] font-medium ${
                            b.status === 'REFUNDED' ? 'text-sky-700' : 'text-amber-600'
                          }`}
                        >
                          {b.status === 'REFUNDED' ? 'Đã hoàn' : 'Hoàn'}: {formatMoney(Number(b.refundAmount))}
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap">
                      <StatusBadge status={b.status} />
                      {isPending && b.holdExpiresAt && (
                        <div className="mt-0.5 text-[10px] tabular-nums text-amber-700">
                          Hạn: {formatDateTime(b.holdExpiresAt)}
                        </div>
                      )}
                      {b.status === 'REFUNDED' && b.refundReference && (
                        <div className="mt-0.5 font-mono text-[10px] text-sky-700">{b.refundReference}</div>
                      )}
                      {b.cancelReason && (
                        <div className="mt-0.5 max-w-[140px] truncate text-[11px] text-slate-400" title={b.cancelReason}>
                          {b.cancelReason}
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setDetailBooking(b)} className="adm-btn-ghost">
                          <IconEye className="h-3.5 w-3.5" />
                          <span>Chi tiết</span>
                        </button>
                        {isPending && notDeparted && (
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => handleConfirmPayment(b)}
                            className="adm-btn-ok"
                          >
                            <IconCheckCircle className="h-3.5 w-3.5" />
                            <span>Xác nhận</span>
                          </button>
                        )}
                        {canApproveRefund && (
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => handleApproveRefund(b)}
                            className="adm-btn-info"
                          >
                            <IconRefund className="h-3.5 w-3.5" />
                            <span>Duyệt hoàn</span>
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => handleCancel(b)}
                            className="adm-btn-danger"
                          >
                            <IconCancel className="h-3.5 w-3.5" />
                            <span>Hủy</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {paged.length === 0 && (
                <EmptyRow
                  colSpan={7}
                  icon={<IconTicket className="h-5 w-5" />}
                  text="Chưa có đơn đặt vé nào phù hợp."
                />
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={safePage}
          totalPages={totalPages}
          total={filtered.length}
          pageSize={PAGE_SIZE}
          onPage={setPage}
        />
      </div>

      {/* Slide-over Right Drawer chi tiết đơn đặt vé */}
      {detailBooking && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
          onClick={() => setDetailBooking(null)}
        >
          <div
            className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-rose-100 bg-rose-50/50 px-6 py-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-base font-extrabold text-vj-red ring-1 ring-rose-200">
                  {detailBooking.bookingCode}
                </span>
                <StatusBadge status={detailBooking.status} />
                <span className="text-xs text-slate-500">User #{detailBooking.userId ?? '-'}</span>
              </div>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="adm-btn-ghost px-2.5 py-1.5 text-xs"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Thông tin chuyến bay</div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {detailBooking.flightNumber} · {detailBooking.departureCode} → {detailBooking.arrivalCode}
                  </div>
                  <div className="text-slate-600">Khởi hành: {formatDateTime(detailBooking.departureTime) || '-'}</div>
                  <div className="text-slate-600">Hạ cánh: {formatDateTime(detailBooking.arrivalTime) || '-'}</div>
                  <div className="text-slate-600">
                    Hạng vé: <strong>{FARE_NAMES[detailBooking.fareClass] || detailBooking.fareClass}</strong>
                  </div>
                  {detailBooking.exchangedFromFlightNumber && (
                    <div className="font-medium text-indigo-600">
                      Đổi từ chuyến {detailBooking.exchangedFromFlightNumber} (
                      {formatDateTime(detailBooking.exchangedFromDepartureTime) || '-'})
                    </div>
                  )}
                </div>

                <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Liên hệ & Thời gian</div>
                  <div className="text-slate-700">Email: <strong>{detailBooking.contactEmail || '-'}</strong></div>
                  <div className="text-slate-700">SĐT: <strong>{detailBooking.contactPhone || '-'}</strong></div>
                  <div className="text-slate-600">Ngày đặt: {formatDateTime(detailBooking.createdAt) || '-'}</div>
                  {detailBooking.paidAt && (
                    <div className="text-emerald-700">Thanh toán lúc: {formatDateTime(detailBooking.paidAt)}</div>
                  )}
                  {detailBooking.paymentMethod && (
                    <div className="text-slate-600">
                      PT thanh toán: <strong>{detailBooking.paymentMethod}</strong>{' '}
                      {detailBooking.paymentReference && (
                        <span className="font-mono text-[11px] text-slate-500">({detailBooking.paymentReference})</span>
                      )}
                    </div>
                  )}
                  {detailBooking.status === 'PENDING_PAYMENT' && detailBooking.holdExpiresAt && (
                    <div className="font-semibold text-amber-700">
                      Hạn giữ chỗ 10p: {formatDateTime(detailBooking.holdExpiresAt)}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Hành khách & Ghế ({(detailBooking.passengers || []).length})
                </div>
                <div className="space-y-1.5">
                  {(detailBooking.passengers || []).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-slate-800"
                    >
                      <div>
                        <strong>{p.fullName}</strong>
                        {p.idNumber && <span className="ml-2 text-slate-500">CCCD/PP: {p.idNumber}</span>}
                      </div>
                      <span className="rounded-md bg-white px-2.5 py-0.5 font-bold text-vj-red ring-1 ring-slate-200">
                        {p.seatNumber ? `Ghế ${p.seatNumber}` : 'Chọn khi Check-in'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-slate-200 p-3.5 text-slate-700">
                <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Bảng kê giá & Hoàn tiền
                </div>
                {detailBooking.baseTicketPrice != null && (
                  <div className="flex justify-between">
                    <span>Giá vé sàn:</span>
                    <strong className="tabular-nums">{formatMoney(Number(detailBooking.baseTicketPrice))}</strong>
                  </div>
                )}
                {detailBooking.voucherCode && Number(detailBooking.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Voucher ({detailBooking.voucherCode}):</span>
                    <strong className="tabular-nums">-{formatMoney(Number(detailBooking.discountAmount))}</strong>
                  </div>
                )}
                {detailBooking.serviceFeeAmount != null && (
                  <div className="flex justify-between">
                    <span>Phí dịch vụ & quản trị sàn:</span>
                    <strong className="tabular-nums">{formatMoney(Number(detailBooking.serviceFeeAmount))}</strong>
                  </div>
                )}
                {detailBooking.airportFeeAmount != null && (
                  <div className="flex justify-between">
                    <span>Phí sân bay & an ninh:</span>
                    <strong className="tabular-nums">{formatMoney(Number(detailBooking.airportFeeAmount))}</strong>
                  </div>
                )}
                {detailBooking.taxAmount != null && (
                  <div className="flex justify-between">
                    <span>Thuế VAT:</span>
                    <strong className="tabular-nums">{formatMoney(Number(detailBooking.taxAmount))}</strong>
                  </div>
                )}
                {Number(detailBooking.servicesAmount || 0) > 0 && (
                  <div className="flex justify-between">
                    <span>Dịch vụ thêm (hành lý, bảo hiểm...):</span>
                    <strong className="tabular-nums">{formatMoney(Number(detailBooking.servicesAmount))}</strong>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                  <span>Tổng thanh toán:</span>
                  <span className="tabular-nums text-vj-red">{formatMoney(Number(detailBooking.totalPrice || 0))}</span>
                </div>
                {Number(detailBooking.refundAmount || 0) > 0 && (
                  <div className="flex justify-between font-bold text-sky-700">
                    <span>{detailBooking.status === 'REFUNDED' ? 'Đã hoàn tiền:' : 'Hoàn dự kiến:'}</span>
                    <span className="tabular-nums">{formatMoney(Number(detailBooking.refundAmount))}</span>
                  </div>
                )}
                {detailBooking.refundReference && (
                  <div className="flex justify-between text-sky-700">
                    <span>Mã GD hoàn tiền:</span>
                    <span className="font-mono font-bold">{detailBooking.refundReference}</span>
                  </div>
                )}
                {detailBooking.cancelReason && (
                  <div className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
                    <strong>Lý do hủy:</strong> {detailBooking.cancelReason}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
