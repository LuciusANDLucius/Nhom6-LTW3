import React, { useEffect, useState } from 'react';
import { airportApi, authApi, flightApi, userApi } from '../../api/client';
import { DEFAULT_AIRPORTS, generateDemoFlights } from '../../data/vietjetData';
import { LanguageProvider } from '../../i18n/LanguageContext';
import Header from './layout/Header';
import HeroBooking from './home/HeroBooking';
import QuickServicesGrid from './home/QuickServicesGrid';
import PromoBannerCarousel from './home/PromoBannerCarousel';
import DailyDealsSection from './home/DailyDealsSection';
import FlightSearchPage from './booking/FlightSearchPage';
import PromoSection from './home/PromoSection';
import TravelInspirationSection from './home/TravelInspirationSection';
import ServicesSection from './home/ServicesSection';
import ClubBanner from './home/ClubBanner';
import Footer from './layout/Footer';
import FloatingAssistant from './layout/FloatingAssistant';
import ScrollToTopButton from './layout/ScrollToTopButton';
import AuthModal from './auth/AuthModal';
import MyBookingsModal from './account/MyBookingsModal';
import SpecialServicesPage from './account/SpecialServicesPage';

// Tính thời gian bay từ giờ cất cánh và hạ cánh, ví dụ "2g 05p"
function formatDuration(dep, arr) {
  const minutes = Math.round((new Date(arr) - new Date(dep)) / 60000);
  if (!minutes || minutes <= 0) return '';
  return `${Math.floor(minutes / 60)}g ${String(minutes % 60).padStart(2, '0')}p`;
}

