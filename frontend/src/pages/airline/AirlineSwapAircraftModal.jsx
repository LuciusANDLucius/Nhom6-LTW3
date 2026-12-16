import React, { useState } from 'react';
import { IconClose, IconRefresh } from '../../components/adminIcons';
import { formatDateTime } from '../../utils/formatters';

// Modal Đổi tàu bay khẩn cấp (Aircraft Swap) khi tàu cũ bị AOG / bảo dưỡng / trễ quay đầu
export default function AirlineSwapAircraftModal({ flight, fleet = [], saving, onSave, onClose }) {
  const candidates = fleet.filter((a) => (a.aircraftCode || a.code) !== flight.aircraftCode);
  const [newAircraftCode, setNewAircraftCode] = useState(
    () =>
      candidates.find((a) => !a.status || a.status === 'ACTIVE')?.aircraftCode ||
      candidates[0]?.aircraftCode ||
      ''
  );
  const [reason, setReason] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newAircraftCode) return;
    onSave({ newAircraftCode, reason: reason.trim() });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-1 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <IconRefresh className="h-4 w-4" />
            </span>
            <h3 className="text-lg font-extrabold text-slate-900">Đổi tàu bay · {flight.flightNumber}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-slate-500">
          {flight.from} → {flight.to} · {formatDateTime(flight.departureTime)} · Tàu hiện tại:{' '}
          <strong className="text-slate-800">{flight.aircraftCode || '—'}</strong>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="adm-label">Chọn tàu bay thay thế</label>
            <select
              required
              value={newAircraftCode}
              onChange={(e) => setNewAircraftCode(e.target.value)}
              className="adm-input w-full"
            >
              <option value="">-- Chọn tàu bay --</option>
              {candidates.map((a) => {
                const code = a.aircraftCode || a.code;
                const st = a.status || 'ACTIVE';
                return (
                  <option key={code} value={code} disabled={st !== 'ACTIVE'}>
                    {code} · {a.aircraftType} ({a.homeBase}) {st !== 'ACTIVE' ? `— [${st}]` : '— Sẵn sàng'}
                  </option>
                );
              })}
            </select>
            <p className="mt-1 text-[11px] text-slate-500">
              Hệ thống kiểm tra tự động điều kiện quay đầu tối thiểu 35 phút và không trùng khung bảo dưỡng.
            </p>
          </div>

          <div>
            <label className="adm-label">Lý do đổi tàu bay (ghi vào nhật ký OCC)</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="VD: Tàu VN-A601 gặp sự cố kỹ thuật AOG"
              maxLength={200}
              className="adm-input w-full"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} className="adm-btn-ghost px-4 py-2 text-sm">
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || !newAircraftCode}
              className="rounded-lg bg-vj-red px-4 py-2 text-sm font-semibold text-white hover:bg-vj-redDark disabled:opacity-60"
            >
              {saving ? 'Đang đổi tàu...' : 'Xác nhận Aircraft Swap'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
