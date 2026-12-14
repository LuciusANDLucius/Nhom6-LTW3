import React, { useEffect, useState } from 'react';
import VietjetHomePage from './pages/customer/VietjetHomePage';
import AdminApp from './pages/admin/AdminApp';
import AirlineApp from './pages/airline/AirlineApp';

const isAdminPath = (pathname) => pathname === '/admin' || pathname.startsWith('/admin/');
const isAirlinePath = (pathname) => pathname === '/airline' || pathname.startsWith('/airline/');

// Điều hướng đơn giản theo đường dẫn: "/" (khách đặt vé), "/admin" (quản trị của sàn) và "/airline" (quản trị của hãng bay)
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
    setPathname(nextPath);
    window.scrollTo(0, 0);
  };

  if (isAirlinePath(pathname)) {
    return <AirlineApp onBackToHome={() => navigate('/')} />;
  }
  if (isAdminPath(pathname)) {
    return <AdminApp onBackToHome={() => navigate('/')} />;
  }
  return <VietjetHomePage onOpenAdmin={() => navigate('/admin')} />;
}
