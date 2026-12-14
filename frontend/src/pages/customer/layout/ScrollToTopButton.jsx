import React, { useEffect, useState } from 'react';

export default function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      className="fixed bottom-[72px] right-4 z-40 animate-slide-up group w-11 h-11 rounded-full bg-white/95 hover:bg-vj-red text-vj-red hover:text-white border border-slate-200 hover:border-vj-red shadow-[0_6px_20px_rgba(15,23,42,0.14)] backdrop-blur-sm flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5"
    >
      <svg
        className="w-4 h-4 transition-transform group-hover:-translate-y-0.5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2.6}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
      </svg>
    </button>
  );
}
