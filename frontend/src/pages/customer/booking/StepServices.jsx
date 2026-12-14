import React, { useState } from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';
import SeatMapDrawer from './SeatMapDrawer';

export const BAGGAGE_OPTIONS = [
  { id: 'none', label: 'Không mua thêm hành lý', desc: 'Chỉ bao gồm 7kg hành lý xách tay', price: 0 },
  { id: '20kg', label: 'Gói 20kg', desc: 'Hành lý ký gửi 20kg — Phổ biến nhất', price: 200000 },
  { id: '30kg', label: 'Gói 30kg', desc: 'Hành lý ký gửi 30kg cho chuyến đi dài ngày', price: 310000 },
  { id: '40kg', label: 'Gói 40kg', desc: 'Hành lý ký gửi 40kg tiết kiệm tối đa', price: 420000 },
];

export const PASSENGER_EXTRAS = [
  { id: 'meal-pho', label: 'Combo Phở Thìn + Nước suối', desc: 'Suất ăn nóng phục vụ trực tiếp trên tàu bay', price: 115000 },
  { id: 'meal-chicken', label: 'Cơm gà xối mỡ + Trà đào', desc: 'Món bán chạy nhất E-Menu Vi Vu Air', price: 125000 },
  { id: 'priority', label: 'Ưu tiên làm thủ tục (Priority)', desc: 'Check-in quầy riêng & ưu tiên lên tàu bay', price: 140000 },
];

