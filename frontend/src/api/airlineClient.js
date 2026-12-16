import axios from 'axios';

// API riêng của HÃNG BAY (không đi qua api-gateway của sàn):
// - Quản trị / điều hành hãng bay (phân quyền: AIRLINE_ADMIN, FLIGHT_OPERATOR, CHECKIN_STAFF theo stationCode).
// - Đội tàu bay, bảo dưỡng (A-Check/C-Check/AOG), lịch chặng hằng ngày/tháng, OCC (delay dây chuyền, swap, ATD/ATA).
// - Quầy DCS Check-in & Online Check-in của hãng bay (không nằm ở sàn vé).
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

// Token hết hạn hoặc tài khoản bị khóa (trừ chính lần đăng nhập): xóa phiên và báo cho giao diện đăng xuất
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
  me: () =>
    api.get('/auth/me').then((res) => {
      localStorage.setItem(USER_KEY, JSON.stringify(res.data));
      return res.data;
    }),
  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export const airlineApi = {
  airports: () => api.get('/airports').then((res) => res.data),
  // Dashboard tổng quan hãng bay (theo ngày & tháng)
  dashboard: (params) => api.get('/admin/dashboard', { params }).then((res) => res.data),
  // Đội tàu bay công khai & lịch chặng hằng ngày / hằng tháng của từng máy bay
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
  // Quản trị đội tàu bay & lịch bảo dưỡng (CRUD + AOG/MAINTENANCE)
  adminAircraft: () => api.get('/admin/aircraft').then((res) => res.data),
  createAircraft: (data) => api.post('/admin/aircraft', data).then((res) => res.data),
  updateAircraft: (code, data) =>
    api.put(`/admin/aircraft/${encodeURIComponent(code)}`, data).then((res) => res.data),
  changeAircraftStatus: (code, data) =>
    api.patch(`/admin/aircraft/${encodeURIComponent(code)}/status`, data).then((res) => res.data),
  upcomingMaintenance: () => api.get('/admin/aircraft/maintenance').then((res) => res.data),
  aircraftMaintenance: (code) =>
    api.get(`/admin/aircraft/${encodeURIComponent(code)}/maintenance`).then((res) => res.data),
  addMaintenance: (code, data) =>
    api.post(`/admin/aircraft/${encodeURIComponent(code)}/maintenance`, data).then((res) => res.data),
  deleteMaintenance: (id) => api.delete(`/admin/aircraft/maintenance/${id}`).then((res) => res.data),
  // Quản lý chuyến bay, tạo lịch hàng loạt, DRAFT/PUBLISHED, Aircraft Swap & tiến trình khai thác
  flights: (params) => api.get('/admin/flights', { params }).then((res) => res.data),
  createFlight: (data) => api.post('/admin/flights', data).then((res) => res.data),
  batchCreateFlights: (data) => api.post('/admin/flights/batch', data).then((res) => res.data),
  publishFlight: (flightNumber, date) =>
    api.post(`/admin/flights/${encodeURIComponent(flightNumber)}/publish`, null, { params: { date } }).then((res) => res.data),
  deleteDraftFlight: (flightNumber, date) =>
    api.delete(`/admin/flights/${encodeURIComponent(flightNumber)}`, { params: { date } }).then((res) => res.data),
  updateFlight: (flightNumber, date, data) =>
    api.put(`/admin/flights/${encodeURIComponent(flightNumber)}`, data, { params: { date } }).then((res) => res.data),
  swapAircraft: (flightNumber, date, data) =>
    api
      .patch(`/admin/flights/${encodeURIComponent(flightNumber)}/swap-aircraft`, data, { params: { date } })
      .then((res) => res.data),
  changeStatus: (flightNumber, date, data) =>
    api.post(`/admin/flights/${encodeURIComponent(flightNumber)}/status`, data, { params: { date } }).then((res) => res.data),
  updateOperation: (flightNumber, date, data) =>
    api
      .patch(`/admin/flights/${encodeURIComponent(flightNumber)}/operation`, data, { params: { date } })
      .then((res) => res.data),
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
  // Quản lý tài khoản nhân viên, khóa mềm & phân công sân bay (chỉ AIRLINE_ADMIN)
  users: () => api.get('/admin/users').then((res) => res.data),
  createUser: (data) => api.post('/admin/users', data).then((res) => res.data),
  changeRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }).then((res) => res.data),
  changeUserStatus: (id, status) => api.patch(`/admin/users/${id}/status`, { status }).then((res) => res.data),
  changeUserStation: (id, stationCode) =>
    api.put(`/admin/users/${id}/station`, { stationCode }).then((res) => res.data),
  changePassword: (id, password) =>
    api.put(`/admin/users/${id}/password`, { password }).then((res) => res.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((res) => res.data),
  // Giả lập sự cố chaos (chỉ AIRLINE_ADMIN)
  chaosStatus: () => api.get('/admin/chaos').then((res) => res.data),
  configureChaos: (data) => api.post('/admin/chaos', data).then((res) => res.data),
};

// API Check-in & DCS thuộc HÃNG BAY (Online Check-in cho khách + Quầy DCS cho CHECKIN_STAFF / AIRLINE_ADMIN)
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
  // Nghiệp vụ quầy DCS (cần JWT AIRLINE_ADMIN hoặc CHECKIN_STAFF)
  listByFlightOrBooking: (params) => api.get('/admin/checkins', { params }).then((res) => res.data),
  counterCheckIn: (data) => api.post('/admin/checkins/counter', data).then((res) => res.data),
  changeSeat: (id, seatNumber) =>
    api.post(`/admin/checkins/${id}/change-seat`, { seatNumber }).then((res) => res.data),
  markBoarded: (id) => api.post(`/admin/checkins/${id}/board`).then((res) => res.data),
  boardByCode: (boardingPassCode) =>
    api.post('/admin/checkins/board-by-code', { boardingPassCode }).then((res) => res.data),
  offloadBaggage: (id) => api.post(`/admin/checkins/offload-baggage/${id}`).then((res) => res.data),
  flightManifest: (flightNumber, date) =>
    api.get('/admin/checkins/manifest', { params: { flightNumber, date } }).then((res) => res.data),
  closeFlight: (flightNumber, date) =>
    api.post('/admin/checkins/close-flight', null, { params: { flightNumber, date } }).then((res) => res.data),
  cancelCheckIn: (id) => api.post(`/admin/checkins/${id}/cancel`).then((res) => res.data),
};
