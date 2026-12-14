import React from 'react';
import BookingCard from './BookingCard';

export default function OnlineCheckInView({
  code,
  lastName,
  searching,
  error,
  user,
  found,
  cancellingId,
  onCodeChange,
  onLastNameChange,
  onSubmit,
  onCancelBooking,
  onClose,
  onRequireLogin,
}) {
  return (
    <div className="rounded-2xl bg-white/95 backdrop-blur-xs shadow-[0_14px_44px_rgba(15,23,42,0.1)] border border-white px-6 sm:px-10 py-8 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Cột trái: Form Làm thủ tục */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800 uppercase tracking-tight">
              LÀM THỦ TỤC
            </h2>
            <p className="mt-2 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
              Sẵn sàng cho chuyến bay vui vẻ, thoải mái, bạn có thể làm thủ tục chuyến bay trực
              tuyến nhanh chóng và đơn giản.
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-3 pt-1">
            <input
              type="text"
              required
              placeholder="Mã đặt chỗ*"
              value={code}
              onChange={(e) => onCodeChange(e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-slate-200 focus:border-vj-red bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal shadow-2xs focus:outline-none uppercase transition"
            />

            <input
              type="text"
              placeholder="Họ*"
              value={lastName}
              onChange={(e) => onLastNameChange(e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-slate-200 focus:border-vj-red bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal shadow-2xs focus:outline-none uppercase transition"
            />

            <div className="pt-1 flex justify-center">
              <button
                type="submit"
                disabled={searching}
                className="rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] hover:brightness-95 text-slate-900 font-extrabold italic px-9 py-2.5 text-sm shadow-sm transition disabled:opacity-60"
              >
                {searching ? 'Đang tìm...' : 'Tìm kiếm'}
              </button>
            </div>
          </form>

          <div className="pt-3 flex flex-col items-center gap-2 text-center">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequireLogin();
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 hover:border-vj-red bg-white px-5 py-2 text-xs font-bold text-vj-red shadow-2xs transition"
                >
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A9 9 0 1118.879 17.8M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span>Đăng nhập</span>
                </button>
                <p className="text-[11.5px] text-slate-500">
                  Bạn đã biết về Vi Vu Club chưa?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequireLogin();
                    }}
                    className="text-sky-600 hover:underline font-semibold"
                  >
                    Đăng ký ngay
                  </button>
                </p>
              </>
            ) : (
              <div className="text-xs text-slate-500">
                Đang đăng nhập: <strong className="text-slate-800">{user.fullName || user.email}</strong>
              </div>
            )}
          </div>

          {found && (
            <div className="pt-2">
              <BookingCard
                booking={found}
                onCancel={onCancelBooking}
                cancelling={cancellingId === found.id}
              />
            </div>
          )}
        </div>

        {/* Cột phải: Hướng dẫn & Quy định Online Check-in */}
        <div className="lg:col-span-8 space-y-5 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
          <p>
            Quý khách có thể chủ động làm thủ tục chuyến bay trực tuyến (Online Check-in) trên
            website hoặc ứng dụng Vi Vu Air từ{' '}
            <strong className="text-slate-900">24 giờ đến 60 phút trước giờ khởi hành</strong> (thời
            gian kết thúc có thể thay đổi tùy sân bay).
          </p>

          <div>
            <div className="font-extrabold text-slate-900">
              Tiện lợi – nhanh chóng – tiết kiệm thời gian
            </div>
            <p className="mt-1">
              Hoàn tất thủ tục mọi lúc, mọi nơi và hạn chế thời gian chờ tại Quầy thủ tục sân bay.
            </p>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/15 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-amber-200">
            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="font-extrabold text-slate-900">Lưu ý sau khi Online Check-in:</div>
              <div>
                <div className="font-bold text-slate-900">• Không có hành lý ký gửi:</div>
                <p className="mt-1 text-slate-700">
                  Đối với chuyến bay nội địa tại Việt Nam, Quý khách chuẩn bị hành lý xách tay đúng
                  quy định và di chuyển trực tiếp đến khu vực kiểm tra an ninh.
                </p>
              </div>
              <div>
                <div className="font-bold text-slate-900">• Có hành lý ký gửi:</div>
                <p className="mt-1 text-slate-700">
                  Vui lòng đến <strong className="text-slate-900">Quầy Online Check-in/Bag Drop</strong>{' '}
                  để gửi hành lý. Quầy làm thủ tục chuyến bay nội địa{' '}
                  <strong className="text-slate-900">đóng trước 40 phút</strong> so với giờ khởi
                  hành (giờ đóng quầy quốc tế tùy sân bay).
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="font-extrabold text-slate-900">Lưu ý quan trọng:</div>
              <p>
                Nếu có thay đổi chuyến bay sau khi đã Online Check-in, Quý khách cần thực hiện{' '}
                <strong className="text-slate-900">Online Check-in lại để nhận Thẻ lên tàu bay mới</strong>{' '}
                và sử dụng đúng thẻ lên tàu bay của chuyến bay đang khởi hành.
              </p>
              <p>
                Trong giờ cao điểm hoặc mùa lễ Tết, khu vực an ninh/xuất nhập cảnh có thể đông; Quý
                khách nên đến sân bay sớm để đảm bảo hành trình thuận lợi.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="font-extrabold text-vj-red">
              I. Các chuyến bay khai thác bởi Vi Vu Air:
            </div>
            <div>
              <strong className="text-slate-900">1. Quy định chung:</strong> Quý khách cần chuẩn bị
              đầy đủ giấy tờ du lịch còn hạn, đáp ứng quy định Xuất/Nhập cảnh và lưu trú.
            </div>
            <div className="space-y-1">
              <div className="font-extrabold text-slate-900">2. Chuyến bay nội địa:</div>
              <ul className="list-disc pl-5 space-y-1">
                <li>Áp dụng các chuyến bay xuất phát từ tất cả các sân bay tại Việt Nam.</li>
                <li>Thời gian áp dụng: Từ 24 tiếng đến 60 phút trước giờ khởi hành.</li>
              </ul>
            </div>
            <div className="space-y-1.5">
              <div className="font-extrabold text-slate-900">3. Chuyến bay quốc tế:</div>
              <div>Áp dụng các chuyến bay xuất phát từ:</div>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>Việt Nam</li>
                <li>Úc</li>
                <li>Ấn Độ</li>
                <li>Nhật Bản</li>
                <li>Hàn Quốc</li>
                <li>Đông Nam Á (Ngoại trừ DPS)</li>
              </ul>
              <div className="pt-1">Thời gian áp dụng:</div>
              <ul className="list-disc pl-5 space-y-0.5">
                <li>Từ 24 tiếng đến 90 phút trước giờ bay.</li>
                <li>Chuyến bay quốc tế xuất phát từ Úc: Từ 24 tiếng đến 04 tiếng trước giờ bay.</li>
              </ul>
            </div>
            <p>
              <strong className="text-slate-900">
                *Lưu ý quan trọng dành cho hành khách quốc tế đã làm thủ tục trực tuyến:
              </strong>{' '}
              Quy định này áp dụng bao gồm cả Quý khách không có hành lý ký gửi.
            </p>
            <p>
              Để đảm bảo hành trình suôn sẻ, Quý khách vui lòng có mặt tại Quầy phục vụ khách làm
              thủ tục trực tuyến trước giờ khởi hành 60 phút để nhân viên xác thực các thông tin bao
              gồm:
            </p>
            <div className="pl-2 space-y-0.5 text-slate-600">
              <div>– Xác nhận lại thông tin chuyến bay với nhân viên hãng.</div>
              <div>– Kiểm tra giấy tờ du lịch, giấy tờ xuất nhập cảnh theo quy định của điểm đến.</div>
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <div>
              <strong className="text-vj-red">
                II. Làm thủ tục trực tuyến bằng công nghệ định danh sinh trắc học
              </strong>
              , hỗ trợ kiểm tra an ninh nhanh tại các sân bay trọng điểm.
            </div>
            <p className="pt-2 font-semibold text-slate-800">
              Xin cảm ơn và chúc Quý khách có chuyến đi vui vẻ!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
