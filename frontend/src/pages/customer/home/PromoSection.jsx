import React, { useEffect, useState } from 'react';
import { voucherApi } from '../../../api/client';
import { useLanguage } from '../../../i18n/LanguageContext';

// Màu thẻ luân phiên; nội dung lấy từ bảng voucher của sàn (admin tạo, sửa, tạm ngưng)
const CARD_STYLES = [
  { stubGradient: 'bg-gradient-to-br from-[#D71920] via-[#E1251B] to-[#F97316]', btnStyle: 'bg-vj-red text-white hover:bg-vj-redDark' },
  { stubGradient: 'bg-gradient-to-br from-[#D97706] via-[#F59E0B] to-[#FBBF24]', btnStyle: 'bg-amber-500 text-white hover:bg-amber-600' },
  { stubGradient: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155]', btnStyle: 'bg-slate-900 text-amber-300 hover:bg-slate-800' },
  { stubGradient: 'bg-gradient-to-br from-[#00468B] via-[#005BAA] to-[#0284C7]', btnStyle: 'bg-[#005BAA] text-white hover:bg-[#00468B]' },
];

const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;

function toCard(voucher, index) {
  const percent = voucher.discountType === 'PERCENT';
  const conditions = [
    Number(voucher.minOrderAmount) > 0 && `Đơn từ ${vnd(voucher.minOrderAmount)}`,
    voucher.endAt && `HSD ${new Date(voucher.endAt).toLocaleDateString('vi-VN')}`,
  ].filter(Boolean);
  return {
    ...CARD_STYLES[index % CARD_STYLES.length],
    id: voucher.id,
    code: voucher.code,
    value: percent ? `-${Number(voucher.discountValue)}%` : `-${Math.round(voucher.discountValue / 1000)}K`,
    unit: 'GIẢM GIÁ',
    title: voucher.description || `Mã ${voucher.code}`,
    subtitle: conditions.join(' • ') || 'Áp dụng cho mọi đơn',
    detail: [
      voucher.description,
      Number(voucher.maxDiscountAmount) > 0 && `Giảm tối đa ${vnd(voucher.maxDiscountAmount)}`,
      voucher.perUserLimit && `Mỗi khách dùng tối đa ${voucher.perUserLimit} lần`,
    ].filter(Boolean).join('. '),
  };
}

const MIN_CARDS_PER_LOOP = 6;

export default function PromoSection({ onApplyPromo }) {
  const { t } = useLanguage();
  const [claimedCode, setClaimedCode] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [vouchers, setVouchers] = useState([]);

  useEffect(() => {
    voucherApi
      .getActive()
      .then((list) =>
        setVouchers(
          (Array.isArray(list) ? list : []).filter((v) => !v.usageLimit || (v.usedCount || 0) < v.usageLimit)
        )
      )
      .catch(() => setVouchers([]));
  }, []);

  const handleCopy = (code) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? '' : prev));
    }, 1800);
  };

  const handleClaim = (code) => {
    setClaimedCode(code);
    if (onApplyPromo) onApplyPromo(code);
  };

  if (vouchers.length === 0) return null;

  // Lặp cho đủ rộng màn hình rồi nhân đôi để marquee chạy nối đuôi liên tục
  const cards = vouchers.map(toCard);
  const loop = Array.from({ length: Math.ceil(MIN_CARDS_PER_LOOP / cards.length) }, () => cards).flat();
  const trackItems = [...loop, ...loop];

  return (
    <section id="promotions" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-12">
      {/* Centered Signature Heading */}
      <div className="text-center mb-6">
        <h2 className="text-2xl sm:text-[32px] font-extrabold text-[#231F20] tracking-tight flex flex-wrap items-center justify-center gap-2">
          <span>{t.promo.hPre}</span>
          <span className="bg-vj-red text-white px-2.5 py-0.5 leading-snug rounded-sm">
            {t.promo.hHighlight}
          </span>
          <span>{t.promo.hPost}</span>
        </h2>
        <p className="mt-2 text-xs sm:text-[13px] text-slate-500">
          {t.promo.sub}
        </p>
      </div>

      {/* Compact Auto-Scrolling Voucher Marquee */}
      <div className="relative overflow-hidden py-2">
        {/* Soft Fade Edges */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-14 bg-gradient-to-r from-white via-white/75 to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-14 bg-gradient-to-l from-white via-white/75 to-transparent z-10" />

        <div className="flex w-max gap-3.5 animate-promo-marquee">
          {trackItems.map((v, idx) => {
            const isClaimed = claimedCode === v.code;
            const isCopied = copiedCode === v.code;

            return (
              <div
                key={`${v.id}-${idx}`}
                className="relative w-[275px] sm:w-[295px] shrink-0 rounded-xl bg-white border border-slate-200/85 shadow-[0_4px_14px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_22px_rgba(15,23,42,0.12)] hover:-translate-y-0.5 transition-all duration-200 flex overflow-hidden"
              >
                {/* Compact Left Colored Stub with Real Web Logo */}
                <div
                  className={`relative w-[84px] shrink-0 ${v.stubGradient} text-white px-2 py-2.5 flex flex-col items-center justify-between text-center overflow-hidden`}
                >
                  <div className="pointer-events-none absolute -top-5 -right-5 w-14 h-14 rounded-full bg-white/15" />

                  <img
                    src="/images/logo-vivuair.png"
                    alt="Vi Vu Air"
                    className="relative z-10 h-3.5 w-auto object-contain opacity-95"
                  />

                  <div className="relative z-10 my-1">
                    <div className="text-[17px] font-black leading-none tracking-tight">
                      {v.value}
                    </div>
                    <div className="text-[8px] font-bold uppercase tracking-wider text-white/85 mt-0.5">
                      {v.unit}
                    </div>
                  </div>

                  {/* Perforated vertical edge dots */}
                  <div className="pointer-events-none absolute -right-[4px] inset-y-1.5 flex flex-col justify-between">
                    {[0, 1, 2, 3, 4].map((dot) => (
                      <span key={dot} className="w-2 h-2 rounded-full bg-white" />
                    ))}
                  </div>
                </div>

                {/* Compact Right Ticket Body */}
                <div className="flex-1 min-w-0 px-3 py-2.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-1.5">
                      <h3 className="text-[12.5px] font-extrabold text-slate-900 leading-snug truncate">
                        {v.title}
                      </h3>
                      <span
                        title={v.detail}
                        className="w-4 h-4 rounded-full border border-slate-200 text-slate-400 hover:border-vj-red hover:text-vj-red inline-flex items-center justify-center text-[9px] font-bold cursor-help transition shrink-0"
                      >
                        i
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                      {v.subtitle}
                    </p>
                  </div>

                  {/* Compact Bottom Code + CTA */}
                  <div className="mt-2 pt-2 border-t border-dashed border-slate-200 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(v.code)}
                      title="Nhấn để sao chép mã"
                      className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 hover:border-vj-red bg-slate-50 hover:bg-red-50/50 px-2 py-0.5 text-[10.5px] font-extrabold text-slate-700 hover:text-vj-red transition"
                    >
                      <svg
                        className="w-3 h-3 text-vj-red shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                        />
                      </svg>
                      <span className="tracking-wide">
                        {isCopied ? t.promo.copied : v.code}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleClaim(v.code)}
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-extrabold transition whitespace-nowrap ${
                        isClaimed
                          ? 'bg-emerald-600 text-white'
                          : v.btnStyle
                      }`}
                    >
                      {isClaimed ? `✓ ${t.promo.used}` : t.promo.useCode}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
