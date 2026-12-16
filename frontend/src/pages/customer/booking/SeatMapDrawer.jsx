import React, { useMemo } from 'react';
import AircraftSeatMap, { A320_ROWS, LEFT_COLS, RIGHT_COLS, SEAT_ZONES } from '../../../components/AircraftSeatMap';
import { useLanguage } from '../../../i18n/LanguageContext';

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
  passengerName,
  selectedSeat,
  onSelectSeat,
  seats,
  seatError,
  cabin,
  onClose,
}) {
  const { formatPrice } = useLanguage();
  const displaySeats = useMemo(() => (seats && seats.length > 0 ? seats : buildDemoSeats()), [seats]);

  const handleSeatClick = (seatInfo) => {
    const isSame = selectedSeat?.code === seatInfo.code;
    onSelectSeat(isSame ? null : seatInfo);
  };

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
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-center shadow-sm">
            <div className="bg-gradient-to-r from-[#C81018] to-[#E1251B] px-3 py-2 text-white">
              <div className="text-[11px] text-white/90">Hành khách</div>
              <div className="text-xs font-extrabold uppercase sm:text-sm">
                {passengerName || 'HANH KHACH 1'}
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 py-2 text-sm font-extrabold text-slate-900">
              <span>{fromCode}</span>
              <span className="text-vj-red">✈</span>
              <span>{toCode}</span>
            </div>
          </div>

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
                <span className="font-bold text-vj-red">{formatPrice(z.price)}</span>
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
            onSeatClick={handleSeatClick}
            formatPrice={formatPrice}
            showPriceLegend={false}
          />
        </div>

        {/* Red Bottom Footer */}
        <div className="flex items-center justify-between gap-3 bg-vj-red px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-extrabold text-vj-red">
              {selectedSeat ? selectedSeat.code : '💺'}
            </div>
            <div>
              <div className="text-[11px] text-white/85">
                {selectedSeat ? selectedSeat.label || 'Chỗ ngồi đã chọn' : 'Chưa chọn chỗ ngồi'}
              </div>
              <div className="text-sm font-extrabold italic">
                {selectedSeat ? formatPrice(selectedSeat.price) : '0 VND'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] px-5 py-2.5 text-xs font-extrabold text-vj-dark shadow hover:brightness-95 sm:text-sm"
          >
            {selectedSeat ? 'Xác nhận' : 'Không, cảm ơn'}
          </button>
        </div>
      </div>
    </div>
  );
}
