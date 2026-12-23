import React, { useMemo, useState } from 'react';
import AircraftSeatMap, { A320_ROWS, LEFT_COLS, RIGHT_COLS, SEAT_ZONES } from '../../../components/AircraftSeatMap';
import { isRestrictedFromExitRow } from '../../../data/specialServiceRules';
import { useLanguage } from '../../../i18n/LanguageContext';
import PassengerTabs from './PassengerTabs';

const DEMO_OCCUPIED = new Set([
  '1A', '1B', '1C', '1D', '1E', '1F',
  '2A', '2B', '2C', '2D', '2E', '2F',
  '3A', '3B', '3C', '3D', '3E', '3F',
  '4A', '5A', '5B', '6A', '6B', '6C', '6E', '6F', '7F',
]);

// Tạo danh sách ghế minh họa khi chưa có dữ liệu thật từ flight-service
function buildDemoSeats() {
  const list = [];
  const cols = [...LEFT_COLS, ...RIGHT_COLS];
  for (const row of A320_ROWS) {
    for (const col of cols) {
      const seatNumber = `${row}${col}`;
      list.push({
        seatNumber,
        seatClass: row <= 2 ? 'BUSINESS' : 'ECONOMY',
        status: DEMO_OCCUPIED.has(seatNumber) ? 'BOOKED' : 'AVAILABLE',
      });
    }
  }
  return list;
}

export default function SeatMapDrawer({
  fromCode,
  toCode,
  passengers,
  seatPrice,
  onSelectSeat,
  seats,
  seatError,
  cabin,
  onClose,
}) {
  const { formatPrice } = useLanguage();
  const [activeKey, setActiveKey] = useState(() => (passengers.find((p) => !p.seat) || passengers[0])?.key);
  const active = passengers.find((p) => p.key === activeKey) || passengers[0];
  const selectedSeat = active?.seat || null;
  const restrictExitRow = isRestrictedFromExitRow(active);
  const otherSelectedCodes = passengers
    .filter((p) => p.key !== activeKey && p.seat?.code)
    .map((p) => p.seat.code);

  // Ghế người khác trong đoàn đã chọn thì không chọn được nữa
  const displaySeats = useMemo(() => {
    const base = seats && seats.length > 0 ? seats : buildDemoSeats();
    const others = new Set(passengers.filter((p) => p.key !== activeKey && p.seat).map((p) => p.seat.code));
    return base.map((s) => (others.has(s.seatNumber) ? { ...s, status: 'BOOKED' } : s));
  }, [seats, passengers, activeKey]);

  const handleSeatClick = async (seatInfo) => {
    const isSame = selectedSeat?.code === seatInfo.code;
    const saved = await onSelectSeat(active.key, isSame ? null : seatInfo);
    // Chọn xong thì tự chuyển sang người chưa có ghế
    if (!isSame && saved) {
      const next = passengers.find((p) => p.key !== active.key && !p.seat);
      if (next) setActiveKey(next.key);
    }
  };

  const total = passengers.reduce((sum, p) => sum + (p.seat ? seatPrice(p.seat) : 0), 0);
  const chosen = passengers.filter((p) => p.seat).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-[470px] flex-col bg-white shadow-2xl animate-notice-in">
        {/* Red Header */}
        <div className="relative flex items-center justify-between overflow-hidden bg-vj-red px-5 py-3.5 text-white">
          <div className="w-6" />
          <h3 className="text-sm font-extrabold uppercase tracking-wide">SƠ ĐỒ CHỖ NGỒI AIRBUS A320</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full font-bold text-white hover:bg-white/20"
          >
            ✕
          </button>
        </div>

        {/* Sub-header + Passenger Banner + Legend */}
        <div className="space-y-2.5 border-b border-slate-200 bg-slate-50/80 px-5 pb-3 pt-3">
          <PassengerTabs
            passengers={passengers}
            activeKey={active?.key}
            onSelect={setActiveKey}
            note={(p) => (p.seat ? `Ghế ${p.seat.code}` : 'Chưa chọn ghế')}
            fromCode={fromCode}
            toCode={toCode}
          />

          {seatError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {seatError}
            </div>
          )}

          {cabin && (
            <div className="text-center text-[11px] font-medium text-slate-500">
              Vé của bạn ngồi khu{' '}
              <strong className="text-slate-700">
                {cabin === 'BUSINESS' ? 'Thương gia (hàng 1–2)' : 'Phổ thông (hàng 3–10)'}
              </strong>
            </div>
          )}

          {restrictExitRow && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-900">
              Lưu ý an toàn: Hành khách này không được ngồi <strong>hàng cửa thoát hiểm (hàng 5)</strong>.
            </div>
          )}

          {/* Chú thích 4 khu ghế chuẩn A320 */}
          <div className="grid grid-cols-2 gap-1.5 pt-0.5 text-[11px]">
            {Object.values(SEAT_ZONES).map((z) => (
              <div
                key={z.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2 py-1"
              >
                <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <span className={`inline-block h-3 w-3 shrink-0 rounded ${z.swatch}`} />
                  <span>{z.shortLabel}</span>
                </span>
                <span className="font-bold text-vj-red">{formatPrice(seatPrice({ price: z.price }))}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500">
            <span className="flex items-center gap-1">
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-[#FACC15] text-[9px] font-bold text-slate-900">
                ✓
              </span>
              Đang chọn
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-slate-200 text-[9px] font-bold text-slate-500">
                ×
              </span>
              Đã đặt / Không khả dụng
            </span>
          </div>
        </div>

        {/* Interactive A320 Cabin Seat Map */}
        <div className="flex-1 overflow-y-auto bg-slate-50/40 px-4 py-4">
          <AircraftSeatMap
            seats={displaySeats}
            mode="booking"
            orientation="vertical"
            selectedSeatCode={selectedSeat?.code}
            selectedSeatId={selectedSeat?.id}
            allowedCabin={cabin}
            disallowedRows={restrictExitRow ? [5] : []}
            otherSelectedCodes={otherSelectedCodes}
            onSeatClick={handleSeatClick}
            formatPrice={formatPrice}
            showPriceLegend={false}
          />
        </div>

        {/* Red Bottom Footer */}
        <div className="flex items-center justify-between gap-3 bg-vj-red px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-extrabold text-vj-red">
              {chosen > 0 ? chosen : '💺'}
            </div>
            <div>
              <div className="text-[11px] text-white/85">
                {chosen > 0 ? `Đã chọn ${chosen}/${passengers.length} ghế` : 'Chưa chọn chỗ ngồi'}
              </div>
              <div className="text-sm font-extrabold italic">{formatPrice(total)}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] px-5 py-2.5 text-xs font-extrabold text-vj-dark shadow hover:brightness-95 sm:text-sm"
          >
            {chosen > 0 ? 'Xác nhận' : 'Không, cảm ơn'}
          </button>
        </div>
      </div>
    </div>
  );
}
