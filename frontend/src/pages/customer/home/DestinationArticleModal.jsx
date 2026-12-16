import React from 'react';

export default function DestinationArticleModal({
  article,
  lightboxIdx,
  onSetLightboxIdx,
  onClose,
  onSelectDestination,
}) {
  if (!article) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 overflow-y-auto animate-notice-in"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(232,243,255,0.72) 0%, rgba(245,250,255,0.82) 55%, rgba(255,255,255,0.96) 100%), url("https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=1800&q=85")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
        }}
      >
        <header className="sticky top-0 z-20 bg-vj-red text-white shadow-sm">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white transition"
              >
                <span>←</span>
                <span>Trang chủ</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex items-center focus:outline-none"
              >
                <img
                  src="/images/logo-vivuair.png"
                  alt="Vi Vu Air"
                  className="h-7 w-auto object-contain"
                />
              </button>
            </div>
            <span className="text-xs font-semibold text-white/90 hidden sm:inline">
              Cẩm nang điểm đến · <strong className="text-vj-yellow">{article.name}</strong>
            </span>
          </div>
        </header>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-16">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {article.name}
            </h1>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-vj-red text-slate-700 hover:text-white border border-slate-200 px-4 py-1.5 text-xs font-bold shadow-2xs transition"
            >
              <span>←</span>
              <span>Quay lại khám phá</span>
            </button>
          </div>

          {/* 5-Photo Bento Gallery */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 rounded-2xl overflow-hidden shadow-lg bg-white p-2">
            <button
              type="button"
              onClick={() => onSetLightboxIdx(0)}
              className="md:col-span-7 h-[260px] sm:h-[420px] overflow-hidden rounded-xl group relative"
            >
              <img
                src={article.gallery[0]}
                alt={article.name}
                className="w-full h-full object-cover saturate-[1.12] group-hover:scale-105 transition duration-500"
              />
            </button>

            <div className="md:col-span-5 grid grid-cols-2 gap-2.5">
              {article.gallery.slice(1, 5).map((imgUrl, idx) => {
                const isLastImg = idx === 3;
                return (
                  <button
                    key={`${article.id}-img-${idx}`}
                    type="button"
                    onClick={() => onSetLightboxIdx(idx + 1)}
                    className="h-[125px] sm:h-[205px] overflow-hidden rounded-xl group relative"
                  >
                    <img
                      src={imgUrl}
                      alt={`${article.name} ${idx + 2}`}
                      className="w-full h-full object-cover saturate-[1.12] group-hover:scale-105 transition duration-500"
                    />
                    {isLastImg && (
                      <div className="absolute inset-0 bg-black/45 group-hover:bg-black/55 flex items-center justify-center transition">
                        <span className="rounded-full bg-white/20 backdrop-blur-xs border border-white/50 text-white px-3.5 py-1.5 text-xs font-extrabold">
                          Xem tất cả ({article.gallery.length})
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 border-b border-slate-300/70 flex items-center gap-6">
            <span className="pb-2.5 text-sm font-extrabold text-vj-red border-b-2 border-vj-red">
              Tổng quan
            </span>
          </div>

          <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-3">
                  Tổng quan
                </h2>
                <div className="space-y-3.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                  {article.overview.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="text-vj-red">✦</span>
                  <span>Điểm tham quan nổi bật</span>
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {article.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-red-50 text-vj-red flex items-center justify-center text-[11px] font-extrabold shrink-0 mt-0.5">
                        ✓
                      </span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-5">
                <div className="text-xs font-extrabold uppercase tracking-wide text-amber-800 mb-1.5">
                  Ẩm thực nhất định phải thử
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{article.food}</p>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
              <div className="rounded-2xl bg-white border border-slate-200/80 shadow-md p-5">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    {
                      label: 'Quốc gia',
                      val: article.facts.country,
                      badge: 'bg-rose-50 text-rose-600 ring-1 ring-rose-100',
                      icon: (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.686-6-10a6 6 0 1112 0c0 4.314-6 10-6 10z" />
                          <circle cx="12" cy="11" r="2.2" />
                        </svg>
                      ),
                    },
                    {
                      label: 'Diện tích',
                      val: article.facts.area,
                      badge: 'bg-sky-50 text-sky-600 ring-1 ring-sky-100',
                      icon: (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                        </svg>
                      ),
                    },
                    {
                      label: 'Dân số',
                      val: article.facts.population,
                      badge: 'bg-amber-50 text-amber-600 ring-1 ring-amber-100',
                      icon: (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-1a4 4 0 00-4-4h-1m-4 5H2v-1a4 4 0 014-4h7a4 4 0 014 4v1zm-5-9a3.5 3.5 0 100-7 3.5 3.5 0 000 7zm6.5 1a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
                        </svg>
                      ),
                    },
                    {
                      label: 'Ngôn ngữ',
                      val: article.facts.language,
                      badge: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100',
                      icon: (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                        </svg>
                      ),
                    },
                    {
                      label: 'Múi giờ',
                      val: article.facts.timezone,
                      badge: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100',
                      icon: (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                          <circle cx="12" cy="12" r="9" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
                        </svg>
                      ),
                    },
                    {
                      label: 'Sân bay',
                      val: article.facts.airport,
                      badge: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
                      icon: (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                      ),
                    },
                  ].map((fact) => (
                    <div key={fact.label} className="flex items-start gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${fact.badge}`}
                      >
                        {fact.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-500">
                          {fact.label}
                        </div>
                        <div className="text-xs font-extrabold text-slate-900 mt-0.5 leading-snug">
                          {fact.val}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {onSelectDestination && (
                <button
                  type="button"
                  onClick={() => {
                    const from = article.fromCode;
                    const to = article.airportCode;
                    onClose();
                    onSelectDestination(from, to);
                  }}
                  className="w-full rounded-xl bg-gradient-to-r from-[#D71920] to-[#F04438] hover:brightness-105 text-white font-extrabold py-3.5 px-5 text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  <span>✈</span>
                  <span>Tìm vé bay đi {article.name}</span>
                  <span>→</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox xem ảnh phóng to */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={() => onSetLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => onSetLightboxIdx(null)}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white text-lg font-bold flex items-center justify-center transition"
          >
            ✕
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSetLightboxIdx(
                (prev) => (prev - 1 + article.gallery.length) % article.gallery.length
              );
            }}
            className="absolute left-4 sm:left-8 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white text-xl font-bold flex items-center justify-center transition"
          >
            ‹
          </button>

          <div
            className="max-w-4xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={article.gallery[lightboxIdx]}
              alt={`${article.name} ${lightboxIdx + 1}`}
              className="max-h-[78vh] w-auto rounded-2xl shadow-2xl object-contain"
            />
            <div className="text-xs font-semibold text-white/80">
              {article.name} — Ảnh {lightboxIdx + 1} / {article.gallery.length}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSetLightboxIdx((prev) => (prev + 1) % article.gallery.length);
            }}
            className="absolute right-4 sm:right-8 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white text-xl font-bold flex items-center justify-center transition"
          >
            ›
          </button>
        </div>
      )}
    </>
  );
}
