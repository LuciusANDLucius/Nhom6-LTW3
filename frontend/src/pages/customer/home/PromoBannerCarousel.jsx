import React, { useEffect, useState } from 'react';

const BANNER_ITEMS = [
  {
    id: 'duty-free',
    title: 'Inflight Duty Free — Hàng miễn thuế',
    subtitle: 'Mua sắm nước hoa, mỹ phẩm & quà tặng chính hãng ngay trên chuyến bay.',
    image: '/images/promos/promo-dutyfree.png',
  },
  {
    id: 'seat-comfort',
    title: 'Chỗ ngồi thoải mái',
    subtitle: 'Chủ động chọn chỗ ngồi yêu thích trước giờ khởi hành.',
    image: '/images/promos/promo-seat.png',
  },
  {
    id: 'grab-airport',
    title: 'Ưu đãi GrabCar đón đưa sân bay — Giảm đến 300.000đ',
    subtitle: 'Nhập mã ưu đãi khi đặt trước chuyến xe đón đưa sân bay.',
    image: '/images/promos/promo-grab.jpg',
  },
  {
    id: 'travel-advisory',
    title: 'Khuyến cáo di chuyển — Nhập cảnh Việt Nam & Quốc tế',
    subtitle: 'Cập nhật quy định nhập cảnh mới nhất trước khi khởi hành.',
    image: '/images/promos/promo-travel-advisory.jpg',
  },
];

// 3 sliding positions (each shows 2 full-width 700x187 banners side-by-side)
const TOTAL_POSITIONS = BANNER_ITEMS.length - 1;

export default function PromoBannerCarousel({ onSelectBanner }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % TOTAL_POSITIONS);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const prevSlide = () =>
    setIndex((prev) => (prev - 1 + TOTAL_POSITIONS) % TOTAL_POSITIONS);
  const nextSlide = () =>
    setIndex((prev) => (prev + 1) % TOTAL_POSITIONS);

  const visiblePair = [BANNER_ITEMS[index], BANNER_ITEMS[index + 1]];

  return (
    <section
      className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* 2 Side-by-Side Wide Promo Banners matching exact 700x187 ratio */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visiblePair.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectBanner && onSelectBanner(item)}
            className="group relative w-full aspect-[700/187] rounded-2xl overflow-hidden shadow-sm hover:shadow-lg border border-slate-100 transition duration-300 bg-white focus:outline-none"
          >
            <img
              src={item.image}
              alt={item.title}
              className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition duration-500"
            />
          </button>
        ))}
      </div>

      {/* Centered Pagination Controls: [←]  [ — · · ]  [→] */}
      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Ưu đãi trước"
          className="w-9 h-9 rounded-full bg-[#F1F1F3] hover:bg-vj-red text-slate-700 hover:text-white flex items-center justify-center transition shadow-xs"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>

        <div className="inline-flex items-center gap-2 rounded-md bg-[#F1F1F3] px-4 py-2.5">
          {Array.from({ length: TOTAL_POSITIONS }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`Trang ưu đãi ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === index
                  ? 'w-5 bg-vj-red'
                  : 'w-1.5 bg-slate-400/70 hover:bg-slate-600'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={nextSlide}
          aria-label="Ưu đãi tiếp theo"
          className="w-9 h-9 rounded-full bg-[#F1F1F3] hover:bg-vj-red text-slate-700 hover:text-white flex items-center justify-center transition shadow-xs"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </section>
  );
}
