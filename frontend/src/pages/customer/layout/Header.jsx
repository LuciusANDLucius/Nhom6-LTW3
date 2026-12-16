import React, { useEffect, useRef, useState } from 'react';
import { CURRENCIES, LANGUAGES } from '../../../i18n/translations';
import { FlagIcon, useLanguage } from '../../../i18n/LanguageContext';

export default function Header({
  user,
  onOpenAuth,
  onLogout,
  onOpenLookupModal,
  onOpenSpecialServices,
  onOpenAdmin,
}) {
  const { lang, setLang, currentLangMeta, currency, setCurrency, t } = useLanguage();
  const announcements = t.announcements;

  const [showNotice, setShowNotice] = useState(true);
  const [noticeIdx, setNoticeIdx] = useState(0);
  const [noticePaused, setNoticePaused] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [currMenuOpen, setCurrMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [serviceMenuOpen, setServiceMenuOpen] = useState(false);

  const langDropdownRef = useRef(null);
  const currDropdownRef = useRef(null);
  const userDropdownRef = useRef(null);
  const serviceDropdownRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const onClickOutside = (e) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target)) {
        setLangMenuOpen(false);
      }
      if (currDropdownRef.current && !currDropdownRef.current.contains(e.target)) {
        setCurrMenuOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (serviceDropdownRef.current && !serviceDropdownRef.current.contains(e.target)) {
        setServiceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Auto-rotate announcement bar every 4.5s (pauses on hover)
  useEffect(() => {
    if (!showNotice || noticePaused) return;
    const timer = setInterval(() => {
      setNoticeIdx((prev) => (prev + 1) % announcements.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [showNotice, noticePaused, announcements.length]);

  const safeNoticeIdx = noticeIdx % announcements.length;
  const currentNotice = announcements[safeNoticeIdx];

  const prevNotice = () =>
    setNoticeIdx((prev) => (prev - 1 + announcements.length) % announcements.length);
  const nextNotice = () =>
    setNoticeIdx((prev) => (prev + 1) % announcements.length);

  return (
    <header className="fixed top-0 inset-x-0 z-40 transition-all duration-300">
      {/* 1. Top Announcement Bar */}
      {showNotice && (
        <div
          onMouseEnter={() => setNoticePaused(true)}
          onMouseLeave={() => setNoticePaused(false)}
          className={`transition-colors duration-300 text-xs ${
            scrolled
              ? 'bg-[#A30B14] text-white'
              : 'bg-white border-b border-slate-200 text-slate-900'
          }`}
        >
          <div
            className={`max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-10 flex items-center gap-3 ${
              scrolled ? 'justify-between' : 'justify-center relative'
            }`}
          >
            <div
              key={`${lang}-${safeNoticeIdx}`}
              className={`animate-notice-in flex items-center gap-2 truncate ${
                scrolled ? 'max-w-[78%] sm:max-w-[82%]' : 'max-w-[80%] sm:max-w-[76%]'
              }`}
            >
              {!scrolled && (
                <svg
                  className="w-[18px] h-[18px] text-vj-red shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
              )}
              <span
                className={`truncate text-[12.5px] sm:text-[13.5px] font-semibold tracking-[-0.01em] ${
                  scrolled ? 'text-white' : 'text-slate-900'
                }`}
              >
                <strong
                  className={
                    scrolled
                      ? 'font-extrabold text-vj-yellow mr-1.5'
                      : 'font-extrabold text-vj-red mr-1.5'
                  }
                >
                  {currentNotice.tag}
                </strong>
                {currentNotice.text}
              </span>
            </div>

            {scrolled ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={prevNotice}
                  aria-label="Previous"
                  className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center text-white transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div className="inline-flex items-center gap-1.5 rounded-md bg-black/25 px-2.5 py-1.5">
                  {announcements.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setNoticeIdx(idx)}
                      aria-label={`Notice ${idx + 1}`}
                      className={`h-1 rounded-full transition-all ${
                        idx === safeNoticeIdx
                          ? 'w-4 bg-white'
                          : 'w-1.5 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={nextNotice}
                  aria-label="Next"
                  className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center text-white transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={prevNotice}
                  aria-label="Previous"
                  className="w-6 h-6 rounded-full bg-slate-100 hover:bg-vj-red text-slate-700 hover:text-white flex items-center justify-center transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={nextNotice}
                  aria-label="Next"
                  className="w-6 h-6 rounded-full bg-slate-100 hover:bg-vj-red text-slate-700 hover:text-white flex items-center justify-center transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotice(false)}
                  aria-label="Close"
                  className="w-6 h-6 rounded-full hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center ml-1 transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Main Navbar */}
      <div
        className={`transition-all duration-300 ${
          scrolled
            ? 'bg-white rounded-b-2xl border-b-2 border-vj-red shadow-md'
            : 'bg-gradient-to-b from-[#F2342C]/90 via-[#F45144]/55 to-transparent pb-6'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          {/* Left: Logo + Divider + 3 Links */}
          <div className="flex items-center gap-5">
            <a href="#top" className="flex items-center shrink-0 focus:outline-none">
              {scrolled ? (
                <div className="flex items-baseline select-none">
                  <span className="text-2xl sm:text-[26px] font-extrabold italic tracking-tight text-vj-red">
                    Vi Vu
                  </span>
                  <span className="text-2xl sm:text-[26px] font-extrabold italic tracking-tight text-vj-yellow ml-1 drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]">
                    Air
                  </span>
                </div>
              ) : (
                <img
                  src="/images/logo-vivuair.png"
                  alt="Vi Vu Air"
                  className="h-8 sm:h-9 w-auto object-contain drop-shadow-sm"
                />
              )}
            </a>

            <span
              className={`hidden lg:block h-5 w-[1.5px] transition-colors ${
                scrolled ? 'bg-vj-red' : 'bg-white/50'
              }`}
            />

            <nav
              className={`hidden lg:flex items-center gap-7 text-[14px] font-semibold transition-colors ${
                scrolled ? 'text-slate-800' : 'text-white'
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenLookupModal('my-booking')}
                className={scrolled ? 'hover:text-vj-red transition' : 'hover:text-vj-yellow transition'}
              >
                {t.nav.myBooking}
              </button>
              <button
                type="button"
                onClick={() => onOpenLookupModal('check-in')}
                className={scrolled ? 'hover:text-vj-red transition' : 'hover:text-vj-yellow transition'}
              >
                {t.nav.checkIn}
              </button>
              <div className="relative" ref={serviceDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setServiceMenuOpen((prev) => !prev);
                    setLangMenuOpen(false);
                    setCurrMenuOpen(false);
                    setUserMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-1 ${
                    scrolled ? 'hover:text-vj-red transition' : 'hover:text-vj-yellow transition'
                  }`}
                >
                  <span>{t.nav.services}</span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform ${serviceMenuOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {serviceMenuOpen && (
                  <div className="absolute left-0 mt-3 w-72 rounded-2xl bg-white shadow-2xl border border-slate-100 p-2 z-50 text-slate-800 overflow-hidden animate-notice-in">
                    <button
                      type="button"
                      onClick={() => {
                        setServiceMenuOpen(false);
                        if (onOpenSpecialServices) onOpenSpecialServices();
                      }}
                      className="w-full px-3.5 py-3 text-left rounded-xl hover:bg-red-50/60 transition group"
                    >
                      <div className="text-[14px] font-extrabold text-slate-900 group-hover:text-vj-red pb-2 border-b border-slate-200 transition">
                        Dịch vụ đặc biệt
                      </div>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed font-normal">
                        Vận chuyển thú cưng, trẻ em đi một mình, hỗ trợ thủ tục tại sân bay và hơn
                        thế nữa!
                      </p>
                    </button>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Right: Pill 1 (Support + Language Flag Dropdown + Currency Dropdown) + Download App + Login */}
          <div className="flex items-center gap-2.5">
            <div
              className={`hidden md:flex items-center gap-3.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                scrolled
                  ? 'bg-[#F5F5F5] border border-slate-200/90 text-slate-700'
                  : 'bg-white/20 backdrop-blur-md border border-white/45 text-white shadow-xs'
              }`}
            >
              {/* Hỗ trợ */}
              <a
                href="#footer"
                className={`hidden xl:flex items-center gap-1.5 transition ${
                  scrolled ? 'hover:text-vj-red' : 'hover:text-vj-yellow'
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <span>{t.nav.support}</span>
              </a>

              {/* Language Switcher Dropdown with Country Flags */}
              <div className="relative" ref={langDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setLangMenuOpen((prev) => !prev);
                    setCurrMenuOpen(false);
                  }}
                  className={`flex items-center gap-1.5 py-0.5 transition ${
                    scrolled ? 'hover:text-vj-red' : 'hover:text-vj-yellow'
                  }`}
                >
                  <FlagIcon code={currentLangMeta.code} />
                  <span>{currentLangMeta.label}</span>
                  <svg
                    className={`w-3 h-3 transition-transform ${langMenuOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {langMenuOpen && (
                  <div className="absolute right-0 mt-3 w-48 rounded-2xl bg-white shadow-2xl border border-slate-100 py-1.5 z-50 text-slate-800 overflow-hidden">
                    {LANGUAGES.map((item) => {
                      const active = item.code === lang;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => {
                            setLang(item.code);
                            setLangMenuOpen(false);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-[13px] flex items-center justify-between gap-2.5 transition ${
                            active
                              ? 'bg-red-50 text-vj-red font-bold'
                              : 'hover:bg-slate-50 font-medium text-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <FlagIcon code={item.code} className="w-5 h-3.5 rounded-[2px] shadow-2xs shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          {active && <span className="text-vj-red font-extrabold">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Currency Dropdown */}
              <div className="relative" ref={currDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrMenuOpen((prev) => !prev);
                    setLangMenuOpen(false);
                  }}
                  className={`flex items-center gap-1 py-0.5 transition ${
                    scrolled ? 'hover:text-vj-red' : 'hover:text-vj-yellow'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border inline-flex items-center justify-center text-[10px] font-bold ${
                      scrolled ? 'border-slate-500' : 'border-white/90'
                    }`}
                  >
                    $
                  </span>
                  <span>{currency}</span>
                </button>

                {currMenuOpen && (
                  <div className="absolute right-0 mt-3 w-28 rounded-2xl bg-white shadow-2xl border border-slate-100 py-1.5 z-50 text-slate-800">
                    {CURRENCIES.map((c) => {
                      const active = c.code === currency;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setCurrency(c.code);
                            setCurrMenuOpen(false);
                          }}
                          className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition ${
                            active
                              ? 'bg-red-50 text-vj-red font-bold'
                              : 'hover:bg-slate-50 font-medium text-slate-700'
                          }`}
                        >
                          <span>{c.code}</span>
                          {active && <span>✓</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Yellow Đăng nhập / User dropdown pill */}
            {user ? (
              <div className="relative" ref={userDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen((prev) => !prev);
                    setLangMenuOpen(false);
                    setCurrMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#FFE347] to-[#F9C600] hover:brightness-95 border border-[#FFF08A] text-[#D91B24] pl-3.5 pr-3 py-1.5 text-[13px] font-extrabold shadow-sm transition"
                >
                  <span className="max-w-[130px] truncate">
                    {user.fullName || user.email}
                  </span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.6}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2.5 w-52 rounded-2xl bg-white shadow-2xl border border-slate-100 py-1.5 z-50 text-slate-800 overflow-hidden animate-notice-in">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {user.fullName || 'Thành viên Vi Vu'}
                      </div>
                      {user.email && (
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {user.email}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenLookupModal('my-booking');
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-vj-red flex items-center gap-2 transition"
                    >
                      <span>✈</span>
                      <span>{t.nav.myBooking}</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-bold text-vj-red hover:bg-red-50 flex items-center gap-2 transition"
                    >
                      <svg
                        className="w-4 h-4 shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className={`rounded-full bg-gradient-to-b from-[#FFE347] to-[#F9C600] hover:brightness-95 border border-[#FFF08A] px-5 sm:px-6 py-2 text-[13px] font-extrabold shadow-sm transition ${
                  scrolled ? 'text-slate-900' : 'text-[#D91B24]'
                }`}
              >
                {t.nav.login}
              </button>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={`lg:hidden p-1.5 rounded-lg transition ${
                scrolled ? 'text-slate-800 hover:bg-slate-100' : 'text-white hover:bg-white/15'
              }`}
              aria-label="Menu"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Dropdown (including Language Flag Switcher) */}
        {mobileMenuOpen && (
          <div
            className={`lg:hidden px-4 py-3 space-y-2 text-sm font-semibold border-t ${
              scrolled
                ? 'bg-white text-slate-800 border-slate-100 rounded-b-2xl'
                : 'bg-vj-redDark/95 backdrop-blur-md text-white border-white/15'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenLookupModal('my-booking');
              }}
              className={`w-full text-left block px-3 py-2 rounded-lg ${
                scrolled ? 'hover:bg-slate-100' : 'hover:bg-white/10'
              }`}
            >
              {t.nav.myBooking}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenLookupModal('check-in');
              }}
              className={`w-full text-left block px-3 py-2 rounded-lg ${
                scrolled ? 'hover:bg-slate-100' : 'hover:bg-white/10'
              }`}
            >
              {t.nav.checkIn}
            </button>
            <a
              href="#quick-services"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-lg ${
                scrolled ? 'hover:bg-slate-100' : 'hover:bg-white/10'
              }`}
            >
              {t.nav.services}
            </a>

            {/* Mobile Language Picker */}
            <div className="pt-2 border-t border-white/15 flex flex-wrap gap-2 px-2">
              {LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang(item.code)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold border transition ${
                    item.code === lang
                      ? 'bg-vj-yellow text-vj-dark border-vj-yellow'
                      : scrolled
                      ? 'bg-slate-100 text-slate-700 border-slate-200'
                      : 'bg-white/10 text-white border-white/25'
                  }`}
                >
                  <FlagIcon code={item.code} className="w-4 h-3 rounded-[2px]" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className={`w-full text-left block px-3 py-2 rounded-lg ${
                scrolled ? 'hover:bg-slate-100' : 'hover:bg-white/10'
              }`}
            >
              ⚙️ {t.nav.adminCms}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
