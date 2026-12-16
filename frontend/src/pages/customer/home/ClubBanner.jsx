import React from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';

const TIERS = [
  { name: 'Red', desc: 'Tích điểm ngay từ chuyến bay đầu tiên' },
  { name: 'Silver', desc: 'Ưu tiên chọn chỗ & quà sinh nhật' },
  { name: 'Gold', desc: 'Ưu tiên check-in & phòng chờ' },
  { name: 'Diamond', desc: 'Đặc quyền tối đa trên mọi hành trình' },
];

export default function ClubBanner({ onJoinClub }) {
  const { t } = useLanguage();
  const s = t.skyjoy;

  return (
    <section id="skyjoy" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-16">
      <div className="vj-skyjoy-gradient rounded-3xl p-7 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-vj-yellow/20 blur-2xl pointer-events-none" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-vj-yellow text-vj-dark px-3.5 py-1 text-xs font-extrabold">
              {s.badge}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              {s.title}
            </h2>
            <p className="text-sm sm:text-base text-white/90 max-w-xl">
              {s.desc}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              {TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 p-3"
                >
                  <div className="text-sm font-extrabold text-vj-yellow">{tier.name}</div>
                  <div className="text-[11px] text-white/85 mt-0.5 leading-snug">
                    {tier.desc}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onJoinClub}
                className="vj-yellow-gradient text-vj-dark font-extrabold text-sm px-6 py-3 rounded-md shadow-lg hover:brightness-95 transition"
              >
                {s.cta}
              </button>
              <span className="text-xs text-white/85">{s.bonus}</span>
            </div>
          </div>

          {/* Mobile App promo card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white text-slate-900 p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-vj-red text-white flex items-center justify-center p-1.5 shadow">
                  <img
                    src="/images/logo-vivuair.png"
                    alt="Vi Vu Air"
                    className="w-full h-auto object-contain"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase text-vj-red">
                    {s.appTag}
                  </div>
                  <div className="text-lg font-extrabold">{s.appTitle}</div>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {s.appDesc}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="#top"
                  className="rounded-xl bg-slate-900 text-white px-3.5 py-2.5 flex items-center gap-2 hover:bg-slate-800 transition"
                >
                  <span className="text-xl"></span>
                  <div className="leading-tight">
                    <div className="text-[10px] text-slate-300">{s.downloadOn}</div>
                    <div className="text-xs font-bold">App Store</div>
                  </div>
                </a>
                <a
                  href="#top"
                  className="rounded-xl bg-slate-900 text-white px-3.5 py-2.5 flex items-center gap-2 hover:bg-slate-800 transition"
                >
                  <span className="text-lg">▶</span>
                  <div className="leading-tight">
                    <div className="text-[10px] text-slate-300">{s.getItOn}</div>
                    <div className="text-xs font-bold">Google Play</div>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
