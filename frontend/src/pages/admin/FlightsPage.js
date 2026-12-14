import React, { useEffect, useMemo, useState } from 'react';
import { flightApi, getErrorMessage } from '../../api/client';
import { EmptyRow, Pagination, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

const PAGE_SIZE = 20;

// Lịch bay trên sàn là bản sao đồng bộ từ hãng bay: trang này CHỈ XEM, đồng bộ và xem ghế.
// Tạo, sửa, hoãn, hủy chuyến do nhân viên hãng làm ở trang /airline.
export default function FlightsPage({ flights, airports, onRefresh, onViewSeats, notify }) {
  const [syncing, setSyncing] = useState(false);
  const [syncInfo, setSyncInfo] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [hidePast, setHidePast] = useState(true);
  const [page, setPage] = useState(1);

  const airportMap = useMemo(() => Object.fromEntries(airports.map((a) => [a.id, a])), [airports]);

  const filteredFlights = useMemo(() => {
    const now = Date.now();
    const q = search.trim().toLowerCase();
    return flights
      .filter((f) => {
        const dep = airportMap[f.departureAirportId]?.code || f.departureAirportCode || '';
        const arr = airportMap[f.arrivalAirportId]?.code || f.arrivalAirportCode || '';
        const matchesSearch =
          !q ||
          f.flightNumber?.toLowerCase().includes(q) ||
          f.airline?.toLowerCase().includes(q) ||
          `${dep}-${arr}`.toLowerCase().includes(q) ||
          `${dep} ${arr}`.toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
        const matchesDate = !dateFilter || (f.departureTime || '').startsWith(dateFilter);
        const matchesTime = !hidePast || !f.departureTime || new Date(f.departureTime).getTime() >= now;
        return matchesSearch && matchesStatus && matchesDate && matchesTime;
      })
      .sort((a, b) => new Date(a.departureTime || 0) - new Date(b.departureTime || 0));
  }, [flights, airportMap, search, statusFilter, dateFilter, hidePast]);

  const totalPages = Math.max(1, Math.ceil(filteredFlights.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedFlights = filteredFlights.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, dateFilter, hidePast]);

  const loadSyncInfo = async () => {
    try {
      setSyncInfo(await flightApi.syncStatus());
    } catch {
      setSyncInfo(null);
    }
  };

  useEffect(() => {
    loadSyncInfo();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await flightApi.syncFromAirline();
      notify('success', `${res.message}: tạo ${res.created}, cập nhật ${res.updated}, bỏ qua ${res.skipped}.`);
      await onRefresh();
      await loadSyncInfo();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSyncing(false);
    }
  };

  const breaker = syncInfo?.circuitBreaker;
  const breakerTone =
    breaker === 'CLOSED' ? 'bg-emerald-100 text-emerald-700' : breaker ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500';

  return (
    <div className="space-y-5">
      {/* Đồng bộ lịch bay từ airline-api */}
      <div className="adm-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-2xl">🔄</span>
          <div className="text-sm">
            <div className="font-bold text-slate-900">Nguồn dữ liệu: airline-api (hãng bay)</div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>
                {syncInfo?.lastSync
                  ? `Đồng bộ gần nhất ${syncInfo.lastSync.time?.slice(11, 16)}: ${syncInfo.lastSync.message}`
                  : 'Chưa có thông tin đồng bộ'}
              </span>
              {breaker && (
                <span className={`rounded-full px-2 py-0.5 font-semibold ${breakerTone}`}>Mạch bảo vệ: {breaker}</span>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Lịch bay do hãng quản lý, sàn chỉ nhận về. Tạo, sửa, hoãn hoặc hủy chuyến ở{' '}
              <a href="/airline" className="font-semibold text-vj-red hover:underline">
                cổng quản trị hãng bay
              </a>
              .
            </div>
          </div>
        </div>
        <button type="button" onClick={handleSync} disabled={syncing} className="adm-btn-primary">
          {syncing ? 'Đang đồng bộ...' : '↻ Đồng bộ từ hãng bay'}
        </button>
      </div>

      {/* Thanh công cụ & Bộ lọc */}
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm số hiệu, hãng, chặng (SGN-HAN)..."
          className="adm-input w-72"
        />
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="adm-input" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adm-input">
          <option value="ALL">Tất cả trạng thái</option>
          <option value="SCHEDULED">Đúng giờ</option>
          <option value="DELAYED">Hoãn</option>
          <option value="CANCELLED">Đã hủy</option>
        </select>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm">
          <input
            type="checkbox"
            checked={hidePast}
            onChange={(e) => setHidePast(e.target.checked)}
            className="h-3.5 w-3.5 accent-vj-red"
          />
          Ẩn chuyến đã khởi hành
        </label>
        {dateFilter && (
          <button type="button" onClick={() => setDateFilter('')} className="text-xs font-semibold text-vj-red hover:underline">
            Xóa lọc ngày
          </button>
        )}
        <span className="ml-auto text-xs text-slate-500">
          <strong className="text-slate-800">{filteredFlights.length}</strong> chuyến
        </span>
      </div>

      {/* Bảng chuyến bay */}
      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Chuyến bay</th>
                <th>Hành trình</th>
                <th>Cất cánh / Hạ cánh</th>
                <th>Thời gian bay</th>
                <th>Ghế trống</th>
                <th>Giá vé</th>
                <th>Nguồn</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {pagedFlights.map((flight) => {
                const dep = airportMap[flight.departureAirportId];
                const arr = airportMap[flight.arrivalAirportId];
                return (
                  <tr key={flight.id}>
                    <td className="text-xs text-slate-400">#{flight.id}</td>
                    <td className="whitespace-nowrap">
                      <span className="inline-block rounded-md bg-red-50 px-2.5 py-1 font-bold text-vj-red">
                        {flight.flightNumber}
                      </span>
                      <div className="mt-0.5 text-[11px] text-slate-400">{flight.airline}</div>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {dep?.code || flight.departureAirportCode || flight.departureAirportId} →{' '}
                        {arr?.code || flight.arrivalAirportCode || flight.arrivalAirportId}
                      </div>
                      <div className="text-xs text-slate-500">
                        {dep?.city || ''} - {arr?.city || ''}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-600">
                      <div>Đi: {formatDateTime(flight.departureTime) || '-'}</div>
                      <div>Đến: {formatDateTime(flight.arrivalTime) || '-'}</div>
                    </td>
                    <td className="whitespace-nowrap text-slate-600">
                      {durationText(flight.departureTime, flight.arrivalTime)}
                    </td>
                    <td className="whitespace-nowrap text-xs">
                      {flight.availableSeats != null ? (
                        <>
                          <div className="font-bold text-slate-800">Tổng: {flight.availableSeats}</div>
                          {(flight.availableBusinessSeats != null || flight.availableEconomySeats != null) && (
                            <div className="text-[11px] text-slate-500">
                              TG: {flight.availableBusinessSeats ?? '-'} · PT: {flight.availableEconomySeats ?? '-'}
                            </div>
                          )}
                        </>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap font-bold text-slate-900">
                      {formatMoney(Number(flight.price || 0))}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {flight.source || '-'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={flight.status} />
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <button onClick={() => onViewSeats(flight.id)} className="adm-btn-info">
                        💺 Ghế
                      </button>
                    </td>
                  </tr>
                );
              })}
              {pagedFlights.length === 0 && (
                <EmptyRow colSpan={10} icon="✈️" text="Không tìm thấy chuyến bay phù hợp." />
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={safePage}
          totalPages={totalPages}
          total={filteredFlights.length}
          pageSize={PAGE_SIZE}
          onPage={setPage}
        />
      </div>
    </div>
  );
}
