import React, { useState } from 'react';
import { IconRefresh } from '../../components/adminIcons';
import { formatDateTime } from '../../utils/formatters';
import { OccModal } from './AirlineUi';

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
    <OccModal
      title={`Đổi tàu bay (Aircraft Swap) · ${flight.flightNumber}`}
      subtitle={`${flight.from} → ${flight.to} · ${formatDateTime(flight.departureTime)} · Tàu hiện tại: ${flight.aircraftCode || '—'}`}
      icon={<IconRefresh className="h-4 w-4" />}
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="occ-label">Chọn tàu bay thay thế (chỉ tàu ACTIVE)</label>
          <select
            required
            autoFocus
            value={newAircraftCode}
            onChange={(e) => setNewAircraftCode(e.target.value)}
            className="occ-input w-full"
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
          <p className="mt-1.5 text-[11px] text-slate-500">
            Hệ thống tự kiểm tra ràng buộc quay đầu tối thiểu 35 phút và không trùng khung bảo dưỡng.
          </p>
        </div>

        <div>
          <label className="occ-label">Lý do đổi tàu bay (ghi vào Nhật ký OCC)</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Tàu VN-A601 gặp sự cố kỹ thuật AOG"
            maxLength={200}
            className="occ-input w-full"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="occ-btn-ghost px-4 py-2 text-xs">
            Hủy
          </button>
          <button type="submit" disabled={saving || !newAircraftCode} className="occ-btn-primary px-4 py-2 text-xs">
            {saving ? 'Đang đổi tàu...' : 'Xác nhận Aircraft Swap'}
          </button>
        </div>
      </form>
    </OccModal>
  );
}
