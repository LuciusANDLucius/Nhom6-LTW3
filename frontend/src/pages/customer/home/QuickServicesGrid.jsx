import React from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';

const ICON_MAP = {
  skyjoy: { icon: '/images/icons/skyjoy.png', href: '#skyjoy' },
  swift247: { icon: '/images/icons/swift247.png' },
  esim: { icon: '/images/icons/esim.png' },
  evisa: { icon: '/images/icons/evisa.png' },
  currency: { icon: '/images/icons/currency.png' },
  luggage: { icon: '/images/icons/luggage.png' },
  'airport-map': { icon: '/images/icons/airport-map.png' },
  'route-map': { icon: '/images/icons/route-map.png', href: '#destinations' },
};

export default function QuickServicesGrid({ onItemClick }) {
  const { t } = useLanguage();

  return (
    <section
      id="quick-services"
      className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-4"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {t.quickServices.map((item) => {
          const meta = ICON_MAP[item.id] || {};
          const cardContent = (
            <>
              <div className="w-11 h-11 flex items-center justify-start">
                <img
                  src={meta.icon}
                  alt={item.title}
                  className="w-11 h-11 object-contain group-hover:scale-105 transition duration-200"
                />
              </div>
              <h3 className="mt-3 text-[14px] sm:text-[15px] font-bold text-slate-900 group-hover:text-vj-red transition">
                {item.title}
              </h3>
              <p className="mt-1 text-[11.5px] sm:text-xs text-slate-500 leading-snug">
                {item.desc}
              </p>
            </>
          );

          const cardClass =
            'group text-left bg-[#F7F5F4] hover:bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 hover:border-red-200 hover:shadow-md transition duration-200 flex flex-col justify-start';

          return meta.href ? (
            <a key={item.id} href={meta.href} className={cardClass}>
              {cardContent}
            </a>
          ) : (
            <button
              key={item.id}
              type="button"
              onClick={() => onItemClick && onItemClick(item)}
              className={cardClass}
            >
              {cardContent}
            </button>
          );
        })}
      </div>
    </section>
  );
}
