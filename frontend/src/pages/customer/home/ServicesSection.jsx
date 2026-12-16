import React from 'react';
import { FLIGHT_SERVICES } from '../../../data/vietjetData';
import { useLanguage } from '../../../i18n/LanguageContext';

// Icon nét vẽ (SVG) cho từng dịch vụ, cùng một phong cách trên mọi thiết bị
const SERVICE_ICONS = {
  baggage: 'M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  seat: 'M8 3h6a2 2 0 012 2v7H6V5a2 2 0 012-2zM4 12h16v3a2 2 0 01-2 2H6a2 2 0 01-2-2v-3zM7 17v4M17 17v4',
  meal: 'M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8zM6 1v3M10 1v3M14 1v3',
  priority: 'M13 10V3L4 14h7v7l9-11h-7z',
  insurance: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  hotel: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
};

export default function ServicesSection({ onSelectService }) {
  const { t } = useLanguage();

  return (
    <section id="services" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-16">
      <div className="text-center max-w-2xl mx-auto mb-9">
        <h2 className="text-2xl sm:text-[34px] font-extrabold text-[#231F20] tracking-tight flex flex-wrap items-center justify-center gap-2">
          <span>{t.services.hPre}</span>
          <span className="bg-vj-red text-white px-2.5 py-0.5 leading-snug">
            {t.services.hHighlight}
          </span>
          <span>{t.services.hPost}</span>
        </h2>
        <p className="text-xs sm:text-[13.5px] text-slate-500 mt-2.5">
          {t.services.sub}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {FLIGHT_SERVICES.map((svc) => (
          <div
            key={svc.id}
            className="bg-white rounded-2xl p-5 border border-slate-100 shadow-card hover:border-red-200 hover:shadow-lg transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-xl bg-red-50 text-vj-red flex items-center justify-center text-2xl">
                  {SERVICE_ICONS[svc.id] ? (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                      <path d={SERVICE_ICONS[svc.id]} />
                    </svg>
                  ) : (
                    svc.icon
                  )}
                </div>
                <span className="rounded-md bg-vj-light text-vj-red border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold">
                  {svc.badge}
                </span>
              </div>
              <h3 className="mt-4 text-base font-extrabold text-slate-900">
                {svc.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {svc.desc}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onSelectService(svc)}
              className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-vj-red hover:underline self-start"
            >
              <span>{t.services.learnMore}</span>
              <span>→</span>
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
