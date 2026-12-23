import React, { useState } from 'react';
import { COUNTRIES } from '../../../data/bookingConstants';
import {
  SERVICE_GROUPS,
  SERVICE_GUIDE,
  calcAgeOnDate,
  getServicesForPassenger,
  validatePassengerGroup,
} from '../../../data/specialServiceRules';
import { FlagIcon } from '../../../i18n/LanguageContext';
import { fullName } from './passengers';

function CheckLine({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-800">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-vj-red"
      />
      <span>{children}</span>
    </label>
  );
}

/** Bộ chọn dịch vụ hỗ trợ đời thường: Có/Không → Chọn nhóm → Chọn dịch vụ → Xác nhận ngắn. */
function ServicePicker({ passenger, years, hoursToDep, hasCompanion, onUpdateField }) {
  const type = (passenger.type || 'ADULT').toUpperCase();
  const current = (passenger.specialServiceCode || 'NONE').toUpperCase();
  const needSupport = current !== 'NONE';
  const options = getServicesForPassenger(type, years);
  const groups = SERVICE_GROUPS.filter((g) => options.some((o) => o.group === g.id));
  const currentGroup = needSupport ? SERVICE_GUIDE[current]?.group : null;
  const [openGroup, setOpenGroup] = useState(currentGroup || null);
  const [wantsSupport, setWantsSupport] = useState(needSupport);
  const activeGroup =
    openGroup && groups.some((g) => g.id === openGroup)
      ? openGroup
      : currentGroup || (groups.length === 1 ? groups[0].id : null);

  const pick = (code) => {
    onUpdateField('specialServiceCode', code);
    onUpdateField('petCount', code === 'PETC' ? 1 : 0);
    onUpdateField('extraSeatCount', code === 'EXST' ? 1 : 0);
  };

  const turnOff = () => {
    setWantsSupport(false);
    setOpenGroup(null);
    pick('NONE');
  };

  const guide = SERVICE_GUIDE[current];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-2.5 text-sm font-extrabold text-slate-900">Hành khách này có cần hỗ trợ đặc biệt không?</div>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={turnOff}
          className={`rounded-lg border-2 px-3 py-2.5 text-left text-xs font-bold ${
            !wantsSupport && !needSupport
              ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
          }`}
        >
          ✓ Không cần
          <span className="mt-0.5 block text-[11px] font-normal text-slate-500">Làm thủ tục như bình thường</span>
        </button>
        <button
          type="button"
          onClick={() => setWantsSupport(true)}
          className={`rounded-lg border-2 px-3 py-2.5 text-left text-xs font-bold ${
            wantsSupport || needSupport
              ? 'border-vj-red bg-red-50 text-vj-red'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
          }`}
        >
          🙋 Có, tôi cần hỗ trợ
          <span className="mt-0.5 block text-[11px] font-normal text-slate-500">Xe lăn, thai sản, thú cưng…</span>
        </button>
      </div>

      {(wantsSupport || needSupport) && (
        <div className="mt-4 space-y-3">
          {groups.length > 1 && (
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-700">Bạn gặp trường hợp nào?</div>
              <div className="flex flex-wrap gap-2">
                {groups.map((g) => {
                  const isActive = activeGroup === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setOpenGroup(g.id)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        isActive
                          ? 'border-vj-red bg-vj-red text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-vj-red/50'
                      }`}
                    >
                      {g.icon} {g.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeGroup && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">Chọn dịch vụ phù hợp:</div>
              {options
                .filter((o) => o.group === activeGroup)
                .map((o) => {
                  const selected = current === o.code;
                  const tooLate = o.need24h && hoursToDep < 24;
                  return (
                    <button
                      key={o.code}
                      type="button"
                      disabled={tooLate}
                      onClick={() => pick(o.code)}
                      className={`flex w-full items-start gap-3 rounded-lg border-2 px-3.5 py-3 text-left ${
                        selected
                          ? 'border-vj-red bg-red-50'
                          : tooLate
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
                          : 'border-slate-200 bg-white hover:border-vj-red/40'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                          selected ? 'border-vj-red' : 'border-slate-300'
                        }`}
                      >
                        {selected && <span className="h-2 w-2 rounded-full bg-vj-red" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[13px] font-extrabold text-slate-900">{o.title}</span>
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                            {o.code}
                          </span>
                          <span
                            className={`ml-auto text-xs font-bold ${
                              o.price === 'Miễn phí' ? 'text-emerald-700' : 'text-vj-red'
                            }`}
                          >
                            {o.price}
                          </span>
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-600">{o.desc}</span>
                        {(o.need24h || o.companion) && (
                          <span className="mt-1 flex flex-wrap gap-1.5">
                            {o.need24h && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                ⏰ Đặt trước ≥ 24 giờ
                              </span>
                            )}
                            {o.companion && (
                              <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-900">
                                👥 {o.companion}
                              </span>
                            )}
                          </span>
                        )}
                        {tooLate && (
                          <span className="mt-1 block text-[11px] font-semibold text-rose-700">
                            Chuyến bay còn dưới 24 giờ nên không thể đặt dịch vụ này.
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
            </div>
          )}

          {needSupport && guide && (
            <div className="space-y-2.5 rounded-lg border border-amber-200 bg-amber-50/80 p-3.5">
              <div className="text-xs font-extrabold text-amber-900">Cần bạn xác nhận thêm:</div>

              {current === 'WCHC' && (
                <CheckLine checked={Boolean(passenger.noCabinLiftAccepted)} onChange={(v) => onUpdateField('noCabinLiftAccepted', v)}>
                  Tôi hiểu trong khoang máy bay <strong>không có thiết bị nâng chuyên dụng</strong> và sẽ có 1 người từ 18 tuổi đi cùng.
                </CheckLine>
              )}

              {(current === 'WCHS' || current === 'WCHC') && (
                <p className="text-xs text-slate-700">
                  Hãy thêm <strong>1 người lớn khác (từ 18 tuổi, khỏe mạnh)</strong> vào đơn này để đi cùng hỗ trợ bạn.
                </p>
              )}

              {current === 'PREG' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-800">Thai được</span>
                    <input
                      type="number"
                      min="1"
                      max="42"
                      placeholder="VD: 24"
                      value={passenger.pregnantWeeks || ''}
                      onChange={(e) => onUpdateField('pregnantWeeks', e.target.value)}
                      className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-center font-mono font-bold"
                    />
                    <span className="font-bold text-slate-800">tuần</span>
                  </div>
                  {Number(passenger.pregnantWeeks) > 32 && (
                    <div className="text-xs font-bold text-rose-700">
                      ⛔ Từ tuần thứ 33 trở đi, Vi Vu Air không thể vận chuyển để đảm bảo an toàn cho mẹ và bé.
                    </div>
                  )}
                  {Number(passenger.pregnantWeeks) > 27 && Number(passenger.pregnantWeeks) <= 32 && (
                    <CheckLine
                      checked={Boolean(passenger.pregnantCertConfirmed)}
                      onChange={(v) => onUpdateField('pregnantCertConfirmed', v)}
                    >
                      Tôi có <strong>giấy khám thai của bác sĩ chuyên khoa, khám cách ngày bay không quá 7 ngày</strong>, xác nhận mẹ và bé bình thường.
                    </CheckLine>
                  )}
                  {Number(passenger.pregnantWeeks) > 0 && Number(passenger.pregnantWeeks) <= 27 && (
                    <p className="text-xs text-slate-600">Hãy mang theo giấy khám thai để nhân viên sân bay đối chiếu số tuần.</p>
                  )}
                </div>
              )}

              {current === 'MEDA' && (
                <div className="space-y-2">
                  <CheckLine checked={Boolean(passenger.medicalCertConfirmed)} onChange={(v) => onUpdateField('medicalCertConfirmed', v)}>
                    Tôi có <strong>giấy xác nhận sức khỏe của bệnh viện/phòng khám, cấp không quá 7 ngày trước ngày bay</strong> và đồng ý ký giấy thỏa thuận trách nhiệm.
                  </CheckLine>
                  <CheckLine checked={passenger.selfReliantConfirmed !== false} onChange={(v) => onUpdateField('selfReliantConfirmed', v)}>
                    Tôi <strong>tự đi lại và tự lo cho bản thân</strong> được trong suốt chuyến bay.
                    <span className="block text-[11px] text-slate-500">Nếu không, hãy thêm 1 người lớn khỏe mạnh đi cùng.</span>
                  </CheckLine>
                </div>
              )}

              {(current === 'UMNR' || current === 'YPTA') && (
                <CheckLine checked={Boolean(passenger.guardianFormConfirmed)} onChange={(v) => onUpdateField('guardianFormConfirmed', v)}>
                  Gia đình sẽ <strong>đưa tiễn ở sân bay đi, đón ở sân bay đến</strong> và đã điền <strong>Giấy đăng ký khách nhỏ tuổi đi một mình</strong> cùng Giấy thỏa thuận trách nhiệm.
                </CheckLine>
              )}

              {(current === 'BLND' || current === 'DEAF') && (
                <div className="space-y-2">
                  {hasCompanion ? (
                    <p className="text-xs text-slate-700">
                      Bạn đã có người lớn đi cùng trong đơn này nên không cần xác nhận thêm.
                    </p>
                  ) : (
                    <CheckLine checked={Boolean(passenger.selfReliantConfirmed)} onChange={(v) => onUpdateField('selfReliantConfirmed', v)}>
                      Tôi đi một mình, <strong>tự ăn uống và tự lo cho bản thân</strong> trên máy bay
                      {current === 'BLND' ? ', và có người hỗ trợ ở cả sân bay đi lẫn sân bay đến' : ''}.
                    </CheckLine>
                  )}
                  <CheckLine checked={Boolean(passenger.guideDog)} onChange={(v) => onUpdateField('guideDog', v)}>
                    Tôi có <strong>chó dẫn đường</strong> đi kèm (miễn phí, nằm dưới sàn trước chân chủ).
                  </CheckLine>
                </div>
              )}

              {current === 'PETC' && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-700">
                    Chỉ nhận <strong>chó và mèo</strong>, để trong lồng kín dưới gầm ghế phía trước (tổng ≤ 10kg). Mỗi chuyến tối đa 2 lồng.
                  </p>
                  <CheckLine
                    checked={Number(passenger.extraSeatCount || 0) > 0}
                    onChange={(v) => onUpdateField('extraSeatCount', v ? 1 : 0)}
                  >
                    Mua thêm 1 ghế bên cạnh để đặt lồng lên ghế (+1 suất vé).
                  </CheckLine>
                </div>
              )}

              {current === 'EXST' && (
                <p className="text-xs text-slate-700">Bạn sẽ được tính thêm 1 suất vé và chọn chỗ ngồi rộng hơn.</p>
              )}

              {(current === 'WCHR' || current === 'SKYM') && (
                <p className="text-xs text-slate-700">Không cần xác nhận thêm. Nhân viên sân bay sẽ liên hệ bạn trước giờ bay.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function StepPassengerInfo({
  passengers,
  user,
  onRequireLogin,
  errors,
  onUpdatePassenger,
  contact,
  onUpdateContact,
  agreeError,
  departureTime,
}) {
  const [closed, setClosed] = React.useState({});
  const adults = passengers.filter((p) => p.type === 'ADULT');
  const depMs = departureTime ? new Date(departureTime).getTime() : Date.now() + 72 * 3600000;
  const hoursToDep = (depMs - Date.now()) / 3600000;
  const hasEligibleCompanion = passengers.some((p) => {
    const type = (p.type || 'ADULT').toUpperCase();
    const ssr = (p.specialServiceCode || 'NONE').toUpperCase();
    if (type !== 'ADULT') return false;
    const { years } = calcAgeOnDate(p.dob, departureTime);
    return (years === null || years >= 18) && !['WCHR', 'WCHS', 'WCHC', 'BLND', 'DEAF', 'MEDA'].includes(ssr);
  });
  const ruleValidation = validatePassengerGroup(passengers, departureTime);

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
            {/* Hỗ trợ đặc biệt (11 quy định Vi Vu Air) */}
            <div className="pt-2">
              <ServicePicker
                passenger={passenger}
                years={calcAgeOnDate(passenger.dob, departureTime).years}
                hoursToDep={hoursToDep}
                hasCompanion={hasEligibleCompanion}
                onUpdateField={onUpdateField}
              />
            </div>
          </div>
            )}
          </div>
        );
      })}

      {ruleValidation.warnings?.length > 0 && (
        <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          {ruleValidation.warnings.map((w, i) => (
            <div key={i}>★ {w}</div>
          ))}
        </div>
      )}

      {!ruleValidation.valid && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <div className="mb-1 font-extrabold">Cần chỉnh lại trước khi đi tiếp:</div>
          <ul className="list-disc space-y-0.5 pl-5">
            {ruleValidation.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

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
