import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import { IconFile, IconRefresh, IconSearch } from '../../components/adminIcons';
import { EmptyRow, Notice } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';
import { TableSkeleton } from './AirlineUi';

const ACTION_LABEL = {
  CREATE_FLIGHT: 'Tạo chuyến bay',
  BATCH_CREATE_FLIGHTS: 'Tạo lịch hàng loạt',
  PUBLISH_FLIGHT: 'Phát hành chuyến',
  DELETE_DRAFT: 'Xóa bản nháp',
  UPDATE_FLIGHT: 'Sửa giờ / giá',
  SWAP_AIRCRAFT: 'Đổi tàu bay',
  CHANGE_STATUS: 'Hoãn / Hủy chuyến',
  UPDATE_OPERATION: 'Tiến trình bay',
  UPDATE_SEAT_STATUS: 'Đổi trạng thái ghế',
  CREATE_AIRCRAFT: 'Thêm tàu bay',
  UPDATE_AIRCRAFT: 'Sửa tàu bay',
  UPDATE_AIRCRAFT_STATUS: 'Trạng thái tàu bay',
  ADD_MAINTENANCE: 'Lập lịch bảo dưỡng',
  DELETE_MAINTENANCE: 'Xóa bảo dưỡng',
  COUNTER_CHECKIN: 'Check-in quầy',
  CHANGE_SEAT_COUNTER: 'Đổi ghế tại quầy',
  BOARD_PASSENGER: 'Lên tàu bay',
  OFFLOAD_BAGGAGE: 'Bốc dỡ hành lý',
  CLOSE_FLIGHT: 'Chốt chuyến',
  CANCEL_CHECKIN: 'Hủy check-in',
  CREATE_USER: 'Tạo tài khoản',
  CHANGE_ROLE: 'Đổi vai trò',
  CHANGE_STATION: 'Đổi trạm sân bay',
  LOCK_USER: 'Khóa tài khoản',
  UNLOCK_USER: 'Mở khóa tài khoản',
  CHANGE_PASSWORD: 'Đổi mật khẩu',
  DELETE_USER: 'Xóa tài khoản',
  CONFIGURE_CHAOS: 'Giả lập sự cố',
};

export default function AirlineAuditPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setEntries(await airlineApi.audit());
    } catch (err) {
      setError(getAirlineError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (actionFilter === 'ALL' || e.action === actionFilter) &&
        (!q ||
          e.actor?.toLowerCase().includes(q) ||
          e.target?.toLowerCase().includes(q) ||
          e.detail?.toLowerCase().includes(q))
    );
  }, [entries, actionFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm nhân viên, đối tượng, chi tiết..."
              className="occ-input w-64 pl-8 text-xs sm:w-72"
            />
          </div>
          <select
            aria-label="Lọc loại hành động"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="occ-input text-xs"
          >
            <option value="ALL">Mọi hành động</option>
            {Object.entries(ACTION_LABEL).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="font-mono tabular-nums">
            {filtered.length} / {entries.length} bản ghi
          </span>
          <button type="button" onClick={load} disabled={loading} className="occ-btn-ghost">
            <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1E3A8A]' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert">
          <Notice type="error">{error}</Notice>
        </div>
      )}

      <div className="occ-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="occ-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Nhân viên</th>
                <th>Hành động</th>
                <th>Đối tượng</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {loading && entries.length === 0 ? (
                <TableSkeleton cols={5} rows={6} />
              ) : (
                filtered.map((e, i) => (
                  <tr key={`${e.timestamp}-${i}`}>
                    <td className="whitespace-nowrap font-mono text-xs text-slate-500 tabular-nums">
                      {formatDateTime(e.timestamp)}
                    </td>
                    <td className="font-mono text-xs text-slate-700">{e.actor || '—'}</td>
                    <td className="whitespace-nowrap text-xs font-medium text-slate-900">
                      {ACTION_LABEL[e.action] || e.action}
                    </td>
                    <td className="whitespace-nowrap font-mono text-xs font-medium text-[#1E3A8A]">{e.target}</td>
                    <td className="text-xs text-slate-600">{e.detail}</td>
                  </tr>
                ))
              )}
              {filtered.length === 0 && !loading && (
                <EmptyRow colSpan={5} icon={<IconFile className="h-5 w-5" />} text="Chưa có thao tác nào." />
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
