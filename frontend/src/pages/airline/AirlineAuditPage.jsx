import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import { IconFile, IconRefresh, IconSearch } from '../../components/adminIcons';
import { Badge, EmptyRow, Notice } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';
import { TableSkeleton } from './AirlineUi';

const ACTION_META = {
  CREATE_FLIGHT: ['Tạo chuyến bay', 'green'],
  BATCH_CREATE_FLIGHTS: ['Tạo lịch hàng loạt', 'green'],
  PUBLISH_FLIGHT: ['Phát hành chuyến', 'green'],
  DELETE_DRAFT: ['Xóa bản nháp', 'gray'],
  UPDATE_FLIGHT: ['Sửa giờ / giá', 'blue'],
  SWAP_AIRCRAFT: ['Đổi tàu bay (Swap)', 'indigo'],
  CHANGE_STATUS: ['Hoãn / Hủy chuyến', 'amber'],
  UPDATE_OPERATION: ['Tiến trình bay', 'blue'],
  UPDATE_SEAT_STATUS: ['Đổi trạng thái ghế', 'indigo'],
  CREATE_AIRCRAFT: ['Thêm tàu bay', 'green'],
  UPDATE_AIRCRAFT: ['Sửa hồ sơ tàu bay', 'blue'],
  UPDATE_AIRCRAFT_STATUS: ['Trạng thái tàu bay', 'amber'],
  ADD_MAINTENANCE: ['Lập lịch bảo dưỡng', 'amber'],
  DELETE_MAINTENANCE: ['Xóa lịch bảo dưỡng', 'gray'],
  COUNTER_CHECKIN: ['Check-in quầy DCS', 'green'],
  CHANGE_SEAT_COUNTER: ['Đổi ghế tại quầy', 'blue'],
  BOARD_PASSENGER: ['Lên tàu bay', 'green'],
  OFFLOAD_BAGGAGE: ['Bốc dỡ hành lý No-show', 'red'],
  CLOSE_FLIGHT: ['Chốt chuyến (Manifest)', 'indigo'],
  CANCEL_CHECKIN: ['Hủy check-in', 'amber'],
  CREATE_USER: ['Tạo tài khoản', 'indigo'],
  CHANGE_ROLE: ['Đổi vai trò', 'indigo'],
  CHANGE_STATION: ['Đổi sân bay công tác', 'blue'],
  LOCK_USER: ['Khóa mềm nhân viên', 'red'],
  UNLOCK_USER: ['Mở khóa nhân viên', 'green'],
  CHANGE_PASSWORD: ['Đổi mật khẩu', 'indigo'],
  DELETE_USER: ['Xóa tài khoản', 'red'],
  CONFIGURE_CHAOS: ['Giả lập sự cố', 'gray'],
};

// Nhật ký thao tác của nhân viên hãng (bảng audit_logs, tối đa 200 dòng mới nhất)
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
    <div className="space-y-4">
      <div className="occ-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm người thao tác, đối tượng, chi tiết..."
              className="occ-input w-72 pl-8 text-xs sm:w-80"
            />
          </div>
          <select
            aria-label="Lọc loại hành động"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="occ-input text-xs"
          >
            <option value="ALL">Mọi hành động</option>
            {Object.entries(ACTION_META).map(([k, [label]]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="font-mono tabular-nums">
            <strong className="text-slate-900">{filtered.length}</strong> / {entries.length} bản ghi
          </span>
          <button type="button" onClick={load} disabled={loading} className="occ-btn-ghost">
            <IconRefresh className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1E3A8A]' : ''}`} />
            <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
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
                <th>Người thao tác</th>
                <th>Hành động</th>
                <th>Đối tượng</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {loading && entries.length === 0 ? (
                <TableSkeleton cols={5} rows={6} />
              ) : (
                filtered.map((e, i) => {
                  const [label, tone] = ACTION_META[e.action] || [e.action, 'gray'];
                  return (
                    <tr key={`${e.timestamp}-${i}`}>
                      <td className="whitespace-nowrap font-mono text-xs text-slate-600 tabular-nums">
                        {formatDateTime(e.timestamp)}
                      </td>
                      <td className="font-mono text-xs font-semibold text-slate-800">{e.actor || '—'}</td>
                      <td className="whitespace-nowrap">
                        <Badge tone={tone}>{label}</Badge>
                      </td>
                      <td className="whitespace-nowrap font-mono text-xs font-bold text-[#1E3A8A]">{e.target}</td>
                      <td className="text-xs text-slate-700">{e.detail}</td>
                    </tr>
                  );
                })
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