function getTodayOffset(days = 3) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function loadBookingDraft() {
  try {
    const raw = localStorage.getItem('vivuBookingDraft');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.searchParams?.from || !parsed?.searchParams?.to) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function VietjetHomePage({ onOpenAdmin }) {
  const [airports, setAirports] = useState(DEFAULT_AIRPORTS);
  const [searchParams, setSearchParams] = useState({
    tripType: 'roundtrip',
    from: 'SGN',
    to: 'HAN',
    departDate: getTodayOffset(3),
    returnDate: getTodayOffset(7),
    adults: 1,
    children: 0,
    infants: 0,
    promoCode: '',
    cheapestOnly: false,
  });

  const [pageView, setPageView] = useState('home'); // 'home' | 'search'
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [toast, setToast] = useState('');
  const [bookingDraft, setBookingDraft] = useState(() => loadBookingDraft());
  const [resumeDraft, setResumeDraft] = useState(null);

  // Modal for "Chuyến bay của tôi" / "Online Check-in" from Header
  const [lookupMode, setLookupMode] = useState(null); // 'my-booking' | 'check-in' | null
  const [specialServicesOpen, setSpecialServicesOpen] = useState(false);

  const [memberUser, setMemberUser] = useState(() => {
    try {
      const saved = localStorage.getItem('vjMember');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authModalMode, setAuthModalMode] = useState(null);
  const [emailEnabled, setEmailEnabled] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 4000);
  };

  // Load airports from backend Gateway (:8900) if running, fallback to DEFAULT_AIRPORTS
  useEffect(() => {
    let active = true;
    airportApi
      .getAll()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          // Giữ danh sách sân bay mặc định (có phân vùng nội địa / quốc tế), thêm sân bay mới từ backend
          const byCode = new Map(DEFAULT_AIRPORTS.map((a) => [a.code, a]));
          data.forEach((a) => {
            const code = a.code || a.iataCode;
            if (code && !byCode.has(code)) {
              byCode.set(code, { code, city: a.city || a.name, name: a.name || a.city, country: 'Khác', region: 'international' });
            }
          });
          const normalized = [...byCode.values()];
          setAirports(normalized);
        }
      })
      .catch(() => {
        // Keep DEFAULT_AIRPORTS seamlessly when backend is offline
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearchFlights = async (e, overrideParams, draftToResume = null) => {
    if (e) e.preventDefault();
    const params = overrideParams || searchParams;
    if (params.from === params.to) {
      showToast('Điểm khởi hành và điểm đến không được trùng nhau.');
      return;
    }

    setResumeDraft(draftToResume);
    setSearching(true);
    try {
      // Gọi flight-service qua Gateway: chỉ lấy chuyến đúng tuyến và đúng ngày
      const apiFlights = await flightApi.search(params.from, params.to, params.departDate);
      setSearchResults(
        apiFlights.map((f) => ({
          id: f.id,
          flightNumber: f.flightNumber,
          airline: f.airline,
          source: f.source,
          departureCode: f.departureAirportCode,
          arrivalCode: f.arrivalAirportCode,
          departureTime: f.departureTime,
          arrivalTime: f.arrivalTime,
          duration: formatDuration(f.departureTime, f.arrivalTime),
          basePrice: Number(f.price),
          seatsAvailable: f.availableSeats,
          businessSeats: f.availableBusinessSeats,
          economySeats: f.availableEconomySeats,
          status: f.status,
        }))
      );
      setUsingDemoData(false);
    } catch {
      setSearchResults(
        generateDemoFlights(params.from, params.to, params.departDate)
      );
      setUsingDemoData(true);
    } finally {
      setSearching(false);
      setPageView('search');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleResumeDraft = (draft) => {
    if (!draft?.searchParams) return;
    setSearchParams(draft.searchParams);
    handleSearchFlights(null, draft.searchParams, draft);
  };

  const handleDismissDraft = () => {
    try {
      localStorage.removeItem('vivuBookingDraft');
    } catch {
      // ignore
    }
    setBookingDraft(null);
  };

  const handleApplyPromo = (code) => {
    setSearchParams((prev) => ({ ...prev, promoCode: code }));
    showToast(`Đã chọn mã ${code}. Mức giảm được tính khi bạn chọn chuyến bay.`);
    const el = document.getElementById('booking-widget');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSelectDestination = (from, to) => {
    setSearchParams((prev) => ({ ...prev, from, to }));
    showToast(`Đã chọn chặng bay ${from} → ${to}. Nhấn "Tìm chuyến bay" để xem giá!`);
    const el = document.getElementById('booking-widget');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSelectService = (svc) => {
    showToast(`Bạn đã chọn tiện ích "${svc.title}" — ${svc.desc}`);
  };

  const saveMember = (user) => {
    localStorage.setItem('vjMember', JSON.stringify(user));
    setMemberUser(user);
  };

  // Phiên đăng nhập cũ chưa có trạng thái xác minh email: lấy lại hồ sơ
  const memberId = memberUser?.id;
  useEffect(() => {
    if (!memberId) return undefined;
    let active = true;
    Promise.all([userApi.getById(memberId), authApi.emailEnabled()])
      .then(([user, enabled]) => {
        if (!active) return;
        saveMember(user);
        setEmailEnabled(enabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [memberId]);

  useEffect(() => {
    const onExpired = (e) => {
      setMemberUser(null);
      showToast(e.detail);
      setAuthModalMode('login');
    };
    window.addEventListener('vivu:session-expired', onExpired);
    return () => window.removeEventListener('vivu:session-expired', onExpired);
  }, []);

  const handleAuthSuccess = (user) => {
    saveMember(user);
    showToast(`Chào mừng ${user.fullName || user.email} đến với Vi Vu Club!`);
  };

  const handleLogout = () => {
    localStorage.removeItem('vjMember');
    localStorage.removeItem('token');
    setMemberUser(null);
    showToast('Đã đăng xuất tài khoản.');
  };

  return (
    <LanguageProvider>
      {pageView === 'search' ? (
        <FlightSearchPage
          results={searchResults}
          searchParams={searchParams}
          onSearchParamsChange={setSearchParams}
          onSearchSubmit={handleSearchFlights}
          searching={searching}
          airports={airports}
          usingDemoData={usingDemoData}
          user={memberUser}
          initialDraft={resumeDraft}
          onRequireLogin={() => setAuthModalMode('login')}
          onBackHome={() => {
            setBookingDraft(loadBookingDraft());
            setPageView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBookingConfirmed={(booking) => {
            setBookingDraft(null);
            showToast(`Đặt vé thành công! Mã đặt chỗ (PNR): ${booking.pnr}`);
          }}
        />
      ) : (
      <div className="min-h-screen flex flex-col bg-white">
        <Header
          user={memberUser}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          onLogout={handleLogout}
          onOpenLookupModal={(mode) => {
            setLookupMode(mode);
          }}
          onOpenSpecialServices={() => setSpecialServicesOpen(true)}
          onOpenAdmin={onOpenAdmin}
        />

        {toast && (
          <div className="fixed top-28 right-4 z-50 bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl shadow-xl border-l-4 border-vj-yellow flex items-center gap-3">
            <span>✈️ {toast}</span>
            <button
              type="button"
              onClick={() => setToast('')}
              className="text-slate-400 hover:text-white font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {emailEnabled && memberUser?.emailVerified === false && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs sm:text-sm text-amber-900">
            Email <strong>{memberUser.email}</strong> chưa xác minh nên bạn chưa nhận được vé qua email.{' '}
            <button
              type="button"
              onClick={() => setAuthModalMode('verify')}
              className="font-bold text-vj-red hover:underline"
            >
              Xác minh ngay
            </button>
          </div>
        )}

        <main className="flex-1">
          <HeroBooking
            airports={airports}
            searchParams={searchParams}
            onSearchParamsChange={setSearchParams}
            onSearchSubmit={handleSearchFlights}
            searching={searching}
            onNotify={showToast}
            bookingDraft={bookingDraft}
            onResumeDraft={handleResumeDraft}
            onDismissDraft={handleDismissDraft}
          />

          <QuickServicesGrid onItemClick={handleSelectService} />

          <PromoBannerCarousel
            onSelectBanner={(banner) =>
              showToast(`Khám phá dịch vụ "${banner.title}" — ${banner.subtitle}`)
            }
          />

          <DailyDealsSection onSelectDeal={handleSelectDestination} />

          <div className="bg-[#F7F8FA] mt-8 pb-6">
            <PromoSection onApplyPromo={handleApplyPromo} />
            <TravelInspirationSection onSelectDestination={handleSelectDestination} />
            <ServicesSection onSelectService={handleSelectService} />
            <ClubBanner onJoinClub={() => setAuthModalMode('register')} />
          </div>
        </main>

        <div id="footer">
          <Footer />
        </div>
        <ScrollToTopButton />
        <FloatingAssistant />

      </div>
      )}

      {/* Chuyến bay của tôi / tra cứu mã đặt chỗ */}
      {lookupMode && (
        <MyBookingsModal
          mode={lookupMode}
          user={memberUser}
          onClose={() => setLookupMode(null)}
          onRequireLogin={() => setAuthModalMode('login')}
          onNotify={showToast}
        />
      )}

      {/* Trang riêng Dịch vụ đặc biệt */}
      {specialServicesOpen && (
        <SpecialServicesPage onClose={() => setSpecialServicesOpen(false)} />
      )}

      {/* Modal đăng nhập / đăng ký dùng chung cho trang chủ và trang đặt vé */}
      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          user={memberUser}
          onUserChange={(user) => {
            saveMember(user);
            showToast('Đã xác minh email. Vé và nhắc lịch bay sẽ được gửi về email này.');
          }}
          onClose={() => setAuthModalMode(null)}
          onAuthSuccess={handleAuthSuccess}
          onOpenAdmin={onOpenAdmin}
        />
      )}
    </LanguageProvider>
  );
}
