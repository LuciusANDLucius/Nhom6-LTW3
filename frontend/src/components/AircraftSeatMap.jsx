import React from 'react';

export const A320_ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const LEFT_COLS = ['A', 'B', 'C'];
export const RIGHT_COLS = ['D', 'E', 'F'];

// 4 khu vực chỗ ngồi theo sơ đồ Airbus A320 (hàng 1-2 Thương gia/Đặc biệt, 3-4 Phía trước, 5 Rộng chân Exit, 6-10 Tiêu chuẩn)
export const SEAT_ZONES = {
  special: {
    id: 'special',
    label: 'Chỗ ngồi đặc biệt (Thương gia)',
    shortLabel: 'Đặc biệt',
    price: 90000,
    intlPrice: 250000,
    swatch: 'bg-[#E1251B]',
    seatBg: 'bg-[#E1251B] border-[#B91C1C] text-white',
    cushionBg: 'bg-[#991B1B]',
  },
  front: {
    id: 'front',
    label: 'Chỗ ngồi phía trước',
    shortLabel: 'Phía trước',
    price: 40000,
    intlPrice: 150000,
    swatch: 'bg-[#7C3AED]',
    seatBg: 'bg-[#7C3AED] border-[#6D28D9] text-white',
    cushionBg: 'bg-[#5B21B6]',
  },
  legroom: {
    id: 'legroom',
    label: 'Chỗ ngồi rộng chân (Exit)',
    shortLabel: 'Rộng chân',
    price: 90000,
    intlPrice: 250000,
    swatch: 'bg-[#0EA5E9]',
    seatBg: 'bg-[#0EA5E9] border-[#0284C7] text-white',
    cushionBg: 'bg-[#0369A1]',
  },
  standard: {
    id: 'standard',
    label: 'Chỗ ngồi tiêu chuẩn',
    shortLabel: 'Tiêu chuẩn',
    price: 30000,
    intlPrice: 80000,
    swatch: 'bg-[#22C55E]',
    seatBg: 'bg-[#22C55E] border-[#16A34A] text-white',
    cushionBg: 'bg-[#15803D]',
  },
};

export function getSeatZone(row) {
  if (row <= 2) return SEAT_ZONES.special;
  if (row <= 4) return SEAT_ZONES.front;
  if (row === 5) return SEAT_ZONES.legroom;
  return SEAT_ZONES.standard;
}

const STATUS_LABEL = {
  AVAILABLE: 'Còn trống',
  HELD: 'Đang giữ',
  BOOKED: 'Đã đặt',
  BLOCKED: 'Hãng khóa',
};

