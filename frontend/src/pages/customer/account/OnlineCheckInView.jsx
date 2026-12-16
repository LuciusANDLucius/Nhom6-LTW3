import React from 'react';

/**
 * Trên sàn bán vé: thủ tục Online Check-in thuộc hệ thống của HÃNG BAY (/airline/checkin).
 * Form này cho khách nhập mã đặt chỗ + họ rồi chuyển thẳng sang Cổng Check-in chính thức của hãng (gọi airline-api).
 */
export default function OnlineCheckInView({
  code,
  lastName,
  onCodeChange,
  onLastNameChange,
}) {
  const handleGoAirlineCheckIn = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (code.trim()) params.set('code', code.trim().toUpperCase());
    if (lastName.trim()) params.set('lastName', lastName.trim());
    const qs = params.toString();
    window.location.href = `/airline/checkin${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="rounded-2xl bg-white/95 backdrop-blur-xs shadow-[0_14px_44px_rgba(15,23,42,0.1)] border border-white px-6 sm:px-10 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Cột trái: Form chuyển sang Cổng Check-in của Hãng bay */}
        <div className="lg:col-span-5 space-y-4">
          <div>
            <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold uppercase text-vj-red">
              Thủ tục thuộc Hãng bay Vi Vu Air
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-slate-800 uppercase tracking-tight">
              LÀM THỦ TỤC TẠI HÃNG BAY
            </h2>
            <p className="mt-2 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
              Sàn bán vé chỉ phụ trách đặt vé và thanh toán. Thủ tục <strong>Online Check-in</strong> và cấp{' '}
              <strong>Thẻ lên máy bay (Boarding Pass)</strong> được thực hiện trực tiếp trên hệ thống của{' '}
              <strong>Hãng bay Vi Vu Air</strong>.
            </p>
          </div>

          <form onSubmit={handleGoAirlineCheckIn} className="space-y-3 pt-1">
            <input
              type="text"
              required
              placeholder="Mã đặt chỗ (PNR)*"
              value={code}
              onChange={(e) => onCodeChange(e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-slate-200 focus:border-vj-red bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal shadow-2xs focus:outline-none uppercase transition"
            />

            <input
              type="text"
              required
              placeholder="Họ hoặc tên hành khách*"
              value={lastName}
              onChange={(e) => onLastNameChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 focus:border-vj-red bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal shadow-2xs focus:outline-none transition"
            />

            <div className="pt-1">
              <button
                type="submit"
                className="w-full rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] hover:brightness-95 text-slate-900 font-extrabold px-6 py-3 text-sm shadow-sm transition"
              >
                Chuyển sang Cổng Check-in của Hãng bay →
              </button>
            </div>
          </form>
        </div>

        {/* Cột phải: Quy định Online Check-in của Hãng bay */}
        <div className="lg:col-span-7 space-y-4 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
          <div className="rounded-xl border border-amber-300 bg-amber-50/40 p-5 space-y-2.5">
            <div className="font-extrabold text-slate-900">
              Quy trình tách bạch Sàn bán vé & Hãng bay:
            </div>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Sàn bán vé:</strong> tìm chuyến, giữ chỗ 10 phút chờ thanh toán, tính giá vé + phí + thuế, hỗ trợ đổi vé miễn phí sang ngày khác cùng tuyến khi chuyến bị hủy.
              </li>
              <li>
                <strong>Hãng bay (<code>/airline/checkin</code>):</strong> tiếp nhận vé đã thanh toán từ sàn, thực hiện làm thủ tục Online Check-in từ <strong>24 giờ đến 45 phút</strong> trước giờ khởi hành, hiển thị tiến trình khai thác thực tế (nạp nhiên liệu, mở cửa lên máy bay...) và cấp Thẻ lên máy bay điện tử.
              </li>
              <li>
                Nếu có hành lý ký gửi, vui lòng đến Quầy Bag Drop của hãng trước giờ cất cánh tối thiểu 40 phút.
              </li>
            </ul>
          </div>
          <div className="flex justify-end">
            <a
              href="/airline/checkin"
              className="text-xs font-bold text-vj-red hover:underline"
            >
              Mở thẳng trang Check-in Hãng bay (/airline/checkin) →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
