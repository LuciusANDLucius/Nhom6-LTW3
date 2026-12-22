import React, { useEffect, useMemo, useState } from 'react';
import { flightApi, getErrorMessage, pricingApi } from '../../api/client';
import {
  IconMoney,
  IconPlane,
  IconRefresh,
  IconSearch,
  IconSeat,
  IconSliders,
} from '../../components/adminIcons';
import { Badge, EmptyRow, Pagination, StatusBadge, durationText } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

const PAGE_SIZE = 20;

const toIsoDate = (d) => d.toLocaleDateString('sv-SE');
const addDaysIso = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
};

export default function FlightsPage({ flights, airports, onRefresh, onViewSeats, notify }) {
  const [syncing, setSyncing] = useState(false);
  const [syncInfo, setSyncInfo] = useState(null);
  const [showPolicy, setShowPolicy] = useState(false);

  const [policy, setPolicy] = useState({
    markupPercent: 5,
    platformServiceFee: 120000,
    airportFee: 250000,
    adminFee: 80000,
    vatRate: 10,
  });
  const [savingPolicy, setSavingPolicy] = useState(false);

  const [search, setSearch] = useState('');
  const [fromFilter, setFromFilter] = useState('');
  const [toFilter, setToFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [datePreset, setDatePreset] = useState('ALL');
  const [priceTypeFilter, setPriceTypeFilter] = useState('ALL');
  const [seatFilter, setSeatFilter] = useState('ALL');
  const [hidePast, setHidePast] = useState(true);
  const [page, setPage] = useState(1);

  const airportMap = useMemo(() => Object.fromEntries(airports.map((a) => [a.id, a])), [airports]);

  const applyDatePreset = (preset) => {
    setDatePreset(preset);
    if (preset === 'ALL') {
      setDateFrom('');
      setDateTo('');
    } else if (preset === 'TODAY') {
      const today = addDaysIso(0);
      setDateFrom(today);
      setDateTo(today);
    } else if (preset === 'TOMORROW') {
      const tmr = addDaysIso(1);
      setDateFrom(tmr);
      setDateTo(tmr);
    } else if (preset === 'NEXT_7') {
      setDateFrom(addDaysIso(0));
      setDateTo(addDaysIso(6));
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(fromFilter) ||
    Boolean(toFilter) ||
    statusFilter !== 'ALL' ||
    Boolean(dateFrom) ||
    Boolean(dateTo) ||
    priceTypeFilter !== 'ALL' ||
    seatFilter !== 'ALL' ||
    !hidePast;

  const resetAllFilters = () => {
    setSearch('');
    setFromFilter('');
    setToFilter('');
    setStatusFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setDatePreset('ALL');
    setPriceTypeFilter('ALL');
    setSeatFilter('ALL');
    setHidePast(true);
  };

  const filteredFlights = useMemo(() => {
    const now = Date.now();
    const q = search.trim().toLowerCase();
    return flights
      .filter((f) => {
        const dep = airportMap[f.departureAirportId]?.code || f.departureAirportCode || '';
        const arr = airportMap[f.arrivalAirportId]?.code || f.arrivalAirportCode || '';
        const depDate = (f.departureTime || '').slice(0, 10);

        const matchesSearch =
          !q ||
          f.flightNumber?.toLowerCase().includes(q) ||
          f.airline?.toLowerCase().includes(q) ||
          f.aircraftCode?.toLowerCase().includes(q) ||
          `${dep}-${arr}`.toLowerCase().includes(q) ||
          `${dep} ${arr}`.toLowerCase().includes(q);
        const matchesFrom = !fromFilter || dep === fromFilter;
        const matchesTo = !toFilter || arr === toFilter;
        const matchesStatus = statusFilter === 'ALL' || f.status === statusFilter;
        const matchesDateFrom = !dateFrom || (depDate && depDate >= dateFrom);
        const matchesDateTo = !dateTo || (depDate && depDate <= dateTo);
        const matchesPriceType =
          priceTypeFilter === 'ALL' ||
          (priceTypeFilter === 'CUSTOM' && f.platformPrice != null) ||
          (priceTypeFilter === 'AUTO' && f.platformPrice == null);
        const avail = f.availableSeats ?? null;
        const availBiz = f.availableBusinessSeats ?? null;
        const matchesSeat =
          seatFilter === 'ALL' ||
          (seatFilter === 'LOW' && avail != null && avail > 0 && avail <= 10) ||
          (seatFilter === 'SOLD_OUT' && avail === 0) ||
          (seatFilter === 'HAS_BUSINESS' && availBiz != null && availBiz > 0);
        const matchesTime = !hidePast || !f.departureTime || new Date(f.departureTime).getTime() >= now;

        return (
          matchesSearch &&
          matchesFrom &&
          matchesTo &&
          matchesStatus &&
          matchesDateFrom &&
          matchesDateTo &&
          matchesPriceType &&
          matchesSeat &&
          matchesTime
        );
      })
      .sort((a, b) => new Date(a.departureTime || 0) - new Date(b.departureTime || 0));
  }, [
    flights,
    airportMap,
    search,
    fromFilter,
    toFilter,
    statusFilter,
    dateFrom,
    dateTo,
    priceTypeFilter,
    seatFilter,
    hidePast,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredFlights.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedFlights = filteredFlights.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, fromFilter, toFilter, statusFilter, dateFrom, dateTo, priceTypeFilter, seatFilter, hidePast]);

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
    const markup = Number(policy.markupPercent);
    if (!Number.isFinite(markup) || markup <= 0 || markup > 100) {
      notify('error', 'Biên độ giá sàn phải lớn hơn 0% và tối đa 100% để giá bán sàn cao hơn giá gốc hãng.');
      return;
    }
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
    const airlineBase = Number(flight.airlineBaseFare || flight.price || 0);
    const currentVal = flight.platformPrice != null ? String(flight.platformPrice) : String(flight.price || '');
    const input = window.prompt(
      `Đặt giá bán sàn (chưa gồm phí + thuế) cho ${flight.flightNumber} (Giá gốc hãng: ${formatMoney(airlineBase)}).\nGiá bán sàn bắt buộc phải LỚN HƠN giá gốc hãng.\nĐể trống rồi bấm OK để quay về tính tự động theo % sàn:`,
      currentVal
    );
    if (input === null) return;
    const trimmed = input.trim();
    const nextPrice = trimmed === '' ? null : Number(trimmed);
    if (nextPrice !== null && (!Number.isFinite(nextPrice) || nextPrice < 1000)) {
      notify('error', 'Giá bán sàn phải là số hợp lệ từ 1.000 VND trở lên.');
      return;
    }
    if (nextPrice !== null && nextPrice <= airlineBase) {
      notify('error', `Giá bán sàn phải lớn hơn giá gốc của hãng (${formatMoney(airlineBase)})!`);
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

  return (
    <div className="space-y-4">
      {/* Dual Operational Control Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="adm-card flex flex-wrap items-center justify-between gap-4 p-4 lg:col-span-7">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-vj-red">
              <IconPlane className="h-5 w-5" />
            </span>
            <div className="text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900">Nguồn lịch bay: airline-api</span>
                {breaker && <Badge tone={breaker === 'CLOSED' ? 'green' : 'amber'}>Mạch: {breaker}</Badge>}
              </div>
              <div className="mt-0.5 text-slate-500">
                {syncInfo?.lastSync
                  ? `Đồng bộ lúc ${syncInfo.lastSync.time?.slice(11, 16)}: ${syncInfo.lastSync.message}`
                  : 'Tự động đồng bộ lịch bay từ hãng bay'}
              </div>
            </div>
          </div>
          <button type="button" onClick={handleSync} disabled={syncing} className="adm-btn-primary">
            <IconRefresh className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
          </button>
        </div>

        <div className="adm-card flex flex-wrap items-center justify-between gap-4 p-4 lg:col-span-5">
          <div className="text-xs">
            <div className="text-sm font-bold text-slate-900">Biểu giá & Thuế sàn</div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-slate-500">
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                Biên độ +{policy.markupPercent}%
              </span>
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                VAT {policy.vatRate}%
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPolicy((prev) => !prev)}
            className={showPolicy ? 'adm-btn border-slate-900 bg-slate-900 text-white' : 'adm-btn-ghost'}
          >
            <IconSliders className="h-3.5 w-3.5" />
            <span>{showPolicy ? 'Đóng cấu hình' : 'Chỉnh biểu giá'}</span>
          </button>
        </div>
      </div>

      {/* Expandable Pricing Policy Form */}
      {showPolicy && (
        <form onSubmit={handleSavePolicy} className="adm-card animate-notice-in space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Cấu hình biên độ giá sàn, phí dịch vụ & thuế VAT</h3>
              <p className="text-xs text-slate-500">
                Áp dụng tức thì cho các chuyến không đặt giá riêng và công thức báo giá thanh toán.
              </p>
            </div>
            <button type="submit" disabled={savingPolicy} className="adm-btn-primary">
              {savingPolicy ? 'Đang lưu...' : 'Lưu biểu giá'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3.5 md:grid-cols-5">
            <div>
              <label className="adm-label">Biên độ giá sàn (%)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="100"
                value={policy.markupPercent}
                onChange={(e) => setPolicy({ ...policy, markupPercent: e.target.value })}
                className="adm-input w-full tabular-nums"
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
                className="adm-input w-full tabular-nums"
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
                className="adm-input w-full tabular-nums"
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
                className="adm-input w-full tabular-nums"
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
                className="adm-input w-full tabular-nums"
              />
            </div>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="adm-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {[
              { id: 'ALL', label: 'Tất cả ngày' },
              { id: 'TODAY', label: 'Hôm nay' },
              { id: 'TOMORROW', label: 'Ngày mai' },
              { id: 'NEXT_7', label: '7 ngày tới' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyDatePreset(p.id)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  datePreset === p.id ? 'bg-white text-vj-red shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-medium text-slate-400">Từ</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setDatePreset('CUSTOM');
              }}
              className="adm-input py-1.5 text-xs"
            />
            <span className="font-medium text-slate-400">đến</span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => {
                setDateTo(e.target.value);
                setDatePreset('CUSTOM');
              }}
              className="adm-input py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56 max-w-full">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm số hiệu, tàu bay, chặng..."
              className="adm-input w-full pl-9"
            />
          </div>
          <select value={fromFilter} onChange={(e) => setFromFilter(e.target.value)} className="adm-input">
            <option value="">Đi: Tất cả</option>
            {airports.map((a) => (
              <option key={a.id} value={a.code}>
                Đi: {a.code} ({a.city})
              </option>
            ))}
          </select>
          <select value={toFilter} onChange={(e) => setToFilter(e.target.value)} className="adm-input">
            <option value="">Đến: Tất cả</option>
            {airports.map((a) => (
              <option key={a.id} value={a.code}>
                Đến: {a.code} ({a.city})
              </option>
            ))}
          </select>
          <select value={priceTypeFilter} onChange={(e) => setPriceTypeFilter(e.target.value)} className="adm-input">
            <option value="ALL">Loại giá: Tất cả</option>
            <option value="CUSTOM">Giá đặt riêng</option>
            <option value="AUTO">Theo % chung</option>
          </select>
          <select value={seatFilter} onChange={(e) => setSeatFilter(e.target.value)} className="adm-input">
            <option value="ALL">Ghế: Tất cả</option>
            <option value="LOW">Sắp hết (≤ 10)</option>
            <option value="SOLD_OUT">Hết ghế (0)</option>
            <option value="HAS_BUSINESS">Còn Thương gia</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="adm-input">
            <option value="ALL">Trạng thái: Tất cả</option>
            <option value="SCHEDULED">Đúng giờ</option>
            <option value="DELAYED">Hoãn</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={hidePast}
              onChange={(e) => setHidePast(e.target.checked)}
              className="h-3.5 w-3.5 accent-vj-red"
            />
            Ẩn đã bay
          </label>
          {hasActiveFilters && (
            <button type="button" onClick={resetAllFilters} className="text-xs font-bold text-vj-red hover:underline">
              Xóa lọc
            </button>
          )}
          <span className="ml-auto text-xs tabular-nums text-slate-500">
            <strong className="text-slate-900">{filteredFlights.length}</strong> chuyến
          </span>
        </div>
      </div>

      {/* Flights Table */}
      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Chuyến bay</th>
                <th>Hành trình</th>
                <th>Lịch bay</th>
                <th>Ghế trống</th>
                <th className="text-right">Giá bán sàn / Tổng</th>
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
                    <td className="whitespace-nowrap">
                      <span className="inline-block rounded-lg bg-rose-50 px-2.5 py-0.5 font-mono text-xs font-extrabold text-vj-red">
                        {flight.flightNumber}
                      </span>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {flight.aircraftCode || flight.airline} · {durationText(flight.departureTime, flight.arrivalTime)}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        <span>{dep?.code || flight.departureAirportCode || flight.departureAirportId}</span>
                        <span className="text-slate-300">→</span>
                        <span>{arr?.code || flight.arrivalAirportCode || flight.arrivalAirportId}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {dep?.city || ''} – {arr?.city || ''}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-xs tabular-nums">
                      <div className="font-semibold text-slate-800">{formatDateTime(flight.departureTime) || '-'}</div>
                      <div className="text-[11px] text-slate-400">Đến {formatDateTime(flight.arrivalTime) || '-'}</div>
                    </td>
                    <td className="whitespace-nowrap text-xs tabular-nums">
                      {flight.availableSeats != null ? (
                        <>
                          <div className="font-bold text-slate-800">{flight.availableSeats} ghế</div>
                          <div className="text-[11px] text-slate-400">
                            TG {flight.availableBusinessSeats ?? '-'} · PT {flight.availableEconomySeats ?? '-'}
                          </div>
                        </>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-right tabular-nums">
                      <div className="flex items-center justify-end gap-1.5">
                        {flight.platformPrice != null && Number(flight.platformPrice) <= Number(flight.airlineBaseFare || 0) && (
                          <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                            Giá riêng ≤ giá gốc, đang bán theo công thức
                          </span>
                        )}
                        {flight.platformPrice != null && Number(flight.platformPrice) > Number(flight.airlineBaseFare || 0) && (
                          <span className="rounded-md bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">
                            Đặt riêng
                          </span>
                        )}
                        <span className="font-extrabold text-slate-900">{formatMoney(Number(flight.price || 0))}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Hãng {formatMoney(Number(flight.airlineBaseFare || flight.price || 0))}
                        {flight.estimatedTotalPrice && (
                          <>
                            {' · '}
                            <span className="font-bold text-vj-red">
                              Tổng {formatMoney(Number(flight.estimatedTotalPrice))}
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={flight.status} />
                        {flight.operationPhase && <StatusBadge status={flight.operationPhase} />}
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => handleSetPlatformPrice(flight)} className="adm-btn-warn">
                          <IconMoney className="h-3.5 w-3.5" />
                          <span>Giá sàn</span>
                        </button>
                        <button type="button" onClick={() => onViewSeats(flight.id)} className="adm-btn-info">
                          <IconSeat className="h-3.5 w-3.5" />
                          <span>Ghế</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {pagedFlights.length === 0 && (
                <EmptyRow colSpan={7} icon={<IconPlane className="h-5 w-5" />} text="Không tìm thấy chuyến bay phù hợp." />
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
