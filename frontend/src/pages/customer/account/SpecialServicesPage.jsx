import React, { useEffect } from 'react';

/**
 * Trang riêng "Dịch vụ đặc biệt" nền mây trời, trình bày đầy đủ quy định hỗ trợ hành khách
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
              <img
                src="/images/logo-vivuair.png"
                alt="Vi Vu Air"
                className="h-7 w-auto object-contain"
              />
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
            <h1 className="text-2xl sm:text-3xl font-extrabold text-vj-red tracking-tight">
              Dịch vụ đặc biệt
            </h1>
            <p className="mt-1.5 text-xs sm:text-[13px] italic text-slate-500">
              Thời gian áp dụng: Từ ngày 01/01/2026
            </p>
          </div>

          {/* Mục 1 */}
          <section className="space-y-3">
            <h2 className="font-extrabold text-slate-900">
              1. Dịch vụ cho khách cần hỗ trợ xe lăn:
            </h2>

            <div className="space-y-2">
              <p className="font-bold text-slate-900">
                a. Là dịch vụ trợ giúp cho hành khách khuyết tật hoặc hành khách có thể trạng yếu,
                không thể tự đi lại bình thường, cần trợ giúp xe lăn khi sử dụng dịch vụ hàng
                không. Khách cần sự hỗ trợ xe lăn được chia làm 3 loại sau:
              </p>
              <ul className="list-disc pl-6 space-y-1.5">
                <li>
                  <strong className="text-slate-900">
                    Khách cần hỗ trợ trên sân đỗ (Wheelchair Ramp - WCHR):
                  </strong>{' '}
                  Là hành khách cần sự hỗ trợ di chuyển dưới mặt đất (bao gồm trong nhà ga, trên
                  sân đỗ). Khách có khả năng tự di chuyển lên, xuống tàu bay và trong khoang hành
                  khách của tàu bay.
                </li>
                <li>
                  <strong className="text-slate-900">
                    Khách cần hỗ trợ lên xuống tàu bay (Wheelchair Step - WCHS):
                  </strong>{' '}
                  Là hành khách cần sự hỗ trợ di chuyển dưới mặt đất (trong nhà ga, trên sân đỗ),
                  di chuyển lên xuống tàu bay. Khách có khả năng tự di chuyển trong khoang hành
                  khách của tàu bay.
                </li>
                <li>
                  <strong className="text-slate-900">
                    Khách cần hỗ trợ trên tàu bay (Wheelchair Cabin - WCHC):
                  </strong>{' '}
                  Là hành khách cần sự hỗ trợ di chuyển dưới mặt đất (trong nhà ga, trên sân đỗ),
                  di chuyển lên xuống tàu bay và di chuyển trong khoang hành khách của tàu bay.
                  Khách không có khả năng tự di chuyển ở mọi vị trí.
                </li>
              </ul>
            </div>

            <div className="space-y-2 pt-1">
              <p className="font-bold text-slate-900">b. Điều kiện chấp nhận vận chuyển:</p>
              <ul className="list-disc pl-6 space-y-1.5">
                <li>
                  Khách cần phải đặt dịch vụ xe lăn trước 24 tiếng so với giờ khởi hành dự kiến qua
                  Phòng vé và Trung tâm phục vụ khách hàng của Vi Vu Air.
                </li>
                <li>
                  Hành khách đủ sức khỏe thực hiện hành trình. Trường hợp khách là người bị bệnh,
                  phải hoàn tất các thủ tục đảm bảo đủ sức khỏe thực hiện hành trình (khách phải
                  xác nhận sức khỏe trước chuyến bay).
                </li>
                <li>
                  Số lượng khách tối đa trên mỗi chuyến bay: Giới hạn tùy theo loại dịch vụ xe lăn
                  khách yêu cầu.
                </li>
                <li>
                  Khách cần hỗ trợ lên xuống tàu bay: được yêu cầu phải có người từ 18 tuổi trở
                  lên, đầy đủ sức khỏe đi cùng để hỗ trợ khách lên/xuống cầu thang (tại các sân
                  bay không có thiết bị xe nâng) và trong khoang máy bay; Mỗi hành khách đi cùng
                  với 01 khách cần hỗ trợ lên xuống tàu bay.
                </li>
                <li>
                  Khách cần hỗ trợ trên tàu bay: Chúng tôi chỉ chấp nhận chuyên chở đối với hành
                  khách chấp nhận việc không có thiết bị hỗ trợ trên khoang tàu bay và thỏa mãn
                  các điều kiện như khách cần hỗ trợ lên xuống tàu bay.
                </li>
              </ul>
            </div>
          </section>

          {/* Mục 2 */}
          <section className="space-y-2">
            <h2 className="font-extrabold text-slate-900">
              2. Hành khách khiếm thị (BLND) &amp; khiếm thính (DEAF):
            </h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>
                Khách cần thông báo yêu cầu hỗ trợ trước ít nhất 24 tiếng so với giờ khởi hành qua
                tổng đài 1900 1886 hoặc phòng vé chính thức.
              </li>
              <li>
                Người đi cùng (nếu có yêu cầu) phải từ 18 tuổi trở lên; không phải là khách có yêu
                cầu dịch vụ đặc biệt như WCH, BLND, DEAF hoặc đối tượng cần xác nhận sức khỏe
                trước chuyến bay.
              </li>
            </ul>
          </section>

          {/* Mục 3 */}
          <section className="space-y-3">
            <h2 className="font-extrabold text-slate-900">
              3. Trẻ em đi một mình (UM) &amp; Trẻ vị thành niên đi một mình (YPTA):
            </h2>

            <div className="space-y-1.5">
              <p className="font-bold text-slate-900">a. Trẻ em đi một mình (UM):</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Là hành khách từ 06 đến dưới 12 tuổi không có người đi cùng trên một chuyến bay.</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <p className="font-bold text-slate-900">b. Trẻ vị thành niên đi một mình (YPTA):</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Là hành khách từ 12 đến dưới 14 tuổi không có người đi cùng trên một chuyến bay.</li>
                <li>
                  Điều kiện chấp nhận vận chuyển:
                  <ul className="list-[circle] pl-6 mt-1 space-y-1">
                    <li>Áp dụng cho chuyến bay Quốc nội và Quốc tế.</li>
                    <li>
                      Đặt dịch vụ 24 tiếng trước giờ khởi hành dự kiến qua phòng vé hoặc Trung tâm
                      phục vụ khách hàng của Vi Vu Air.
                    </li>
                    <li>
                      Cha mẹ hoặc người giám hộ cần điền thông tin đầy đủ trên tờ{' '}
                      <span className="text-sky-700 font-semibold">
                        &quot;Giấy đăng ký khách nhỏ tuổi đi một mình&quot;
                      </span>{' '}
                      và ký{' '}
                      <span className="text-sky-700 font-semibold">
                        &quot;Giấy thỏa thuận trách nhiệm&quot;
                      </span>{' '}
                      cho Hãng.
                    </li>
                    <li>Phải có người đưa đón tại sân bay khởi hành và sân bay đến.</li>
                  </ul>
                </li>
              </ul>
            </div>
          </section>

          {/* Mục 4 */}
          <section>
            <p className="font-extrabold text-slate-900">
              4. Các trường hợp cần đặt nôi trên máy bay, khách nằm cáng, khách cần sử dụng bình
              oxy trên máy bay: chúng tôi không cung cấp các dịch vụ này.
            </p>
          </section>

          {/* Mục 5 */}
          <section className="space-y-1.5">
            <h2 className="font-extrabold text-slate-900">5. Khách là người cao tuổi:</h2>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Là hành khách từ 60 tuổi trở lên có nhu cầu đi lại bằng đường hàng không.</li>
              <li>
                Trường hợp khách là người cao tuổi cần dịch vụ hỗ trợ đặc biệt, tùy theo loại dịch
                vụ khách yêu cầu, áp dụng điều kiện chấp nhận vận chuyển tương ứng. Hành khách là
                người có công với cách mạng, người khuyết tật, người cao tuổi, phụ nữ có thai và
                hành khách đi cùng trẻ sơ sinh được ưu tiên phục vụ tại phòng vé, sân bay và trên
                tàu bay.
              </li>
            </ul>
          </section>

          {/* Mục 6 */}
          <section className="space-y-1">
            <h2 className="font-extrabold text-slate-900">
              6. Dịch vụ vận chuyển thú cưng — Vi Vu Pet:
            </h2>
            <p>
              Dịch vụ vận chuyển thú cưng (chỉ áp dụng cho Chó và Mèo) bay cùng bạn trên các
              chuyến bay nội địa.
            </p>
            <p>
              Vui lòng đặt trước 24 tiếng so với giờ khởi hành qua Trung tâm phục vụ khách hàng{' '}
              <strong className="text-vj-red">(+84) 1900 1886</strong> hoặc các kênh bán vé của
              Vi Vu Air.
            </p>
          </section>

          {/* Mục 7 */}
          <section className="space-y-1">
            <h2 className="font-extrabold text-slate-900">
              7. Dịch vụ hỗ trợ suốt hành trình bay — Vi Vu Mate:
            </h2>
            <p>
              Dịch vụ hỗ trợ thủ tục cho hành khách tại sân bay; bao gồm đón/tiễn khách tại sân
              bay, làm thủ tục chuyến bay, thủ tục xuất/nhập cảnh; hướng dẫn chỉ đường đi tại sân
              bay, tiếp nhận và chuyển trả hành lý cho hành khách tại ga đi, ga đến.
            </p>
            <p>
              Vui lòng đặt trước 24 tiếng so với giờ khởi hành qua Trung tâm phục vụ khách hàng{' '}
              <strong className="text-vj-red">1900 1886</strong> hoặc email{' '}
              <strong className="text-slate-900">support@vivuair.com</strong>.
            </p>
          </section>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-vj-red hover:bg-vj-redDark text-white font-bold px-6 py-2.5 text-xs sm:text-sm shadow-sm transition"
            >
              ← Quay lại trang chủ
            </button>
          </div>
        </article>
      </main>
    </div>
  );
}
