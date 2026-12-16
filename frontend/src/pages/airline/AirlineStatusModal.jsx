import React, { useState } from 'react';
import { IconAlert, IconClock, IconClose } from '../../components/adminIcons';
import { formatDateTime } from '../../utils/formatters';

const INPUT = 'adm-input w-full';

const TITLES = {
  DELAYED: 'Hoãn chuyến bay',
  CANCELLED: 'Hủy chuyến bay',
  SCHEDULED: 'Khôi phục chuyến đúng giờ',
};

const DELAY_CODES = [
  { id: 'OPERATIONAL', label: 'OPERATIONAL · Điều chỉnh khai thác' },
  { id: 'WEATHER', label: 'WEATHER · Thời tiết xấu' },
  { id: 'TECHNICAL', label: 'TECHNICAL · Kiểm tra kỹ thuật tàu bay' },
  { id: 'ATC', label: 'ATC · Điều tiết không lưu sân bay' },
  { id: 'ROTATIONAL', label: 'ROTATIONAL · Chờ tàu bay chặng trước quay đầu' },
];

// Đổi trạng thái chuyến: hoãn (kèm delayCode & tùy chọn cascade Rotational Delay), hủy (cảnh báo hoàn tiền), khôi phục.
export default function AirlineStatusModal({ flight, target, saving, onSave, onClose }) {
  const [reason, setReason] = useState('');
  const [delayCode, setDelayCode] = useState('WEATHER');
  const [cascadeDelay, setCascadeDelay] = useState(false);
  const [newDeparture, setNewDeparture] = useState(() => {
    const dep = new Date(flight.departureTime);
    dep.setHours(dep.getHours() + 1);
    const pad = (n) => String(n).padStart(2, '0');
    return `${dep.getFullYear()}-${pad(dep.getMonth() + 1)}-${pad(dep.getDate())}T${pad(dep.getHours())}:${pad(dep.getMinutes())}`;
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { status: target };
    if (reason.trim()) payload.reason = reason.trim();
    if (target === 'DELAYED') {
      payload.newDepartureTime = newDeparture;
      payload.delayCode = delayCode;
      payload.cascadeDelay = cascadeDelay;
    }
    onSave(payload);
  };

  const danger = target === 'CANCELLED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-1 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                danger ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
              }`}
            >
              {danger ? <IconAlert className="h-4 w-4" /> : <IconClock className="h-4 w-4" />}
            </span>
            <h3 className="text-lg font-extrabold text-slate-900">
              {TITLES[target]} · {flight.flightNumber}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-slate-500">
          {flight.from} → {flight.to} · Tàu bay {flight.aircraftCode || '—'} · giờ đi hiện tại{' '}
          {formatDateTime(flight.departureTime)}
        </p>

        {danger && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            <b>Không thể hoàn tác.</b> Sàn sẽ nhận sự kiện hủy chuyến qua RabbitMQ, bật chế độ đổi vé miễn phí hoặc hoàn tiền cho hành khách.
          </div>
        )}
        {target === 'SCHEDULED' && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
            Chuyến trở về trạng thái đúng giờ và giờ cất cánh theo lịch gốc.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {target === 'DELAYED' && (
            <>
              <div>
                <label className="adm-label">Giờ cất cánh mới</label>
                <input
                  type="datetime-local"
                  required
                  value={newDeparture}
                  onChange={(e) => setNewDeparture(e.target.value)}
                  className={INPUT}
                />
              </div>
              <div>
                <label className="adm-label">Mã nguyên nhân chuẩn (IATA Delay Code)</label>
                <select value={delayCode} onChange={(e) => setDelayCode(e.target.value)} className={INPUT}>
                  {DELAY_CODES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                <input
                  type="checkbox"
                  checked={cascadeDelay}
                  onChange={(e) => setCascadeDelay(e.target.checked)}
                  className="mt-0.5 accent-vj-red"
                />
                <span>
                  <strong>Tự động dời dây chuyền (Cascade Rotational Delay):</strong> nếu tàu bay{' '}
                  <b>{flight.aircraftCode}</b> không kịp quay đầu 35 phút cho các chặng sau trong ngày, tự động lùi giờ các chặng đó và thông báo sang Sàn.
                </span>
              </label>
            </>
          )}

          {target !== 'SCHEDULED' && (
            <div>
              <label className="adm-label">Lý do chi tiết (hiển thị cho khách)</label>
              <input
                type="text"
                maxLength={200}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={target === 'DELAYED' ? 'Thời tiết xấu tại sân bay đi' : 'Điều chỉnh kế hoạch khai thác'}
                className={INPUT}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} className="adm-btn-ghost px-4 py-2 text-sm">
              Không đổi
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
                danger ? 'bg-red-600 hover:bg-red-700' : 'bg-vj-red hover:bg-vj-redDark'
              }`}
            >
              {saving ? 'Đang xử lý...' : danger ? 'Xác nhận hủy chuyến' : 'Xác nhận'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
