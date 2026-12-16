import React, { useState } from 'react';
import { POPULAR_DESTINATIONS } from '../../../data/vietjetData';
import { useLanguage } from '../../../i18n/LanguageContext';

export default function PopularDestinations({ onSelectDestination }) {
  const { t, formatPrice } = useLanguage();
  const [filter, setFilter] = useState('all');

  const filters = [
    { id: 'all', label: t.destinations.all },
    { id: 'domestic', label: t.destinations.domestic },
    { id: 'international', label: t.destinations.international },
  ];

  const items =
    filter === 'all'
      ? POPULAR_DESTINATIONS
      : POPULAR_DESTINATIONS.filter((d) => d.type === filter);

  return (
    <section id="destinations" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-16">
      <div className="text-center mb-8">
        <h2 className="text-2xl sm:text-[34px] font-extrabold text-[#231F20] tracking-tight flex flex-wrap items-center justify-center gap-2">
          <span>{t.destinations.hPre}</span>
          <span className="bg-vj-red text-white px-2.5 py-0.5 leading-snug">
            {t.destinations.hHighlight}
          </span>
          <span>{t.destinations.hPost}</span>
        </h2>
        <p className="mt-2.5 text-xs sm:text-[13.5px] text-slate-500">
          {t.destinations.sub}
        </p>

        {/* Centered Filter Pills */}
        <div className="mt-5 inline-flex rounded-full bg-white p-1 border border-slate-200 shadow-sm">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-4 py-1.5 rounded-md text-xs sm:text-sm font-bold transition ${
                filter === f.id
                  ? 'bg-vj-red text-white shadow-sm'
                  : 'text-slate-600 hover:text-vj-red'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((dest) => (
          <div
            key={dest.id}
            className="group bg-white rounded-2xl overflow-hidden shadow-card border border-slate-100 hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col"
          >
            <div className="relative h-44 overflow-hidden">
              <img
                src={dest.image}
                alt={dest.toCity}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <span className="absolute top-3 left-3 rounded-md bg-vj-yellow text-vj-dark px-2.5 py-0.5 text-[11px] font-extrabold shadow">
                {dest.tag}
              </span>
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <div className="text-[11px] text-white/85 font-medium">
                  {dest.fromCity} ({dest.from}) →
                </div>
                <div className="text-lg font-extrabold leading-tight">
                  {dest.toCity} ({dest.to})
                </div>
              </div>
            </div>

            <div className="p-4 flex-1 flex items-end justify-between gap-2">
              <div>
                <div className="text-[11px] text-slate-500 font-medium">
                  {t.destinations.fromPrice}
                </div>
                <div className="text-lg font-extrabold text-vj-red">
                  {formatPrice(dest.price)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectDestination(dest.from, dest.to)}
                className="rounded-xl bg-red-50 text-vj-red hover:bg-vj-red hover:text-white px-3.5 py-2 text-xs font-extrabold transition"
              >
                {t.destinations.bookNow}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
