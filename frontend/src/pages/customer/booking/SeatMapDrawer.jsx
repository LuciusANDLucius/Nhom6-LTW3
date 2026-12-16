import React from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';

const SEAT_COLUMNS_LEFT = ['A', 'B', 'C'];
const SEAT_COLUMNS_RIGHT = ['D', 'E', 'F'];
const SEAT_ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const OCCUPIED_SEATS = new Set([
  '1A', '1B', '1C', '1D', '1E', '1F',
  '2A', '2B', '2C', '2D', '2E', '2F',
  '3A', '3B', '3C', '3D', '3E', '3F',
  '4A', '5A', '5B', '6A', '6B', '6C', '6E', '6F', '7F',
]);

// Thông tin một ghế trên sơ đồ. seatMap là ghế thật từ flight-service (null thì dùng ghế minh họa).
function getSeatInfo(row, col, seatMap, selectedSeatId, cabin) {
  const code = `${row}${col}`;
  const price = row <= 5 ? 99000 : 45000;
  const type = row <= 5 ? 'front' : 'standard';
  const label = row <= 5 ? 'Ghế phía trước' : 'Ghế tiêu chuẩn';

  if (seatMap) {
    const real = seatMap[code];
    const isMine = real && real.id === selectedSeatId;
    if (!real || (real.status !== 'AVAILABLE' && !isMine) || (cabin && real.seatClass !== cabin)) {
      return { code, type: 'occupied', price: 0 };
    }
    return { code, id: real.id, seatClass: real.seatClass, type, price, label };
  }

  if (OCCUPIED_SEATS.has(code)) {
    return { code, type: 'occupied', price: 0 };
  }
  return { code, type, price, label };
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
  const seatMap = seats ? Object.fromEntries(seats.map((seat) => [seat.seatNumber, seat])) : null;

  const renderSeatButton = (row, col) => {
    const seat = getSeatInfo(row, col, seatMap, selectedSeat?.id, cabin);
    const isSelected = selectedSeat?.code === seat.code;
    return (
      <button
        key={seat.code}
        type="button"
        disabled={seat.type === 'occupied'}
        onClick={() => onSelectSeat(isSelected ? null : seat)}
        title={
          seat.type === 'occupied'
            ? `Ghế ${seat.code} đã có người chọn`
            : `Ghế ${seat.code} - ${seat.label} (${formatPrice(seat.price)})`
        }
        className={`h-8 rounded-t-xl rounded-b-sm flex items-center justify-center text-xs font-bold transition ${
          seat.type === 'occupied'
            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
            : isSelected
            ? 'bg-[#65B32E] text-white ring-2 ring-vj-yellow scale-105 shadow'
            : seat.type === 'front'
            ? 'bg-[#EF232A] hover:brightness-110 text-white'
            : 'bg-[#7E22CE] hover:brightness-110 text-white'
        }`}
      >
        {seat.type === 'occupied' ? '×' : isSelected ? '✓' : ''}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-[460px] bg-white h-full shadow-2xl flex flex-col animate-notice-in">
        {/* Red Header */}
        <div className="bg-vj-red text-white px-5 py-3.5 flex items-center justify-between relative overflow-hidden">
          <div className="w-6" />
          <h3 className="text-sm font-extrabold uppercase tracking-wide">CHỌN CHỖ NGỒI YÊU THÍCH</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center text-white font-bold"
          >
            ✕
          </button>
        </div>

        {/* Sub-header + Passenger Banner */}
        <div className="px-5 pt-3 pb-3 border-b border-slate-200 bg-slate-50/70 space-y-2.5">
          <div className="text-center text-xs font-extrabold text-slate-700">Chuyến đi</div>
          <div className="rounded-xl overflow-hidden shadow-sm border border-slate-200 bg-white text-center">
            <div className="bg-gradient-to-r from-[#C81018] to-[#E1251B] text-white py-2 px-3">
              <div className="text-[11px] text-white/90">Người lớn</div>
              <div className="text-xs sm:text-sm font-extrabold uppercase">
                {passengerName || 'HANH KHACH 1'}
              </div>
            </div>
            <div className="py-2.5 text-sm font-extrabold text-slate-900">
              {fromCode} - {toCode}
            </div>
          </div>

          {seatError && (
            <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {seatError}
            </div>
          )}

          {cabin && (
            <div className="text-center text-[11px] text-slate-500">
              Vé của bạn ngồi khu{' '}
              {cabin === 'BUSINESS' ? 'thương gia (hàng 1-2)' : 'phổ thông (hàng 3-10)'}
            </div>
          )}

          {/* Seat Legend */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] pt-1">
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-t bg-[#EF232A] inline-block" />
              <span>Phía trước ({formatPrice(99000)})</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-t bg-[#7E22CE] inline-block" />
              <span>Tiêu chuẩn ({formatPrice(45000)})</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-t bg-[#65B32E] inline-block" />
              <span>Đang chọn</span>
            </span>
          </div>
        </div>

        {/* Interactive Airplane Cabin Seat Grid */}
        <div className="flex-1 overflow-y-auto px-5 py-4 bg-white">
          <div className="max-w-[340px] mx-auto border-x-2 border-slate-200 rounded-t-[60px] px-4 pt-5 pb-8">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-4 pb-2 border-b border-slate-100">
              <span>← Cửa lên tàu bay</span>
              <span>Cửa lên tàu bay →</span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-extrabold text-slate-700 mb-2">
              {SEAT_COLUMNS_LEFT.map((c) => (
                <span key={c}>{c}</span>
              ))}
              <span />
              {SEAT_COLUMNS_RIGHT.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>

            <div className="space-y-2">
              {SEAT_ROWS.map((row) => (
                <div key={row} className="grid grid-cols-7 gap-1.5 items-center">
                  {SEAT_COLUMNS_LEFT.map((col) => renderSeatButton(row, col))}
                  <span className="text-center text-xs font-bold text-slate-600">{row}</span>
                  {SEAT_COLUMNS_RIGHT.map((col) => renderSeatButton(row, col))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Red Bottom Footer */}
        <div className="bg-vj-red text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-vj-red font-extrabold text-sm">
              {selectedSeat ? selectedSeat.code : '💺'}
            </div>
            <div>
              <div className="text-[11px] text-white/85">Chỗ ngồi</div>
              <div className="text-sm font-extrabold italic">
                {selectedSeat ? formatPrice(selectedSeat.price) : '0 VND'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] hover:brightness-95 text-vj-dark font-extrabold text-xs sm:text-sm px-5 py-2.5 shadow"
          >
            {selectedSeat ? 'Xác nhận' : 'Không, cảm ơn'}
          </button>
        </div>
      </div>
    </div>
  );
}
