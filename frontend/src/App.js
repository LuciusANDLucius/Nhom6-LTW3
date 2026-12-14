import React, { useEffect, useState } from 'react';
import VietjetHomePage from './pages/customer/VietjetHomePage';
import AdminApp from './pages/admin/AdminApp';
import AirlineApp from './pages/airline/AirlineApp';
import AirlinePublicCheckInPage from './pages/airline/AirlinePublicCheckInPage';

const isAdminPath = (pathname) => pathname === '/admin' || pathname.startsWith('/admin/');
const isAirlineCheckInPath = (pathname) =>
  pathname === '/airline/checkin' ||
  pathname.startsWith('/airline/checkin/') ||
  pathname === '/checkin' ||
  pathname.startsWith('/checkin/');
const isAirlinePath = (pathname) =>
  !isAirlineCheckInPath(pathname) && (pathname === '/airline' || pathname.startsWith('/airline/'));

// Điều hướng:
// - "/" : khách đặt vé trên Sàn (sàn quyết định giá vé + phí + thuế)
// - "/admin" : quản trị của Sàn bán vé
// - "/airline" : cổng quản trị & điều hành của Hãng bay
// - "/airline/checkin" hoặc "/checkin" : trang Online Check-in chính thức của Hãng bay (không thuộc sàn vé)
export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (nextPath) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath.split('?')[0]);
    window.scrollTo(0, 0);
  };

  if (isAirlineCheckInPath(pathname)) {
    return (
      <AirlinePublicCheckInPage
        onBackToHome={() => navigate('/')}
        onOpenAirlineAdmin={() => navigate('/airline')}
      />
    );
  }
  if (isAirlinePath(pathname)) {
    return (
      <AirlineApp
        onBackToHome={() => navigate('/')}
        onOpenPublicCheckIn={() => navigate('/airline/checkin')}
      />
    );
  }
  if (isAdminPath(pathname)) {
    return <AdminApp onBackToHome={() => navigate('/')} />;
  }
  return <VietjetHomePage onOpenAdmin={() => navigate('/admin')} />;
}
