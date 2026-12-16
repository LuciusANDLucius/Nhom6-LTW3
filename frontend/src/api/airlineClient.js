import axios from 'axios';

// API riêng của HÃNG BAY (không đi qua api-gateway của sàn):
// - Quản trị / điều hành hãng bay (phân quyền: AIRLINE_ADMIN, FLIGHT_OPERATOR, CHECKIN_STAFF).
// - Đội tàu bay, lịch chặng hằng ngày (tới 10/02/2027), trạng thái delay & tiến trình khai thác bay.
// - Trang Check-in trực tuyến & quầy check-in của hãng bay (không nằm ở sàn vé).
const AIRLINE_API_URL = process.env.REACT_APP_AIRLINE_API_URL || 'http://localhost:8084/v1';
const TOKEN_KEY = 'airlineToken';
const USER_KEY = 'airlineUser';

export const AIRLINE_UNAUTHORIZED_EVENT = 'airline-unauthorized';

const api = axios.create({
  baseURL: AIRLINE_API_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Token hết hạn hoặc bị từ chối (trừ chính lần đăng nhập): xóa phiên và báo cho giao diện đăng xuất
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error?.config?.url || '';
    if (error?.response?.status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new Event(AIRLINE_UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  }
);

export function getAirlineError(error) {
  if (!error?.response) {
    return `Không kết nối được airline-api (${AIRLINE_API_URL}). Hãy kiểm tra service đã chạy chưa.`;
  }
  return error.response.data?.message || error.message || 'Đã có lỗi xảy ra, vui lòng thử lại.';
}

export const airlineAuth = {
  currentUser() {
    try {
      if (!localStorage.getItem(TOKEN_KEY)) return null;
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  },
  login: (email, password) =>
    api.post('/auth/login', { email, password }).then((res) => {
      localStorage.setItem(TOKEN_KEY, res.data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
      return res.data.user;
    }),
  me: () => api.get('/auth/me').then((res) => res.data),
  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export const airlineApi = {
  airports: () => api.get('/airports').then((res) => res.data),
  // Dashboard tổng quan hãng bay (theo ngày & tháng)
  dashboard: (params) => api.get('/admin/dashboard', { params }).then((res) => res.data),
  // Đội tàu bay và lịch chặng hằng ngày / hằng tháng của từng máy bay (delay, tiến trình khai thác)
  aircraft: (date) =>
    api.get('/aircraft', { params: date ? { date } : undefined }).then((res) => res.data),
  aircraftSchedule: (aircraftCode, date) =>
    api
      .get(`/aircraft/${encodeURIComponent(aircraftCode)}/schedule`, {
        params: date ? { date } : undefined,
      })
      .then((res) => res.data),
  aircraftMonthlySchedule: (aircraftCode, month) =>
    api
      .get(`/aircraft/${encodeURIComponent(aircraftCode)}/schedule/monthly`, {
        params: month ? { month } : undefined,
      })
      .then((res) => res.data),
  // Quản lý chuyến bay & tiến trình khai thác (AIRLINE_ADMIN / FLIGHT_OPERATOR)
  flights: (params) => api.get('/admin/flights', { params }).then((res) => res.data),
  createFlight: (data) => api.post('/admin/flights', data).then((res) => res.data),
  updateFlight: (flightNumber, date, data) =>
    api.put(`/admin/flights/${flightNumber}`, data, { params: { date } }).then((res) => res.data),
  changeStatus: (flightNumber, date, data) =>
    api.post(`/admin/flights/${flightNumber}/status`, data, { params: { date } }).then((res) => res.data),
  updateOperation: (flightNumber, date, data) =>
    api.patch(`/admin/flights/${flightNumber}/operation`, data, { params: { date } }).then((res) => res.data),
  // Quản lý tồn kho & trạng thái ghế thuộc Hãng bay (chỉ AIRLINE_ADMIN / FLIGHT_OPERATOR được đổi trạng thái)
  flightSeats: (flightNumber, date) =>
    api.get(`/admin/flights/${encodeURIComponent(flightNumber)}/seats`, { params: { date } }).then((res) => res.data),
  updateSeatStatus: (flightNumber, date, seatNumber, status) =>
    api
      .patch(
        `/admin/flights/${encodeURIComponent(flightNumber)}/seats/${encodeURIComponent(seatNumber)}/status`,
        { status },
        { params: { date } }
      )
      .then((res) => res.data),
  // Nhật ký thao tác (AIRLINE_ADMIN / FLIGHT_OPERATOR)
  audit: () => api.get('/admin/audit').then((res) => res.data),
  // Quản lý tài khoản nhân viên & phân quyền vai trò (chỉ AIRLINE_ADMIN)
  users: () => api.get('/admin/users').then((res) => res.data),
  createUser: (data) => api.post('/admin/users', data).then((res) => res.data),
  changeRole: (id, role) =>
    api.put(`/admin/users/${id}/role`, { role }).then((res) => res.data),
  changePassword: (id, password) =>
    api.put(`/admin/users/${id}/password`, { password }).then((res) => res.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((res) => res.data),
  // Giả lập sự cố chaos (chỉ AIRLINE_ADMIN)
  chaosStatus: () => api.get('/admin/chaos').then((res) => res.data),
  configureChaos: (data) => api.post('/admin/chaos', data).then((res) => res.data),
};

// API Check-in thuộc HÃNG BAY (cả Online Check-in cho khách và Quầy Check-in cho CHECKIN_STAFF / AIRLINE_ADMIN)
export const airlineCheckInApi = {
  lookup: (bookingCode, lastName) =>
    api.post('/checkin/lookup', { bookingCode, lastName }).then((res) => res.data),
  seats: (flightNumber, date) =>
    api.get('/checkin/seats', { params: { flightNumber, date } }).then((res) => res.data),
  onlineCheckIn: (data) => api.post('/checkin', data).then((res) => res.data),
  boardingPass: (bookingCode, lastName) =>
    api
      .get(`/checkin/boarding-pass/${encodeURIComponent(bookingCode)}`, { params: { lastName } })
      .then((res) => res.data),
  // Nghiệp vụ nhân viên quầy hãng (cần JWT AIRLINE_ADMIN hoặc CHECKIN_STAFF)
  listByFlightOrBooking: (params) => api.get('/admin/checkins', { params }).then((res) => res.data),
  counterCheckIn: (data) => api.post('/admin/checkins/counter', data).then((res) => res.data),
  markBoarded: (id) => api.post(`/admin/checkins/${id}/board`).then((res) => res.data),
  cancelCheckIn: (id) => api.post(`/admin/checkins/${id}/cancel`).then((res) => res.data),
};
