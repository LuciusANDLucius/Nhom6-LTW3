import React, { useState } from 'react';
import { formatDateTime } from '../../utils/formatters';

const INPUT = 'adm-input w-full';

const TITLES = {
  DELAYED: 'Hoãn chuyến',
  CANCELLED: 'Hủy chuyến',
  SCHEDULED: 'Khôi phục chuyến đúng giờ',
};

// Đổi trạng thái chuyến: hoãn (cần giờ mới), hủy (có cảnh báo vì hủy vé hàng loạt), khôi phục về đúng giờ gốc.
export default function AirlineStatusModal({ flight, target, saving, onSave, onClose }) {
  const [reason, setReason] = useState('');
  const [newDeparture, setNewDeparture] = useState(() => {
    // Gợi ý: lùi giờ đi thêm 1 giờ so với giờ hiện tại của chuyến
    const dep = new Date(flight.departureTime);
    dep.setHours(dep.getHours() + 1);
    const pad = (n) => String(n).padStart(2, '0');
    return `${dep.getFullYear()}-${pad(dep.getMonth() + 1)}-${pad(dep.getDate())}T${pad(dep.getHours())}:${pad(dep.getMinutes())}`;
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { status: target };
    if (reason.trim()) payload.reason = reason.trim();
    if (target === 'DELAYED') payload.newDepartureTime = newDeparture;
    onSave(payload);
  };

  const danger = target === 'CANCELLED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h3 className="mb-1 text-lg font-extrabold text-slate-900">
          {TITLES[target]} {flight.flightNumber}
        </h3>
        <p className="mb-4 text-xs text-slate-500">
          {flight.from} → {flight.to} · giờ đi hiện tại {formatDateTime(flight.departureTime)}
        </p>

        {danger && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            <b>Không thể hoàn tác.</b> Sàn sẽ tự hủy toàn bộ vé đã đặt cho chuyến này, hoàn 100% tiền và gửi thông báo
            cho khách.
          </div>
        )}
        {target === 'SCHEDULED' && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700">
            Chuyến trở về trạng thái đúng giờ và giờ cất cánh theo lịch gốc.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {target === 'DELAYED' && (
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
          )}

          {target !== 'SCHEDULED' && (
            <div>
              <label className="adm-label">Lý do (hiển thị cho khách)</label>
              <input
                type="text"
                maxLength={200}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={target === 'DELAYED' ? 'Thời tiết xấu tại sân bay đi' : 'Điều chỉnh khai thác'}
                className={INPUT}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="adm-btn-ghost px-4 py-2 text-sm"
            >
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
