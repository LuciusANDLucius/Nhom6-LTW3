import React, { createContext, useContext, useEffect, useState } from 'react';
import { CURRENCIES, LANGUAGES, TRANSLATIONS } from './translations';

const LanguageContext = createContext(null);

export function FlagIcon({ code, className = 'w-5 h-3.5 rounded-[2px] shrink-0 shadow-2xs' }) {
  if (code === 'vi') {
    return (
      <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
        <rect width="30" height="20" fill="#DA251D" />
        <polygon
          points="15,4 16.76,9.42 22.46,9.42 17.85,12.77 19.61,18.19 15,14.84 10.39,18.19 12.15,12.77 7.54,9.42 13.24,9.42"
          fill="#FFCD00"
        />
      </svg>
    );
  }
  if (code === 'en') {
    return (
      <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
        <rect width="30" height="20" fill="#012169" />
        <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFF" strokeWidth="3.5" />
        <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="1.8" />
        <path d="M15,0 V20 M0,10 H30" stroke="#FFF" strokeWidth="5.5" />
        <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.2" />
      </svg>
    );
  }
  if (code === 'ko') {
    return (
      <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
        <rect width="30" height="20" fill="#FFF" stroke="#E2E8F0" strokeWidth="0.6" />
        <circle cx="15" cy="10" r="4.5" fill="#CD2E3A" />
        <path d="M15,10 A2.25,2.25 0 0,1 19.5,10 A4.5,4.5 0 0,1 10.5,10 A2.25,2.25 0 0,0 15,10 Z" fill="#0047A0" />
        <g stroke="#111" strokeWidth="1">
          <line x1="6" y1="5" x2="9" y2="3" />
          <line x1="7" y1="6.5" x2="10" y2="4.5" />
          <line x1="21" y1="15.5" x2="24" y2="13.5" />
          <line x1="22" y1="17" x2="25" y2="15" />
        </g>
      </svg>
    );
  }
  if (code === 'ja') {
    return (
      <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
        <rect width="30" height="20" fill="#FFF" stroke="#E2E8F0" strokeWidth="0.6" />
        <circle cx="15" cy="10" r="5" fill="#BC002D" />
      </svg>
    );
  }
  if (code === 'th') {
    return (
      <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
        <rect width="30" height="20" fill="#A51931" />
        <rect y="3.33" width="30" height="13.34" fill="#F4F5F8" />
        <rect y="6.66" width="30" height="6.68" fill="#2D2A4A" />
      </svg>
    );
  }
  return null;
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('vjLang');
      return saved && TRANSLATIONS[saved] ? saved : 'vi';
    } catch {
      return 'vi';
    }
  });

  const [currency, setCurrency] = useState(() => {
    const found = LANGUAGES.find((l) => l.code === lang);
    return found ? found.currency : 'VND';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (nextLang) => {
    if (!TRANSLATIONS[nextLang]) return;
    setLangState(nextLang);
    localStorage.setItem('vjLang', nextLang);
    const meta = LANGUAGES.find((l) => l.code === nextLang);
    if (meta) setCurrency(meta.currency);
  };

  const formatPrice = (vndAmount) => {
    const curr = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
    const converted = (vndAmount || 0) * curr.rate;
    if (curr.code === 'USD') {
      return `$${Math.max(1, Math.round(converted))} USD`;
    }
    return `${new Intl.NumberFormat('en-US').format(Math.round(converted))} ${curr.symbol}`;
  };

  const currentLangMeta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const t = TRANSLATIONS[lang] || TRANSLATIONS.vi;

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        currentLangMeta,
        currency,
        setCurrency,
        formatPrice,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