// Biểu tượng 1 ghế máy bay (tựa lưng bo tròn + đệm ghế)
function SeatCell({
  code,
  row,
  realSeat,
  mode, // 'booking' | 'readonly' | 'airline'
  selected,
  disabled,
  busy,
  orientation,
  onClick,
  formatPrice,
}) {
  const zone = getSeatZone(row);
  const status = realSeat?.status || 'AVAILABLE';
  const isHorizontal = orientation === 'horizontal';

  let bgClass = zone.seatBg;
  let cushionClass = zone.cushionBg;
  let symbol = '';

  if (mode === 'booking') {
    if (selected) {
      bgClass = 'bg-[#FACC15] border-[#CA8A04] text-slate-950 ring-2 ring-[#E1251B] scale-105 shadow-md';
      cushionClass = 'bg-[#CA8A04]';
      symbol = '✓';
    } else if (disabled) {
      bgClass = 'bg-slate-200 border-slate-300 text-slate-400';
      cushionClass = 'bg-slate-300';
      symbol = status === 'BLOCKED' ? '⊘' : '×';
    }
  } else {
    // Chế độ quản trị (Admin Sàn readonly & Admin Hãng interactive)
    if (status === 'AVAILABLE') {
      bgClass = zone.seatBg;
      cushionClass = zone.cushionBg;
    } else if (status === 'HELD') {
      bgClass = 'bg-amber-400 border-amber-500 text-amber-950';
      cushionClass = 'bg-amber-600';
      symbol = '⏱';
    } else if (status === 'BOOKED') {
      bgClass = 'bg-slate-700 border-slate-800 text-white';
      cushionClass = 'bg-slate-900';
      symbol = realSeat?.occupiedByPassenger ? '●' : '×';
    } else if (status === 'BLOCKED') {
      bgClass = 'bg-slate-300 border-slate-400 text-slate-600';
      cushionClass = 'bg-slate-400';
      symbol = '⊘';
    }
    if (selected) {
      bgClass += ' ring-2 ring-[#E1251B] ring-offset-1 scale-110 z-10 shadow-md';
    }
  }

  const priceText = formatPrice ? formatPrice(zone.price) : `${zone.price.toLocaleString('vi-VN')}đ`;
  const occupantInfo = realSeat?.passengerName
    ? ` · Hành khách: ${realSeat.passengerName} (${realSeat.bookingCode})`
    : '';
  const tooltip =
    mode === 'booking'
      ? disabled
        ? `Ghế ${code} — ${STATUS_LABEL[status] || 'Không khả dụng'}`
        : `Ghế ${code} — ${zone.label} (${priceText})`
      : `Ghế ${code} — ${zone.shortLabel} · ${STATUS_LABEL[status] || status}${occupantInfo}${
          mode === 'airline' ? ' (Bấm để xem & điều chỉnh)' : ''
        }`;

  const sizeClass = isHorizontal ? 'w-9 h-8' : 'w-full h-9';
  const clickable = (mode === 'booking' && !disabled) || Boolean(onClick);

  const content = (
    <>
      <span className="text-[10px] font-extrabold leading-none tracking-tight">
        {symbol || code}
      </span>
      <span
        className={`absolute ${
          isHorizontal ? 'left-0 top-1 bottom-1 w-1 rounded-r' : 'bottom-0 left-1 right-1 h-1 rounded-t'
        } ${cushionClass} opacity-80`}
      />
    </>
  );

  if (clickable) {
    return (
      <button
        type="button"
        disabled={busy || disabled}
        onClick={onClick}
        title={tooltip}
        className={`relative ${sizeClass} flex items-center justify-center rounded-md border shadow-2xs transition ${bgClass} hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      title={tooltip}
      className={`relative ${sizeClass} flex select-none items-center justify-center rounded-md border ${bgClass}`}
    >
      {content}
    </div>
  );
}

/**
 * Sơ đồ chỗ ngồi Airbus A320 dùng chung cho:
 * - Customer Booking (`mode="booking"`, `orientation="vertical"`)
 * - Admin Sàn (`mode="readonly"`, `orientation="horizontal"`)
 * - Admin Hãng (`mode="airline"`, `orientation="horizontal"`)
 */
export default function AircraftSeatMap({
  seats = [],
  mode = 'readonly', // 'booking' | 'readonly' | 'airline'
  orientation = 'horizontal', // 'horizontal' | 'vertical'
  aircraftTitle = 'SƠ ĐỒ CHỖ NGỒI A320',
  selectedSeatCode = null,
  selectedSeatId = null,
  otherSelectedCodes = [],
  disallowedRows = [],
  allowedCabin = null,
  busySeat = null,
  onSeatClick,
  formatPrice,
  showPriceLegend = true,
}) {
  const seatMap = Object.fromEntries((seats || []).map((s) => [s.seatNumber, s]));
  const rows = A320_ROWS;
  const otherSet = new Set(otherSelectedCodes || []);
  const disallowedSet = new Set(disallowedRows || []);

  const isBookingDisabled = (row, realSeat) => {
    if (mode !== 'booking') return false;
    if (!realSeat) return true;
    const isMine =
      (selectedSeatId != null && realSeat.id === selectedSeatId) ||
      (selectedSeatCode && realSeat.seatNumber === selectedSeatCode);
    if (isMine) return false;
    if (otherSet.has(realSeat.seatNumber)) return true;
    if (disallowedSet.has(row)) return true;
    if (allowedCabin && realSeat.seatClass && realSeat.seatClass !== allowedCabin) return true;
    return realSeat.status !== 'AVAILABLE';
  };

  const handleClick = (row, col) => {
    if (!onSeatClick) return;
    const code = `${row}${col}`;
    const realSeat = seatMap[code];
    const zone = getSeatZone(row);
    if (mode === 'booking') {
      if (isBookingDisabled(row, realSeat)) return;
      onSeatClick({
        id: realSeat?.id,
        code,
        seatNumber: code,
        seatClass: realSeat?.seatClass || (row <= 2 ? 'BUSINESS' : 'ECONOMY'),
        type: zone.id,
        label: zone.label,
        price: zone.price,
      });
    } else if (realSeat) {
      onSeatClick(realSeat);
    }
  };

  const renderCell = (row, col) => {
    const code = `${row}${col}`;
    const realSeat = seatMap[code];
    const selected =
      (selectedSeatCode && selectedSeatCode === code) ||
      (mode === 'booking' && selectedSeatId != null && realSeat?.id === selectedSeatId);
    const disabled = isBookingDisabled(row, realSeat);

    return (
      <SeatCell
        key={code}
        code={code}
        row={row}
        realSeat={realSeat}
        mode={mode}
        selected={selected}
        disabled={disabled}
        busy={busySeat === code}
        orientation={orientation}
        onClick={onSeatClick ? () => handleClick(row, col) : undefined}
        formatPrice={formatPrice}
      />
    );
  };

  // === CHẾ ĐỘ NGANG (GIỐNG ẢNH SƠ ĐỒ A320) CHO ADMIN SÀN & ADMIN HÃNG ===
  if (orientation === 'horizontal') {
    const topCols = ['F', 'E', 'D'];
    const bottomCols = ['C', 'B', 'A'];

    return (
      <div className="space-y-5">
        <div className="text-center">
          <h3 className="text-xl font-black italic tracking-tight text-vj-red">{aircraftTitle}</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Cấu hình 3-3 (60 ghế: Hàng 1–2 Thương gia · Hàng 3–10 Phổ thông · Hàng 5 Cửa thoát hiểm rộng chân)
          </p>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="mx-auto flex min-w-[780px] max-w-[940px] items-center justify-center py-4">
            {/* Mũi máy bay + Buồng lái + WC/Galley trước */}
            <div className="relative flex h-[288px] w-[148px] shrink-0 items-center justify-end rounded-l-[145px] border-y-2 border-l-2 border-slate-200 bg-gradient-to-r from-slate-100 to-white pr-2">
              {/* Cửa sổ buồng lái */}
              <svg viewBox="0 0 60 120" className="mr-2 h-24 w-12 shrink-0 text-slate-700">
                <path
                  d="M48 12 C22 20 12 40 10 60 C12 80 22 100 48 108 L52 94 C34 88 26 74 25 60 C26 46 34 32 52 26 Z"
                  fill="currentColor"
                />
                <line x1="10" y1="60" x2="27" y2="60" stroke="#f8fafc" strokeWidth="3" />
                <line x1="20" y1="35" x2="36" y2="41" stroke="#f8fafc" strokeWidth="2.5" />
                <line x1="20" y1="85" x2="36" y2="79" stroke="#f8fafc" strokeWidth="2.5" />
              </svg>

              {/* Galley + WC trước */}
              <div className="flex h-[240px] flex-col justify-between py-2">
                <div className="flex h-16 w-8 flex-col items-center justify-center rounded bg-slate-600 text-[10px] font-bold text-white">
                  <span>☕</span>
                </div>
                <div className="flex h-16 w-8 flex-col items-center justify-center rounded bg-slate-500 text-[9px] font-bold text-white">
                  <span>WC</span>
                </div>
              </div>

              {/* Mũi tên cửa thoát hiểm trước */}
              <div className="absolute -top-3 right-1 text-[10px] font-black text-vj-red">▲</div>
              <div className="absolute -bottom-3 right-1 text-[10px] font-black text-vj-red">▼</div>
            </div>

            {/* Thân máy bay chứa 10 hàng ghế */}
            <div className="relative flex h-[288px] flex-1 items-center border-y-2 border-slate-200 bg-white px-4">
              {/* Nhãn cột F E D / C B A */}
              <div className="mr-3 flex h-full flex-col justify-between py-3 text-center text-[11px] font-black text-slate-400">
                <div className="space-y-[15px]">
                  {topCols.map((c) => (
                    <div key={c} className="leading-8">
                      {c}
                    </div>
                  ))}
                </div>
                <div className="text-[9px] uppercase tracking-widest text-slate-300">Lối đi</div>
                <div className="space-y-[15px]">
                  {bottomCols.map((c) => (
                    <div key={c} className="leading-8">
                      {c}
                    </div>
                  ))}
                </div>
              </div>

              {/* Lưới 10 hàng ghế */}
              <div className="grid flex-1 grid-cols-10 gap-2">
                {rows.map((row) => {
                  const isExit = row === 5;
                  return (
                    <div
                      key={row}
                      className={`relative flex flex-col items-center justify-between py-3 ${
                        isExit ? 'rounded-lg bg-sky-50/70 ring-1 ring-sky-200' : ''
                      }`}
                    >
                      {isExit && (
                        <>
                          <span className="absolute -top-2.5 rounded bg-sky-600 px-1 text-[8px] font-black uppercase text-white">
                            EXIT
                          </span>
                          <span className="absolute -bottom-2.5 rounded bg-sky-600 px-1 text-[8px] font-black uppercase text-white">
                            EXIT
                          </span>
                        </>
                      )}

                      {/* Dãy F-E-D */}
                      <div className="space-y-1.5">{topCols.map((col) => renderCell(row, col))}</div>

                      {/* Số hàng ở lối đi */}
                      <span className="my-1 text-[11px] font-extrabold text-slate-500">{row}</span>

                      {/* Dãy C-B-A */}
                      <div className="space-y-1.5">{bottomCols.map((col) => renderCell(row, col))}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Đuôi máy bay + WC/Galley sau */}
            <div className="relative flex h-[288px] w-[112px] shrink-0 items-center justify-start rounded-r-[110px] border-y-2 border-r-2 border-slate-200 bg-gradient-to-l from-slate-100 to-white pl-3">
              <div className="flex h-[240px] flex-col justify-between py-2">
                <div className="flex h-16 w-8 items-center justify-center rounded bg-slate-500 text-[9px] font-bold text-white">
                  WC
                </div>
                <div className="flex h-16 w-8 items-center justify-center rounded bg-slate-600 text-[10px] font-bold text-white">
                  ☕
                </div>
              </div>
              <div className="ml-2 flex h-32 w-8 items-center justify-center rounded-r-full bg-slate-600 text-xs text-white">
                🍽
              </div>
              <div className="absolute -top-3 left-2 text-[10px] font-black text-vj-red">▲</div>
              <div className="absolute -bottom-3 left-2 text-[10px] font-black text-vj-red">▼</div>
            </div>
          </div>
        </div>

        {/* Chú thích 4 khu ghế + trạng thái */}
        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          {Object.values(SEAT_ZONES).map((z) => (
            <div key={z.id} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <span className={`h-3.5 w-3.5 shrink-0 rounded ${z.swatch}`} />
                <span>{z.label}</span>
              </div>
              {showPriceLegend && (
                <div className="mt-1 pl-5 text-[11px] font-extrabold text-vj-red">
                  Nội địa: {formatPrice ? formatPrice(z.price) : `${z.price.toLocaleString('vi-VN')} VND`}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Chú thích trạng thái ghế */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-amber-400 text-[10px] font-bold text-amber-950">
              ⏱
            </span>
            Đang giữ (10p)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-slate-700 text-[10px] font-bold text-white">
              ×
            </span>
            Đã đặt (BOOKED)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-slate-300 text-[10px] font-bold text-slate-700">
              ⊘
            </span>
            Hãng khóa (BLOCKED)
          </span>
        </div>
      </div>
    );
  }

  // === CHẾ ĐỘ DỌC CHO BOOKING DRAWER (KHÁCH CHỌN GHẾ) ===
  return (
    <div className="space-y-4">
      {/* Khung thân máy bay dọc */}
      <div className="mx-auto max-w-[356px]">
        {/* Mũi máy bay */}
        <div className="relative mx-auto flex h-24 w-[86%] flex-col items-center justify-end rounded-t-[120px] border-x-2 border-t-2 border-slate-200 bg-gradient-to-b from-slate-100 to-white pb-2">
          <svg viewBox="0 0 120 44" className="h-9 w-24 text-slate-700">
            <path
              d="M14 38 C24 14 42 8 60 8 C78 8 96 14 106 38 L92 40 C86 24 74 18 60 18 C46 18 34 24 28 40 Z"
              fill="currentColor"
            />
            <line x1="60" y1="8" x2="60" y2="20" stroke="#f8fafc" strokeWidth="3" />
          </svg>
          <span className="mt-0.5 text-[10px] font-black uppercase tracking-widest text-vj-red">
            Airbus A320
          </span>
        </div>

        {/* Thân máy bay */}
        <div className="relative border-x-2 border-slate-200 bg-white px-4 pb-6 pt-3">
          {/* Cửa lên tàu & WC/Galley trước */}
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2 text-[10px] font-bold text-slate-500">
            <span className="flex items-center gap-1 text-vj-red">
              <span>◀</span> Cửa trước
            </span>
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-500 px-2 py-0.5 text-white">WC</span>
              <span className="rounded bg-slate-600 px-2 py-0.5 text-white">☕</span>
            </div>
            <span className="flex items-center gap-1 text-vj-red">
              Cửa trước <span>▶</span>
            </span>
          </div>

          {/* Nhãn cột A B C | | D E F */}
          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-xs font-black text-slate-600">
            {LEFT_COLS.map((c) => (
              <span key={c}>{c}</span>
            ))}
            <span className="text-[10px] font-semibold text-slate-400">Hàng</span>
            {RIGHT_COLS.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>

          {/* 10 hàng ghế */}
          <div className="space-y-2">
            {rows.map((row) => {
              const isExit = row === 5;
              return (
                <div key={row}>
                  {row === 3 && (
                    <div className="my-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <span className="h-px flex-1 bg-slate-200" />
                      <span>Khoang Phổ thông</span>
                      <span className="h-px flex-1 bg-slate-200" />
                    </div>
                  )}
                  <div
                    className={`grid grid-cols-7 items-center gap-1.5 rounded-lg p-1 ${
                      isExit ? 'bg-sky-50 ring-1 ring-sky-200' : ''
                    }`}
                  >
                    {LEFT_COLS.map((col) => renderCell(row, col))}
                    <div className="flex flex-col items-center justify-center leading-none">
                      <span className="text-xs font-extrabold text-slate-600">{row}</span>
                      {isExit && (
                        <span className="mt-0.5 rounded bg-sky-600 px-1 text-[8px] font-black text-white">
                          EXIT
                        </span>
                      )}
                    </div>
                    {RIGHT_COLS.map((col) => renderCell(row, col))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cửa sau & WC */}
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[10px] font-bold text-slate-500">
            <span className="text-vj-red">◀ Cửa sau</span>
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-500 px-2 py-0.5 text-white">WC</span>
              <span className="rounded bg-slate-600 px-2 py-0.5 text-white">🍽</span>
            </div>
            <span className="text-vj-red">Cửa sau ▶</span>
          </div>
        </div>

        {/* Đuôi máy bay */}
        <div className="mx-auto h-10 w-[86%] rounded-b-[70px] border-x-2 border-b-2 border-slate-200 bg-gradient-to-t from-slate-100 to-white" />
      </div>
    </div>
  );
}
