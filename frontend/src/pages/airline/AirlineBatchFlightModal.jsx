import React, { useState } from 'react';
import { IconAlert, IconCalendar, IconCheckCircle, IconClose } from '../../components/adminIcons';

const INPUT = 'adm-input w-full';
const DAYS = [
  { id: 1, label: 'T2' },
  { id: 2, label: 'T3' },
  { id: 3, label: 'T4' },
  { id: 4, label: 'T5' },
  { id: 5, label: 'T6' },
  { id: 6, label: 'T7' },
  { id: 7, label: 'CN' },
];

const tomorrowIso = (offset = 1) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('sv-SE');
};

// Modal tạo lịch bay định kỳ hàng loạt theo khoảng ngày & thứ trong tuần (POST /v1/admin/flights/batch)
export default function AirlineBatchFlightModal({ airports, fleet = [], saving, result, onSave, onClose }) {
  const [form, setForm] = useState({
    flightNumber: '',
    airline: 'Vi Vu Air',
    from: airports[0]?.code || 'SGN',
    to: airports[1]?.code || airports[0]?.code || 'HAN',
    aircraftCode: fleet.find((a) => !a.status || a.status === 'ACTIVE')?.aircraftCode || 'VN-A606',
    gate: 'G02',
    departureTimeOfDay: '14:30',
    durationMinutes: 130,
    baseFare: 1290000,
    dateFrom: tomorrowIso(1),
    dateTo: tomorrowIso(14),
    daysOfWeek: [1, 3, 5, 7],
    publishStatus: 'DRAFT',
  });

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const toggleDay = (dayId) => {
    setForm((prev) => {
      const exists = prev.daysOfWeek.includes(dayId);
      const next = exists ? prev.daysOfWeek.filter((d) => d !== dayId) : [...prev.daysOfWeek, dayId].sort();
      return { ...prev, daysOfWeek: next };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      flightNumber: form.flightNumber.trim().toUpperCase(),
      airline: form.airline.trim(),
      from: form.from,
      to: form.to,
      aircraftCode: form.aircraftCode,
      gate: form.gate.trim().toUpperCase(),
      departureTimeOfDay: form.departureTimeOfDay,
      durationMinutes: Number(form.durationMinutes),
      baseFare: Number(form.baseFare),
      dateFrom: form.dateFrom,
      dateTo: form.dateTo,
      daysOfWeek: form.daysOfWeek.length ? form.daysOfWeek : [1, 2, 3, 4, 5, 6, 7],
      publishStatus: form.publishStatus,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-1 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <IconCalendar className="h-4 w-4" />
            </span>
            <h3 className="text-lg font-extrabold text-slate-900">Tạo lịch bay định kỳ hàng loạt (Batch)</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-slate-500">
          Sinh lịch nhiều ngày theo thứ trong tuần (tối đa 60 ngày/lần). Các ngày trùng mã chuyến, tàu bảo dưỡng hoặc vi phạm quay đầu 35 phút sẽ tự động bỏ qua và báo cáo rõ.
        </p>

        {result ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <IconCheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <div className="font-bold">
                  Đã tạo {result.createdCount} / {result.totalRequested} chuyến [{result.publishStatus}]
                </div>
                <div className="mt-0.5 text-xs text-emerald-800">
                  {result.publishStatus === 'DRAFT'
                    ? 'Các chuyến đang ở trạng thái Bản nháp (DRAFT) — chưa đẩy sang Sàn bán vé. Hãy rà soát rồi bấm Phát hành.'
                    : 'Các chuyến đã được phát hành và đồng bộ sang Sàn bán vé qua RabbitMQ.'}
                </div>
              </div>
            </div>

            {result.warning && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{result.warning}</span>
              </div>
            )}

            {result.conflicts?.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="mb-2 text-xs font-bold text-amber-900">
                  {result.conflicts.length} ngày bị bỏ qua do xung đột lịch:
                </div>
                <div className="max-h-48 space-y-1.5 overflow-y-auto text-xs text-amber-900">
                  {result.conflicts.map((c, idx) => (
                    <div key={`${c.date}-${idx}`} className="rounded-lg bg-white/80 px-3 py-1.5">
                      <strong className="font-mono text-vj-red">{c.date}</strong>: {c.reason}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <button type="button" onClick={onClose} className="adm-btn-primary px-5 py-2 text-sm">
                Đóng & Xem danh sách
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="adm-label">Số hiệu chuyến</label>
                <input
                  type="text"
                  required
                  value={form.flightNumber}
                  onChange={set('flightNumber')}
                  placeholder="VV888"
                  className={`${INPUT} uppercase`}
                />
              </div>
              <div>
                <label className="adm-label">Sân bay đi</label>
                <select required value={form.from} onChange={set('from')} className={INPUT}>
                  {airports.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} - {a.city}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="adm-label">Sân bay đến</label>
                <select required value={form.to} onChange={set('to')} className={INPUT}>
                  {airports.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} - {a.city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="adm-label">Tàu bay khai thác</label>
                <select value={form.aircraftCode} onChange={set('aircraftCode')} className={INPUT}>
                  {fleet.map((ac) => (
                    <option key={ac.aircraftCode} value={ac.aircraftCode}>
                      {ac.aircraftCode} ({ac.aircraftType})
                      {ac.status && ac.status !== 'ACTIVE' ? ` [${ac.status}]` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="adm-label">Giờ cất cánh hằng ngày</label>
                <input
                  type="time"
                  required
                  value={form.departureTimeOfDay}
                  onChange={set('departureTimeOfDay')}
                  className={INPUT}
                />
              </div>
              <div>
                <label className="adm-label">Thời lượng bay (phút)</label>
                <input
                  type="number"
                  required
                  min="20"
                  max="900"
                  value={form.durationMinutes}
                  onChange={set('durationMinutes')}
                  className={INPUT}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="adm-label">Từ ngày</label>
                <input type="date" required value={form.dateFrom} onChange={set('dateFrom')} className={INPUT} />
              </div>
              <div>
                <label className="adm-label">Đến ngày (tối đa 60 ngày)</label>
                <input type="date" required value={form.dateTo} onChange={set('dateTo')} className={INPUT} />
              </div>
            </div>

            <div>
              <label className="adm-label">Các thứ khai thác trong tuần</label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {DAYS.map((d) => {
                  const selected = form.daysOfWeek.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDay(d.id)}
                      className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                        selected
                          ? 'border-vj-red bg-vj-red text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, daysOfWeek: [1, 2, 3, 4, 5, 6, 7] }))}
                  className="ml-auto text-xs font-semibold text-vj-red hover:underline"
                >
                  Chọn cả tuần
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="adm-label">Giá gốc hãng (VND)</label>
                <input
                  type="number"
                  required
                  min="1000"
                  step="1000"
                  value={form.baseFare}
                  onChange={set('baseFare')}
                  className={INPUT}
                />
              </div>
              <div>
                <label className="adm-label">Cổng khởi hành</label>
                <input
                  type="text"
                  value={form.gate}
                  onChange={(e) => setForm({ ...form, gate: e.target.value.toUpperCase() })}
                  className={`${INPUT} uppercase`}
                />
              </div>
              <div>
                <label className="adm-label">Chế độ lưu</label>
                <select value={form.publishStatus} onChange={set('publishStatus')} className={INPUT}>
                  <option value="DRAFT">DRAFT · Bản nháp (khuyên dùng)</option>
                  <option value="PUBLISHED">PUBLISHED · Mở bán ngay</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={onClose} className="adm-btn-ghost px-4 py-2 text-sm">
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-vj-red px-4 py-2 text-sm font-semibold text-white hover:bg-vj-redDark disabled:opacity-60"
              >
                {saving ? 'Đang tạo hàng loạt...' : 'Sinh lịch bay'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
