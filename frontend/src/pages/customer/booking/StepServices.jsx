import React, { useState } from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';
import SeatMapDrawer from './SeatMapDrawer';
import PassengerTabs from './PassengerTabs';
import { fullName } from './passengers';

export const BAGGAGE_OPTIONS = [
  { id: 'none', label: 'Không mua thêm hành lý', desc: 'Chỉ bao gồm 7kg hành lý xách tay', price: 0 },
  { id: '20kg', label: 'Gói 20kg', desc: 'Hành lý ký gửi 20kg — Phổ biến nhất', price: 200000 },
  { id: '30kg', label: 'Gói 30kg', desc: 'Hành lý ký gửi 30kg cho chuyến đi dài ngày', price: 300000 },
  { id: '40kg', label: 'Gói 40kg', desc: 'Hành lý ký gửi 40kg tiết kiệm tối đa', price: 400000 },
];

export const PASSENGER_EXTRAS = [
  { id: 'meal-pho', label: 'Combo Phở Thìn + Nước suối', desc: 'Suất ăn nóng phục vụ trực tiếp trên tàu bay', price: 115000 },
  { id: 'meal-chicken', label: 'Cơm gà xối mỡ + Trà đào', desc: 'Món bán chạy nhất E-Menu Vi Vu Air', price: 125000 },
  { id: 'priority', label: 'Ưu tiên làm thủ tục (Priority)', desc: 'Check-in quầy riêng & ưu tiên lên tàu bay', price: 140000 },
];

export const INSURANCE_PRICE = 44000;

// Deluxe / SkyBoss / Business đã gồm hành lý ký gửi và chọn ghế; SkyBoss, Business gồm một suất ăn (khớp ServiceCatalog)
const INCLUDED_BAGGAGE = { deluxe: '20kg', premium: '30kg', business: '40kg' };
const MEAL_INCLUDED = ['premium', 'business'];

const baggagePrice = (id, fareId) => {
  const price = (key) => BAGGAGE_OPTIONS.find((b) => b.id === key)?.price || 0;
  return Math.max(0, price(id) - price(INCLUDED_BAGGAGE[fareId]));
};

const isMeal = (id) => id.startsWith('meal-');

function extrasPrice(ids, fareId) {
  const freeMeal = MEAL_INCLUDED.includes(fareId) ? ids.find(isMeal) : null;
  return PASSENGER_EXTRAS.filter((e) => ids.includes(e.id) && e.id !== freeMeal).reduce(
    (sum, e) => sum + e.price,
    0
  );
}

