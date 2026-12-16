import React, { useState } from 'react';
import { IconAlert, IconClock } from '../../components/adminIcons';
import { formatDateTime } from '../../utils/formatters';
import { OccModal } from './AirlineUi';

const INPUT = 'occ-input w-full';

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

// Đổi trạng thái chuyến: hoãn (kèm delayCode & tùy chọn cascade Rotational Delay), hủy, khôi phục đúng giờ.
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
    <OccModal
      title={`${TITLES[target]} · ${flight.flightNumber}`}
      subtitle={`${flight.from} → ${flight.to} · Tàu bay ${flight.aircraftCode || '—'} · giờ đi hiện tại ${formatDateTime(flight.departureTime)}`}
      icon={danger ? <IconAlert className="h-4 w-4 text-rose-600" /> : <IconClock className="h-4 w-4" />}
      maxWidth="max-w-md"
      onClose={onClose}
    >
      {danger && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          <b>Không thể hoàn tác.</b> Sàn sẽ nhận sự kiện hủy chuyến qua RabbitMQ, bật chế độ đổi vé miễn phí hoặc hoàn tiền cho hành khách.
        </div>
      )}
      {target === 'SCHEDULED' && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
          Chuyến bay sẽ trở về trạng thái đúng giờ và khôi phục giờ cất cánh theo lịch gốc.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {target === 'DELAYED' && (
          <>
            <div>
              <label className="occ-label">Giờ cất cánh mới</label>
              <input
                type="datetime-local"
                required
                autoFocus
                value={newDeparture}
                onChange={(e) => setNewDeparture(e.target.value)}
                className={`${INPUT} font-mono`}
              />
            </div>
            <div>
              <label className="occ-label">Mã nguyên nhân chuẩn (IATA Delay Code)</label>
              <select value={delayCode} onChange={(e) => setDelayCode(e.target.value)} className={INPUT}>
                {DELAY_CODES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
              <input
                type="checkbox"
                checked={cascadeDelay}
                onChange={(e) => setCascadeDelay(e.target.checked)}
                className="mt-0.5 accent-[#1E3A8A]"
              />
              <span>
                <strong>Tự động dời dây chuyền (Cascade Rotational Delay):</strong> nếu tàu bay{' '}
                <strong className="font-mono">{flight.aircraftCode}</strong> không kịp quay đầu 35 phút cho các chặng sau, tự động lùi giờ các chặng đó.
              </span>
            </label>
          </>
        )}

        {target !== 'SCHEDULED' && (
          <div>
            <label className="occ-label">Lý do chi tiết (hiển thị cho hành khách)</label>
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

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="occ-btn-ghost px-4 py-2 text-xs">
            Không đổi
          </button>
          <button
            type="submit"
            disabled={saving}
            className={danger ? 'occ-btn border-transparent bg-rose-600 px-4 py-2 text-xs text-white hover:bg-rose-700' : 'occ-btn-primary px-4 py-2 text-xs'}
          >
            {saving ? 'Đang xử lý...' : danger ? 'Xác nhận hủy chuyến' : 'Xác nhận'}
          </button>
        </div>
      </form>
    </OccModal>
  );
}
