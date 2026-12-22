import React from 'react';
import { COUNTRIES } from '../../../data/bookingConstants';
import { FlagIcon } from '../../../i18n/LanguageContext';
import { fullName } from './passengers';

export default function StepPassengerInfo({
  passengers,
  user,
  onRequireLogin,
  errors,
  onUpdatePassenger,
  contact,
  onUpdateContact,
  agreeError,
}) {
  const [closed, setClosed] = React.useState({});
  const adults = passengers.filter((p) => p.type === 'ADULT');

  return (
    <div className="space-y-4 animate-notice-in">
      <h2 className="text-sm sm:text-base font-extrabold text-slate-800">Thông tin hành khách</h2>
      {/* Vi Vu Club Member Perk Card */}
      <div className="bg-white rounded-xl p-4 sm:p-5 shadow-sm border border-slate-200/80 flex items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-red-50 text-vj-red flex items-center justify-center shrink-0">
          <svg
            className="w-7 h-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
          </svg>
        </div>
        <div className="text-xs sm:text-sm">
          <div className="font-extrabold text-slate-900 text-sm sm:text-[15px]">
            Tận hưởng các đặc quyền dành riêng cho thành viên
          </div>
          <p className="text-slate-600 mt-0.5 text-xs leading-relaxed">
            Dễ dàng quy đổi điểm để thanh toán qua Vi Vu Club và đặt vé nhanh hơn với quy trình
            thanh toán thuận tiện.
          </p>
          {user ? (
            <div className="mt-1.5 text-xs font-bold text-emerald-700">
              ✓ Đã đăng nhập: {user.email}
            </div>
          ) : (
            <button
              type="button"
              onClick={onRequireLogin}
              className="mt-1.5 text-xs font-bold text-vj-red hover:underline inline-flex items-center gap-1"
            >
              <span>Đăng nhập hoặc đăng ký</span>
              <span>›</span>
            </button>
          )}
        </div>
      </div>

      {/* Mỗi hành khách một khối thu gọn được */}
      {passengers.map((passenger) => {
        const isAdult = passenger.type === 'ADULT';
        const open = !closed[passenger.key];
        const formErrors = errors[passenger.key] || {};
        const onUpdateField = (field, value) => onUpdatePassenger(passenger.key, field, value);
        return (
          <div key={passenger.key} className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden">
            <button
              type="button"
              onClick={() => setClosed((c) => ({ ...c, [passenger.key]: open }))}
              className="w-full bg-[#EFEFF1] px-5 py-3 flex items-center justify-between text-sm font-extrabold text-slate-800"
            >
              <span className="flex items-center gap-2">
                <span>👤</span>
                <span>{passenger.label}</span>
                {Object.keys(formErrors).length > 0 && (
                  <span className="text-xs font-semibold text-vj-red">(còn thiếu thông tin)</span>
                )}
              </span>
              <span className="text-xs">{open ? '▲' : '▼'}</span>
            </button>

            {open && (
          <div className="p-5 sm:p-6 space-y-5">
            {/* Gender Radio Row */}
            <div className="flex items-center gap-8 text-xs sm:text-sm font-medium text-slate-700">
              {['Nam', 'Nữ', 'Khác'].map((g) => (
                <label key={g} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name={`gender-${passenger.key}`}
                    checked={passenger.gender === g}
                    onChange={() => onUpdateField('gender', g)}
                    className="accent-vj-red w-4 h-4"
                  />
                  <span>{g}</span>
                </label>
              ))}
            </div>

            {/* Row 1: Họ* | Tên đệm & tên* */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  className={`block text-[11px] font-semibold ${
                    formErrors.lastName ? 'text-vj-red' : 'text-slate-500'
                  }`}
                >
                  Họ*
                </label>
                <input
                  type="text"
                  placeholder="Theo giấy tờ tùy thân"
                  value={passenger.lastName}
                  onChange={(e) => onUpdateField('lastName', e.target.value.toUpperCase())}
                  className={`w-full border-b pb-1.5 pt-1 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none uppercase ${
                    formErrors.lastName
                      ? 'border-vj-red'
                      : 'border-slate-300 focus:border-vj-red'
                  }`}
                />
                {formErrors.lastName && (
                  <div className="text-[11px] italic text-vj-red mt-1">{formErrors.lastName}</div>
                )}
                <div className="text-[11px] text-blue-600 mt-1 flex items-center gap-1">
                  <span>ⓘ</span>
                  <span className="underline cursor-pointer">
                    Hướng dẫn nhập họ, tên đệm và tên.
                  </span>
                </div>
              </div>

              <div>
                <label
                  className={`block text-[11px] font-semibold ${
                    formErrors.firstName ? 'text-vj-red' : 'text-slate-500'
                  }`}
                >
                  Tên đệm & tên*
                </label>
                <input
                  type="text"
                  placeholder="VD: VAN A"
                  value={passenger.firstName}
                  onChange={(e) => onUpdateField('firstName', e.target.value.toUpperCase())}
                  className={`w-full border-b pb-1.5 pt-1 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none uppercase ${
                    formErrors.firstName
                      ? 'border-vj-red'
                      : 'border-slate-300 focus:border-vj-red'
                  }`}
                />
                {formErrors.firstName && (
                  <div className="text-[11px] italic text-vj-red mt-1">{formErrors.firstName}</div>
                )}
              </div>
            </div>

            {/* Row 2: Ngày sinh* | Quốc gia* */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  className={`block text-[11px] font-semibold ${
                    formErrors.dob ? 'text-vj-red' : 'text-slate-500'
                  }`}
                >
                  Ngày sinh*(DD/MM/YYYY)
                </label>
                <input
                  type="date"
                  value={passenger.dob}
                  onChange={(e) => onUpdateField('dob', e.target.value)}
                  className={`w-full border-b pb-1.5 pt-1 text-sm font-semibold text-slate-900 focus:outline-none ${
                    formErrors.dob ? 'border-vj-red' : 'border-slate-300 focus:border-vj-red'
                  }`}
                />
                {formErrors.dob && (
                  <div className="text-[11px] italic text-vj-red mt-1">{formErrors.dob}</div>
                )}
              </div>

              <div>
                <label
                  className={`block text-[11px] font-semibold ${
                    formErrors.country ? 'text-vj-red' : 'text-slate-500'
                  }`}
                >
                  Quốc gia*
                </label>
                <select
                  value={passenger.country}
                  onChange={(e) => onUpdateField('country', e.target.value)}
                  className={`w-full bg-transparent border-b pb-1.5 pt-1 text-sm font-semibold text-slate-900 focus:outline-none ${
                    formErrors.country ? 'border-vj-red' : 'border-slate-300 focus:border-vj-red'
                  }`}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {formErrors.country && (
                  <div className="text-[11px] italic text-vj-red mt-1">{formErrors.country}</div>
                )}
              </div>
            </div>

            {isAdult && (
<>
{/* Row 3: Flag +84 Số điện thoại* | Email* */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  className={`block text-[11px] font-semibold ${
                    formErrors.phone ? 'text-vj-red' : 'text-slate-500'
                  }`}
                >
                  Số điện thoại*
                </label>
                <div
                  className={`flex items-center gap-2 border-b pb-1.5 pt-1 ${
                    formErrors.phone
                      ? 'border-vj-red'
                      : 'border-slate-300 focus-within:border-vj-red'
                  }`}
                >
                  <FlagIcon code="vi" className="w-5 h-3.5 rounded-[2px] shrink-0" />
                  <span className="text-sm font-bold text-slate-800">+84</span>
                  <input
                    type="tel"
                    placeholder="912 345 678"
                    value={passenger.phone}
                    onChange={(e) => onUpdateField('phone', e.target.value)}
                    className="w-full text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none"
                  />
                </div>
                {formErrors.phone && (
                  <div className="text-[11px] italic text-vj-red mt-1">{formErrors.phone}</div>
                )}
              </div>

              <div>
                <label
                  className={`block text-[11px] font-semibold ${
                    formErrors.email ? 'text-vj-red' : 'text-slate-500'
                  }`}
                >
                  Email*
                </label>
                <input
                  type="email"
                  placeholder="email@example.com"
                  value={passenger.email}
                  onChange={(e) => onUpdateField('email', e.target.value)}
                  className={`w-full border-b pb-1.5 pt-1 text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none ${
                    formErrors.email ? 'border-vj-red' : 'border-slate-300 focus:border-vj-red'
                  }`}
                />
                {formErrors.email && (
                  <div className="text-[11px] italic text-vj-red mt-1">{formErrors.email}</div>
                )}
              </div>
            </div>

            </>
)}

            {passenger.type !== 'INFANT' && (
<>
{/* Full-width Optional / ID Fields */}
            <div>
              <input
                type="text"
                placeholder={isAdult ? 'CCCD / Hộ chiếu*' : 'CCCD / Hộ chiếu (không bắt buộc)'}
                value={passenger.idCard}
                onChange={(e) => onUpdateField('idCard', e.target.value)}
                className="w-full border-b border-slate-300 focus:border-vj-red pb-2 pt-1 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              {formErrors.idCard && (
                <p className="mt-1 text-xs text-vj-red font-medium">{formErrors.idCard}</p>
              )}
            </div>

</>
)}
{isAdult && (
<>
            <div>
              <input
                type="text"
                placeholder="Nơi ở hiện tại"
                value={passenger.address}
                onChange={(e) => onUpdateField('address', e.target.value)}
                className="w-full border-b border-slate-300 focus:border-vj-red pb-2 pt-1 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div>
              <input
                type="text"
                placeholder="Nhập mã hội viên Vi Vu Club (SJxxxxxxxxxx)"
                value={passenger.skyjoyId}
                onChange={(e) => onUpdateField('skyjoyId', e.target.value.toUpperCase())}
                className="w-full border-b border-slate-300 focus:border-vj-red pb-2 pt-1 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none uppercase"
              />
            </div>

            {/* Privacy Notice & Marketing Opt-ins */}
            <div className="pt-1 space-y-2.5 text-xs">
              <p className="text-blue-600 leading-relaxed">
                ⓘ Dữ liệu cá nhân của Quý khách sẽ được Vi Vu Air xử lý theo{' '}
                <strong className="underline cursor-pointer">Chính sách Quyền riêng tư</strong>, Quý
                khách có thể lựa chọn cho phép Vi Vu Air sử dụng dữ liệu cá nhân cho các mục đích
                sau:
              </p>
              <label className="flex items-center gap-2.5 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={passenger.allowPromo}
                  onChange={(e) => onUpdateField('allowPromo', e.target.checked)}
                  className="accent-vj-red w-4 h-4"
                />
                <span>Gửi thông tin khuyến mãi, ưu đãi</span>
              </label>
              <label className="flex items-center gap-2.5 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={passenger.allowSurvey}
                  onChange={(e) => onUpdateField('allowSurvey', e.target.checked)}
                  className="accent-vj-red w-4 h-4"
                />
                <span>Thực hiện khảo sát và chăm sóc khách hàng</span>
              </label>
            </div>
</>
)}
{passenger.type === 'INFANT' && (
<div>
  <label className="block text-[11px] font-semibold text-slate-500">Người lớn đi kèm (địu trước ngực)*</label>
  <select
    value={passenger.guardianKey}
    onChange={(e) => onUpdateField('guardianKey', e.target.value)}
    className="w-full bg-transparent border-b border-slate-300 pb-1.5 pt-1 text-sm font-semibold text-slate-900 focus:outline-none"
  >
    {adults.map((a) => (
      <option key={a.key} value={a.key}>
        {fullName(a) || a.label}
      </option>
    ))}
  </select>
  {formErrors.guardianKey && <div className="text-[11px] italic text-vj-red mt-1">{formErrors.guardianKey}</div>}
  <p className="mt-2 text-xs text-slate-500">Em bé ngồi cùng người lớn, không chiếm ghế và không thu thêm tiền.</p>
</div>
)}
          </div>
            )}
          </div>
        );
      })}

      {/* Save Passenger Info Card */}
      <div className="bg-white rounded-xl px-5 py-3.5 shadow-sm border border-slate-200/80">
        <label className="flex items-center gap-3 text-xs sm:text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={contact.saveForNext}
            onChange={(e) => onUpdateContact('saveForNext', e.target.checked)}
            className="accent-vj-red w-4 h-4"
          />
          <span>Lưu thông tin hành khách cho các lần đặt vé sau</span>
        </label>
      </div>

      {/* Mandatory Terms Agreement Card */}
      <div
        className={`bg-white rounded-xl px-5 py-4 shadow-sm border ${
          agreeError ? 'border-vj-red bg-red-50/30' : 'border-slate-200/80'
        }`}
      >
        <label className="flex items-start gap-3 text-xs sm:text-[13px] text-slate-700 cursor-pointer leading-relaxed">
          <input
            type="checkbox"
            checked={contact.agreeTerms}
            onChange={(e) => onUpdateContact('agreeTerms', e.target.checked)}
            className="accent-vj-red w-4 h-4 mt-0.5 shrink-0"
          />
          <span>
            <strong>Tôi đã đọc, hiểu và đồng ý với</strong>{' '}
            <span className="text-blue-600 underline">Chính sách về quyền riêng tư</span>,{' '}
            <span className="text-blue-600 underline">Điều lệ vận chuyển</span>,{' '}
            <span className="text-blue-600 underline">Điều kiện vé</span> và{' '}
            <span className="text-blue-600 underline">
              Quy định vật dụng bị cấm mang lên máy bay
            </span>{' '}
            và các điều kiện giao dịch chung tại website{' '}
            <span className="text-blue-600 font-semibold">ViVuAir.com</span>
          </span>
        </label>
        {agreeError && (
          <div className="text-[11px] italic text-vj-red mt-1.5 pl-7">
            {agreeError}
          </div>
        )}
      </div>
    </div>
  );
}
