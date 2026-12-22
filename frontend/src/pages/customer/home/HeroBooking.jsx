import React, { useEffect, useRef, useState } from 'react';
import { HERO_SLIDES } from '../../../data/vietjetData';
import { useLanguage } from '../../../i18n/LanguageContext';

function formatDisplayDate(isoDate) {
  if (!isoDate) return 'DD/MM/YYYY';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export default function HeroBooking({
  airports,
  searchParams,
  onSearchParamsChange,
  onSearchSubmit,
  searching,
  onNotify,
  bookingDraft,
  onResumeDraft,
  onDismissDraft,
}) {
  const { t } = useLanguage();
  const b = t.booking;
  const [slideIdx, setSlideIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [passengerOpen, setPassengerOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const widgetAnchorRef = useRef(null);
  const widgetCardRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  // Đóng popup tìm chuyến bay khi nhấn phím Esc
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setExpanded(false);
        setPassengerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  // Pin booking bar to bottom of viewport once user scrolls past it
  useEffect(() => {
    const handleScroll = () => {
      if (!widgetAnchorRef.current) return;
      const rect = widgetAnchorRef.current.getBoundingClientRect();
      setIsPinned(rect.bottom < 110);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];
  const fromAirport = airports.find((a) => a.code === searchParams.from);
  const toAirport = airports.find((a) => a.code === searchParams.to);
  const totalPassengers =
    searchParams.adults + searchParams.children + searchParams.infants;

  const handleSwapAirports = (e) => {
    e.stopPropagation();
    onSearchParamsChange({
      ...searchParams,
      from: searchParams.to,
      to: searchParams.from,
    });
  };

  const updatePassenger = (key, delta) => {
    const next = Math.max(
      key === 'adults' ? 1 : 0,
      Math.min(9, searchParams[key] + delta)
    );
    const updated = { ...searchParams, [key]: next };
    // Tối đa 9 khách; mỗi người lớn kèm 1 em bé
    if (updated.adults + updated.children + updated.infants > 9) return;
    updated.infants = Math.min(updated.infants, updated.adults);
    onSearchParamsChange(updated);
  };

  const handleApplySlidePromo = () => {
    setExpanded(true);
    if (currentSlide.promoCode) {
      onSearchParamsChange({ ...searchParams, promoCode: currentSlide.promoCode });
    }
    if (onNotify && currentSlide.promoCode) {
      onNotify(`Đã áp dụng mã ưu đãi ${currentSlide.promoCode} từ banner!`);
    }
    const el = document.getElementById('booking-widget');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const passengerSummary = `${searchParams.adults} ${b.adults}, ${searchParams.children} ${b.children}, ${searchParams.infants} ${b.infants}`;

  return (
    <section id="top" className="relative pt-10">
      {/* Full-width Hero Banner Carousel */}
      <div className="relative w-full overflow-hidden bg-[#FCECE8] group">
        <div
          className="relative w-full aspect-[2/1] min-h-[300px] max-h-[640px] xl:max-h-[700px] cursor-pointer select-none"
          onClick={handleApplySlidePromo}
          title={currentSlide.promoCode ? `Nhấn để áp dụng mã ${currentSlide.promoCode}` : 'Nhấn để đặt vé'}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.id}
              src={slide.bgImage}
              alt={slide.title}
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                idx === slideIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
          ))}

          {/* Left / Right arrows — hidden by default, fade in smoothly on banner hover */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
            }}
            aria-label="Banner trước"
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/30 hover:bg-vj-red text-white flex items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-md"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
            }}
            aria-label="Banner tiếp theo"
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/30 hover:bg-vj-red text-white flex items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-md"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* White bottom fade */}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/60 to-transparent pointer-events-none" />
        </div>
      </div>

      {/* Centered Carousel Dots (không khung trắng) */}
      <div className="relative z-20 flex justify-center -mt-32 h-0">
        <div className="inline-flex items-center gap-2.5 px-2 py-2">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlideIdx(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all shadow-xs ${
                idx === slideIdx
                  ? 'w-5 bg-vj-red'
                  : 'w-2.5 bg-white/80 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Floating Booking Bar (Click to expand into full 3-row panel; pins to bottom on scroll) */}
      <div
        id="booking-widget"
        ref={widgetAnchorRef}
        className="relative z-30 mt-10 max-w-[1220px] mx-auto px-4 sm:px-6"
      >
        {isPinned && <div className="hidden md:block h-[118px]" aria-hidden="true" />}

        <div
          className={
            isPinned
              ? 'md:fixed md:bottom-4 md:inset-x-0 md:z-30 md:px-6 md:pointer-events-none'
              : ''
          }
        >
          <div
            ref={widgetCardRef}
            className={`${
              isPinned ? 'md:max-w-[1220px] md:mx-auto md:pointer-events-auto md:animate-slide-up' : ''
            }`}
          >
            <div
              className={`rounded-2xl bg-gradient-to-r from-[#D71920] via-[#E1251B] to-[#EE3524] p-1.5 pt-0 shadow-booking overflow-visible transition-all duration-200 ${
                isPinned ? 'md:shadow-[0_14px_38px_rgba(0,0,0,0.28)]' : ''
              }`}
            >
              {/* Thanh tiêu đề đỏ phía trên kiểu hình mẫu */}
              <div className="flex items-center justify-between px-4 sm:px-5 pt-2.5 pb-0 text-white">
                <div className="inline-flex items-center gap-2 border-b-[3px] border-white pb-2 px-2 text-[14px] sm:text-[15px] font-extrabold tracking-wide">
                  <span>✈</span>
                  <span>{b.searchBtn}</span>
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-white/85 pb-2">
                  Đặt vé nhanh · Giá ưu đãi mỗi ngày
                </span>
              </div>

              {/* Form tìm chuyến bay (luôn gọn 1 dòng — nhấn vào sẽ mở popup nổi rộng rãi) */}
                <form onSubmit={onSearchSubmit} className="bg-white rounded-xl">
                  <div
                    onClick={() => setExpanded(true)}
                    className="flex flex-col lg:flex-row items-stretch lg:items-center divide-y lg:divide-y-0 lg:divide-x divide-slate-200 cursor-pointer"
                  >
                    {/* Từ + Swap + Đến */}
                    <div className="flex flex-1 items-center relative">
                      <div className="flex-1 px-4 py-3 min-w-0 hover:bg-slate-50/70 transition rounded-tl-xl lg:rounded-l-xl">
                        <span className="block text-[11px] font-medium text-slate-400">
                          {b.from}
                        </span>
                        <span className="block text-[14px] font-semibold text-slate-800 truncate mt-0.5">
                          {fromAirport ? `${fromAirport.city} (${fromAirport.code})` : searchParams.from}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleSwapAirports}
                        title="Đổi chiều bay"
                        className="shrink-0 w-7 h-7 rounded-full bg-slate-100 hover:bg-vj-red hover:text-white text-slate-500 flex items-center justify-center text-xs font-bold transition"
                      >
                        ⇄
                      </button>

                      <div className="flex-1 px-4 py-3 min-w-0 hover:bg-slate-50/70 transition">
                        <span className="block text-[11px] font-medium text-slate-400">
                          {b.to}
                        </span>
                        <span className="block text-[14px] font-semibold text-slate-800 truncate mt-0.5">
                          {toAirport ? `${toAirport.city} (${toAirport.code})` : searchParams.to}
                        </span>
                      </div>
                    </div>

                    {/* Ngày đi */}
                    <div className="lg:w-[195px] px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-50/70 transition">
                      <div className="min-w-0">
                        <span className="block text-[11px] font-medium text-slate-400">
                          {searchParams.tripType === 'roundtrip' ? b.roundTripTag : b.departDate}
                        </span>
                        <span className="block text-[14px] font-semibold text-slate-800 mt-0.5 truncate">
                          {formatDisplayDate(searchParams.departDate)}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 leading-none flex flex-col">
                        <span>▲</span>
                        <span>▼</span>
                      </span>
                    </div>

                    {/* Hành khách */}
                    <div className="lg:w-[250px] px-4 py-3 hover:bg-slate-50/70 transition">
                      <span className="block text-[11px] font-medium text-slate-400">
                        {b.passengers}
                      </span>
                      <span className="block text-[13.5px] font-semibold text-slate-800 mt-0.5 truncate">
                        {passengerSummary}
                      </span>
                    </div>

                    {/* Yellow CTA */}
                    <div
                      className="p-2.5 lg:pl-3 flex items-center justify-center border-none"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="submit"
                        disabled={searching}
                        className="w-full lg:w-auto whitespace-nowrap rounded-xl bg-vj-yellow hover:bg-vj-yellowHover text-vj-dark font-extrabold text-sm px-6 py-3 shadow-sm transition flex items-center justify-center gap-2"
                      >
                        <span>
                          {searching ? b.searching : b.searchBtn}
                        </span>
                        <span>→</span>
                      </button>
                    </div>
                  </div>
                </form>

            </div>

            {/* Thanh "Tiếp tục đặt vé" khi người dùng có chuyến đang đặt dở (hiện cả trên đầu trang lẫn khi ghim dưới đáy) */}
            {bookingDraft && (() => {
              const dp = bookingDraft.searchParams;
              const draftFrom = airports.find((a) => a.code === dp.from);
              const draftTo = airports.find((a) => a.code === dp.to);
              const draftPassengers = (dp.adults || 1) + (dp.children || 0) + (dp.infants || 0);
              const stepLabels = {
                1: 'Chọn chuyến bay',
                2: 'Thông tin hành khách',
                3: 'Dịch vụ bổ trợ',
                4: 'Thanh toán',
              };
              const stepText = stepLabels[bookingDraft.step] || '';

              return (
                <div className={`${isPinned ? 'mt-2' : 'mt-3'} flex justify-center`}>
                  <div className="w-full max-w-[1160px] rounded-full bg-white/95 hover:bg-white border border-slate-200/80 shadow-[0_6px_22px_rgba(15,23,42,0.12)] px-4 sm:px-6 py-2 flex items-center justify-between gap-3 transition">
                    <button
                      type="button"
                      onClick={() => onResumeDraft && onResumeDraft(bookingDraft)}
                      className="flex-1 flex flex-wrap items-center gap-2 text-left text-xs sm:text-[13.5px] min-w-0 group"
                    >
                      <span className="text-vj-red text-base shrink-0">✈</span>
                      <span className="rounded-md bg-red-50 text-vj-red font-extrabold px-2.5 py-0.5 text-[11px] shrink-0">
                        {dp.tripType === 'roundtrip' ? b.roundTrip : b.oneWay}
                      </span>
                      <span className="text-slate-600 font-medium">Tiếp tục đặt vé</span>
                      <strong className="text-slate-900 group-hover:text-vj-red transition">
                        {draftFrom?.city || dp.from} - {draftTo?.city || dp.to}
                      </strong>
                      <span className="text-slate-400">
                        {formatDisplayDate(dp.departDate)}, {draftPassengers} khách
                      </span>
                      {stepText && (
                        <span className="hidden sm:inline-flex items-center rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 px-2.5 py-0.5 text-[11px] font-bold">
                          Bước {bookingDraft.step}: {stepText}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onDismissDraft}
                      title="Ẩn chuyến đang đặt dở"
                      aria-label="Ẩn"
                      className="shrink-0 w-6 h-6 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center text-xs font-bold transition"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Popup nổi rộng rãi giữa màn hình khi nhấn vào thanh tìm chuyến bay */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-notice-in"
          onClick={() => {
            setExpanded(false);
            setPassengerOpen(false);
          }}
        >
          <div
            className="w-full max-w-[960px] rounded-2xl bg-gradient-to-r from-[#D71920] via-[#E1251B] to-[#EE3524] p-1.5 pt-0 shadow-[0_24px_60px_rgba(0,0,0,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header đỏ nổi bật + nút đóng */}
            <div className="flex items-center justify-between px-5 pt-3 pb-0 text-white">
              <div className="inline-flex items-center gap-2 border-b-[3px] border-white pb-2.5 px-2 text-base font-extrabold tracking-wide">
                <span>✈</span>
                <span>{b.searchBtn}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  setPassengerOpen(false);
                }}
                aria-label="Đóng"
                className="mb-2 w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center text-sm font-bold transition"
              >
                ✕
              </button>
            </div>

            {/* Nội dung chọn chuyến bay rộng rãi */}
            <form
              onSubmit={(e) => {
                setExpanded(false);
                setPassengerOpen(false);
                onSearchSubmit(e);
              }}
              className="bg-white rounded-xl p-5 sm:p-6 space-y-5"
            >
              {/* ROW 1: Loại vé + Mã khuyến mãi + Tìm chuyến bay rẻ nhất */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="inline-flex items-center rounded-xl bg-[#F2F3F5] p-1 text-xs sm:text-sm">
                  {[
                    { id: 'oneway', label: b.oneWay },
                    { id: 'roundtrip', label: b.roundTrip },
                    { id: 'multicity', label: 'Nhiều chặng' },
                  ].map((opt) => {
                    const active = searchParams.tripType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onSearchParamsChange({ ...searchParams, tripType: opt.id })
                        }
                        className={`px-4 py-2 rounded-lg transition ${
                          active
                            ? 'bg-white text-vj-red font-extrabold shadow-xs'
                            : 'text-slate-600 font-medium hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Promo Code Pill */}
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-xs sm:text-sm focus-within:border-vj-red focus-within:bg-white transition">
                  <svg
                    className="w-4 h-4 text-vj-red shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.9}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
                    />
                  </svg>
                  <span className="text-slate-600 font-medium whitespace-nowrap">
                    Mã khuyến mãi
                  </span>
                  <input
                    type="text"
                    placeholder="NHẬP MÃ"
                    value={searchParams.promoCode}
                    onChange={(e) =>
                      onSearchParamsChange({
                        ...searchParams,
                        promoCode: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-28 bg-transparent text-slate-900 font-bold placeholder:text-slate-400 placeholder:font-normal focus:outline-none uppercase"
                  />
                </div>

                {/* Cheapest Flight Switch */}
                <label className="inline-flex items-center gap-3 rounded-xl bg-[#F2F3F5] px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer select-none">
                  <span>Tìm chuyến bay rẻ nhất</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={searchParams.cheapestOnly}
                    onClick={() =>
                      onSearchParamsChange({
                        ...searchParams,
                        cheapestOnly: !searchParams.cheapestOnly,
                      })
                    }
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      searchParams.cheapestOnly ? 'bg-vj-red' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        searchParams.cheapestOnly ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </label>
              </div>

              {/* ROW 2: Từ ⇄ Đến & Ngày đi / Ngày về (ô rộng rãi, có viền rõ) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                {/* Từ + Swap + Đến */}
                <div className="md:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="flex-1 rounded-xl border border-slate-200 hover:border-vj-red/60 focus-within:border-vj-red bg-slate-50/50 focus-within:bg-white px-4 py-3 transition min-w-0">
                    <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {b.from}
                    </label>
                    <select
                      value={searchParams.from}
                      onChange={(e) =>
                        onSearchParamsChange({ ...searchParams, from: e.target.value })
                      }
                      className="w-full bg-transparent text-[15px] font-bold text-slate-900 focus:outline-none cursor-pointer truncate mt-1"
                    >
                      {airports.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.city} ({a.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleSwapAirports}
                    title="Đổi chiều bay"
                    className="self-center shrink-0 w-9 h-9 rounded-full bg-red-50 hover:bg-vj-red text-vj-red hover:text-white border border-red-200 flex items-center justify-center text-sm font-bold transition shadow-2xs"
                  >
                    ⇄
                  </button>

                  <div className="flex-1 rounded-xl border border-slate-200 hover:border-vj-red/60 focus-within:border-vj-red bg-slate-50/50 focus-within:bg-white px-4 py-3 transition min-w-0">
                    <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {b.to}
                    </label>
                    <select
                      value={searchParams.to}
                      onChange={(e) =>
                        onSearchParamsChange({ ...searchParams, to: e.target.value })
                      }
                      className="w-full bg-transparent text-[15px] font-bold text-slate-900 focus:outline-none cursor-pointer truncate mt-1"
                    >
                      {airports.map((a) => (
                        <option key={a.code} value={a.code}>
                          {a.city} ({a.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Ngày đi & Ngày về */}
                <div
                  className={`md:col-span-5 grid gap-2.5 ${
                    searchParams.tripType === 'roundtrip' ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  <div className="rounded-xl border border-slate-200 hover:border-vj-red/60 focus-within:border-vj-red bg-slate-50/50 focus-within:bg-white px-4 py-3 transition">
                    <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {b.departDate}
                    </label>
                    <input
                      type="date"
                      value={searchParams.departDate}
                      onChange={(e) =>
                        onSearchParamsChange({
                          ...searchParams,
                          departDate: e.target.value,
                        })
                      }
                      className="w-full bg-transparent text-[14px] font-bold text-slate-900 focus:outline-none mt-1 cursor-pointer"
                    />
                  </div>

                  {searchParams.tripType === 'roundtrip' && (
                    <div className="rounded-xl border border-slate-200 hover:border-vj-red/60 focus-within:border-vj-red bg-slate-50/50 focus-within:bg-white px-4 py-3 transition">
                      <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        {b.returnDate}
                      </label>
                      <input
                        type="date"
                        min={searchParams.departDate}
                        value={searchParams.returnDate}
                        onChange={(e) =>
                          onSearchParamsChange({
                            ...searchParams,
                            returnDate: e.target.value,
                          })
                        }
                        className="w-full bg-transparent text-[14px] font-bold text-slate-900 focus:outline-none mt-1 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* ROW 3: Hành khách + Nút Tìm chuyến bay */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-1">
                <div className="relative flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setPassengerOpen((prev) => !prev)}
                    className="text-left min-w-0 hover:opacity-80 transition flex-1"
                  >
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {b.passengers}
                    </span>
                    <span className="block text-[14px] font-bold text-slate-900 mt-0.5 truncate">
                      {passengerSummary}
                    </span>
                  </button>

                  {/* Quick [-][+] stepper */}
                  <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updatePassenger('adults', -1)}
                      aria-label="Giảm hành khách"
                      className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-vj-red font-bold text-base flex items-center justify-center transition"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePassenger('adults', 1)}
                      aria-label="Tăng hành khách"
                      className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-vj-red font-bold text-base flex items-center justify-center transition"
                    >
                      +
                    </button>
                  </div>

                  {/* Detailed Passenger Popover */}
                  {passengerOpen && (
                    <div className="absolute left-0 bottom-full mb-2 w-72 rounded-2xl bg-white shadow-2xl border border-slate-200 p-4 z-50 space-y-3">
                      {[
                        { key: 'adults', label: b.adults, sub: b.adultsSub },
                        { key: 'children', label: b.children, sub: b.childrenSub },
                        { key: 'infants', label: b.infants, sub: b.infantsSub },
                      ].map((row) => (
                        <div key={row.key} className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-bold text-slate-800">
                              {row.label}
                            </div>
                            <div className="text-xs text-slate-500">{row.sub}</div>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => updatePassenger(row.key, -1)}
                              className="w-7 h-7 rounded-full border border-slate-300 text-slate-700 hover:border-vj-red hover:text-vj-red font-bold"
                            >
                              −
                            </button>
                            <span className="w-5 text-center text-sm font-bold">
                              {searchParams[row.key]}
                            </span>
                            <button
                              type="button"
                              onClick={() => updatePassenger(row.key, 1)}
                              className="w-7 h-7 rounded-full border border-slate-300 text-slate-700 hover:border-vj-red hover:text-vj-red font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setPassengerOpen(false)}
                        className="w-full rounded-xl bg-vj-red text-white py-2 text-xs font-bold hover:bg-vj-redDark transition"
                      >
                        {b.confirm}
                      </button>
                    </div>
                  )}
                </div>

                {/* Wide Yellow Submit Button */}
                <button
                  type="submit"
                  disabled={searching}
                  className="sm:w-[44%] rounded-xl bg-gradient-to-b from-[#FFE347] to-[#F9C600] hover:brightness-95 text-vj-dark font-extrabold text-[15px] py-4 px-8 shadow-md transition flex items-center justify-center gap-2"
                >
                  <span>
                    {searching ? b.searching : b.searchBtn}
                  </span>
                  <span>→</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
