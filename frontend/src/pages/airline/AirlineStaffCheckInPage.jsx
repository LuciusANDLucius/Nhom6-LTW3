import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, airlineCheckInApi, getAirlineError } from '../../api/airlineClient';
import {
  IconAlert,
  IconCheck,
  IconCheckCircle,
  IconClock,
  IconClose,
  IconExternal,
  IconFile,
  IconLock,
  IconPlane,
  IconRefresh,
  IconSearch,
  IconSeat,
  IconShield,
  IconTicket,
  IconUsers,
} from '../../components/adminIcons';
import { Badge, EmptyRow, Notice, StatCard, StatusBadge } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';

const todayIso = () => new Date().toLocaleDateString('sv-SE');

const SSR_OPTIONS = [
  { id: 'NONE', label: 'Không có yêu cầu đặc biệt' },
  { id: 'WCHR', label: 'WCHR · Hỗ trợ xe lăn' },
  { id: 'UMNR', label: 'UMNR · Trẻ em đi một mình' },
  { id: 'PREG', label: 'PREG · Phụ nữ mang thai' },
];

const allowanceByFare = (fareClass) => {
  switch ((fareClass || '').toLowerCase()) {
    case 'business':
      return 40;
    case 'premium':
      return 30;
    case 'deluxe':
      return 20;
    default:
      return 0;
  }
};

