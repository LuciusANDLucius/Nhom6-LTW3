import React, { useEffect, useMemo, useState } from 'react';
import { flightApi, getErrorMessage, pricingApi } from '../../api/client';
import { EmptyRow, Pagination, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

const PAGE_SIZE = 20;

// Lịch bay do hãng quản lý (đồng bộ từ airline-api).
// SÀN bán vé quyết định GIÁ BÁN LẺ (cấu hình % điều chỉnh hoặc đặt giá riêng từng chuyến) + PHÍ + THUẾ VAT.
export default function FlightsPage({ flights, airports, onRefresh, onViewSeats, notify }) {
  const [syncing, setSyncing] = useState(false);
  const [syncInfo, setSyncInfo] = useState(null);

  const [policy, setPolicy] = useState({
    markupPercent: 5,
    platformServiceFee: 120000,
    airportFee: 250000,
    adminFee: 80000,
    vatRate: 10,
  });
  const [savingPolicy, setSavingPolicy] = useState(false);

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
          f.aircraftCode?.toLowerCase().includes(q) ||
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
    pricingApi
      .getPolicy()
      .then((p) => {
        if (p) {
          setPolicy({
            markupPercent: p.markupPercent ?? 5,
            platformServiceFee: p.platformServiceFee ?? 120000,
            airportFee: p.airportFee ?? 250000,
            adminFee: p.adminFee ?? 80000,
            vatRate: p.vatRate ?? 10,
          });
        }
      })
      .catch(() => {});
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

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    setSavingPolicy(true);
    try {
      const updated = await pricingApi.updatePolicy({
        markupPercent: Number(policy.markupPercent),
        platformServiceFee: Number(policy.platformServiceFee),
        airportFee: Number(policy.airportFee),
        adminFee: Number(policy.adminFee),
        vatRate: Number(policy.vatRate),
      });
      setPolicy({
        markupPercent: updated.markupPercent,
        platformServiceFee: updated.platformServiceFee,
        airportFee: updated.airportFee,
        adminFee: updated.adminFee,
        vatRate: updated.vatRate,
      });
      notify('success', 'Đã cập nhật biểu giá sàn, phí và thuế VAT cho toàn bộ chuyến bay.');
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleSetPlatformPrice = async (flight) => {
    const currentVal = flight.platformPrice != null ? String(flight.platformPrice) : String(flight.price || '');
    const input = window.prompt(
      `Đặt giá bán sàn (chưa gồm phí + thuế) cho ${flight.flightNumber} (Giá gốc hãng: ${formatMoney(
        Number(flight.airlineBaseFare || flight.price || 0)
      )}).\nĐể trống rồi bấm OK để quay về tính tự động theo % sàn:`,
      currentVal
    );
    if (input === null) return;
    const trimmed = input.trim();
    const nextPrice = trimmed === '' ? null : Number(trimmed);
    if (nextPrice !== null && (!Number.isFinite(nextPrice) || nextPrice < 1000)) {
      notify('error', 'Giá bán sàn phải là số hợp lệ từ 1.000 VND trở lên.');
      return;
    }
    try {
      await flightApi.updatePlatformPrice(flight.id, nextPrice);
      notify(
        'success',
        nextPrice === null
          ? `Đã trả chuyến ${flight.flightNumber} về giá tính theo % chung của sàn.`
          : `Đã đặt giá bán sàn cho ${flight.flightNumber}: ${formatMoney(nextPrice)}.`
      );
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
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
            <div className="font-bold text-slate-900">Nguồn lịch bay: airline-api (hãng bay)</div>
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
              Lịch bay & tiến trình khai thác do hãng quản lý ở{' '}
              <a href="/airline" className="font-semibold text-vj-red hover:underline">
                cổng quản trị hãng bay
              </a>
              ; <strong>giá bán vé + phí + thuế do sàn quyết định ngay bên dưới</strong>.
            </div>
          </div>
        </div>
        <button type="button" onClick={handleSync} disabled={syncing} className="adm-btn-primary">
          {syncing ? 'Đang đồng bộ...' : '↻ Đồng bộ từ hãng bay'}
        </button>
      </div>

      {/* Chính sách giá vé, phí và thuế của Sàn */}
      <form onSubmit={handleSavePolicy} className="adm-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              💰 Biểu giá bán, phí dịch vụ & thuế VAT do Sàn quyết định
            </h3>
            <p className="text-xs text-slate-500">
              Tổng thanh toán = Giá vé sàn (giá gốc hãng × (1 + biên độ %) hoặc giá sàn đặt riêng) × hệ số hạng + Phí sàn + Phí sân bay + Phí quản trị + Thuế VAT.
            </p>
          </div>
          <button type="submit" disabled={savingPolicy} className="adm-btn-primary">
            {savingPolicy ? 'Đang áp dụng...' : 'Lưu biểu giá & phí/thuế'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <div>
            <label className="adm-label">Biên độ giá sàn (%)</label>
            <input
              type="number"
              step="0.5"
              min="-20"
              max="100"
              value={policy.markupPercent}
              onChange={(e) => setPolicy({ ...policy, markupPercent: e.target.value })}
              className="adm-input w-full"
            />
          </div>
          <div>
            <label className="adm-label">Phí dịch vụ sàn (VND)</label>
            <input
              type="number"
              step="10000"
              min="0"
              value={policy.platformServiceFee}
              onChange={(e) => setPolicy({ ...policy, platformServiceFee: e.target.value })}
              className="adm-input w-full"
            />
          </div>
          <div>
            <label className="adm-label">Phí sân bay & an ninh</label>
            <input
              type="number"
              step="10000"
              min="0"
              value={policy.airportFee}
              onChange={(e) => setPolicy({ ...policy, airportFee: e.target.value })}
              className="adm-input w-full"
            />
          </div>
          <div>
            <label className="adm-label">Phí quản trị (VND)</label>
            <input
              type="number"
              step="10000"
              min="0"
              value={policy.adminFee}
              onChange={(e) => setPolicy({ ...policy, adminFee: e.target.value })}
              className="adm-input w-full"
            />
          </div>
          <div>
            <label className="adm-label">Thuế VAT (%)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="30"
              value={policy.vatRate}
              onChange={(e) => setPolicy({ ...policy, vatRate: e.target.value })}
              className="adm-input w-full"
            />
          </div>
        </div>
      </form>

      {/* Thanh công cụ & Bộ lọc */}
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm số hiệu, tàu bay, chặng (SGN-HAN)..."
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
                <th>Chuyến bay</th>
                <th>Hành trình</th>
                <th>Cất cánh / Hạ cánh</th>
                <th>Ghế trống</th>
                <th className="text-right">Giá gốc hãng</th>
                <th className="text-right">Giá sàn bán</th>
                <th className="text-right">Tổng + phí + thuế</th>
                <th>Trạng thái / Tiến trình</th>
                <th className="text-right">Thao tác sàn</th>
              </tr>
            </thead>
            <tbody>
              {pagedFlights.map((flight) => {
                const dep = airportMap[flight.departureAirportId];
                const arr = airportMap[flight.arrivalAirportId];
                return (
                  <tr key={flight.id}>
                    <td className="whitespace-nowrap">
                      <span className="inline-block rounded-md bg-red-50 px-2.5 py-1 font-bold text-vj-red">
                        {flight.flightNumber}
                      </span>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {flight.aircraftCode || flight.airline} · {durationText(flight.departureTime, flight.arrivalTime)}
                      </div>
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
                    <td className="whitespace-nowrap text-xs">
                      {flight.availableSeats != null ? (
                        <>
                          <div className="font-bold text-slate-800">Tổng: {flight.availableSeats}</div>
                          <div className="text-[11px] text-slate-500">
                            TG: {flight.availableBusinessSeats ?? '-'} · PT: {flight.availableEconomySeats ?? '-'}
                          </div>
                        </>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-right text-xs text-slate-500">
                      {formatMoney(Number(flight.airlineBaseFare || flight.price || 0))}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <div className="font-bold text-slate-900">{formatMoney(Number(flight.price || 0))}</div>
                      {flight.platformPrice != null && (
                        <div className="text-[10px] font-semibold text-indigo-600">Giá sàn đặt riêng</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-right text-xs">
                      <div className="font-extrabold text-vj-red">
                        {flight.estimatedTotalPrice ? formatMoney(Number(flight.estimatedTotalPrice)) : '—'}
                      </div>
                      {flight.estimatedFee != null && flight.estimatedTax != null && (
                        <div className="text-[10px] text-slate-500">
                          Phí {formatMoney(Number(flight.estimatedFee))} + VAT {formatMoney(Number(flight.estimatedTax))}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <StatusBadge status={flight.status} />
                        {flight.operationPhase && <StatusBadge status={flight.operationPhase} />}
                      </div>
                    </td>
                    <td className="space-x-1.5 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => handleSetPlatformPrice(flight)}
                        className="adm-btn-warn"
                      >
                        💰 Giá sàn
                      </button>
                      <button type="button" onClick={() => onViewSeats(flight.id)} className="adm-btn-info">
                        💺 Ghế
                      </button>
                    </td>
                  </tr>
                );
              })}
              {pagedFlights.length === 0 && (
                <EmptyRow colSpan={9} icon="✈️" text="Không tìm thấy chuyến bay phù hợp." />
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
