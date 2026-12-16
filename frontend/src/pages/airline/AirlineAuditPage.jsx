import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, getAirlineError } from '../../api/airlineClient';
import { Badge, EmptyRow, Notice } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

const ACTION_META = {
  CREATE_FLIGHT: ['Tạo chuyến', 'green'],
  UPDATE_FLIGHT: ['Sửa giờ/giá', 'blue'],
  CHANGE_STATUS: ['Đổi trạng thái', 'amber'],
  UPDATE_OPERATION: ['Tiến trình bay', 'blue'],
  UPDATE_SEAT_STATUS: ['Đổi trạng thái ghế', 'indigo'],
  COUNTER_CHECKIN: ['Check-in quầy', 'green'],
  BOARD_PASSENGER: ['Lên tàu bay', 'green'],
  CANCEL_CHECKIN: ['Hủy check-in', 'amber'],
  CREATE_USER: ['Tạo tài khoản', 'indigo'],
  CHANGE_ROLE: ['Đổi vai trò', 'indigo'],
  CHANGE_PASSWORD: ['Đổi mật khẩu', 'indigo'],
  DELETE_USER: ['Xóa tài khoản', 'red'],
  CONFIGURE_CHAOS: ['Giả lập sự cố', 'gray'],
};

// Nhật ký thao tác của nhân viên hãng (lưu trong bảng audit_logs, tối đa 200 dòng mới nhất)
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm người thao tác, đối tượng, chi tiết..."
            className="adm-input w-80"
          />
          <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="adm-input">
            <option value="ALL">Mọi hành động</option>
            {Object.entries(ACTION_META).map(([k, [label]]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>
            <strong className="text-slate-800">{filtered.length}</strong> / {entries.length} thao tác gần nhất
          </span>
          <button type="button" onClick={load} disabled={loading} className="adm-btn-ghost">
            {loading ? 'Đang tải...' : '↻ Làm mới'}
          </button>
        </div>
      </div>

      {error && <Notice type="error">{error}</Notice>}

      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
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
              {filtered.map((e, i) => {
                const [label, tone] = ACTION_META[e.action] || [e.action, 'gray'];
                return (
                  <tr key={`${e.timestamp}-${i}`}>
                    <td className="whitespace-nowrap text-xs text-slate-600">{formatDateTime(e.timestamp)}</td>
                    <td className="text-xs font-medium text-slate-800">{e.actor || '—'}</td>
                    <td className="whitespace-nowrap">
                      <Badge tone={tone}>{label}</Badge>
                    </td>
                    <td className="whitespace-nowrap text-xs font-bold text-vj-red">{e.target}</td>
                    <td className="text-xs text-slate-600">{e.detail}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && !loading && <EmptyRow colSpan={5} icon="📋" text="Chưa có thao tác nào." />}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
