import React, { useEffect } from 'react';

/**
 * Trang riêng "Dịch vụ đặc biệt" nền mây trời, trình bày đầy đủ 11 quy định hỗ trợ hành khách của Vi Vu Air.
 */
export default function SpecialServicesPage({ onClose }) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto animate-notice-in"
      style={{
        backgroundImage:
          'linear-gradient(180deg, rgba(235,244,255,0.68) 0%, rgba(244,249,255,0.58) 55%, rgba(226,238,255,0.75) 100%), url("https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=1800&q=85")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Header riêng của trang */}
      <header className="sticky top-0 z-20 bg-vj-red text-white shadow-sm">
        <div className="max-w-[1140px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white transition"
            >
              <span>←</span>
              <span>Trang chủ</span>
            </button>
            <button type="button" onClick={onClose} className="flex items-center focus:outline-none">
              <img src="/images/logo-vivuair.png" alt="Vi Vu Air" className="h-7 w-auto object-contain" />
            </button>
          </div>
          <span className="text-xs font-semibold text-white/90 hidden sm:inline">
            Tổng đài hỗ trợ 24/7: <strong className="text-vj-yellow">1900 1886</strong>
          </span>
        </div>
      </header>

      {/* Khung văn bản màu trắng trên nền mây */}
      <main className="max-w-[1040px] mx-auto px-4 sm:px-6 py-7 pb-16">
        <article className="rounded-2xl bg-white/95 backdrop-blur-xs shadow-[0_14px_44px_rgba(15,23,42,0.1)] border border-white px-6 sm:px-12 py-8 sm:py-10 text-[13.5px] sm:text-[14px] text-slate-700 leading-relaxed space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-vj-red tracking-tight">Dịch vụ đặc biệt</h1>
            <p className="mt-1.5 text-xs sm:text-[13px] italic text-slate-500">
              Quy định áp dụng cho các chuyến bay nội địa &amp; quốc tế của Vi Vu Air (tích hợp kiểm tra tự động khi đặt vé)
            </p>
          </div>

          {/* 1. Xe lăn */}
          <section className="space-y-2.5">
            <h2 className="font-extrabold text-slate-900">1. Dịch vụ cho khách cần hỗ trợ xe lăn (WCHR / WCHS / WCHC):</h2>
            <p className="font-semibold text-slate-800">a. Phân loại 3 mức độ hỗ trợ xe lăn:</p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>
                <strong>Khách cần hỗ trợ trên sân đỗ (Wheelchair Ramp - WCHR):</strong> Hỗ trợ di chuyển dưới mặt đất (nhà ga, sân đỗ); tự đi lại lên xuống cầu thang và trong khoang tàu bay.
              </li>
              <li>
                <strong>Khách cần hỗ trợ lên xuống tàu bay (Wheelchair Step - WCHS):</strong> Hỗ trợ dưới mặt đất và lên xuống tàu bay; tự di chuyển được trong khoang hành khách.
              </li>
              <li>
                <strong>Khách cần hỗ trợ trên tàu bay (Wheelchair Cabin - WCHC):</strong> Hỗ trợ dưới mặt đất, lên xuống tàu bay và di chuyển trong khoang hành khách.
              </li>
            </ul>
            <p className="font-semibold text-slate-800 pt-1">b. Điều kiện chấp nhận vận chuyển:</p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Đặt dịch vụ xe lăn trước ít nhất <strong>24 tiếng</strong> so với giờ khởi hành dự kiến.</li>
              <li>Số lượng giới hạn tối đa theo chuyến bay (tối đa 04 khách hỗ trợ xe lăn/chuyến; không ngồi hàng cửa thoát hiểm).</li>
              <li>
                Khách <strong>WCHS</strong> và <strong>WCHC</strong> bắt buộc có <strong>01 người lớn ≥ 18 tuổi khỏe mạnh đi cùng</strong> cho mỗi hành khách (tỷ lệ 1:1); riêng WCHC cần xác nhận chấp nhận không có thiết bị nâng trên khoang.
              </li>
            </ul>
          </section>

          {/* 2. Khiếm thị */}
          <section className="space-y-2">
            <h2 className="font-extrabold text-slate-900">2. Dịch vụ cho khách khiếm thị (Blind - BLND):</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>
                <strong>Có người đi cùng:</strong> Người đi cùng phải từ 18 tuổi trở lên, đủ sức khỏe và khả năng thị giác. Mỗi người đi cùng kèm tối đa <strong>02 hành khách khiếm thị</strong>.
              </li>
              <li>
                <strong>Không có người đi cùng:</strong> Bắt buộc đặt trước <strong>24 tiếng</strong>, tự ăn uống/tự phục vụ suốt chuyến bay và có người hỗ trợ tại sân bay đi &amp; đến.
              </li>
              <li>Chó dẫn đường hỗ trợ được miễn phí vận chuyển trên khoang khách và nằm dưới sàn trước chân chủ nhân.</li>
            </ul>
          </section>

          {/* 3. Khiếm thính */}
          <section className="space-y-2">
            <h2 className="font-extrabold text-slate-900">3. Dịch vụ cho khách khiếm thính (Deaf - DEAF):</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>
                <strong>Có người đi cùng:</strong> Người đi cùng phải từ 18 tuổi trở lên, đủ sức khỏe và khả năng thính giác hỗ trợ.
              </li>
              <li>
                <strong>Không có người đi cùng:</strong> Đặt trước ít nhất <strong>24 tiếng</strong> và tự ăn uống, tự phục vụ bản thân suốt hành trình.
              </li>
            </ul>
          </section>

          {/* 4. Mua thêm ghế */}
          <section className="space-y-2">
            <h2 className="font-extrabold text-slate-900">4. Khách mua thêm ghế (Extra Seat - EXST):</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Áp dụng cho hành khách cần 2 ghế cạnh nhau hoặc đặt lồng thú cưng lên ghế kế bên.</li>
              <li>Mức phí áp dụng bằng giá 01 suất vé tại thời điểm đặt dịch vụ.</li>
            </ul>
          </section>

          {/* 5. Phụ nữ mang thai */}
          <section className="space-y-2">
            <h2 className="font-extrabold text-slate-900">5. Khách là phụ nữ có thai (Pregnant - PREG):</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li><strong>Đến đủ 27 tuần:</strong> Cung cấp giấy tờ khám thai xác định số tuần thai và ký Giấy thỏa thuận trách nhiệm.</li>
              <li><strong>Trên 27 tuần đến 32 tuần:</strong> Xuất trình sổ/giấy khám thai bác sĩ chuyên khoa xác nhận sức khỏe mẹ &amp; thai nhi bình thường, lần khám gần nhất <strong>không quá 07 ngày</strong> so với ngày khởi hành thực tế.</li>
              <li><strong>Trên 32 tuần:</strong> Vi Vu Air <strong>từ chối vận chuyển</strong> để đảm bảo an toàn.</li>
              <li>Trường hợp mang song thai, thụ tinh nhân tạo hoặc tình trạng bất thường cần làm thủ tục xác nhận sức khỏe trước chuyến bay (MEDA).</li>
            </ul>
          </section>

          {/* 6. Xác nhận sức khỏe */}
          <section className="space-y-2">
            <h2 className="font-extrabold text-slate-900">6. Khách phải xác nhận sức khỏe trước chuyến bay (MEDA):</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Áp dụng với khách có bệnh lý tim phổi, tai/xoang, mới phẫu thuật, gãy xương mới bó bột, suy giảm tự phục vụ hoặc bệnh lý cần theo dõi.</li>
              <li>Giấy xác nhận sức khỏe của cơ sở y tế hợp lệ không quá <strong>07 ngày</strong> so với ngày khởi hành + ký Giấy thỏa thuận trách nhiệm.</li>
              <li>Nếu không có khả năng tự đi lại/tự phục vụ: bắt buộc có <strong>01 người lớn ≥ 18 tuổi</strong> khỏe mạnh đi cùng riêng biệt (tỷ lệ 1:1).</li>
            </ul>
          </section>

          {/* 7. INF, CHD, UM, YPTA */}
          <section className="space-y-2.5">
            <h2 className="font-extrabold text-slate-900">
              7. Trẻ sơ sinh (INF), Trẻ em (CHD), Trẻ đi một mình (UM / YPTA):
            </h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>
                <strong>Trẻ sơ sinh (INF — 14 ngày đến dưới 2 tuổi):</strong> Không nhận trẻ dưới 14 ngày tuổi. Bé ngồi trực tiếp trên lòng người lớn đi cùng kèm dây an toàn nối dài (<em>infant seatbelt</em>), tối đa <strong>01 INF / 01 người lớn ≥ 18 tuổi</strong> đủ điều kiện (không mang SSR) và tuyệt đối <strong>không ngồi hàng cửa thoát hiểm</strong>. Giới hạn tối đa 06 INF/chuyến.
              </li>
              <li>
                <strong>Trẻ em (CHD — 2 đến dưới 12 tuổi):</strong> Tính 75% giá vé, có ghế riêng (không ngồi hàng thoát hiểm). Mỗi người lớn ≥ 18 tuổi đủ điều kiện đi cùng tối đa: <em>1 INF + 1 CHD &lt; 6 tuổi</em>, hoặc <em>2 CHD &lt; 6 tuổi</em>.
              </li>
              <li>
                <strong>Trẻ em đi một mình (UM — 6 đến dưới 12 tuổi) &amp; Trẻ vị thành niên đi một mình (YPTA — 12 đến dưới 14 tuổi):</strong> Đặt trước <strong>24 tiếng</strong>, có người đưa đón tại 2 đầu sân bay và hoàn tất Giấy đăng ký + Thỏa thuận trách nhiệm.
              </li>
            </ul>
          </section>

          {/* 8. Không cung cấp */}
          <section className="space-y-1.5">
            <h2 className="font-extrabold text-slate-900">8. Dịch vụ không cung cấp:</h2>
            <p>Vi Vu Air hiện không cung cấp dịch vụ đặt nôi trên máy bay, hành khách nằm cáng và sử dụng bình oxy cá nhân trên tàu bay.</p>
          </section>

          {/* 9. Người cao tuổi */}
          <section className="space-y-1.5">
            <h2 className="font-extrabold text-slate-900">9. Khách là người cao tuổi (từ 60 tuổi trở lên):</h2>
            <p>Người cao tuổi, người có công, người khuyết tật, phụ nữ có thai và hành khách đi cùng trẻ sơ sinh được ưu tiên phục vụ tại quầy thủ tục, cửa khởi hành và trên tàu bay.</p>
          </section>

          {/* 10. SKY PET */}
          <section className="space-y-2">
            <h2 className="font-extrabold text-slate-900">10. Dịch vụ vận chuyển thú cưng trên khoang (SKY PET - PETC):</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Chỉ áp dụng cho <strong>Chó và Mèo</strong> trên các chuyến bay nội địa, đặt trước ít nhất <strong>24 tiếng</strong>.</li>
              <li>Thú cưng bắt buộc đặt trong lồng vận chuyển chuyên dụng kín và thông thoáng dưới gầm ghế phía trước (hoặc mua thêm ghế cạnh bên EXST để cố định lồng bằng dây đai). Tổng trọng lượng ≤ 10kg, tối đa <strong>01 lồng/khách</strong> và <strong>02 lồng/chuyến</strong>.</li>
            </ul>
          </section>

          {/* 11. SKY MATE */}
          <section className="space-y-1.5">
            <h2 className="font-extrabold text-slate-900">11. Dịch vụ hỗ trợ suốt hành trình bay (SKY MATE - SKYM):</h2>
            <p>Nhân viên đồng hành hỗ trợ làm thủ tục check-in, qua cửa an ninh và hướng dẫn tại ga đi/ga đến. Vui lòng đặt trước ít nhất <strong>24 tiếng</strong> qua tổng đài <strong>1900 1886</strong> hoặc trực tiếp trên form đặt vé.</p>
          </section>
        </article>
      </main>
    </div>
  );
}
