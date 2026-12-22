import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8900/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// Gắn token JWT vào mọi request gửi qua Gateway (tách riêng phiên Admin và Khách)
api.interceptors.request.use((config) => {
  const isAdminRoute =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const token = isAdminRoute
    ? localStorage.getItem('adminToken')
    : localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Phiên khách hết hiệu lực (hết hạn, bị khóa, đã đổi mật khẩu ở nơi khác): xóa phiên và báo cho trang chủ
api.interceptors.response.use(undefined, (error) => {
  const isAdminRoute = window.location.pathname.startsWith('/admin');
  const sentToken = error?.config?.headers?.Authorization;
  const current = localStorage.getItem('token');
  if (error?.response?.status === 401 && !isAdminRoute && current && sentToken === `Bearer ${current}`
      && !String(error.config.url).includes('/users/login')) {
    localStorage.removeItem('token');
    localStorage.removeItem('vjMember');
    window.dispatchEvent(new CustomEvent('vivu:session-expired', { detail: getErrorMessage(error) }));
  }
  return Promise.reject(error);
});

export function getErrorMessage(error) {
  return error?.response?.data?.message || error?.message || 'Đã có lỗi xảy ra, vui lòng thử lại.';
}

export const authApi = {
  // Đăng nhập khách hàng: lưu token khách
  login: (email, password) =>
    api.post('/users/login', { email, password }).then((res) => {
      localStorage.setItem('token', res.data.token);
      return res.data.user;
    }),
  // Đăng nhập quản trị: lưu adminToken riêng (không đụng phiên khách)
  adminLogin: (email, password) =>
    api.post('/users/login', { email, password }).then((res) => {
      if (res.data.user?.role === 'ADMIN') {
        localStorage.setItem('adminToken', res.data.token);
      }
      return res.data.user;
    }),
  register: (data) =>
    api.post('/users/register', data).then((res) => {
      localStorage.setItem('token', res.data.token);
      return res.data.user;
    }),
  forgotPassword: (email) => api.post('/users/forgot-password', { email }).then((res) => res.data),
  resetPassword: (email, code, newPassword) =>
    api.post('/users/reset-password', { email, code, newPassword }).then((res) => res.data),
  emailEnabled: () => api.get('/users/email-verification/status').then((res) => res.data.enabled),
  sendVerification: () => api.post('/users/email-verification/send').then((res) => res.data),
  verifyEmail: (code) => api.post('/users/email-verification', { code }).then((res) => res.data),
};

export const userApi = {
  getAll: () => api.get('/users').then((res) => res.data),
  getById: (id) => api.get(`/users/${id}`).then((res) => res.data),
  create: (data) => api.post('/users', data).then((res) => res.data),
  updateStatus: (id, status) => api.patch(`/users/${id}/status`, { status }).then((res) => res.data),
};

export const airportApi = {
  getAll: () => api.get('/airports').then((res) => res.data),
};

export const flightApi = {
  getAll: () => api.get('/flights').then((res) => res.data),
  search: (from, to, date) =>
    api.get('/flights/search', { params: { from, to, date } }).then((res) => res.data),
  searchRange: (from, to, dateFrom, dateTo) =>
    api.get('/flights/search-range', { params: { from, to, dateFrom, dateTo } }).then((res) => res.data),
  // Tạo, sửa, đổi trạng thái, xóa chuyến bay do hãng bay làm ở trang /airline (Gateway chặn các thao tác này ở sàn)
  syncFromAirline: () => api.post('/flights/sync').then((res) => res.data),
  syncStatus: () => api.get('/flights/sync/status').then((res) => res.data),
  // Sàn quyết định giá bán riêng cho từng chuyến (null = quay về công thức chung của sàn)
  updatePlatformPrice: (id, platformPrice) =>
    api.patch(`/flights/${id}/price`, { platformPrice }).then((res) => res.data),
  getSeats: (flightId) => api.get(`/flights/${flightId}/seats`).then((res) => res.data),
  // Giữ chỗ 10 phút chờ thanh toán & kiểm tra trạng thái giữ chỗ
  // Lưu ý: Thay đổi trạng thái ghế trực tiếp do Hãng bay quản lý ở /airline (Gateway chặn PATCH /api/flights/seats/{id}/status)
  holdSeat: (seatId) => api.post(`/flights/seats/${seatId}/hold`).then((res) => res.data),
  getSeatHold: (seatId) => api.get(`/flights/seats/${seatId}/hold`).then((res) => res.data),
  releaseSeat: (seatId) => api.delete(`/flights/seats/${seatId}/hold`),
};

export const pricingApi = {
  getPolicy: () => api.get('/pricing/policy').then((res) => res.data),
  updatePolicy: (data) => api.put('/pricing/policy', data).then((res) => res.data),
};

export const bookingApi = {
  getAll: () => api.get('/bookings').then((res) => res.data),
  quote: (data) => api.post('/bookings/quote', data).then((res) => res.data),
  // Bước 1: Tạo đơn giữ chỗ 10 phút (PENDING_PAYMENT)
  create: (data) => api.post('/bookings', data).then((res) => res.data),
  // Bước 2: Thanh toán trong thời hạn giữ chỗ 10 phút -> CONFIRMED
  pay: (id, data = { paymentMethod: 'CARD' }) =>
    api.post(`/bookings/${id}/pay`, data).then((res) => res.data),
  // Chính sách đổi vé cùng tuyến sang ngày khác cho chuyến bay bị hãng hủy
  getExchangeOptions: (id, date) =>
    api.get(`/bookings/${id}/exchange-options`, { params: date ? { date } : undefined }).then((res) => res.data),
  exchange: (id, data) => api.post(`/bookings/${id}/exchange`, data).then((res) => res.data),
  getById: (id) => api.get(`/bookings/${id}`).then((res) => res.data),
  getByUser: (userId) => api.get(`/bookings/user/${userId}`).then((res) => res.data),
  getByCode: (code) => api.get(`/bookings/code/${encodeURIComponent(code)}`).then((res) => res.data),
  cancel: (id, reason) =>
    api.put(`/bookings/${id}/cancel`, reason ? { reason } : undefined).then((res) => res.data),
  approveRefund: (id, refundReference) =>
    api
      .post(`/bookings/${id}/approve-refund`, refundReference ? { refundReference } : undefined)
      .then((res) => res.data),
};

export const notificationApi = {
  getByUser: (userId) => api.get(`/notifications/user/${userId}`).then((res) => res.data),
  markAsRead: (id) => api.put(`/notifications/${id}/read`).then((res) => res.data),
};

// Tính năng mở rộng: giá tham khảo trên thị trường (tắt mặc định ở backend)
export const priceCompareApi = {
  status: () => api.get('/price-compare/status').then((res) => res.data),
  compare: (from, to, date) =>
    api.get('/price-compare', { params: { from, to, date } }).then((res) => res.data),
};

// Voucher / mã giảm giá của sàn (booking-service)
export const voucherApi = {
  getActive: () => api.get('/vouchers/active').then((res) => res.data),
  validate: (code, orderAmount) =>
    api.post('/vouchers/validate', { code, orderAmount }).then((res) => res.data),
  getAll: () => api.get('/vouchers').then((res) => res.data),
  create: (data) => api.post('/vouchers', data).then((res) => res.data),
  update: (id, data) => api.put(`/vouchers/${id}`, data).then((res) => res.data),
  toggle: (id) => api.patch(`/vouchers/${id}/toggle`).then((res) => res.data),
  remove: (id) => api.delete(`/vouchers/${id}`),
};
