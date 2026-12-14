import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';

const QUICK_FAQS = [
  {
    q: 'Quy định hành lý xách tay?',
    a: 'Hạng Eco & Deluxe được mang 07kg hành lý xách tay (kích thước tối đa 56x36x23cm). Hạng SkyBoss được mang đến 10kg–14kg.',
  },
  {
    q: 'Thời gian làm thủ tục Online Check-in?',
    a: 'Bạn có thể làm thủ tục trực tuyến từ 24 giờ đến trước 60 phút so với giờ khởi hành đối với các chuyến bay nội địa.',
  },
  {
    q: 'Cách nhập mã khuyến mại?',
    a: 'Nhập mã (ví dụ: VJ0DONG hoặc DELUXE20) vào ô "Mã khuyến mại" trong khung Tìm chuyến bay để được tự động giảm giá.',
  },
  {
    q: 'Liên hệ tổng đài hỗ trợ?',
    a: 'Tổng đài chăm sóc khách hàng Vietjet hoạt động 24/7 qua số 1900 1886 hoặc email 19001886@vietjetair.com.',
  },
];

export default function FloatingAssistant() {
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: t.assistant.greeting,
    },
  ]);

  useEffect(() => {
    setMessages([{ from: 'bot', text: t.assistant.greeting }]);
  }, [lang, t.assistant.greeting]);

  const handleFaqClick = (faq) => {
    setMessages((prev) => [
      ...prev,
      { from: 'user', text: faq.q },
      { from: 'bot', text: faq.a },
    ]);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
      {open && (
        <div className="mb-3 w-80 sm:w-96 rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-vj-red text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-vj-yellow text-vj-dark flex items-center justify-center font-extrabold text-sm">
                Vivi
              </div>
              <div>
                <div className="text-sm font-extrabold leading-tight">{t.assistant.name}</div>
                <div className="text-[11px] text-white/85">{t.assistant.online}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-white/80 hover:text-white font-bold text-lg"
            >
              ✕
            </button>
          </div>

          <div className="p-4 h-64 overflow-y-auto space-y-2.5 bg-slate-50 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.from === 'user'
                      ? 'bg-vj-red text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-white border-t border-slate-200 space-y-1.5">
            <div className="text-[11px] font-bold text-slate-500">{t.assistant.quickTitle}</div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_FAQS.map((faq) => (
                <button
                  key={faq.q}
                  type="button"
                  onClick={() => handleFaqClick(faq)}
                  className="rounded-md border border-red-200 bg-red-50/60 hover:bg-vj-red hover:text-white text-vj-red px-2.5 py-1 text-[11px] font-semibold transition"
                >
                  {faq.q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="group rounded-full bg-gradient-to-r from-[#D71920] via-[#E1251B] to-[#F04438] hover:brightness-105 text-white pl-1.5 pr-3.5 py-1.5 shadow-[0_8px_24px_rgba(215,25,32,0.35)] border border-white/20 flex items-center gap-2 font-extrabold text-xs transition-all duration-200 hover:-translate-y-0.5"
      >
        <span className="relative w-8 h-8 rounded-full bg-gradient-to-b from-[#FFE347] to-[#F9B700] text-vj-dark flex items-center justify-center shadow-xs">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20 2H4a2 2 0 00-2 2v18l4-4h14a2 2 0 002-2V4a2 2 0 00-2-2zm-3 9H7V9h10v2zm-3 3H7v-2h7v2z" />
          </svg>
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white" />
        </span>
        <span className="tracking-wide">{t.assistant.btn}</span>
      </button>
    </div>
  );
}
