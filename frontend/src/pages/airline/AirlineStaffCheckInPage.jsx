import React, { useCallback, useEffect, useState } from 'react';
import { airlineApi, airlineCheckInApi, getAirlineError } from '../../api/airlineClient';
import { Badge, EmptyRow, Notice, StatCard, StatusBadge } from '../../components/adminUi';
import { formatDateTime } from '../../utils/formatters';

const todayIso = () => new Date().toLocaleDateString('sv-SE');

// Quầy thủ tục Check-in thuộc HÃNG BAY (dành cho CHECKIN_STAFF và AIRLINE_ADMIN)
export default function AirlineStaffCheckInPage() {
  const [date, setDate] = useState(todayIso);
  const [flights, setFlights] = useState([]);
  const [flightNumber, setFlightNumber] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [boardingPass, setBoardingPass] = useState(null);

  useEffect(() => {
    airlineApi
      .flights({ date })
      .then((list) => {
        setFlights(list || []);
        if (list?.length && !flightNumber) {
          setFlightNumber(list[0].flightNumber);
        }
      })
      .catch(() => setFlights([]));
  }, [date]);

  const loadManifest = useCallback(async () => {
    const code = bookingCode.trim().toUpperCase();
    if (!code && !flightNumber) {
      setRecords([]);
      return;
    }
    setLoading(true);
    try {
      const params = code ? { bookingCode: code } : { flightNumber, date };
      setRecords(await airlineCheckInApi.listByFlightOrBooking(params));
    } catch (err) {
      setNotice({ type: 'error', text: getAirlineError(err) });
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [bookingCode, flightNumber, date]);

  useEffect(() => {
    loadManifest();
  }, [loadManifest]);

  const handleCounterCheckIn = async (rec) => {
    let seatNumber = undefined;
    if (!rec.seatNumber) {
      const seatInput = window.prompt(
        `Hành khách ${rec.passengerName} chưa chọn ghế lúc đặt vé.\nNhập số ghế muốn gán (VD: 6A) hoặc để trống để hệ thống tự chọn ghế trống đúng hạng:`,
        ''
      );
      if (seatInput === null) return;
      if (seatInput.trim()) seatNumber = seatInput.trim().toUpperCase();
    }
    const bagsStr = window.prompt(
      `Check-in tại quầy cho ${rec.passengerName} (${rec.bookingCode}${
        rec.seatNumber ? ` - ghế ${rec.seatNumber}` : seatNumber ? ` - gán ghế ${seatNumber}` : ' - tự gán ghế'
      }).\nNhập số kiện hành lý ký gửi:`,
      String(rec.checkedBaggageCount || 0)
    );
    if (bagsStr === null) return;
    const bags = Math.max(0, Number.parseInt(bagsStr, 10) || 0);
    setBusyId(rec.id);
    try {
      const res = await airlineCheckInApi.counterCheckIn({
        bookingCode: rec.bookingCode,
        checkinRecordId: rec.id,
        checkedBaggageCount: bags,
        seatNumber,
      });
      setNotice({
        type: 'success',
        text: `Đã hoàn tất check-in quầy cho ${rec.passengerName}. Mã thẻ lên máy bay: ${res?.[0]?.boardingPassCode || '—'}.`,
      });
      if (res?.[0]) setBoardingPass(res[0]);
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
      setNotice({ type: 'success', text: `Đã xác nhận ${rec.passengerName} lên máy bay (${rec.seatNumber}).` });
      await loadManifest();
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

  const active = records.filter((r) => r.ticketStatus === 'ACTIVE');
  const checkedInCount = active.filter((r) => r.checkinStatus === 'CHECKED_IN').length;
  const boardedCount = active.filter((r) => r.checkinStatus === 'BOARDED').length;
  const notYetCount = active.filter((r) => r.checkinStatus === 'NOT_CHECKED_IN').length;
  const totalBags = active.reduce((s, r) => s + (r.checkedBaggageCount || 0), 0);

  return (
    <div className="space-y-5">
      {notice && (
        <Notice type={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon="👥" label="Hành khách hiệu lực" value={active.length} sub={`Tổng ${records.length} hồ sơ`} />
        <StatCard icon="⏳" tone="amber" label="Chưa check-in" value={notYetCount} />
        <StatCard icon="🪪" tone="sky" label="Đã check-in" value={checkedInCount} sub={`Hành lý ký gửi: ${totalBags} kiện`} />
        <StatCard icon="🛫" tone="green" label="Đã lên máy bay" value={boardedCount} />
      </div>

      {/* Bộ lọc chuyến bay / mã đặt chỗ */}
      <div className="adm-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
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
            className="adm-input"
          >
            <option value="">-- Chọn chuyến bay --</option>
            {flights.map((f) => (
              <option key={f.flightId} value={f.flightNumber}>
                {f.flightNumber} ({f.from} → {f.to} · {(f.departureTime || '').slice(11, 16)} · {f.aircraftCode || ''})
              </option>
            ))}
          </select>
          <span className="text-xs font-semibold text-slate-400">hoặc</span>
          <input
            type="text"
            value={bookingCode}
            onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
            placeholder="Tra mã PNR (VD: BK...)..."
            className="adm-input w-48 uppercase"
          />
          <button type="button" onClick={loadManifest} disabled={loading} className="adm-btn-primary">
            {loading ? 'Đang tải...' : '🔍 Tra cứu'}
          </button>
        </div>

        <a href="/airline/checkin" className="adm-btn-ghost text-xs">
          🌐 Mở trang Online Check-in khách →
        </a>
      </div>

      {/* Bảng danh sách hành khách */}
      <div className="adm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Mã PNR</th>
                <th>Hành khách / CCCD</th>
                <th>Chuyến & Ghế</th>
                <th>Trạng thái vé</th>
                <th>Check-in</th>
                <th>Thẻ lên máy bay</th>
                <th>Hành lý / Kênh</th>
                <th className="text-right">Thao tác quầy hãng</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap font-extrabold text-vj-red">{r.bookingCode}</td>
                  <td>
                    <div className="font-semibold text-slate-900">{r.passengerName}</div>
                    <div className="text-[11px] text-slate-500">CCCD/PP: {r.idNumber}</div>
                  </td>
                  <td className="whitespace-nowrap text-xs">
                    <div className="font-bold text-slate-800">
                      {r.flightNumber} ({r.from} → {r.to})
                    </div>
                    <div className="text-slate-500">
                      {r.seatNumber ? (
                        <>
                          Ghế <strong className="text-slate-800">{r.seatNumber}</strong>
                        </>
                      ) : (
                        <span className="font-semibold text-amber-600">Chưa chọn ghế</span>
                      )}{' '}
                      · {formatDateTime(r.departureTime)}
                    </div>
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusBadge status={r.ticketStatus} />
                  </td>
                  <td className="whitespace-nowrap">
                    <StatusBadge status={r.checkinStatus} />
                    {r.checkedInAt && (
                      <div className="mt-0.5 text-[10px] text-slate-400">{formatDateTime(r.checkedInAt)}</div>
                    )}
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
                        Cổng {r.gate} {r.sequenceNumber ? `· STT #${r.sequenceNumber}` : ''}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-xs text-slate-600">
                    <div>{r.checkedBaggageCount} kiện</div>
                    {r.checkinChannel && <Badge tone="gray">{r.checkinChannel}</Badge>}
                  </td>
                  <td className="space-x-1.5 whitespace-nowrap text-right">
                    {r.ticketStatus === 'ACTIVE' && r.checkinStatus === 'NOT_CHECKED_IN' && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleCounterCheckIn(r)}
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
                          ✓ Lên tàu bay
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleCancelCheckIn(r)}
                          className="adm-btn-warn"
                        >
                          Hủy CI
                        </button>
                      </>
                    )}
                    {r.checkinStatus === 'BOARDED' && (
                      <span className="text-xs font-semibold text-emerald-600">Đã lên tàu</span>
                    )}
                  </td>
                </tr>
              ))}
              {records.length === 0 && !loading && (
                <EmptyRow
                  colSpan={8}
                  icon="🪪"
                  text="Chưa có hành khách nào cho chuyến / mã đặt chỗ này (vé thanh toán trên sàn sẽ tự đồng bộ qua RabbitMQ sang đây)."
                />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Thẻ lên máy bay */}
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
                <div className="text-xl text-vj-red">✈</div>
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
                  <div className="text-slate-400">Số thứ tự (SEQ)</div>
                  <div className="font-bold text-slate-900">#{boardingPass.sequenceNumber || 1}</div>
                </div>
                <div>
                  <div className="text-slate-400">Hành lý ký gửi</div>
                  <div className="font-bold text-slate-900">{boardingPass.checkedBaggageCount} kiện</div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => window.print()} className="adm-btn-ghost">
                  🖨️ In thẻ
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