// Modal Check-in tại quầy DCS (cân hành lý, tự tính phí quá cước, chọn SSR, chọn/đổi ghế, xác minh CCCD)
function CounterCheckInModal({ rec, availableSeats, busy, onSubmit, onClose }) {
  const allowance = allowanceByFare(rec.fareClass);
  const [bagCount, setBagCount] = useState(rec.checkedBaggageCount || 0);
  const [weightKg, setWeightKg] = useState(rec.checkedBaggageWeightKg || 0);
  const [ssr, setSsr] = useState(rec.specialServiceCode || 'NONE');
  const [seatNumber, setSeatNumber] = useState(rec.seatNumber || '');
  const [idVerified, setIdVerified] = useState(true);

  const effectiveWeight = bagCount > 0 ? Math.max(0, Number(weightKg) || 0) : 0;
  const excessKg = Math.max(0, effectiveWeight - allowance);
  const excessFee = Math.ceil(excessKg) * 50000;

  const requiredCabin = (rec.fareClass || '').toLowerCase() === 'business' ? 'BUSINESS' : 'ECONOMY';
  const cabinSeats = availableSeats.filter((s) => s.status === 'AVAILABLE' && s.seatClass === requiredCabin);

  const handleBagCountChange = (val) => {
    const n = Math.max(0, Math.min(5, Number.parseInt(val, 10) || 0));
    setBagCount(n);
    if (n === 0) setWeightKg(0);
    else if (weightKg === 0) setWeightKg(Math.min(20, n * 15));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!idVerified) return;
    onSubmit({
      bookingCode: rec.bookingCode,
      checkinRecordId: rec.id,
      checkedBaggageCount: bagCount,
      checkedBaggageWeightKg: effectiveWeight,
      specialServiceCode: ssr,
      seatNumber: seatNumber || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-1 flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-vj-red">
              <IconTicket className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Làm thủ tục Check-in quầy (DCS)</h3>
              <p className="text-xs text-slate-500">
                {rec.passengerName} · PNR <strong className="text-vj-red">{rec.bookingCode}</strong> · {rec.flightNumber} ({rec.from}→{rec.to})
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                CCCD / Hộ chiếu: <strong className="font-mono text-slate-900">{rec.idNumber}</strong>
              </span>
              <span>
                Hạng vé: <strong className="uppercase text-slate-900">{rec.fareClass || 'eco'}</strong> · Miễn cước:{' '}
                <strong className="text-emerald-700">{allowance} kg</strong>
              </span>
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2 font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={idVerified}
                onChange={(e) => setIdVerified(e.target.checked)}
                className="accent-vj-red"
              />
              <span>Đã đối chiếu giấy tờ tùy thân (CCCD / Hộ chiếu) trùng khớp hành khách</span>
            </label>
          </div>

          {/* Cân hành lý & quá cước */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="adm-label">Số kiện hành lý ký gửi</label>
              <input
                type="number"
                min="0"
                max="5"
                value={bagCount}
                onChange={(e) => handleBagCountChange(e.target.value)}
                className="adm-input w-full"
              />
            </div>
            <div>
              <label className="adm-label">Tổng cân nặng (kg)</label>
              <input
                type="number"
                min="0"
                max="150"
                step="0.5"
                disabled={bagCount === 0}
                value={bagCount === 0 ? 0 : weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="adm-input w-full disabled:bg-slate-100"
              />
            </div>
          </div>

          {bagCount > 0 && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                excessFee > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {excessFee > 0 ? (
                <div className="flex items-center justify-between">
                  <span>
                    Quá cước <strong>{excessKg.toFixed(1)} kg</strong> (đơn giá 50.000đ/kg):
                  </span>
                  <strong className="text-sm text-vj-red">{formatMoney(excessFee)}</strong>
                </div>
              ) : (
                <span>
                  Trong định mức miễn cước ({effectiveWeight} / {allowance} kg). Hệ thống sẽ tự sinh mã thẻ hành lý (Bag Tag).
                </span>
              )}
            </div>
          )}

          {/* Dịch vụ đặc biệt & Ghế */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="adm-label">Hỗ trợ đặc biệt (SSR)</label>
              <select value={ssr} onChange={(e) => setSsr(e.target.value)} className="adm-input w-full">
                {SSR_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="adm-label">
                Số ghế ({requiredCabin === 'BUSINESS' ? 'Thương gia' : 'Phổ thông'})
              </label>
              <select value={seatNumber} onChange={(e) => setSeatNumber(e.target.value)} className="adm-input w-full">
                {rec.seatNumber ? (
                  <option value={rec.seatNumber}>Giữ ghế hiện tại ({rec.seatNumber})</option>
                ) : (
                  <option value="">Tự động gán ghế trống</option>
                )}
                {cabinSeats.map((s) => (
                  <option key={s.seatNumber} value={s.seatNumber}>
                    {s.seatNumber} ({s.seatClass})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} className="adm-btn-ghost px-4 py-2 text-sm">
              Hủy
            </button>
            <button
              type="submit"
              disabled={busy || !idVerified}
              className="rounded-lg bg-vj-red px-4 py-2 text-sm font-semibold text-white hover:bg-vj-redDark disabled:opacity-50"
            >
              {busy ? 'Đang cấp thẻ...' : 'Hoàn tất Check-in & Cấp Boarding Pass'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Modal đổi ghế nhanh tại quầy
function ChangeSeatModal({ rec, availableSeats, busy, onSubmit, onClose }) {
  const requiredCabin = (rec.fareClass || '').toLowerCase() === 'business' ? 'BUSINESS' : 'ECONOMY';
  const cabinSeats = availableSeats.filter((s) => s.status === 'AVAILABLE' && s.seatClass === requiredCabin);
  const [seatNumber, setSeatNumber] = useState(cabinSeats[0]?.seatNumber || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!seatNumber) return;
    onSubmit(seatNumber);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">Đổi ghế tại quầy · {rec.passengerName}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-slate-500">
          Ghế hiện tại: <strong>{rec.seatNumber || 'Chưa gán'}</strong> · Hạng{' '}
          <strong>{requiredCabin === 'BUSINESS' ? 'Thương gia' : 'Phổ thông'}</strong>. Ghế cũ sẽ tự nhả về trống và đồng bộ sang Sàn.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="adm-label">Chọn ghế trống mới</label>
            <select required value={seatNumber} onChange={(e) => setSeatNumber(e.target.value)} className="adm-input w-full">
              {cabinSeats.length === 0 && <option value="">Hết ghế trống hạng này</option>}
              {cabinSeats.map((s) => (
                <option key={s.seatNumber} value={s.seatNumber}>
                  Ghế {s.seatNumber} ({s.seatClass})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} className="adm-btn-ghost px-4 py-2 text-sm">
              Hủy
            </button>
            <button type="submit" disabled={busy || !seatNumber} className="adm-btn-primary px-4 py-2 text-sm">
              {busy ? 'Đang đổi...' : 'Xác nhận đổi ghế'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Quầy thủ tục Check-in & DCS thuộc HÃNG BAY (dành cho CHECKIN_STAFF theo sân bay và AIRLINE_ADMIN)
export default function AirlineStaffCheckInPage({ user }) {
  const [date, setDate] = useState(todayIso);
  const [flights, setFlights] = useState([]);
  const [flightNumber, setFlightNumber] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [scanCode, setScanCode] = useState('');
  const [records, setRecords] = useState([]);
  const [flightSeats, setFlightSeats] = useState([]);
  const [manifestData, setManifestData] = useState(null);
  const [ppbmAlert, setPpbmAlert] = useState(null); // { message, unloadedBaggagePassengers }
  const [showManifestModal, setShowManifestModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [boardingPass, setBoardingPass] = useState(null);
  const [checkInTarget, setCheckInTarget] = useState(null);
  const [changeSeatTarget, setChangeSeatTarget] = useState(null);

  const stationScope =
    user?.role === 'CHECKIN_STAFF' && user?.stationCode && user.stationCode !== 'ALL' ? user.stationCode : null;

  useEffect(() => {
    airlineApi
      .flights({ date })
      .then((list) => {
        const published = (list || []).filter((f) => f.publishStatus !== 'DRAFT');
        const scoped = stationScope ? published.filter((f) => f.from === stationScope) : published;
        setFlights(scoped);
        setFlightNumber((prev) => {
          if (prev && scoped.some((f) => f.flightNumber === prev)) return prev;
          return scoped[0]?.flightNumber || '';
        });
      })
      .catch(() => setFlights([]));
  }, [date, stationScope]);

  const loadManifest = useCallback(async () => {
    const code = bookingCode.trim().toUpperCase();
    if (!code && !flightNumber) {
      setRecords([]);
      setManifestData(null);
      return;
    }
    setLoading(true);
    try {
      const params = code ? { bookingCode: code } : { flightNumber, date };
      const list = await airlineCheckInApi.listByFlightOrBooking(params);
      setRecords(list || []);
      if (!code && flightNumber) {
        airlineCheckInApi
          .flightManifest(flightNumber, date)
          .then(setManifestData)
          .catch(() => setManifestData(null));
      } else {
        setManifestData(null);
      }
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [bookingCode, flightNumber, date]);

  useEffect(() => {
    setPpbmAlert(null);
    loadManifest();
  }, [loadManifest]);

  const openCounterModal = async (rec) => {
    setCheckInTarget(rec);
    try {
      const seats = await airlineApi.flightSeats(rec.flightNumber, rec.flightDate);
      setFlightSeats(seats || []);
    } catch {
      setFlightSeats([]);
    }
  };

  const openChangeSeatModal = async (rec) => {
    setChangeSeatTarget(rec);
    try {
      const seats = await airlineApi.flightSeats(rec.flightNumber, rec.flightDate);
      setFlightSeats(seats || []);
    } catch {
      setFlightSeats([]);
    }
  };

  const handleCounterCheckIn = async (payload) => {
    setBusyId(payload.checkinRecordId);
    try {
      const res = await airlineCheckInApi.counterCheckIn(payload);
      const issued = res?.[0];
      setCheckInTarget(null);
      setNotice({
        type: 'success',
        text: `Đã hoàn tất check-in quầy cho ${issued?.passengerName || 'hành khách'}. Thẻ: ${issued?.boardingPassCode || '—'}${
          issued?.bagTagCode ? ` · Bag Tag: ${issued.bagTagCode}` : ''
        }.`,
      });
      if (issued) setBoardingPass(issued);
      await loadManifest();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleChangeSeat = async (seatNumber) => {
    if (!changeSeatTarget) return;
    setBusyId(changeSeatTarget.id);
    try {
      const updated = await airlineCheckInApi.changeSeat(changeSeatTarget.id, seatNumber);
      setChangeSeatTarget(null);
      setNotice({
        type: 'success',
        text: `Đã đổi ghế cho ${updated.passengerName} sang ghế ${updated.seatNumber} và đồng bộ sang Sàn.`,
      });
      await loadManifest();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleBoard = async (rec) => {
    setBusyId(rec.id);
    try {
      await airlineCheckInApi.markBoarded(rec.id);
      setNotice({ type: 'success', text: `Đã xác nhận ${rec.passengerName} lên máy bay (ghế ${rec.seatNumber}).` });
      await loadManifest();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickScanBoard = async (e) => {
    e.preventDefault();
    const code = scanCode.trim().toUpperCase();
    if (!code) return;
    setBusyId('scan');
    try {
      const res = await airlineCheckInApi.boardByCode(code);
      setScanCode('');
      setNotice({
        type: 'success',
        text: `Quét thẻ thành công: ${res.passengerName} (ghế ${res.seatNumber}, ${res.flightNumber}) → ĐÃ LÊN TÀU BAY.`,
      });
      await loadManifest();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleOffloadBaggage = async (rec) => {
    setBusyId(rec.id);
    try {
      await airlineCheckInApi.offloadBaggage(rec.id);
      setNotice({
        type: 'warning',
        text: `Đã xác nhận bốc dỡ hành lý ${rec.bagTagCode || ''} của hành khách No-show ${rec.passengerName} khỏi hầm tàu.`,
      });
      setPpbmAlert((prev) =>
        prev
          ? {
              ...prev,
              unloadedBaggagePassengers: prev.unloadedBaggagePassengers.filter((p) => p.id !== rec.id),
            }
          : null
      );
      await loadManifest();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleCloseFlight = async () => {
    if (!flightNumber) return;
    setBusyId('close-flight');
    try {
      const res = await airlineCheckInApi.closeFlight(flightNumber, date);
      setManifestData(res);
      if (res.blockedByBaggage) {
        setPpbmAlert({
          message: res.message,
          unloadedBaggagePassengers: res.unloadedBaggagePassengers || [],
        });
        setNotice({ type: 'error', text: res.message });
      } else {
        setPpbmAlert(null);
        setShowManifestModal(true);
        setNotice({ type: 'success', text: res.message });
        await loadManifest();
      }
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelCheckIn = async (rec) => {
    if (!window.confirm(`Hủy trạng thái check-in của ${rec.passengerName} (${rec.bookingCode})?`)) return;
    setBusyId(rec.id);
    try {
      await airlineCheckInApi.cancelCheckIn(rec.id);
      setNotice({ type: 'warning', text: `Đã hủy check-in của ${rec.passengerName}.` });
      await loadManifest();
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const exportManifestCsv = () => {
    if (!manifestData?.manifest?.length) return;
    const headers = [
      'SEQ',
      'PNR',
      'HoTen',
      'CCCD_Passport',
      'Ghe',
      'HangVe',
      'TrangThai',
      'BoardingPass',
      'SoKien',
      'CanNangKg',
      'BagTag',
      'PhiQuaCuoc',
      'SSR',
      'BocDoHanhLy',
    ];
    const rows = manifestData.manifest.map((r) => [
      r.sequenceNumber || '',
      r.bookingCode,
      `"${(r.passengerName || '').replace(/"/g, '""')}"`,
      r.idNumber,
      r.seatNumber || '',
      r.fareClass || '',
      r.checkinStatus,
      r.boardingPassCode || '',
      r.checkedBaggageCount,
      r.checkedBaggageWeightKg || 0,
      r.bagTagCode || '',
      r.excessBaggageFee || 0,
      r.specialServiceCode || 'NONE',
      r.baggageOffloaded ? 'YES' : 'NO',
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FinalManifest-${manifestData.flightNumber}-${manifestData.flightDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const active = useMemo(() => records.filter((r) => r.ticketStatus === 'ACTIVE'), [records]);
  const checkedInCount = active.filter((r) => r.checkinStatus === 'CHECKED_IN').length;
  const boardedCount = active.filter((r) => r.checkinStatus === 'BOARDED').length;
  const notYetCount = active.filter((r) => r.checkinStatus === 'NOT_CHECKED_IN').length;
  const totalBags = active.filter((r) => !r.baggageOffloaded).reduce((s, r) => s + (r.checkedBaggageCount || 0), 0);
  const totalWeight = active
    .filter((r) => !r.baggageOffloaded)
    .reduce((s, r) => s + Number(r.checkedBaggageWeightKg || 0), 0);
  const isFlightClosed = Boolean(manifestData?.closed);

  return (
    <div className="space-y-5">
      {notice && (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      {stationScope && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
          <IconShield className="h-4 w-4 text-amber-600" />
          <span>
            Phạm vi phân quyền sân bay: tài khoản của bạn được gán trực quầy tại <strong>{stationScope}</strong> (chỉ thao tác các chuyến khởi hành từ {stationScope}).
          </span>
        </div>
      )}

      {/* Cảnh báo đỏ An ninh hàng không (PPBM): Khách No-show có hành lý ký gửi chưa bốc dỡ */}
      {ppbmAlert && ppbmAlert.unloadedBaggagePassengers?.length > 0 && (
        <div className="rounded-2xl border-2 border-red-400 bg-red-50 p-4 shadow-md">
          <div className="flex items-start gap-3">
            <IconAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
            <div className="flex-1">
              <div className="text-sm font-extrabold text-red-900">
                CHẶN CHỐT CHUYẾN — CẢNH BÁO AN NINH HÀNG KHÔNG (PPBM)
              </div>
              <p className="mt-0.5 text-xs text-red-800">{ppbmAlert.message}</p>
              <div className="mt-3 space-y-2">
                {ppbmAlert.unloadedBaggagePassengers.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs"
                  >
                    <div>
                      <strong className="text-slate-900">{p.passengerName}</strong> ({p.bookingCode} · Ghế{' '}
                      <strong>{p.seatNumber}</strong>) — Hành lý: <strong>{p.checkedBaggageCount} kiện</strong> (
                      {p.checkedBaggageWeightKg} kg) · Bag Tag:{' '}
                      <code className="rounded bg-red-100 px-1.5 py-0.5 font-bold text-red-800">
                        {p.bagTagCode || 'N/A'}
                      </code>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleOffloadBaggage(p)}
                      className="adm-btn-danger text-xs"
                    >
                      Xác nhận đã bốc dỡ hành lý (Offload)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          icon={<IconUsers className="h-5 w-5" />}
          label="Hành khách hiệu lực"
          value={active.length}
          sub={`Tổng ${records.length} hồ sơ đồng bộ`}
        />
        <StatCard icon={<IconClock className="h-5 w-5" />} tone="amber" label="Chưa check-in" value={notYetCount} />
        <StatCard
          icon={<IconTicket className="h-5 w-5" />}
          tone="sky"
          label="Đã check-in"
          value={checkedInCount}
          sub={`Hành lý: ${totalBags} kiện (${totalWeight.toFixed(1)} kg)`}
        />
        <StatCard
          icon={<IconPlane className="h-5 w-5" />}
          tone="green"
          label="Đã lên máy bay"
          value={boardedCount}
          sub={isFlightClosed ? 'Chuyến đã chốt sổ (CLOSED)' : 'Cửa khởi hành đang mở'}
        />
      </div>

      {/* Bộ lọc chuyến bay / PNR & Chốt chuyến */}
      <div className="adm-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setBookingCode('');
                setDate(e.target.value);
              }}
              className="adm-input"
            />
            <select
              value={flightNumber}
              onChange={(e) => {
                setBookingCode('');
                setFlightNumber(e.target.value);
              }}
              className="adm-input min-w-[260px]"
            >
              <option value="">-- Chọn chuyến bay --</option>
              {flights.map((f) => (
                <option key={f.flightId} value={f.flightNumber}>
                  {f.flightNumber} ({f.from} → {f.to} · {(f.departureTime || '').slice(11, 16)} · {f.aircraftCode || ''})
                  {f.flightClosed ? ' [ĐÃ CHỐT]' : ''}
                </option>
              ))}
            </select>
            <span className="text-xs font-semibold text-slate-400">hoặc</span>
            <input
              type="text"
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
              placeholder="Tra mã PNR (VD: BK...)..."
              className="adm-input w-44 uppercase"
            />
            <button type="button" onClick={loadManifest} disabled={loading} className="adm-btn-primary">
              <IconSearch className="h-3.5 w-3.5" />
              <span>{loading ? 'Đang tải...' : 'Tra cứu'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {flightNumber && !bookingCode && (
              <>
                {isFlightClosed ? (
                  <button
                    type="button"
                    onClick={() => setShowManifestModal(true)}
                    className="adm-btn-info"
                  >
                    <IconFile className="h-3.5 w-3.5" />
                    <span>Xem Final Manifest</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === 'close-flight'}
                    onClick={handleCloseFlight}
                    className="adm-btn-warn"
                  >
                    <IconLock className="h-3.5 w-3.5" />
                    <span>{busyId === 'close-flight' ? 'Đang kiểm tra PPBM...' : 'Chốt chuyến (Flight Close)'}</span>
                  </button>
                )}
              </>
            )}
            <a href="/airline/checkin" className="adm-btn-ghost text-xs">
              <span>Online Check-in khách</span>
              <IconExternal className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Thanh quét nhanh Boarding Pass tại cửa khởi hành */}
        <form
          onSubmit={handleQuickScanBoard}
          className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <IconCheckCircle className="h-4 w-4 text-emerald-600" />
            Quét nhanh cửa khởi hành (Boarding Gate):
          </span>
          <input
            type="text"
            value={scanCode}
            onChange={(e) => setScanCode(e.target.value.toUpperCase())}
            placeholder="Nhập / quét mã Boarding Pass (VD: BP-VV101-BK123-001) rồi Enter..."
            className="adm-input min-w-[260px] flex-1 bg-white font-mono text-xs uppercase"
          />
          <button type="submit" disabled={busyId === 'scan' || !scanCode.trim()} className="adm-btn-ok">
            <IconCheck className="h-3.5 w-3.5" />
            <span>Xác nhận lên tàu</span>
          </button>
        </form>
      </div>

      {/* Bảng danh sách hành khách */}
      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Mã PNR</th>
                <th>Hành khách / CCCD / SSR</th>
                <th>Chuyến & Ghế</th>
                <th>Vé / Check-in</th>
                <th>Boarding Pass</th>
                <th>Hành lý / Bag Tag / Quá cước</th>
                <th className="text-right">Thao tác quầy DCS</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap font-extrabold text-vj-red">{r.bookingCode}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-900">
                      <span>{r.passengerName}</span>
                      {r.specialServiceCode && r.specialServiceCode !== 'NONE' && (
                        <Badge tone="indigo">{r.specialServiceCode}</Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      CCCD/PP: <span className="font-mono">{r.idNumber}</span> · Hạng{' '}
                      <span className="uppercase">{r.fareClass || 'eco'}</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap text-xs">
                    <div className="font-bold text-slate-800">
                      {r.flightNumber} ({r.from} → {r.to})
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-slate-500">
                      {r.seatNumber ? (
                        <span>
                          Ghế <strong className="text-slate-900">{r.seatNumber}</strong>
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-600">Chưa gán ghế</span>
                      )}
                      {r.ticketStatus === 'ACTIVE' && r.checkinStatus !== 'BOARDED' && !isFlightClosed && (
                        <button
                          type="button"
                          onClick={() => openChangeSeatModal(r)}
                          className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 hover:bg-sky-100"
                        >
                          <IconSeat className="h-3 w-3" />
                          Đổi ghế
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap">
                    <div className="space-y-1">
                      <div>
                        <StatusBadge status={r.ticketStatus} />
                      </div>
                      <div>
                        <StatusBadge status={r.checkinStatus} />
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap text-xs">
                    {r.boardingPassCode ? (
                      <button
                        type="button"
                        onClick={() => setBoardingPass(r)}
                        className="font-mono font-bold text-sky-700 hover:underline"
                      >
                        {r.boardingPassCode}
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                    {r.gate && (
                      <div className="text-[11px] text-slate-500">
                        Cổng {r.gate} {r.sequenceNumber ? `· SEQ #${r.sequenceNumber}` : ''}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-xs text-slate-600">
                    <div>
                      <strong>{r.checkedBaggageCount}</strong> kiện ·{' '}
                      <strong>{Number(r.checkedBaggageWeightKg || 0).toFixed(1)} kg</strong>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      {r.bagTagCode && <Badge tone="blue">{r.bagTagCode}</Badge>}
                      {r.excessBaggageFee > 0 && (
                        <Badge tone="amber">Quá cước {formatMoney(r.excessBaggageFee)}</Badge>
                      )}
                      {r.baggageOffloaded && <Badge tone="red">Đã bốc dỡ</Badge>}
                      {r.checkinChannel && <Badge tone="gray">{r.checkinChannel}</Badge>}
                    </div>
                  </td>
                  <td className="space-x-1 whitespace-nowrap text-right">
                    {r.ticketStatus === 'ACTIVE' && r.checkinStatus === 'NOT_CHECKED_IN' && !isFlightClosed && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => openCounterModal(r)}
                        className="adm-btn-primary"
                      >
                        Check-in quầy
                      </button>
                    )}
                    {r.ticketStatus === 'ACTIVE' && r.checkinStatus === 'CHECKED_IN' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleBoard(r)}
                          className="adm-btn-ok"
                        >
                          <IconCheck className="h-3.5 w-3.5" />
                          <span>Lên tàu</span>
                        </button>
                        {r.checkedBaggageCount > 0 && !r.baggageOffloaded && (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleOffloadBaggage(r)}
                            className="adm-btn-danger"
                            title="Bốc dỡ hành lý khỏi hầm tàu cho khách No-show"
                          >
                            Bốc dỡ HL
                          </button>
                        )}
                        {!isFlightClosed && (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleCancelCheckIn(r)}
                            className="adm-btn-warn"
                          >
                            Hủy CI
                          </button>
                        )}
                      </>
                    )}
                    {r.checkinStatus === 'BOARDED' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <IconCheckCircle className="h-4 w-4" />
                        Đã lên tàu
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {records.length === 0 && !loading && (
                <EmptyRow
                  colSpan={7}
                  icon={<IconTicket className="h-5 w-5" />}
                  text="Chưa có hành khách nào cho chuyến / mã đặt chỗ này (vé thanh toán trên sàn sẽ tự đồng bộ qua RabbitMQ)."
                />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Counter Check-in */}
      {checkInTarget && (
        <CounterCheckInModal
          rec={checkInTarget}
          availableSeats={flightSeats}
          busy={busyId === checkInTarget.id}
          onSubmit={handleCounterCheckIn}
          onClose={() => setCheckInTarget(null)}
        />
      )}

      {/* Modal Đổi ghế tại quầy */}
      {changeSeatTarget && (
        <ChangeSeatModal
          rec={changeSeatTarget}
          availableSeats={flightSeats}
          busy={busyId === changeSeatTarget.id}
          onSubmit={handleChangeSeat}
          onClose={() => setChangeSeatTarget(null)}
        />
      )}

      {/* Modal Final Passenger Manifest */}
      {showManifestModal && manifestData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-vj-red">
                  Vi Vu Air · Final Passenger Manifest (DCS)
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Chuyến {manifestData.flightNumber} ({manifestData.from} → {manifestData.to}) · {manifestData.flightDate}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tàu bay: <strong>{manifestData.aircraftCode || '—'}</strong> · Cổng:{' '}
                  <strong>{manifestData.gate || '—'}</strong> · Chốt lúc:{' '}
                  <strong>{manifestData.flightClosedAt ? formatDateTime(manifestData.flightClosedAt) : '—'}</strong> bởi{' '}
                  <strong>{manifestData.flightClosedBy || '—'}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowManifestModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <div className="my-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-slate-500">Tổng đặt / Lên tàu</div>
                <div className="mt-1 text-lg font-extrabold text-slate-900">
                  {manifestData.totalBoarded} / {manifestData.totalBooked}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-slate-500">No-show (Không lên tàu)</div>
                <div className="mt-1 text-lg font-extrabold text-amber-700">{manifestData.totalNoShow}</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-slate-500">Hành lý trên tàu</div>
                <div className="mt-1 text-lg font-extrabold text-sky-700">
                  {manifestData.totalBaggagePieces} kiện · {manifestData.totalBaggageWeightKg} kg
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-slate-500">Quá cước / SSR</div>
                <div className="mt-1 text-lg font-extrabold text-emerald-700">
                  {formatMoney(manifestData.totalExcessBaggageFee)} · {manifestData.specialServiceCount} SSR
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="adm-table text-xs">
                <thead>
                  <tr>
                    <th>SEQ</th>
                    <th>PNR</th>
                    <th>Hành khách</th>
                    <th>Ghế</th>
                    <th>Trạng thái</th>
                    <th>Hành lý / Bag Tag</th>
                    <th>SSR</th>
                  </tr>
                </thead>
                <tbody>
                  {(manifestData.manifest || []).map((r) => (
                    <tr key={r.id}>
                      <td className="font-mono font-bold">#{r.sequenceNumber || '—'}</td>
                      <td className="font-bold text-vj-red">{r.bookingCode}</td>
                      <td>
                        <div className="font-semibold text-slate-900">{r.passengerName}</div>
                        <div className="text-[10px] text-slate-500">{r.idNumber}</div>
                      </td>
                      <td className="font-bold">{r.seatNumber || '—'}</td>
                      <td>
                        <StatusBadge status={r.checkinStatus} />
                      </td>
                      <td>
                        {r.checkedBaggageCount} kiện ({r.checkedBaggageWeightKg || 0}kg)
                        {r.bagTagCode ? ` · ${r.bagTagCode}` : ''}
                        {r.baggageOffloaded ? ' [ĐÃ BỐC DỠ]' : ''}
                      </td>
                      <td>{r.specialServiceCode !== 'NONE' ? <Badge tone="indigo">{r.specialServiceCode}</Badge> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={exportManifestCsv} className="adm-btn-info">
                <IconFile className="h-4 w-4" />
                <span>Xuất file CSV</span>
              </button>
              <button type="button" onClick={() => window.print()} className="adm-btn-ghost">
                <span>In Manifest</span>
              </button>
              <button type="button" onClick={() => setShowManifestModal(false)} className="adm-btn-primary">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Thẻ lên máy bay (Boarding Pass) */}
      {boardingPass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="bg-gradient-to-r from-vj-red to-orange-500 px-6 py-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-widest opacity-85">Vi Vu Air · Boarding Pass</div>
                  <div className="text-xl font-extrabold">{boardingPass.flightNumber}</div>
                </div>
                <span className="rounded-lg bg-white/20 px-3 py-1 font-mono text-xs font-bold">
                  {boardingPass.boardingPassCode}
                </span>
              </div>
            </div>
            <div className="space-y-4 p-6 text-sm">
              <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-4">
                <div>
                  <div className="text-2xl font-extrabold text-slate-900">{boardingPass.from}</div>
                  <div className="text-[11px] text-slate-500">Khởi hành</div>
                </div>
                <IconPlane className="h-6 w-6 text-vj-red" />
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-slate-900">{boardingPass.to}</div>
                  <div className="text-[11px] text-slate-500">Điểm đến</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-400">Hành khách</div>
                  <div className="font-bold text-slate-900">{boardingPass.passengerName}</div>
                </div>
                <div>
                  <div className="text-slate-400">Mã đặt chỗ (PNR)</div>
                  <div className="font-bold text-vj-red">{boardingPass.bookingCode}</div>
                </div>
                <div>
                  <div className="text-slate-400">Ghế / Cổng</div>
                  <div className="font-bold text-slate-900">
                    {boardingPass.seatNumber} · Cổng {boardingPass.gate || 'G01'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Giờ lên máy bay</div>
                  <div className="font-bold text-slate-900">{formatDateTime(boardingPass.boardingTime)}</div>
                </div>
                <div>
                  <div className="text-slate-400">SEQ / Hỗ trợ SSR</div>
                  <div className="font-bold text-slate-900">
                    #{boardingPass.sequenceNumber || 1} · {boardingPass.specialServiceCode || 'NONE'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Hành lý / Bag Tag</div>
                  <div className="font-bold text-slate-900">
                    {boardingPass.checkedBaggageCount} kiện ({boardingPass.checkedBaggageWeightKg || 0}kg)
                    {boardingPass.bagTagCode ? ` · ${boardingPass.bagTagCode}` : ''}
                  </div>
                </div>
              </div>
              {boardingPass.excessBaggageFee > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                  Phí hành lý quá cước đã tính: {formatMoney(boardingPass.excessBaggageFee)}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => window.print()} className="adm-btn-ghost">
                  <span>In thẻ</span>
                </button>
                <button type="button" onClick={() => setBoardingPass(null)} className="adm-btn-primary">
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