function ServiceIcon({ type }) {
  if (type === 'seat') {
    return (
      <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#FFD100" />
        <rect x="11" y="15" width="10" height="16" rx="3" fill="#E1251B" />
        <rect x="13" y="17" width="6" height="4" rx="1.5" fill="#FFFFFF" opacity="0.9" />
        <rect x="10" y="29" width="12" height="4" rx="1.5" fill="#B8121B" />
        <rect x="27" y="15" width="10" height="16" rx="3" fill="#E1251B" />
        <rect x="29" y="17" width="6" height="4" rx="1.5" fill="#FFFFFF" opacity="0.9" />
        <rect x="26" y="29" width="12" height="4" rx="1.5" fill="#B8121B" />
      </svg>
    );
  }
  if (type === 'baggage') {
    return (
      <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#FFD100" />
        <path d="M19 15V12C19 10.9 19.9 10 21 10H27C28.1 10 29 10.9 29 12V15" stroke="#B8121B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <rect x="14" y="15" width="20" height="21" rx="3.5" fill="#E1251B" />
        <line x1="19.5" y1="18.5" x2="19.5" y2="32.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <line x1="24" y1="18.5" x2="24" y2="32.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <line x1="28.5" y1="18.5" x2="28.5" y2="32.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <circle cx="18" cy="37.5" r="2" fill="#231F20" />
        <circle cx="30" cy="37.5" r="2" fill="#231F20" />
      </svg>
    );
  }
  if (type === 'shield') {
    return (
      <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#FFD100" />
        <path d="M24 10L36 14.5V23.5C36 30.8 30.9 36.7 24 39C17.1 36.7 12 30.8 12 23.5V14.5L24 10Z" fill="#E1251B" />
        <path
          d="M31.5 20.5L25.5 23.2L21.5 18.8L19.8 19.6L22.3 24.5L18.2 26.3L16.4 25.1L15.2 25.7L17.3 28.4L18.1 31.3L19.4 30.7L19.3 28.5L23.5 26.6L24.8 32L26.5 31.2L26.3 25.2L32.1 22.4C32.8 22.1 33 21.3 32.7 20.8C32.4 20.3 31.9 20.3 31.5 20.5Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#FFD100" />
      <circle cx="21" cy="14" r="3.8" fill="#E1251B" />
      <path d="M15.5 27.5V22.5C15.5 20.3 17.3 18.8 19.5 18.8H22.5C24.7 18.8 26.5 20.3 26.5 22.5V27.5H24.2V36.5H17.8V27.5H15.5Z" fill="#E1251B" />
      <rect x="28.5" y="25" width="7.5" height="11" rx="2" fill="#B8121B" />
      <rect x="30.5" y="22.5" width="3.5" height="2.5" rx="0.8" fill="#B8121B" />
      <line x1="31" y1="27.5" x2="31" y2="33.5" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="33.5" y1="27.5" x2="33.5" y2="33.5" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export default function StepServices({
  fromCode,
  toCode,
  passengerName,
  selectedSeat,
  onSelectSeat,
  seats,
  seatError,
  cabin,
  selectedBaggage,
  onSelectBaggage,
  travelSafe,
  onToggleTravelSafe,
  selectedExtras,
  onToggleExtra,
}) {
  const { formatPrice } = useLanguage();
  const [activeDrawer, setActiveDrawer] = useState(null); // 'seat' | 'baggage' | 'extras' | null

  const extrasTotal = PASSENGER_EXTRAS.filter((e) => selectedExtras.includes(e.id)).reduce(
    (sum, e) => sum + e.price,
    0
  );

  return (
    <div className="space-y-3.5 animate-notice-in">
      <h2 className="text-sm sm:text-[15.5px] font-extrabold italic text-[#15803D]">
        Đừng quên mua hành lý, suất ăn, chọn chỗ ngồi và hơn thế nữa...
      </h2>

      {/* 1. Chọn chỗ ngồi yêu thích */}
      <button
        type="button"
        onClick={() => setActiveDrawer('seat')}
        className="w-full text-left bg-white rounded-xl p-4 sm:px-5 shadow-sm border border-slate-200/80 hover:border-red-300 hover:shadow-md transition flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4 min-w-0">
          <ServiceIcon type="seat" />
          <div className="min-w-0">
            <div className="text-sm sm:text-[15px] font-extrabold italic text-slate-900">
              Chọn chỗ ngồi yêu thích
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {selectedSeat
                ? `Đã chọn ghế ${selectedSeat.code} (${selectedSeat.label}) • ${fromCode} ✈ ${toCode}`
                : 'Hãy chọn chỗ ngồi yêu thích của bạn'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {selectedSeat && (
            <span className="text-sm sm:text-base font-extrabold italic text-vj-red">
              {formatPrice(selectedSeat.price)}
            </span>
          )}
          <span className="text-slate-400 text-xl font-bold">›</span>
        </div>
      </button>

      {/* 2. Chọn hành lý / Dịch vụ nối chuyến */}
      <button
        type="button"
        onClick={() => setActiveDrawer('baggage')}
        className="w-full text-left bg-white rounded-xl p-4 sm:px-5 shadow-sm border border-slate-200/80 hover:border-red-300 hover:shadow-md transition flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4 min-w-0">
          <ServiceIcon type="baggage" />
          <div className="min-w-0">
            <div className="text-sm sm:text-[15px] font-extrabold italic text-slate-900">
              Chọn hành lý/Dịch vụ nối chuyến
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Hãy lựa chọn gói hành lý phù hợp</div>
            <div className="mt-1.5 text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <span>{fromCode}</span>
              <span className="text-vj-red">✈</span>
              <span>{toCode}</span>
            </div>
            <div className="text-[11px] text-slate-500">{selectedBaggage.label}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {selectedBaggage.price > 0 && (
            <span className="text-sm sm:text-base font-extrabold italic text-vj-red">
              {formatPrice(selectedBaggage.price)}
            </span>
          )}
          <span className="text-slate-400 text-xl font-bold">›</span>
        </div>
      </button>

      {/* 3. Bảo hiểm du lịch Vi Vu Travel Safe */}
      <button
        type="button"
        onClick={onToggleTravelSafe}
        className={`w-full text-left bg-white rounded-xl p-4 sm:px-5 shadow-sm border transition flex items-center justify-between gap-4 ${
          travelSafe
            ? 'border-red-300 ring-1 ring-red-100'
            : 'border-slate-200/80 hover:border-red-300'
        }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          <ServiceIcon type="shield" />
          <div className="min-w-0">
            <div className="text-sm sm:text-[15px] font-extrabold italic text-slate-900">
              Bảo hiểm du lịch Vi Vu Travel Safe
            </div>
            <div className="mt-1 text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <span>{fromCode}</span>
              <span className="text-vj-red">✈</span>
              <span>{toCode}</span>
              {travelSafe && (
                <span className="ml-2 rounded-md bg-emerald-100 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">
                  ✓ Đã chọn
                </span>
              )}
            </div>
            <p className="text-[11.5px] text-slate-500 mt-1 leading-snug max-w-md">
              Bảo hiểm du lịch. Giấy chứng nhận bảo hiểm sẽ được cấp cùng vé máy bay, và không thể
              cấp lại sau chuyến bay.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`text-sm sm:text-base font-extrabold italic ${
              travelSafe ? 'text-vj-red' : 'text-slate-400 line-through'
            }`}
          >
            {formatPrice(44000)}
          </span>
          <span className="text-slate-400 text-xl font-bold">›</span>
        </div>
      </button>

      {/* 4. Dịch vụ theo hành khách */}
      <button
        type="button"
        onClick={() => setActiveDrawer('extras')}
        className="relative w-full text-left bg-white rounded-xl p-4 sm:px-5 shadow-sm border border-slate-200/80 hover:border-red-300 hover:shadow-md transition flex items-center justify-between gap-4 overflow-hidden"
      >
        <span className="absolute top-0 right-0 bg-gradient-to-r from-[#FF6B35] to-[#E1251B] text-white text-[10px] font-extrabold italic px-3 py-0.5 rounded-bl-lg shadow-xs">
          New
        </span>
        <div className="flex items-center gap-4 min-w-0">
          <ServiceIcon type="passenger" />
          <div className="min-w-0">
            <div className="text-sm sm:text-[15px] font-extrabold italic text-slate-900">
              Dịch vụ theo hành khách
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {selectedExtras.length > 0
                ? `Đã chọn ${selectedExtras.length} tiện ích (suất ăn / ưu tiên)`
                : 'Hãy chọn dịch vụ (Suất ăn nóng, Ưu tiên làm thủ tục)'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {extrasTotal > 0 && (
            <span className="text-sm sm:text-base font-extrabold italic text-vj-red">
              {formatPrice(extrasTotal)}
            </span>
          )}
          <span className="text-slate-400 text-xl font-bold">›</span>
        </div>
      </button>

      {/* Seat Map Drawer */}
      {activeDrawer === 'seat' && (
        <SeatMapDrawer
          fromCode={fromCode}
          toCode={toCode}
          passengerName={passengerName}
          selectedSeat={selectedSeat}
          onSelectSeat={onSelectSeat}
          seats={seats}
          seatError={seatError}
          cabin={cabin}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {/* Baggage Drawer */}
      {activeDrawer === 'baggage' && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/45" onClick={() => setActiveDrawer(null)} />
          <div className="relative z-10 w-full max-w-[440px] bg-white h-full shadow-2xl flex flex-col animate-notice-in">
            <div className="bg-vj-red text-white px-5 py-3.5 flex items-center justify-between">
              <div className="w-6" />
              <h3 className="text-sm font-extrabold uppercase">CHỌN GÓI HÀNH LÝ</h3>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {BAGGAGE_OPTIONS.map((opt) => {
                const active = selectedBaggage.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectBaggage(opt)}
                    className={`w-full text-left rounded-xl p-4 border-2 transition flex items-center justify-between gap-3 ${
                      active
                        ? 'border-vj-red bg-red-50/40 shadow-sm'
                        : 'border-slate-200 hover:border-red-200'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{opt.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
                    </div>
                    <strong className="text-sm font-extrabold italic text-vj-red shrink-0">
                      {opt.price > 0 ? formatPrice(opt.price) : 'Miễn phí'}
                    </strong>
                  </button>
                );
              })}
            </div>
            <div className="bg-vj-red text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-white/85">Hành lý đã chọn</div>
                <div className="text-sm font-extrabold italic">
                  {formatPrice(selectedBaggage.price)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] text-vj-dark font-extrabold text-sm px-6 py-2.5 shadow"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Passenger Extras Drawer */}
      {activeDrawer === 'extras' && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/45" onClick={() => setActiveDrawer(null)} />
          <div className="relative z-10 w-full max-w-[440px] bg-white h-full shadow-2xl flex flex-col animate-notice-in">
            <div className="bg-vj-red text-white px-5 py-3.5 flex items-center justify-between">
              <div className="w-6" />
              <h3 className="text-sm font-extrabold uppercase">DỊCH VỤ THEO HÀNH KHÁCH</h3>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {PASSENGER_EXTRAS.map((extra) => {
                const checked = selectedExtras.includes(extra.id);
                return (
                  <button
                    key={extra.id}
                    type="button"
                    onClick={() => onToggleExtra(extra.id)}
                    className={`w-full text-left rounded-xl p-4 border-2 transition flex items-center justify-between gap-3 ${
                      checked
                        ? 'border-vj-red bg-red-50/40 shadow-sm'
                        : 'border-slate-200 hover:border-red-200'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{extra.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{extra.desc}</div>
                    </div>
                    <strong className="text-sm font-extrabold italic text-vj-red shrink-0">
                      +{formatPrice(extra.price)}
                    </strong>
                  </button>
                );
              })}
            </div>
            <div className="bg-vj-red text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-white/85">Dịch vụ đã chọn</div>
                <div className="text-sm font-extrabold italic">{formatPrice(extrasTotal)}</div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] text-vj-dark font-extrabold text-sm px-6 py-2.5 shadow"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
