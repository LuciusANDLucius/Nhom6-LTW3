import React from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';

const LINK_COLUMNS = [
  {
    sections: [
      {
        title: 'Quy định, Chính sách',
        links: [
          'Chính sách bảo vệ quyền lợi hành khách',
          'Chính sách sử dụng Cookies',
          'Chính sách ưu đãi người cao tuổi, khuyết tật',
          'Chính sách về quyền riêng tư',
          'Chính sách hoàn, hủy & đổi vé',
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'Dịch vụ khác',
        links: [
          'Chọn chỗ ngồi ưu tiên',
          'Dịch vụ hành lý ký gửi',
          'Hỗ trợ "Bay cùng bạn"',
          'Đặt trước suất ăn E-Menu',
          'Bảo hiểm du lịch Travel Safe',
          'Đặt xe đưa đón sân bay',
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'Chuyến bay tốt đẹp',
        links: [
          'Hướng dẫn làm thủ tục trực tuyến',
          'Hóa đơn VAT điện tử',
          'Kênh thanh toán trực tuyến',
          'Khuyến cáo di chuyển',
          'Sân bay & nhà ga đang khai thác',
          'Quy định hành lý xách tay',
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'Dịch vụ cao cấp',
        links: [
          'Hạng vé Thương gia',
          'Hạng vé Cao cấp',
          'Phòng chờ sang trọng',
        ],
      },
      {
        title: 'Mua vé ở đâu?',
        links: [
          'Phòng bán vé',
          'Khách hàng Doanh nghiệp',
          'Đăng ký làm đại lý online',
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'Trung tâm phục vụ Khách hàng',
        links: [
          'Hỗ trợ 24/7: 1900 1886',
          'Email: support@vivuair.com',
        ],
      },
      {
        title: 'Về Vi Vu Air',
        links: [
          'Cẩm nang du lịch',
          'Cơ hội nghề nghiệp',
          'Giới thiệu công ty',
          'Khuyến mại & Ưu đãi',
        ],
      },
    ],
  },
];

const SOCIALS = [
  { label: 'Facebook', bg: 'bg-[#3B5998]', text: 'f' },
  { label: 'Instagram', bg: 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]', text: 'ig' },
  { label: 'X', bg: 'bg-slate-950', text: '𝕏' },
  { label: 'Zalo', bg: 'bg-[#0068FF]', text: 'Zalo' },
  { label: 'YouTube', bg: 'bg-[#FF0000]', text: '▶' },
];

export default function Footer() {
  const { t } = useLanguage();
  const f = t.footer;

  return (
    <footer
      id="footer"
      className="mt-20 relative overflow-hidden bg-gradient-to-br from-[#FDEBD0] via-[#DCEEFB] to-[#6BC5D2] py-8 sm:py-10 px-4 sm:px-6 lg:px-8"
    >
      {/* Subtle scenic glow accents around the floating white card */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-300/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-cyan-500/30 blur-3xl" />

      {/* Large Floating Rounded White Card */}
      <div className="relative max-w-[1440px] mx-auto rounded-[28px] bg-white shadow-[0_14px_44px_rgba(15,23,42,0.1)] px-6 sm:px-10 lg:px-14 pt-10 pb-9">
        {/* Top 5-Column Directory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {LINK_COLUMNS.map((col, colIdx) => (
            <div key={colIdx} className="space-y-6">
              {col.sections.map((section) => (
                <div key={section.title}>
                  <h4 className="flex items-start gap-1.5 text-[14px] font-extrabold text-vj-red leading-snug mb-3.5">
                    <span className="shrink-0 mt-0.5 text-sm">✈</span>
                    <span>{section.title}</span>
                  </h4>
                  <ul className="space-y-2.5 text-[13px] text-slate-700">
                    {section.links.map((link) => (
                      <li key={link}>
                        <a
                          href="#top"
                          className="hover:text-vj-red transition-colors leading-snug block"
                        >
                          {link}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Red Dashed Divider */}
        <div className="my-8 border-t border-dashed border-red-300/80" />

        {/* Bottom 3-Column Info Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Social Channels */}
          <div className="lg:col-span-4 space-y-3.5">
            <div className="text-[13.5px] font-extrabold text-slate-800">
              Kết nối với Vi Vu Air
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href="#top"
                  aria-label={s.label}
                  className={`w-9 h-9 rounded-full ${s.bg} text-white flex items-center justify-center text-xs font-extrabold shadow-sm hover:scale-105 transition`}
                >
                  <span className={s.text === 'Zalo' ? 'text-[9px] font-black' : ''}>
                    {s.text}
                  </span>
                </a>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <span>Cập nhật thông tin chuyến bay trực tuyến 24/7</span>
              <span className="w-5 h-5 rounded-full bg-sky-50 text-sky-600 inline-flex items-center justify-center text-[11px] font-bold">
                ◎
              </span>
            </div>
          </div>

          {/* Center: Company Info + Verified Badge */}
          <div className="lg:col-span-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
            <div className="font-extrabold text-slate-800 uppercase tracking-wide">
              CÔNG TY CỔ PHẦN HÀNG KHÔNG VI VU AIR
            </div>
            <div>{f.address}</div>
            <div>
              Chịu trách nhiệm nội dung: <strong className="text-slate-700">Nhóm 6 — Lập trình Web 3</strong>
            </div>

            <div className="pt-2.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#0082C8] text-white pl-1.5 pr-3.5 py-1 shadow-xs">
                <span className="w-6 h-6 rounded-full bg-white text-[#0082C8] flex items-center justify-center text-xs font-black">
                  ✓
                </span>
                <div className="leading-tight">
                  <div className="text-[9.5px] font-black tracking-wide uppercase">
                    ĐÃ THÔNG BÁO
                  </div>
                  <div className="text-[8px] font-semibold tracking-wider text-sky-100 uppercase">
                    BỘ CÔNG THƯƠNG
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Agent Portal + App Store Badges */}
          <div className="lg:col-span-3 flex flex-col lg:items-end space-y-3">
            <a
              href="#top"
              className="inline-flex items-center gap-1 text-sm font-extrabold text-vj-red hover:underline"
            >
              <span>Cổng Đại Lý</span>
              <span>↗</span>
            </a>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="#top"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-white px-3 py-1.5 transition shadow-xs"
              >
                <span className="text-base leading-none">▶</span>
                <div className="leading-tight text-left">
                  <div className="text-[8px] uppercase text-slate-300">GET IT ON</div>
                  <div className="text-[11.5px] font-bold">Google Play</div>
                </div>
              </a>

              <a
                href="#top"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-white px-3 py-1.5 transition shadow-xs"
              >
                <span className="text-base leading-none"></span>
                <div className="leading-tight text-left">
                  <div className="text-[8px] text-slate-300">Available on the</div>
                  <div className="text-[11.5px] font-bold">App Store</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
