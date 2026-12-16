import React, { useState } from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';

const DAILY_DEALS = [
  // Page 1 (exact routes from reference)
  {
    id: 'deal-sgn-han',
    from: 'SGN',
    fromLabel: 'Tp. Hồ Chí Minh',
    to: 'HAN',
    toLabel: 'Hà Nội',
    priceVnd: 490000,
    image:
      'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'deal-dad-han',
    from: 'DAD',
    fromLabel: 'Đà Nẵng',
    to: 'HAN',
    toLabel: 'Hà Nội',
    priceVnd: 90000,
    image:
      'https://images.unsplash.com/photo-1555921015-5532091f6026?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'deal-sgn-syd',
    from: 'SGN',
    fromLabel: 'Tp. Hồ Chí Minh',
    to: 'SYD',
    toLabel: 'Sydney',
    priceVnd: 480000,
    image:
      'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'deal-sgn-vii',
    from: 'SGN',
    fromLabel: 'Tp. Hồ Chí Minh',
    to: 'HUI',
    toLabel: 'Vinh',
    priceVnd: 375000,
    image:
      'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80',
  },
  // Page 2
  {
    id: 'deal-sgn-pqc',
    from: 'SGN',
    fromLabel: 'Tp. Hồ Chí Minh',
    to: 'PQC',
    toLabel: 'Phú Quốc',
    priceVnd: 190000,
    image:
      'https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'deal-han-dad',
    from: 'HAN',
    fromLabel: 'Hà Nội',
    to: 'DAD',
    toLabel: 'Đà Nẵng',
    priceVnd: 150000,
    image:
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'deal-sgn-icn',
    from: 'SGN',
    fromLabel: 'Tp. Hồ Chí Minh',
    to: 'ICN',
    toLabel: 'Seoul',
    priceVnd: 590000,
    image:
      'https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'deal-han-nrt',
    from: 'HAN',
    fromLabel: 'Hà Nội',
    to: 'NRT',
    toLabel: 'Tokyo',
    priceVnd: 790000,
    image:
      'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80',
  },
];

const CARDS_PER_PAGE = 4;
const TOTAL_PAGES = Math.ceil(DAILY_DEALS.length / CARDS_PER_PAGE);

export default function DailyDealsSection({ onSelectDeal }) {
  const { t, formatPrice } = useLanguage();
  const [page, setPage] = useState(0);

  const visibleDeals = DAILY_DEALS.slice(
    page * CARDS_PER_PAGE,
    page * CARDS_PER_PAGE + CARDS_PER_PAGE
  );

  const prevPage = () => setPage((prev) => (prev - 1 + TOTAL_PAGES) % TOTAL_PAGES);
  const nextPage = () => setPage((prev) => (prev + 1) % TOTAL_PAGES);

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl sm:text-[34px] font-extrabold text-[#231F20] tracking-tight flex flex-wrap items-center justify-center gap-2">
          <span>{t.dailyDeals.hPre}</span>
          <span className="bg-vj-red text-white px-2.5 py-0.5 leading-snug">
            {t.dailyDeals.hHighlight}
          </span>
          <span>{t.dailyDeals.hPost}</span>
        </h2>
        <p className="mt-2.5 text-xs sm:text-[13px] text-slate-500">
          {t.dailyDeals.sub}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {visibleDeals.map((deal) => (
          <div
            key={deal.id}
            onClick={() => onSelectDeal && onSelectDeal(deal.from, deal.to)}
            className="group rounded-2xl overflow-hidden bg-[#F7F5F4] border border-slate-100 hover:border-red-200 hover:shadow-lg transition duration-300 cursor-pointer flex flex-col"
          >
            <div className="relative h-[185px] overflow-hidden">
              <img
                src={deal.image}
                alt={`${deal.fromLabel} - ${deal.toLabel}`}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <span className="absolute top-3 left-3 rounded-md bg-vj-yellow text-vj-dark px-2.5 py-0.5 text-[11px] font-bold shadow-xs">
                {t.dailyDeals.oneWay}
              </span>
            </div>

            <div className="px-4 py-3.5 bg-[#F7F5F4] group-hover:bg-white transition">
              <div className="text-[14px] font-semibold text-slate-800 flex items-center gap-1.5 truncate">
                <span className="truncate">{deal.fromLabel}</span>
                <span className="text-vj-red text-xs shrink-0">✈</span>
                <span className="truncate">{deal.toLabel}</span>
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {t.dailyDeals.fromPrice}{' '}
                <strong className="text-vj-red font-bold">
                  {formatPrice(deal.priceVnd)}
                </strong>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Bar: [←]  [ — · ]  [→] */}
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={prevPage}
          disabled={page === 0}
          aria-label="Trang trước"
          className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
            page === 0
              ? 'bg-[#F5F5F6] text-slate-300 cursor-not-allowed'
              : 'bg-[#EFEFF1] hover:bg-vj-red text-slate-700 hover:text-white'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>

        <div className="inline-flex items-center gap-2 rounded-md bg-[#EFEFF1] px-4 py-2.5">
          {Array.from({ length: TOTAL_PAGES }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPage(idx)}
              aria-label={`Trang ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === page
                  ? 'w-4 bg-vj-red'
                  : 'w-1.5 bg-slate-400/70 hover:bg-slate-600'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={nextPage}
          disabled={page === TOTAL_PAGES - 1}
          aria-label="Trang tiếp theo"
          className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
            page === TOTAL_PAGES - 1
              ? 'bg-[#F5F5F6] text-slate-300 cursor-not-allowed'
              : 'bg-[#EFEFF1] hover:bg-vj-red text-slate-700 hover:text-white'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </section>
  );
}
