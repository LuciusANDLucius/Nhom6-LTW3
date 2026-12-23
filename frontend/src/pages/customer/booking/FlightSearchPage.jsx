import React, { useEffect, useMemo, useRef, useState } from 'react';
import { bookingApi, flightApi, getErrorMessage, voucherApi } from '../../../api/client';
import { VIET_FARE_CLASSES } from '../../../data/bookingConstants';
import { getDemoMinPrice } from '../../../data/vietjetData';
import { useLanguage } from '../../../i18n/LanguageContext';
import { formatShortDate, getFiveDays } from '../../../utils/formatters';
import BookingSummarySidebar from './BookingSummarySidebar';
import StepPassengerInfo from './StepPassengerInfo';
import StepPayment from './StepPayment';
import StepSelectFlight from './StepSelectFlight';
import StepServices from './StepServices';
import { buildPassengers, fullName, hasSeat, toRequest, validatePassengers } from './passengers';
import { validatePassengerGroup } from '../../../data/specialServiceRules';

export default function FlightSearchPage({
  results,
  searchParams,
  onSearchParamsChange,
  onSearchSubmit,
  airports,
  onBackHome,
  onBookingConfirmed,
  usingDemoData,
  user,
  onRequireLogin,
  initialDraft,
}) {
  const { formatPrice } = useLanguage();

  // Wizard Step: 1 = Chọn chuyến bay, 2 = Thông tin hành khách, 3 = Dịch vụ bổ trợ, 4 = Thanh toán & Hoàn tất
  const [step, setStep] = useState(() => initialDraft?.step || 1);

  // Step 1 state
  const [selectedCell, setSelectedCell] = useState(() => initialDraft?.selectedCell || null);

  // Bước 2 & 3: mỗi hành khách giữ thông tin, ghế và dịch vụ riêng
  const [passengerState, setPassengers] = useState(() =>
    buildPassengers(searchParams, initialDraft?.passengers)
  );
  const passengers = useMemo(
    () => buildPassengers(searchParams, passengerState),
    [searchParams.adults, searchParams.children, searchParams.infants, passengerState]
  );
  const [contact, setContact] = useState({ saveForNext: false, agreeTerms: false });
  const [formErrors, setFormErrors] = useState({});
  const [agreeError, setAgreeError] = useState('');
  const [quote, setQuote] = useState(null);

  // Step 4 state (Payment & PNR)
  const [paymentMethod, setPaymentMethod] = useState('vnpay');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  // Đơn giữ chỗ đã tạo nhưng thanh toán lỗi do hãng tạm thời không phản hồi (503):
  // bấm lại thì thanh toán tiếp đơn này, không tạo đơn mới (ghế đang được giữ cho đơn cũ)
  const pendingBookingRef = useRef(null);
  const holdingSeatRef = useRef(false);
  const [bookingError, setBookingError] = useState('');

  // Ghế thật của chuyến đang chọn (null nếu đang dùng dữ liệu minh họa)
  const [seats, setSeats] = useState(null);
  const [seatError, setSeatError] = useState('');
  const [needLogin, setNeedLogin] = useState(false);

  // Voucher sàn (từ booking-service)
  const [activeVouchers, setActiveVouchers] = useState([]);
  const [voucherInput, setVoucherInput] = useState(() => searchParams.promoCode || '');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherError, setVoucherError] = useState('');
  const [voucherLoading, setVoucherLoading] = useState(false);

  const fromAirport = airports.find((a) => a.code === searchParams.from);
  const toAirport = airports.find((a) => a.code === searchParams.to);
  const promoDiscount = 0;
  const cheapestFlightId = (results || []).reduce(
    (best, f) => (best === null || f.basePrice < best.basePrice ? f : best),
    null
  )?.id;

  const fiveDays = useMemo(
    () => getFiveDays(searchParams.departDate),
    [searchParams.departDate]
  );

  // Giá thấp nhất cho 5 ngày trên thanh chọn ngày
  const [dayMinPrices, setDayMinPrices] = useState({});

  useEffect(() => {
    if (usingDemoData) {
      const demoMap = {};
      fiveDays.forEach((d) => {
        demoMap[d.iso] = getDemoMinPrice(searchParams.from, searchParams.to, d.iso);
      });
      setDayMinPrices(demoMap);
      return;
    }

    let cancelled = false;
    Promise.all(
      fiveDays.map(async (d) => {
        if (d.iso === searchParams.departDate) {
          const min = (results || []).length
            ? Math.min(...results.map((f) => Number(f.basePrice)))
            : null;
          return [d.iso, min];
        }
        try {
          const list = await flightApi.search(searchParams.from, searchParams.to, d.iso);
          const min =
            Array.isArray(list) && list.length > 0
              ? Math.min(...list.map((f) => Number(f.price)))
              : null;
          return [d.iso, min];
        } catch {
          return [d.iso, null];
        }
      })
    ).then((entries) => {
      if (!cancelled) {
        setDayMinPrices(Object.fromEntries(entries));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    fiveDays,
    searchParams.from,
    searchParams.to,
    searchParams.departDate,
    results,
    usingDemoData,
  ]);

  const selectedFlight = useMemo(
    () => (results || []).find((f) => f.id === selectedCell?.flightId) || null,
    [results, selectedCell]
  );

  const selectedFare = useMemo(
    () => VIET_FARE_CLASSES.find((fc) => fc.id === selectedCell?.fareId) || null,
    [selectedCell]
  );

  const cabin = selectedFare ? (selectedFare.id === 'business' ? 'BUSINESS' : 'ECONOMY') : null;

  useEffect(() => {
    setSeats(null);
    if (!selectedFlight || usingDemoData) return;
    let active = true;
    flightApi
      .getSeats(selectedFlight.id)
      .then((data) => active && setSeats(data))
      .catch(() => active && setSeats(null));
    return () => {
      active = false;
    };
  }, [selectedFlight?.id, usingDemoData]);

  // Đổi chuyến hoặc đổi khoang thì ghế đã chọn không còn đúng: nhả hết
  useEffect(() => {
    if (!selectedFlight) return; // chưa tải xong kết quả: chưa kết luận được ghế nào cũ
    const stale = passengers.filter(
      (p) =>
        p.seat &&
        (p.seat.flightId !== selectedFlight?.id || (p.seat.seatClass && cabin && p.seat.seatClass !== cabin))
    );
    if (stale.length === 0) return;
    stale.forEach((p) => p.seat.id && flightApi.releaseSeat(p.seat.id).catch(() => {}));
    const keys = new Set(stale.map((p) => p.key));
    setPassengers(passengers.map((p) => (keys.has(p.key) ? { ...p, seat: null } : p)));
  }, [selectedFlight?.id, cabin]);

  useEffect(() => {
    if (confirmedBooking) {
      try {
        localStorage.removeItem('vivuBookingDraft');
      } catch {
        // ignore
      }
      return;
    }
    try {
      const draft = {
        searchParams,
        step,
        selectedCell,
        passengers,
        savedAt: Date.now(),
      };
      localStorage.setItem('vivuBookingDraft', JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
  }, [
    confirmedBooking,
    searchParams,
    step,
    selectedCell,
    passengers,
  ]);

  useEffect(() => {
    if (user?.email) {
      setPassengers((prev) => prev.map((p, i) => (i === 0 && !p.email ? { ...p, email: user.email } : p)));
    }
  }, [user]);

  // Sàn tính giá: giao diện chỉ hiển thị đúng bảng kê sàn trả về (dịch vụ chỉ tính từ bước 3)
  const quoteBody =
    selectedFlight && selectedFare
      ? JSON.stringify({
          flightId: selectedFlight.id,
          fareClass: selectedFare.id,
          promoCode: appliedVoucher?.valid ? appliedVoucher.code : '',
          passengers: toRequest(passengers, { withServices: step >= 3 }).map(
            ({ type, seatId, baggageId, extraIds, travelSafe, specialServiceCode, extraSeatCount, petCount, guideDog }) => ({
              type,
              seatId: step >= 3 ? seatId : null,
              baggageId,
              extraIds,
              travelSafe,
              specialServiceCode,
              extraSeatCount,
              petCount,
              guideDog,
            })
          ),
        })
      : '';

  useEffect(() => {
    if (!quoteBody || usingDemoData) {
      setQuote(null);
      return;
    }
    let active = true;
    bookingApi
      .quote(JSON.parse(quoteBody))
      .then((data) => active && setQuote(data))
      .catch(() => active && setQuote(null));
    return () => {
      active = false;
    };
  }, [quoteBody, usingDemoData]);

  const lines = quote?.lines || [];
  const sumLines = (...keys) =>
    lines.reduce((total, line) => total + keys.reduce((sum, key) => sum + Number(line[key] || 0), 0), 0);
  // Khi chưa có báo giá của sàn (đang tải / dữ liệu minh họa) chỉ ước tính giá vé
  const estimatedFare =
    selectedFlight && selectedFare
      ? Math.round(selectedFlight.basePrice * selectedFare.multiplier) *
        passengers.reduce((n, p) => n + (p.type === 'ADULT' ? 1 : p.type === 'CHILD' ? 0.85 : 0), 0)
      : 0;
  const rawBaseFareVnd = quote ? sumLines('fare') : Math.round(estimatedFare);
  const voucherDiscountVnd = quote ? Number(quote.discountAmount || 0) : 0;
  const baseFareVnd = Math.max(0, rawBaseFareVnd - voucherDiscountVnd);
  const taxFeeVnd = quote
    ? Number(quote.serviceFeeAmount) + Number(quote.airportFeeAmount) + Number(quote.taxAmount)
    : 0;

  useEffect(() => {
    voucherApi
      .getActive()
      .then((list) => setActiveVouchers(Array.isArray(list) ? list : []))
      .catch(() => setActiveVouchers([]));
  }, []);

  const handleApplyVoucher = async (codeOverride) => {
    const code = String(codeOverride !== undefined ? codeOverride : voucherInput).trim().toUpperCase();
    setVoucherError('');
    if (!code) {
      setAppliedVoucher(null);
      return;
    }
    if (!selectedFlight || !selectedFare) {
      setVoucherInput(code);
      setVoucherError('Vui lòng chọn chuyến bay và hạng vé trước khi áp dụng mã.');
      return;
    }
    setVoucherInput(code);
    setVoucherLoading(true);
    try {
      const res = await voucherApi.validate(code, rawBaseFareVnd);
      if (res?.valid) {
        setAppliedVoucher(res);
        setVoucherError('');
      } else {
        setAppliedVoucher(null);
        setVoucherError(res?.message || 'Mã voucher không hợp lệ.');
      }
    } catch (err) {
      setAppliedVoucher(null);
      setVoucherError(getErrorMessage(err));
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleRemoveVoucher = () => {
    setVoucherInput('');
    setAppliedVoucher(null);
    setVoucherError('');
  };

  useEffect(() => {
    const codeToCheck = appliedVoucher?.code || (searchParams.promoCode || '').trim().toUpperCase();
    if (!codeToCheck || !selectedFlight || !selectedFare) return;
    let active = true;
    voucherApi
      .validate(codeToCheck, rawBaseFareVnd)
      .then((res) => {
        if (!active) return;
        if (res?.valid) {
          setAppliedVoucher(res);
          setVoucherInput(res.code);
          setVoucherError('');
        } else {
          setAppliedVoucher(null);
          setVoucherError(res?.message || '');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rawBaseFareVnd, selectedFlight?.id, selectedFare?.id, user?.id]);
  const insuranceVnd = sumLines('insurance');
  const servicesVnd = sumLines('seat', 'baggage', 'extras');
  const tripSubtotalVnd = selectedFlight ? baseFareVnd + taxFeeVnd + servicesVnd : 0;
  const grandTotalVnd = quote ? Number(quote.totalPrice) : tripSubtotalVnd;

  const updatePassenger = (key, field, value) => {
    setPassengers(passengers.map((p) => (p.key === key ? { ...p, [field]: value } : p)));
    setFormErrors((prev) => {
      if (!prev[key]?.[field]) return prev;
      const { [field]: _removed, ...rest } = prev[key];
      return { ...prev, [key]: rest };
    });
  };

  const updateContact = (field, value) => {
    setContact((prev) => ({ ...prev, [field]: value }));
    if (field === 'agreeTerms') setAgreeError('');
  };

  // Chọn ghế miễn phí với hạng Deluxe trở lên
  const seatPrice = (seat) => (selectedFare && selectedFare.id !== 'eco' ? 0 : seat.price || 0);

  const setSeatOf = (key, seat) =>
    setPassengers((prev) => buildPassengers(searchParams, prev).map((p) => (p.key === key ? { ...p, seat } : p)));

  // Trả về true khi đã ghi nhận được ghế cho hành khách
  const handleSelectSeat = async (key, seat) => {
    if (holdingSeatRef.current) return false; // đang giữ một ghế khác, bỏ qua cú bấm chồng
    setSeatError('');
    const old = passengers.find((p) => p.key === key)?.seat;
    if (!seat) {
      if (old?.id) flightApi.releaseSeat(old.id).catch(() => {});
      setSeatOf(key, null);
      return true;
    }
    if (!seats) {
      setSeatOf(key, { ...seat, flightId: selectedFlight?.id });
      return true;
    }
    if (!user) {
      setSeatError('Vui lòng đăng nhập để chọn ghế.');
      onRequireLogin();
      return false;
    }
    holdingSeatRef.current = true;
    try {
      await flightApi.holdSeat(seat.id);
      if (old?.id && old.id !== seat.id) {
        flightApi.releaseSeat(old.id).catch(() => {});
      }
      setSeatOf(key, { ...seat, flightId: selectedFlight.id });
      return true;
    } catch (err) {
      setSeatError(getErrorMessage(err));
      flightApi.getSeats(selectedFlight.id).then(setSeats).catch(() => {});
      return false;
    } finally {
      holdingSeatRef.current = false;
    }
  };

  const validateStep2 = () => {
    const dep = selectedFlight?.departureTime || searchParams.departDate;
    const errs = validatePassengers(passengers, dep);
    const ruleCheck = validatePassengerGroup(passengers, dep);
    setFormErrors(errs);
    const agree = contact.agreeTerms
      ? ''
      : '*Vui lòng đồng ý với điều khoản và điều kiện trước khi tiếp tục.';
    setAgreeError(agree);
    return Object.keys(errs).length === 0 && !agree && ruleCheck.valid;
  };

  const handleShiftDate = (daysDelta) => {
    const d = new Date(searchParams.departDate || Date.now());
    d.setDate(d.getDate() + daysDelta);
    const nextIso = d.toISOString().split('T')[0];
    const nextParams = { ...searchParams, departDate: nextIso };
    setSelectedCell(null);
    onSearchParamsChange(nextParams);
    onSearchSubmit(null, nextParams);
  };

  const handlePickDate = (iso) => {
    const nextParams = { ...searchParams, departDate: iso };
    setSelectedCell(null);
    onSearchParamsChange(nextParams);
    onSearchSubmit(null, nextParams);
  };

  const handleSelectCell = (flight, fare, isSoldOut) => {
    if (isSoldOut) return;
    if (selectedCell?.flightId === flight.id && selectedCell?.fareId === fare.id) {
      setSelectedCell(null);
    } else {
      setSelectedCell({ flightId: flight.id, fareId: fare.id });
    }
  };

  const handleConfirmBooking = async () => {
    setBookingError('');
    if (usingDemoData || !seats) {
      setBookingError('Không kết nối được máy chủ nên chưa thể đặt vé. Vui lòng thử lại sau.');
      return;
    }

    setSubmitting(true);
    const request = {
      flightId: selectedFlight.id,
      fareClass: selectedFare.id,
      promoCode: appliedVoucher?.valid ? appliedVoucher.code : '',
      contactEmail: passengers[0].email.trim(),
      contactPhone: passengers[0].phone.trim(),
      passengers: toRequest(passengers, { withServices: true }),
    };
    const retryKey = JSON.stringify(request);
    try {
      const pending = pendingBookingRef.current;
      if (pending && pending.key !== retryKey) {
        // Khách đổi thông tin sau lần thanh toán lỗi: hủy đơn chờ cũ để nó không giữ / nhả nhầm ghế
        await bookingApi.cancel(pending.booking.id).catch(() => {});
        pendingBookingRef.current = null;
      }
      const created =
        pending && pending.key === retryKey ? pending.booking : await bookingApi.create(request);
      // Thanh toán giả lập ngay sau khi tạo đơn giữ chỗ -> chuyển sang CONFIRMED, chốt ghế BOOKED & đồng bộ check-in hãng
      pendingBookingRef.current = created.status === 'PENDING_PAYMENT' ? { key: retryKey, booking: created } : null;
      const result =
        created.status === 'PENDING_PAYMENT'
          ? await bookingApi.pay(created.id, {
              paymentMethod: (paymentMethod || 'CARD').toUpperCase(),
            })
          : created;
      pendingBookingRef.current = null;
      const booking = {
        id: result.id,
        pnr: result.bookingCode,
        passengerName: result.passengers.map((p) => p.fullName).join(', '),
        seatNumber: result.passengers.map((p) => p.seatNumber).filter(Boolean).join(', '),
        passengers: result.passengers,
        email: result.contactEmail,
        phone: result.contactPhone,
        flightNumber: result.flightNumber,
        route: `${result.departureCode} → ${result.arrivalCode}`,
        date: searchParams.departDate,
        fareClass: selectedFare.label,
        total: Number(result.totalPrice),
        status: 'Đã xác nhận',
      };
      setConfirmedBooking(booking);
      onBookingConfirmed(booking);
    } catch (err) {
      // Chỉ giữ lại đơn để thử thanh toán lại khi hãng tạm thời không phản hồi; lỗi khác (ghế bị hãng từ chối,
      // hết hạn giữ chỗ...) thì đơn đã bị hủy phía máy chủ, lần sau tạo đơn mới
      if (err?.response?.status !== 503) {
        pendingBookingRef.current = null;
      }
      if (err?.response?.status === 401) {
        setBookingError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
        onRequireLogin();
      } else {
        setBookingError(
          err?.response
            ? getErrorMessage(err)
            : 'Không kết nối được máy chủ, vui lòng thử lại sau.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (!selectedFlight) return;
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (step === 2) {
      if (!validateStep2()) return;
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (step === 3) {
      if (!user) {
        setNeedLogin(true);
        onRequireLogin();
        return;
      }
      setNeedLogin(false);
      setStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (step === 4 && !confirmedBooking) {
      handleConfirmBooking();
    }
  };

  const handlePrevStep = () => {
    if (step === 1) {
      onBackHome();
    } else {
      setStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundImage:
          'linear-gradient(180deg, rgba(235,244,255,0.68) 0%, rgba(244,249,255,0.58) 55%, rgba(226,238,255,0.75) 100%), url("https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=1800&q=85")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Top Red Mini Nav */}
      <header className="bg-vj-red text-white shadow-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white transition"
            >
              <span>←</span>
              <span>Trang chủ</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="flex items-center focus:outline-none"
            >
              <img
                src="/images/logo-vivuair.png"
                alt="Vi Vu Air"
                className="h-7 sm:h-8 w-auto object-contain"
              />
            </button>
          </div>
          <span className="text-xs font-semibold text-white/90 hidden sm:inline">
            Hotline hỗ trợ 24/7: <strong className="text-vj-yellow">1900 1886</strong>
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-5 pb-28">
        {/* Thanh tuyến bay + 4 bước đặt vé */}
        <div className="rounded-lg bg-white border border-slate-200 border-l-4 border-l-vj-red px-5 py-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide">
              {searchParams.tripType === 'roundtrip' ? 'Chuyến bay khứ hồi' : 'Chuyến bay một chiều'}{' '}
              · {searchParams.adults} người lớn
              {searchParams.children > 0 ? `, ${searchParams.children} trẻ em` : ''}
              {searchParams.infants > 0 ? `, ${searchParams.infants} em bé` : ''}
            </div>
            <div className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900">
              {fromAirport?.city || searchParams.from} ({searchParams.from}){' '}
              <span className="text-vj-red">→</span> {toAirport?.city || searchParams.to} (
              {searchParams.to})
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              Ngày đi {formatShortDate(searchParams.departDate)}
              {searchParams.tripType === 'roundtrip' && searchParams.returnDate
                ? ` · Ngày về ${formatShortDate(searchParams.returnDate)}`
                : ''}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {[
              { num: 1, title: 'Chuyến bay' },
              { num: 2, title: 'Hành khách' },
              { num: 3, title: 'Dịch vụ' },
              { num: 4, title: 'Thanh toán' },
            ].map((st, idx) => {
              const isDone = step > st.num;
              const isCurrent = step === st.num;
              return (
                <React.Fragment key={st.num}>
                  {idx > 0 && <span className="hidden sm:block w-5 h-px bg-slate-300" />}
                  <button
                    type="button"
                    disabled={st.num > step}
                    onClick={() => st.num < step && setStep(st.num)}
                    title={`${st.num}. ${st.title}`}
                    className={`flex items-center gap-1.5 ${
                      st.num < step ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold transition ${
                        isDone
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-vj-red text-white'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isDone ? '✓' : st.num}
                    </span>
                    <span
                      className={`hidden lg:inline text-xs font-semibold ${
                        isCurrent ? 'text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {st.title}
                    </span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {needLogin && !user && (
          <div className="mt-4 rounded-lg bg-amber-50 border border-amber-200 px-5 py-3 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-3">
            <span>Bạn cần đăng nhập hoặc đăng ký tài khoản để tiếp tục thanh toán.</span>
            <button
              type="button"
              onClick={onRequireLogin}
              className="rounded-md bg-vj-red hover:bg-vj-redDark text-white px-4 py-1.5 text-xs font-bold transition"
            >
              Đăng nhập / Đăng ký
            </button>
          </div>
        )}

        {/* Two-Column Grid */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-4">
            {step === 1 && (
              <StepSelectFlight
                results={results}
                searchParams={searchParams}
                fiveDays={fiveDays}
                dayMinPrices={dayMinPrices}
                promoDiscount={promoDiscount}
                cheapestFlightId={cheapestFlightId}
                selectedCell={selectedCell}
                fromAirport={fromAirport}
                toAirport={toAirport}
                user={user}
                onRequireLogin={onRequireLogin}
                onShiftDate={handleShiftDate}
                onPickDate={handlePickDate}
                onSelectCell={handleSelectCell}
              />
            )}

            {step === 2 && (
              <StepPassengerInfo
                passengers={passengers}
                user={user}
                onRequireLogin={onRequireLogin}
                errors={formErrors}
                onUpdatePassenger={updatePassenger}
                contact={contact}
                onUpdateContact={updateContact}
                agreeError={agreeError}
                departureTime={selectedFlight?.departureTime || searchParams.departDate}
              />
            )}

            {step === 3 && (
              <StepServices
                fromCode={searchParams.from}
                toCode={searchParams.to}
                passengers={passengers.filter(hasSeat)}
                fareId={selectedFare?.id}
                seatPrice={seatPrice}
                onSelectSeat={handleSelectSeat}
                onUpdatePassenger={updatePassenger}
                cabin={seats ? cabin : null}
                seats={seats}
                seatError={seatError}
              />
            )}

            {step === 4 && (
              <StepPayment
                bookingError={bookingError}
                confirmedBooking={confirmedBooking}
                paymentMethod={paymentMethod}
                onSelectPaymentMethod={setPaymentMethod}
                formatPrice={formatPrice}
                onBackHome={onBackHome}
              />
            )}
          </div>

          <BookingSummarySidebar
            step={step}
            passengers={passengers}
            lines={lines}
            fromAirport={fromAirport}
            toAirport={toAirport}
            searchParams={searchParams}
            selectedFlight={selectedFlight}
            selectedFare={selectedFare}
            tripSubtotalVnd={tripSubtotalVnd}
            rawBaseFareVnd={rawBaseFareVnd}
            baseFareVnd={baseFareVnd}
            voucherDiscountVnd={voucherDiscountVnd}
            appliedVoucher={appliedVoucher}
            voucherInput={voucherInput}
            onVoucherInputChange={setVoucherInput}
            onApplyVoucher={handleApplyVoucher}
            onRemoveVoucher={handleRemoveVoucher}
            voucherError={voucherError}
            voucherLoading={voucherLoading}
            activeVouchers={activeVouchers}
            taxFeeVnd={taxFeeVnd}
            servicesVnd={servicesVnd}
            insuranceVnd={insuranceVnd}
            grandTotalVnd={grandTotalVnd}
            formatPrice={formatPrice}
          />
        </div>
      </main>

      {/* Fixed Bottom Bar */}
      {!confirmedBooking && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handlePrevStep}
              className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-5 py-2 text-xs sm:text-sm font-semibold text-slate-700 transition"
            >
              Quay lại
            </button>

            <div className="text-center">
              <div className="text-[11px] font-semibold text-slate-500">Tổng tiền</div>
              <div className="text-base sm:text-lg font-extrabold text-slate-900">
                {formatPrice(grandTotalVnd)}
              </div>
            </div>

            <button
              type="button"
              disabled={(step === 1 && !selectedFlight) || submitting}
              onClick={handleNextStep}
              className={`rounded-xl px-8 py-2.5 text-sm font-extrabold shadow-sm transition ${
                (step === 1 && !selectedFlight) || submitting
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-b from-[#FFE347] to-[#F9B700] hover:brightness-95 text-vj-dark'
              }`}
            >
              {submitting ? 'Đang xử lý...' : step === 4 ? 'Thanh toán ngay' : 'Đi tiếp'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
