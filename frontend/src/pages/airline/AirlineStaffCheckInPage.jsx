import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { airlineApi, airlineCheckInApi, getAirlineError } from '../../api/airlineClient';
import {
  IconAlert,
  IconCheck,
  IconExternal,
  IconFile,
  IconLock,
  IconPlane,
  IconSearch,
  IconSeat,
  IconShield,
  IconTicket,
} from '../../components/adminIcons';
import { Badge, EmptyRow, Notice, StatusBadge } from '../../components/adminUi';
import { formatDateTime, formatMoney } from '../../utils/formatters';
import { OccModal, OccStatStrip, OccStatusDot, TableSkeleton } from './AirlineUi';

const todayIso = () => new Date().toLocaleDateString('sv-SE');

const SSR_OPTIONS = [
  { id: 'NONE', label: 'Không có yêu cầu đặc biệt' },
  { id: 'WCHR', label: 'WCHR · Xe lăn sân đỗ' },
  { id: 'WCHS', label: 'WCHS · Xe lăn lên/xuống tàu bay' },
  { id: 'WCHC', label: 'WCHC · Xe lăn trên khoang tàu bay' },
  { id: 'BLND', label: 'BLND · Khách khiếm thị' },
  { id: 'DEAF', label: 'DEAF · Khách khiếm thính' },
  { id: 'EXST', label: 'EXST · Mua thêm ghế phụ' },
  { id: 'PREG', label: 'PREG · Phụ nữ mang thai' },
  { id: 'MEDA', label: 'MEDA · Xác nhận sức khỏe trước bay' },
  { id: 'UMNR', label: 'UMNR · Trẻ em đi một mình (6–<12t)' },
  { id: 'YPTA', label: 'YPTA · Trẻ vị thành niên đi 1 mình (12–<14t)' },
  { id: 'PETC', label: 'PETC · Thú cưng SKY PET' },
  { id: 'SKYM', label: 'SKYM · Hỗ trợ suốt hành trình SKY MATE' },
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

// Modal Check-in tại quầy DCS (xác minh CCCD, cân hành lý, tính quá cước, SSR, chọn/đổi ghế)
function CounterCheckInModal({ rec, availableSeats, busy, onSubmit, onClose }) {
  const isInfant = rec.passengerType === 'INFANT' && rec.specialServiceCode !== 'EXST' && !(rec.extraSeatCount > 0);
  const allowance = isInfant ? 0 : Math.max(allowanceByFare(rec.fareClass), rec.baggageAllowanceKg || 0);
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
    <OccModal
      title="Thủ tục Check-in quầy (DCS)"
      subtitle={`${rec.passengerName} · PNR ${rec.bookingCode} · ${rec.flightNumber} (${rec.from} → ${rec.to})`}
      icon={<IconTicket className="h-4 w-4" />}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-3 text-xs text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              CCCD / Hộ chiếu: <strong className="font-mono text-slate-900">{rec.idNumber}</strong>
            </span>
            <span>
              Hạng vé: <strong className="font-mono uppercase text-slate-900">{rec.fareClass || 'eco'}</strong> · Miễn cước:{' '}
              <strong className="font-mono text-emerald-700">{allowance} kg</strong>
            </span>
          </div>
          <label className="mt-2.5 flex cursor-pointer items-center gap-2 font-semibold text-slate-900">
            <input
              type="checkbox"
              checked={idVerified}
              onChange={(e) => setIdVerified(e.target.checked)}
              className="accent-[#1E3A8A]"
            />
            <span>Đã đối chiếu giấy tờ tùy thân (CCCD / Hộ chiếu) hợp lệ</span>
          </label>
        </div>

        {isInfant ? (
          <p className="text-xs text-slate-600">
            Em bé ngồi cùng {rec.guardianName}: không có ghế riêng và không có hành lý ký gửi.
          </p>
        ) : (
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className="occ-label">Số kiện hành lý ký gửi</label>
            <input
              type="number"
              min="0"
              max="5"
              value={bagCount}
              onChange={(e) => handleBagCountChange(e.target.value)}
              className="occ-input w-full font-mono"
            />
          </div>
          <div>
            <label className="occ-label">Tổng cân nặng (kg)</label>
            <input
              type="number"
              min="0"
              max="150"
              step="0.5"
              disabled={bagCount === 0}
              value={bagCount === 0 ? 0 : weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="occ-input w-full font-mono"
            />
          </div>
        </div>
        )}

        {bagCount > 0 && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs ${
              excessFee > 0
                ? 'border-amber-300 bg-amber-50 text-amber-950'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {excessFee > 0 ? (
              <div className="flex items-center justify-between">
                <span>
                  Quá cước <strong className="font-mono">{excessKg.toFixed(1)} kg</strong> (50.000đ/kg):
                </span>
                <strong className="font-mono text-sm text-[#EA580C]">{formatMoney(excessFee)}</strong>
              </div>
            ) : (
              <span>
                Trong định mức miễn cước ({effectiveWeight} / {allowance} kg). Hệ thống tự sinh mã thẻ hành lý (Bag Tag).
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className="occ-label">Hỗ trợ đặc biệt (SSR)</label>
            <select value={ssr} onChange={(e) => setSsr(e.target.value)} className="occ-input w-full">
              {SSR_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          {!isInfant && (
          <div>
            <label className="occ-label">
              Số ghế ({requiredCabin === 'BUSINESS' ? 'Thương gia' : 'Phổ thông'})
            </label>
            <select value={seatNumber} onChange={(e) => setSeatNumber(e.target.value)} className="occ-input w-full">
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
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="occ-btn-ghost px-4 py-2 text-xs">
            Hủy
          </button>
          <button type="submit" disabled={busy || !idVerified} className="occ-btn-primary px-4 py-2 text-xs">
            {busy ? 'Đang cấp thẻ...' : 'Hoàn tất Check-in & Cấp Boarding Pass'}
          </button>
        </div>
      </form>
    </OccModal>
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
    <OccModal
      title={`Đổi ghế tại quầy · ${rec.passengerName}`}
      subtitle={`Ghế hiện tại: ${rec.seatNumber || 'Chưa gán'} · Hạng ${requiredCabin === 'BUSINESS' ? 'Thương gia' : 'Phổ thông'}`}
      icon={<IconSeat className="h-4 w-4" />}
      maxWidth="max-w-sm"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-slate-600">
          Ghế cũ sẽ tự nhả về trống và đồng bộ tức thì sang Sàn bán vé qua RabbitMQ.
        </p>
        <div>
          <label className="occ-label">Chọn ghế trống mới</label>
          <select required autoFocus value={seatNumber} onChange={(e) => setSeatNumber(e.target.value)} className="occ-input w-full">
            {cabinSeats.length === 0 && <option value="">Hết ghế trống hạng này</option>}
            {cabinSeats.map((s) => (
              <option key={s.seatNumber} value={s.seatNumber}>
                Ghế {s.seatNumber} ({s.seatClass})
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="occ-btn-ghost px-4 py-2 text-xs">
            Hủy
          </button>
          <button type="submit" disabled={busy || !seatNumber} className="occ-btn-primary px-4 py-2 text-xs">
            {busy ? 'Đang đổi...' : 'Xác nhận đổi ghế'}
          </button>
        </div>
      </form>
    </OccModal>
  );
}

// Quầy thủ tục Check-in & DCS thuộc HÃNG BAY — thiết kế Airport DCS Console (UI/UX Pro Max)
export default function AirlineStaffCheckInPage({ user }) {
  const [date, setDate] = useState(todayIso);
  const [flights, setFlights] = useState([]);
  const [flightNumber, setFlightNumber] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [scanCode, setScanCode] = useState('');
  const [records, setRecords] = useState([]);
  const [flightSeats, setFlightSeats] = useState([]);
  const [manifestData, setManifestData] = useState(null);
  const [ppbmAlert, setPpbmAlert] = useState(null);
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
        text: `Đã xác nhận bốc dỡ hành lý ${rec.bagTagCode || ''} của khách ${rec.passengerName}.`,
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
        <div aria-live="polite">
          <Notice type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Notice>
        </div>
      )}

      {stationScope && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
          <IconShield className="h-4 w-4 text-amber-700" />
          <span>
            Phân quyền trạm sân bay: tài khoản trực quầy tại <strong className="font-mono">{stationScope}</strong> — chỉ
            thao tác chuyến khởi hành từ <strong className="font-mono">{stationScope}</strong>.
          </span>
        </div>
      )}

      {/* Cảnh báo đỏ An ninh hàng không PPBM */}
      {ppbmAlert && ppbmAlert.unloadedBaggagePassengers?.length > 0 && (
        <div role="alert" className="rounded-xl border-2 border-rose-500 bg-rose-50 p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <IconAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
            <div className="flex-1">
              <div className="text-sm font-extrabold text-rose-950">
                CHẶN CHỐT CHUYẾN — AN NINH HÀNH LÝ NO-SHOW (PPBM)
              </div>
              <p className="mt-0.5 text-xs text-rose-800">{ppbmAlert.message}</p>
              <div className="mt-3 space-y-2">
                {ppbmAlert.unloadedBaggagePassengers.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs"
                  >
                    <div>
                      <strong className="text-slate-900">{p.passengerName}</strong> (
                      <span className="font-mono font-bold text-[#1E3A8A]">{p.bookingCode}</span> · Ghế{' '}
                      <strong className="font-mono">{p.seatNumber}</strong>) — Hành lý:{' '}
                      <strong>{p.checkedBaggageCount} kiện</strong> ({p.checkedBaggageWeightKg} kg) · Bag Tag:{' '}
                      <code className="rounded bg-rose-100 px-1.5 py-0.5 font-mono font-bold text-rose-900">
                        {p.bagTagCode || 'N/A'}
                      </code>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleOffloadBaggage(p)}
                      className="occ-btn-danger"
                    >
                      Xác nhận bốc dỡ hành lý (Offload)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dải chỉ số DCS gọn gàng */}
      <OccStatStrip
        items={[
          { label: 'Hành khách hiệu lực', value: active.length, sub: `Tổng ${records.length} hồ sơ` },
          { label: 'Chưa check-in', value: notYetCount, sub: 'Chờ làm thủ tục' },
          {
            label: 'Đã check-in',
            value: checkedInCount,
            sub: `Hành lý: ${totalBags} kiện (${totalWeight.toFixed(1)} kg)`,
          },
          {
            label: 'Đã lên máy bay',
            value: boardedCount,
            sub: isFlightClosed ? 'Chuyến đã chốt sổ' : 'Cửa khởi hành đang mở',
          },
        ]}
      />

      {/* Bộ lọc chuyến / PNR đặt trực tiếp trên nền */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Ngày bay"
            value={date}
            onChange={(e) => {
              setBookingCode('');
              setDate(e.target.value);
            }}
            className="occ-input font-mono text-xs"
          />
          <select
            aria-label="Chọn chuyến bay"
            value={flightNumber}
            onChange={(e) => {
              setBookingCode('');
              setFlightNumber(e.target.value);
            }}
            className="occ-input min-w-[250px] text-xs"
          >
            <option value="">-- Chọn chuyến bay --</option>
            {flights.map((f) => (
              <option key={f.flightId} value={f.flightNumber}>
                {f.flightNumber} ({f.from} → {f.to} · {(f.departureTime || '').slice(11, 16)})
                {f.flightClosed ? ' [Đã chốt]' : ''}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={bookingCode}
            onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
            placeholder="Hoặc tra PNR..."
            className="occ-input w-40 font-mono text-xs uppercase"
          />
          <button type="button" onClick={loadManifest} disabled={loading} className="occ-btn-ghost">
            <IconSearch className="h-3.5 w-3.5" />
            <span>{loading ? 'Đang tải...' : 'Tra cứu'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {flightNumber && !bookingCode && (
            <>
              {isFlightClosed ? (
                <button type="button" onClick={() => setShowManifestModal(true)} className="occ-btn-ghost">
                  <IconFile className="h-3.5 w-3.5" />
                  <span>Xem Final Manifest</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === 'close-flight'}
                  onClick={handleCloseFlight}
                  className="occ-btn-primary"
                >
                  <IconLock className="h-3.5 w-3.5" />
                  <span>{busyId === 'close-flight' ? 'Đang kiểm tra PPBM...' : 'Chốt chuyến'}</span>
                </button>
              )}
            </>
          )}
          <a href="/airline/checkin" className="occ-btn-ghost">
            <span>Check-in khách</span>
            <IconExternal className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Bảng hành khách DCS + thanh quét cửa khởi hành tích hợp */}
      <div className="occ-card overflow-hidden">
        <form
          onSubmit={handleQuickScanBoard}
          className="flex flex-wrap items-center gap-2.5 border-b border-slate-100 bg-slate-50/50 px-4 py-3"
        >
          <label htmlFor="occ-scan-bp" className="text-xs font-medium text-slate-600">
            Quét mã Boarding Pass:
          </label>
          <input
            id="occ-scan-bp"
            type="text"
            value={scanCode}
            onChange={(e) => setScanCode(e.target.value.toUpperCase())}
            placeholder="Nhập hoặc quét mã (VD: BP-VV101-BK123-001) rồi nhấn Enter"
            className="occ-input min-w-[260px] flex-1 font-mono text-xs uppercase"
          />
          <button type="submit" disabled={busyId === 'scan' || !scanCode.trim()} className="occ-btn-ok">
            <IconCheck className="h-3.5 w-3.5" />
            <span>Xác nhận lên tàu</span>
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="occ-table">
            <thead>
              <tr>
                <th>PNR</th>
                <th>Hành khách</th>
                <th>Chuyến &amp; Ghế</th>
                <th>Trạng thái</th>
                <th>Boarding Pass</th>
                <th>Hành lý</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && records.length === 0 ? (
                <TableSkeleton cols={7} rows={5} />
              ) : (
                records.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">
                      <span className="occ-code">{r.bookingCode}</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5 font-medium text-slate-900">
                        <span>{r.passengerName}</span>
                        {r.specialServiceCode && r.specialServiceCode !== 'NONE' && (
                          <span
                            title={r.specialServiceNote || r.specialServiceCode}
                            className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700"
                          >
                            {r.specialServiceCode}
                            {r.petCount > 0 ? ` · ${r.petCount} pet` : ''}
                            {r.extraSeatCount > 0 ? ` · +${r.extraSeatCount} ghế` : ''}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        <span className="font-mono">{r.idNumber}</span> ·{' '}
                        <span className="uppercase">{r.fareClass || 'eco'}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-xs">
                      <div className="font-mono font-medium text-slate-900">
                        {r.flightNumber} ({r.from} → {r.to})
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                        <span>
                          {r.passengerType === 'INFANT'
                            ? `Em bé · cùng ${r.guardianName}`
                            : r.seatNumber
                              ? `Ghế ${r.seatNumber}`
                              : 'Chưa gán ghế'}
                        </span>
                        {r.passengerType !== 'INFANT' && r.ticketStatus === 'ACTIVE' && r.checkinStatus !== 'BOARDED' && !isFlightClosed && (
                          <button
                            type="button"
                            onClick={() => openChangeSeatModal(r)}
                            className="cursor-pointer font-medium text-[#1E3A8A] hover:underline"
                          >
                            Đổi ghế
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <OccStatusDot status={r.checkinStatus} />
                      {r.ticketStatus !== 'ACTIVE' && (
                        <div className="mt-0.5 text-[11px] text-rose-600">{r.ticketStatus}</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs">
                      {r.boardingPassCode ? (
                        <button
                          type="button"
                          onClick={() => setBoardingPass(r)}
                          className="cursor-pointer font-mono font-medium text-[#1E3A8A] hover:underline"
                        >
                          {r.boardingPassCode}
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                      {r.gate && (
                        <div className="font-mono text-[11px] text-slate-400">
                          Cổng {r.gate} {r.sequenceNumber ? `· #${r.sequenceNumber}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-xs text-slate-700">
                      <div className="font-mono">
                        {r.checkedBaggageCount} kiện · {Number(r.checkedBaggageWeightKg || 0).toFixed(1)} kg
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                        {r.bagTagCode || '—'}
                        {r.excessBaggageFee > 0 && (
                          <span className="ml-1.5 text-amber-700">+{formatMoney(r.excessBaggageFee)}</span>
                        )}
                        {r.baggageOffloaded && <span className="ml-1.5 text-rose-600">Đã bốc dỡ</span>}
                      </div>
                    </td>
                    <td className="space-x-1.5 whitespace-nowrap text-right">
                      {r.ticketStatus === 'ACTIVE' && r.checkinStatus === 'NOT_CHECKED_IN' && !isFlightClosed && (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => openCounterModal(r)}
                          className="occ-btn-primary px-2.5 py-1 text-xs"
                        >
                          Check-in
                        </button>
                      )}
                      {r.ticketStatus !== 'ACTIVE' && r.checkedBaggageCount > 0 && !r.baggageOffloaded && (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleOffloadBaggage(r)}
                          className="occ-btn-danger px-2 py-1 text-xs"
                          title="Vé đã hủy: bốc dỡ hành lý khỏi hầm tàu"
                        >
                          Bốc dỡ
                        </button>
                      )}
                      {r.ticketStatus === 'ACTIVE' && r.checkinStatus === 'CHECKED_IN' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleBoard(r)}
                            className="occ-btn-ok px-2.5 py-1 text-xs"
                          >
                            Lên tàu
                          </button>
                          {r.checkedBaggageCount > 0 && !r.baggageOffloaded && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => handleOffloadBaggage(r)}
                              className="occ-btn-danger px-2 py-1 text-xs"
                              title="Bốc dỡ hành lý khỏi hầm tàu cho khách No-show"
                            >
                              Bốc dỡ
                            </button>
                          )}
                          {!isFlightClosed && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => handleCancelCheckIn(r)}
                              className="cursor-pointer text-xs font-medium text-slate-500 hover:text-rose-600 hover:underline"
                            >
                              Hủy
                            </button>
                          )}
                        </>
                      )}
                      {r.checkinStatus === 'BOARDED' && (
                        <span className="text-xs font-medium text-emerald-700">Đã lên tàu</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
              {records.length === 0 && !loading && (
                <EmptyRow
                  colSpan={7}
                  icon={<IconTicket className="h-5 w-5" />}
                  text="Chưa có hành khách nào cho chuyến / mã PNR này."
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
        <OccModal
          title={`Final Passenger Manifest · ${manifestData.flightNumber}`}
          subtitle={`${manifestData.from} → ${manifestData.to} · ${manifestData.flightDate} · Tàu ${manifestData.aircraftCode || '—'} · Cổng ${manifestData.gate || '—'} · Chốt lúc ${manifestData.flightClosedAt ? formatDateTime(manifestData.flightClosedAt) : '—'} (${manifestData.flightClosedBy || '—'})`}
          icon={<IconFile className="h-4 w-4" />}
          maxWidth="max-w-4xl"
          onClose={() => setShowManifestModal(false)}
        >
          <div className="mb-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-slate-500">Tổng đặt / Lên tàu</div>
              <div className="mt-1 font-mono text-lg font-extrabold text-slate-900">
                {manifestData.totalBoarded} / {manifestData.totalBooked}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-slate-500">No-show</div>
              <div className="mt-1 font-mono text-lg font-extrabold text-amber-800">{manifestData.totalNoShow}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-slate-500">Hành lý trên tàu</div>
              <div className="mt-1 font-mono text-lg font-extrabold text-[#1E3A8A]">
                {manifestData.totalBaggagePieces} kiện · {manifestData.totalBaggageWeightKg} kg
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="text-slate-500">Quá cước / SSR</div>
              <div className="mt-1 font-mono text-lg font-extrabold text-emerald-800">
                {formatMoney(manifestData.totalExcessBaggageFee)} · {manifestData.specialServiceCount} SSR
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="occ-table text-xs">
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
                    <td className="font-mono font-bold text-[#1E3A8A]">{r.bookingCode}</td>
                    <td>
                      <div className="font-semibold text-slate-900">{r.passengerName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{r.idNumber}</div>
                    </td>
                    <td className="font-mono font-bold">{r.seatNumber || '—'}</td>
                    <td>
                      <StatusBadge status={r.checkinStatus} />
                    </td>
                    <td className="font-mono">
                      {r.checkedBaggageCount} kiện ({r.checkedBaggageWeightKg || 0}kg)
                      {r.bagTagCode ? ` · ${r.bagTagCode}` : ''}
                      {r.baggageOffloaded ? ' [ĐÃ BỐC DỠ]' : ''}
                    </td>
                    <td>
                      {r.specialServiceCode && r.specialServiceCode !== 'NONE' ? (
                        <Badge tone="indigo">
                          {r.specialServiceCode}
                          {r.petCount > 0 ? ` (${r.petCount} pet)` : ''}
                          {r.extraSeatCount > 0 ? ` (+${r.extraSeatCount}g)` : ''}
                        </Badge>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={exportManifestCsv} className="occ-btn-info">
              <IconFile className="h-4 w-4" />
              <span>Xuất file CSV</span>
            </button>
            <button type="button" onClick={() => window.print()} className="occ-btn-ghost">
              <span>In Manifest</span>
            </button>
            <button type="button" onClick={() => setShowManifestModal(false)} className="occ-btn-primary">
              Đóng
            </button>
          </div>
        </OccModal>
      )}

      {/* Modal Thẻ lên máy bay (Boarding Pass) */}
      {boardingPass && (
        <OccModal
          title={`Boarding Pass · ${boardingPass.flightNumber}`}
          subtitle={`Mã thẻ: ${boardingPass.boardingPassCode}`}
          icon={<IconTicket className="h-4 w-4" />}
          maxWidth="max-w-md"
          onClose={() => setBoardingPass(null)}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-[#0B1736] px-5 py-4 text-white">
              <div>
                <div className="font-mono text-2xl font-extrabold">{boardingPass.from}</div>
                <div className="text-[11px] text-sky-200">Khởi hành</div>
              </div>
              <IconPlane className="h-6 w-6 text-[#EA580C]" />
              <div className="text-right">
                <div className="font-mono text-2xl font-extrabold">{boardingPass.to}</div>
                <div className="text-[11px] text-sky-200">Điểm đến</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Hành khách</div>
                <div className="font-bold text-slate-900">{boardingPass.passengerName}</div>
              </div>
              <div>
                <div className="text-slate-500">Mã đặt chỗ (PNR)</div>
                <div className="font-mono font-bold text-[#1E3A8A]">{boardingPass.bookingCode}</div>
              </div>
              <div>
                <div className="text-slate-500">Ghế / Cổng</div>
                <div className="font-mono font-bold text-slate-900">
                  {boardingPass.seatNumber} · Cổng {boardingPass.gate || 'G01'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Giờ lên máy bay</div>
                <div className="font-mono font-bold text-slate-900">{formatDateTime(boardingPass.boardingTime)}</div>
              </div>
              <div>
                <div className="text-slate-500">SEQ / Hỗ trợ SSR</div>
                <div className="font-mono font-bold text-slate-900">
                  #{boardingPass.sequenceNumber || 1} · {boardingPass.specialServiceCode || 'NONE'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Hành lý / Bag Tag</div>
                <div className="font-mono font-bold text-slate-900">
                  {boardingPass.checkedBaggageCount} kiện ({boardingPass.checkedBaggageWeightKg || 0}kg)
                  {boardingPass.bagTagCode ? ` · ${boardingPass.bagTagCode}` : ''}
                </div>
              </div>
            </div>
            {boardingPass.excessBaggageFee > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
                Phí hành lý quá cước đã tính: <strong className="font-mono">{formatMoney(boardingPass.excessBaggageFee)}</strong>
              </div>
            )}
            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
              <button type="button" onClick={() => window.print()} className="occ-btn-ghost">
                <span>In thẻ</span>
              </button>
              <button type="button" onClick={() => setBoardingPass(null)} className="occ-btn-primary">
                Đóng
              </button>
            </div>
          </div>
        </OccModal>
      )}
    </div>
  );
}