function ServiceCard({ icon, title, lines, price, onClick }) {
  const { formatPrice } = useLanguage();
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white rounded-xl p-4 sm:px-5 shadow-sm border border-slate-200/80 hover:border-red-300 hover:shadow-md transition flex items-center justify-between gap-4"
    >
      <div className="flex items-center gap-4 min-w-0">
        <ServiceIcon type={icon} />
        <div className="min-w-0">
          <div className="text-sm sm:text-[15px] font-extrabold italic text-slate-900">{title}</div>
          {lines.map((line) => (
            <div key={line} className="text-xs text-slate-500 mt-0.5">
              {line}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {price > 0 && (
          <span className="text-sm sm:text-base font-extrabold italic text-vj-red">{formatPrice(price)}</span>
        )}
        <span className="text-slate-400 text-xl font-bold">›</span>
      </div>
    </button>
  );
}

// Bảng bên phải: chọn hành khách rồi chọn dịch vụ cho người đó
function ServiceDrawer({ title, passengers, note, fromCode, toCode, total, onClose, children }) {
  const { formatPrice } = useLanguage();
  const [activeKey, setActiveKey] = useState(passengers[0]?.key);
  const active = passengers.find((p) => p.key === activeKey) || passengers[0];
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div className="relative z-10 w-full max-w-[470px] bg-white h-full shadow-2xl flex flex-col animate-notice-in">
        <div className="bg-vj-red text-white px-5 py-3.5 flex items-center justify-between">
          <div className="w-6" />
          <h3 className="text-sm font-extrabold uppercase">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
          <PassengerTabs
            passengers={passengers}
            activeKey={active.key}
            onSelect={setActiveKey}
            note={note}
            fromCode={fromCode}
            toCode={toCode}
          />
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3">{children(active)}</div>
        <div className="bg-vj-red text-white px-5 py-3.5 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-white/85">Tổng cả đoàn</div>
            <div className="text-sm font-extrabold italic">{formatPrice(total)}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] text-vj-dark font-extrabold text-sm px-6 py-2.5 shadow"
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}

function Option({ active, title, desc, price, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-xl p-4 border-2 transition flex items-center justify-between gap-3 ${
        active ? 'border-vj-red bg-red-50/40 shadow-sm' : 'border-slate-200 hover:border-red-200'
      }`}
    >
      <div>
        <div className="text-sm font-extrabold text-slate-900">
          {active ? '✓ ' : ''}
          {title}
        </div>
        {desc && <div className="text-xs text-slate-500 mt-0.5">{desc}</div>}
      </div>
      {price && <strong className="text-sm font-extrabold italic text-vj-red shrink-0">{price}</strong>}
    </button>
  );
}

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
  passengers,
  fareId,
  seatPrice,
  onSelectSeat,
  onUpdatePassenger,
  seats,
  seatError,
  cabin,
}) {
  const { formatPrice } = useLanguage();
  const [activeDrawer, setActiveDrawer] = useState(null); // 'seat' | 'baggage' | 'meal' | 'insurance' | 'extras'

  const meals = PASSENGER_EXTRAS.filter((e) => isMeal(e.id));
  const others = PASSENGER_EXTRAS.filter((e) => !isMeal(e.id));
  const sum = (fn) => passengers.reduce((total, p) => total + fn(p), 0);
  const perPerson = (fn) => passengers.map((p) => `${fullName(p) || p.label}: ${fn(p)}`);

  const seatTotal = sum((p) => (p.seat ? seatPrice(p.seat) : 0));
  const baggageTotal = sum((p) => baggagePrice(p.baggageId, fareId));
  const insuranceTotal = sum((p) => (p.travelSafe ? INSURANCE_PRICE : 0));
  const mealTotal = sum((p) => extrasPrice(p.extraIds.filter(isMeal), fareId));
  const otherTotal = sum((p) => extrasPrice(p.extraIds.filter((id) => !isMeal(id)), fareId));

  const names = (p, list) =>
    list.filter((e) => p.extraIds.includes(e.id)).map((e) => e.label).join(', ') || 'Chưa chọn';
  const baggageName = (p) => BAGGAGE_OPTIONS.find((b) => b.id === p.baggageId)?.label;

  const toggleExtra = (p, id) =>
    onUpdatePassenger(
      p.key,
      'extraIds',
      p.extraIds.includes(id) ? p.extraIds.filter((x) => x !== id) : [...p.extraIds, id]
    );

  const drawerProps = { passengers, fromCode, toCode, onClose: () => setActiveDrawer(null) };

  return (
    <div className="space-y-3.5 animate-notice-in">
      <h2 className="text-sm sm:text-[15.5px] font-extrabold italic text-[#15803D]">
        Đừng quên mua hành lý, suất ăn, chọn chỗ ngồi và hơn thế nữa...
      </h2>

      <ServiceCard
        icon="seat"
        title="Chọn chỗ ngồi yêu thích"
        lines={perPerson((p) => (p.seat ? `ghế ${p.seat.code}` : 'chưa chọn (chọn khi Check-in)'))}
        price={seatTotal}
        onClick={() => setActiveDrawer('seat')}
      />
      <ServiceCard
        icon="baggage"
        title="Chọn hành lý/Dịch vụ nối chuyến"
        lines={perPerson(baggageName)}
        price={baggageTotal}
        onClick={() => setActiveDrawer('baggage')}
      />
      <ServiceCard
        icon="passenger"
        title="Chọn suất ăn"
        lines={perPerson((p) => names(p, meals))}
        price={mealTotal}
        onClick={() => setActiveDrawer('meal')}
      />
      <ServiceCard
        icon="shield"
        title="Bảo hiểm du lịch Vi Vu Travel Safe"
        lines={perPerson((p) => (p.travelSafe ? 'đã chọn' : 'không mua'))}
        price={insuranceTotal}
        onClick={() => setActiveDrawer('insurance')}
      />
      <ServiceCard
        icon="passenger"
        title="Dịch vụ theo hành khách"
        lines={perPerson((p) => names(p, others))}
        price={otherTotal}
        onClick={() => setActiveDrawer('extras')}
      />

      {activeDrawer === 'seat' && (
        <SeatMapDrawer
          fromCode={fromCode}
          toCode={toCode}
          passengers={passengers}
          seatPrice={seatPrice}
          onSelectSeat={onSelectSeat}
          seats={seats}
          seatError={seatError}
          cabin={cabin}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'baggage' && (
        <ServiceDrawer {...drawerProps} title="Chọn gói hành lý" note={baggageName} total={baggageTotal}>
          {(p) =>
            BAGGAGE_OPTIONS.map((opt) => (
              <Option
                key={opt.id}
                active={p.baggageId === opt.id}
                title={opt.label}
                desc={opt.desc}
                price={baggagePrice(opt.id, fareId) > 0 ? formatPrice(baggagePrice(opt.id, fareId)) : 'Miễn phí'}
                onClick={() => onUpdatePassenger(p.key, 'baggageId', opt.id)}
              />
            ))
          }
        </ServiceDrawer>
      )}

      {(activeDrawer === 'meal' || activeDrawer === 'extras') && (
        <ServiceDrawer
          {...drawerProps}
          title={activeDrawer === 'meal' ? 'Chọn suất ăn' : 'Dịch vụ theo hành khách'}
          note={(p) => (p.extraIds.filter((id) => isMeal(id) === (activeDrawer === 'meal')).length ? 'Đã chọn' : '')}
          total={activeDrawer === 'meal' ? mealTotal : otherTotal}
        >
          {(p) => (
            <>
              {activeDrawer === 'meal' && MEAL_INCLUDED.includes(fareId) && (
                <p className="text-xs font-semibold text-emerald-700">Hạng vé đã gồm 1 suất ăn cho mỗi khách.</p>
              )}
              {(activeDrawer === 'meal' ? meals : others).map((extra) => (
                <Option
                  key={extra.id}
                  active={p.extraIds.includes(extra.id)}
                  title={extra.label}
                  desc={extra.desc}
                  price={`+${formatPrice(extra.price)}`}
                  onClick={() => toggleExtra(p, extra.id)}
                />
              ))}
            </>
          )}
        </ServiceDrawer>
      )}

      {activeDrawer === 'insurance' && (
        <ServiceDrawer
          {...drawerProps}
          title="Bảo hiểm du lịch"
          note={(p) => (p.travelSafe ? 'Đã chọn' : 'Không mua')}
          total={insuranceTotal}
        >
          {(p) => (
            <>
              <p className="text-xs text-slate-500 leading-relaxed">
                Giấy chứng nhận bảo hiểm được cấp cùng vé máy bay và không thể cấp lại sau chuyến bay.
              </p>
              <Option
                active={p.travelSafe}
                title="Đồng ý mua Bảo hiểm du lịch"
                price={formatPrice(INSURANCE_PRICE)}
                onClick={() => onUpdatePassenger(p.key, 'travelSafe', true)}
              />
              <Option
                active={!p.travelSafe}
                title="Không, cảm ơn"
                onClick={() => onUpdatePassenger(p.key, 'travelSafe', false)}
              />
            </>
          )}
        </ServiceDrawer>
      )}
    </div>
  );
}
