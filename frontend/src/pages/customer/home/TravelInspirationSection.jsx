import React, { useEffect, useState } from 'react';
import { INSPIRATION_PAGES } from '../../../data/travelInspirationData';
import DestinationArticleModal from './DestinationArticleModal';

export default function TravelInspirationSection({ onSelectDestination }) {
  const [pageIdx, setPageIdx] = useState(0);
  const [activeArticle, setActiveArticle] = useState(null);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const currentPage = INSPIRATION_PAGES[pageIdx];
  const isFirst = pageIdx === 0;
  const isLast = pageIdx === INSPIRATION_PAGES.length - 1;

  // Đóng modal khi nhấn Esc và khóa cuộn trang nền khi đang xem bài viết
  useEffect(() => {
    if (!activeArticle) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (lightboxIdx !== null) {
          setLightboxIdx(null);
        } else {
          setActiveArticle(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeArticle, lightboxIdx]);

  const handlePrev = () => {
    if (!isFirst) setPageIdx((prev) => prev - 1);
  };
  const handleNext = () => {
    if (!isLast) setPageIdx((prev) => prev + 1);
  };

  const openArticle = (dest) => {
    setActiveArticle(dest);
    setLightboxIdx(null);
  };

  return (
    <section
      id="destinations"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-14 pb-6"
    >
      <div className="text-center mb-9">
        <h2 className="text-2xl sm:text-[36px] font-extrabold text-[#231F20] tracking-tight leading-tight">
          Cảm hứng cho chuyến đi
          <br />
          tiếp theo của bạn
        </h2>
      </div>

      {/* 5-Card Bento Grid */}
      <div key={currentPage.id} className="grid grid-cols-1 lg:grid-cols-12 gap-4 animate-notice-in">
        <button
          type="button"
          onClick={() => openArticle(currentPage.featured)}
          className="lg:col-span-6 group relative h-[320px] sm:h-[448px] rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition text-left focus:outline-none"
        >
          <img
            src={currentPage.featured.cover}
            alt={currentPage.featured.name}
            className="w-full h-full object-cover saturate-[1.15] contrast-[1.04] group-hover:scale-105 transition duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 text-white">
            <h3 className="text-2xl sm:text-[28px] font-extrabold tracking-tight drop-shadow-sm">
              {currentPage.featured.name}
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-white/95 line-clamp-2 leading-relaxed max-w-xl">
              {currentPage.featured.shortDesc}
            </p>
          </div>
        </button>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {currentPage.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openArticle(item)}
              className="group relative h-[200px] sm:h-[216px] rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition text-left focus:outline-none"
            >
              <img
                src={item.cover}
                alt={item.name}
                className="w-full h-full object-cover saturate-[1.15] contrast-[1.04] group-hover:scale-105 transition duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white">
                <h3 className="text-lg sm:text-[19px] font-extrabold tracking-tight drop-shadow-sm">
                  {item.name}
                </h3>
                <p className="mt-1 text-[11.5px] sm:text-xs text-white/95 line-clamp-2 leading-snug">
                  {item.shortDesc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Pagination Bar */}
      <div className="mt-7 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handlePrev}
          disabled={isFirst}
          aria-label="Trang trước"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isFirst
              ? 'bg-[#F3F4F6] text-slate-300 cursor-not-allowed'
              : 'bg-[#E5E7EB] hover:bg-vj-red text-slate-800 hover:text-white cursor-pointer'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>

        <div className="inline-flex items-center gap-3 rounded-full bg-[#EAECEF] px-5 py-3">
          {INSPIRATION_PAGES.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPageIdx(idx)}
              aria-label={`Trang ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === pageIdx
                  ? 'w-6 bg-[#E1251B]'
                  : 'w-1.5 bg-[#9CA3AF] hover:bg-slate-600'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleNext}
          disabled={isLast}
          aria-label="Trang tiếp theo"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isLast
              ? 'bg-[#F3F4F6] text-slate-300 cursor-not-allowed'
              : 'bg-[#E5E7EB] hover:bg-vj-red text-slate-800 hover:text-white cursor-pointer'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>

      <DestinationArticleModal
        article={activeArticle}
        lightboxIdx={lightboxIdx}
        onSetLightboxIdx={setLightboxIdx}
        onClose={() => setActiveArticle(null)}
        onSelectDestination={onSelectDestination}
      />
    </section>
  );
}
