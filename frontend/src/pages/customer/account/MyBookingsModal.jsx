import React, { useCallback, useEffect, useState } from 'react';
import { bookingApi, getErrorMessage, notificationApi } from '../../../api/client';
import { formatDateTime } from '../../../utils/formatters';
import BookingCard from './BookingCard';
import OnlineCheckInView from './OnlineCheckInView';

export default function MyBookingsModal({ mode, user, onClose, onRequireLogin, onNotify }) {
  const isCheckIn = mode === 'check-in';
  const [activeTab, setActiveTab] = useState('lookup'); // 'lookup' | 'list'
  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const [code, setCode] = useState('');
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [found, setFound] = useState(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [list, notis] = await Promise.all([
        bookingApi.getByUser(user.id),
        notificationApi.getByUser(user.id).catch(() => []),
      ]);
      setBookings(list || []);
      setNotifications((notis || []).slice(0, 5));
    } catch {
      // ignore initial list load error so lookup form remains usable
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const handleCancel = async (booking) => {
    if (!window.confirm(`Bạn chắc chắn muốn hủy vé ${booking.bookingCode}?`)) return;
    setCancellingId(booking.id);
    try {
      await bookingApi.cancel(booking.id);
      onNotify(`Đã hủy vé ${booking.bookingCode}`);
      if (found && found.id === booking.id) {
        setFound({ ...found, status: 'CANCELLED' });
      }
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    setFound(null);
    if (!code.trim()) {
      setError('Vui lòng nhập mã đặt chỗ.');
      return;
    }
    if (!user) {
      setError('Vui lòng đăng nhập để tra cứu thông tin đặt chỗ của bạn.');
      return;
    }
    setSearching(true);
    try {
      const res = await bookingApi.getByCode(code.trim().toUpperCase());
      setFound(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSearching(false);
    }
  };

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
      {/* Mini Top Navigation Bar */}
      <div className="bg-vj-red text-white shadow-sm">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white transition"
            >
              <span>←</span>
              <span>Trang chủ</span>
            </button>
            <img
              src="/images/logo-vivuair.png"
              alt="Vi Vu Air"
              className="h-7 w-auto object-contain"
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-sm font-bold transition"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="max-w-[1080px] mx-auto px-4 sm:px-6 pt-6 pb-14 space-y-5">
        {isCheckIn ? (
          <OnlineCheckInView
            code={code}
            lastName={lastName}
            searching={searching}
            error={error}
            user={user}
            found={found}
            cancellingId={cancellingId}
            onCodeChange={setCode}
            onLastNameChange={setLastName}
            onSubmit={handleLookup}
            onCancelBooking={handleCancel}
            onClose={onClose}
            onRequireLogin={onRequireLogin}
          />
        ) : (
          <>
            {/* Top Golden-Yellow Tab Bar */}
            <div className="rounded-xl bg-gradient-to-r from-[#F9A800] via-[#FFC400] to-[#FFE02E] px-3 sm:px-4 py-2 shadow-md flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('lookup');
                  setError('');
                }}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs sm:text-[13px] font-bold transition ${
                  activeTab === 'lookup'
                    ? 'bg-[#FFE74C] text-[#4A3200] shadow-2xs'
                    : 'text-[#3D2B00]/85 hover:bg-white/20'
                }`}
              >
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12v6.75A2.25 2.25 0 0117.25 21H5.25A2.25 2.25 0 013 18.75V6.75A2.25 2.25 0 015.25 4.5H12" />
                </svg>
                <span>Chuyến bay của tôi</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('list');
                  setError('');
                }}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs sm:text-[13px] font-bold transition ${
                  activeTab === 'list'
                    ? 'bg-[#FFE74C] text-[#4A3200] shadow-2xs'
                    : 'text-[#3D2B00]/85 hover:bg-white/20'
                }`}
              >
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
                <span>Vé đã đặt của tôi</span>
                {user && bookings.length > 0 && (
                  <span className="rounded-full bg-vj-red text-white px-2 py-0.5 text-[10px] leading-none">
                    {bookings.length}
                  </span>
                )}
              </button>
            </div>

            <div className="rounded-2xl bg-white/95 backdrop-blur-xs shadow-[0_14px_44px_rgba(15,23,42,0.1)] border border-white px-6 sm:px-10 py-8 sm:py-10">
              {activeTab === 'lookup' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  <div className="lg:col-span-6 space-y-4">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 uppercase tracking-tight">
                        CHUYẾN BAY CỦA TÔI
                      </h2>
                      <p className="mt-2.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        Bạn muốn xem chuyến bay đã đặt, đổi lịch trình bay hay mua thêm dịch vụ hành
                        lý, chỗ ngồi, suất ăn..., vui lòng điền thông tin bên dưới. Nếu tên hành
                        khách trên đặt chỗ có danh xưng &quot;MR, MS&quot;, vui lòng nhập cả danh
                        xưng này.
                      </p>
                    </div>

                    {error && (
                      <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-medium">
                        {error}
                      </div>
                    )}

                    <form onSubmit={handleLookup} className="space-y-3.5 pt-1">
                      <input
                        type="text"
                        required
                        placeholder="Mã đặt chỗ*"
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                        className="w-full rounded-lg border border-red-300 focus:border-vj-red bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-red-400/90 placeholder:font-normal focus:outline-none uppercase transition"
                      />
                      <input
                        type="text"
                        placeholder="Họ*"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value.toUpperCase())}
                        className="w-full rounded-lg border border-red-300 focus:border-vj-red bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-red-400/90 placeholder:font-normal focus:outline-none uppercase transition"
                      />
                      <input
                        type="text"
                        placeholder="Tên đệm và tên*"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value.toUpperCase())}
                        className="w-full rounded-lg border border-red-300 focus:border-vj-red bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-red-400/90 placeholder:font-normal focus:outline-none uppercase transition"
                      />
                      <div className="pt-1 flex justify-center">
                        <button
                          type="submit"
                          disabled={searching}
                          className="rounded-lg bg-gradient-to-b from-[#FFE347] to-[#F9B700] hover:brightness-95 text-slate-900 font-extrabold italic px-10 py-2.5 text-sm shadow-sm transition disabled:opacity-60"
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
                        <button
                          type="button"
                          onClick={() => setActiveTab('list')}
                          className="inline-flex items-center gap-2 rounded-full bg-slate-50 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:text-vj-red transition"
                        >
                          <span>Xem danh sách vé đã đặt của {user.fullName || user.email}</span>
                          <span>→</span>
                        </button>
                      )}
                    </div>

                    {found && (
                      <div className="pt-3">
                        <BookingCard
                          booking={found}
                          onCancel={handleCancel}
                          cancelling={cancellingId === found.id}
                        />
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-6">
                    <img
                      src="/images/banner-ngoai-te.jpg"
                      alt="Ngoại tệ sẵn sàng - Hành trình an tâm cùng Vi Vu Air"
                      className="w-full h-auto rounded-2xl shadow-lg object-cover"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900">Vé đã đặt của tôi</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Quản lý các chuyến bay và thông báo từ tài khoản Vi Vu Club của bạn
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('lookup')}
                      className="text-xs font-bold text-vj-red hover:underline"
                    >
                      ← Tra cứu theo mã đặt chỗ
                    </button>
                  </div>

                  {!user ? (
                    <div className="text-center py-10 space-y-3">
                      <p className="text-sm text-slate-600">
                        Vui lòng đăng nhập để xem toàn bộ danh sách vé bạn đã đặt.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequireLogin();
                        }}
                        className="rounded-xl vj-yellow-gradient text-vj-dark font-extrabold px-7 py-2.5 text-sm shadow-sm"
                      >
                        Đăng nhập / Đăng ký
                      </button>
                    </div>
                  ) : loading ? (
                    <p className="text-sm text-slate-500 text-center py-10">
                      Đang tải danh sách vé...
                    </p>
                  ) : bookings.length === 0 ? (
                    <div className="text-center py-10 space-y-2.5">
                      <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                      </div>
                      <p className="text-sm font-semibold text-slate-600">
                        Bạn chưa có chuyến bay nào được đặt.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {bookings.map((b) => (
                        <BookingCard
                          key={b.id}
                          booking={b}
                          onCancel={handleCancel}
                          cancelling={cancellingId === b.id}
                        />
                      ))}
                    </div>
                  )}

                  {user && notifications.length > 0 && (
                    <div className="pt-4 border-t border-slate-200">
                      <div className="text-sm font-extrabold text-slate-900 mb-2.5">
                        Thông báo gần đây
                      </div>
                      <ul className="space-y-2">
                        {notifications.map((n) => (
                          <li
                            key={n.id}
                            className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-2.5 text-xs text-slate-700"
                          >
                            {n.message}
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {formatDateTime(n.createdAt)}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
