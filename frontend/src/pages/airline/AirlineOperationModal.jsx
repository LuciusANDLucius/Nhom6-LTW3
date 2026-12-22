import React, { useMemo, useState } from 'react';
import { IconCheckCircle, IconClock, IconSliders } from '../../components/adminIcons';
import { formatDateTime } from '../../utils/formatters';
import { OccModal } from './AirlineUi';

export const OPERATION_PHASES = [
  { id: 'SCHEDULED', label: 'Đã lên lịch', idx: 0 },
  { id: 'REFUELING', label: 'Đang nạp nhiên liệu', idx: 1 },
  { id: 'BOARDING', label: 'Đang lên máy bay', idx: 2 },
  { id: 'PREPARING_TAKEOFF', label: 'Đang chuẩn bị cất cánh', idx: 3 },
  { id: 'DEPARTING', label: 'Đang khởi hành (tự ghi ATD)', idx: 4 },
  { id: 'IN_FLIGHT', label: 'Đang bay', idx: 5 },
  { id: 'LANDED', label: 'Đã hạ cánh (tự ghi ATA)', idx: 6 },
];

// Modal cập nhật tiến trình khai thác theo State Machine tuần tự + ghi nhận ATD/ATA
export default function AirlineOperationModal({ flight, saving, onSave, onClose }) {
  const currentPhase = flight.operationPhase || 'SCHEDULED';
  const currentIdx = OPERATION_PHASES.find((p) => p.id === currentPhase)?.idx ?? 0;

  const allowedSet = useMemo(() => {
    if (Array.isArray(flight.nextAllowedPhases) && flight.nextAllowedPhases.length > 0) {
      return new Set(flight.nextAllowedPhases);
    }
    const map = {
      SCHEDULED: ['SCHEDULED', 'REFUELING', 'BOARDING'],
      REFUELING: ['REFUELING', 'BOARDING'],
      BOARDING: ['BOARDING', 'PREPARING_TAKEOFF'],
      PREPARING_TAKEOFF: ['PREPARING_TAKEOFF', 'DEPARTING'],
      DEPARTING: ['DEPARTING', 'IN_FLIGHT'],
      IN_FLIGHT: ['IN_FLIGHT', 'LANDED'],
      LANDED: [],
      CANCELLED: [],
    };
    return new Set(map[currentPhase] || [currentPhase]);
  }, [flight.nextAllowedPhases, currentPhase]);

  const defaultNext = useMemo(() => {
    // Còn hơn 3 giờ mới bay thì máy chủ chưa cho chuyển tiến trình: giữ nguyên để vẫn sửa được cổng / ghi chú
    const tooEarly = new Date(flight.departureTime).getTime() - Date.now() > 3 * 60 * 60 * 1000;
    const forward = [...allowedSet].find((p) => p !== currentPhase);
    return (!tooEarly && forward) || currentPhase;
  }, [allowedSet, currentPhase, flight.departureTime]);

  const [operationPhase, setOperationPhase] = useState(defaultNext);
  const [gate, setGate] = useState(flight.gate || 'G01');
  const [note, setNote] = useState(flight.operationNote || '');

  const isTerminal = currentPhase === 'LANDED' || currentPhase === 'CANCELLED';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isTerminal) return;
    onSave({
      operationPhase,
      gate: gate.trim().toUpperCase(),
      note: note.trim(),
    });
  };

  return (
    <OccModal
      title={`Tiến trình khai thác OCC · ${flight.flightNumber}`}
      subtitle={`${flight.from} → ${flight.to} · Tàu bay ${flight.aircraftCode || '—'} (${flight.aircraftType || '—'})`}
      icon={<IconSliders className="h-4 w-4" />}
      maxWidth="max-w-md"
      onClose={onClose}
    >
      {/* Mốc giờ thực tế ATD / ATA */}
      {(flight.actualDepartureTime || flight.actualArrivalTime) && (
        <div className="mb-4 flex flex-wrap gap-3 rounded-lg border border-blue-200 bg-[#EFF6FF] px-3.5 py-2 font-mono text-[11px] text-[#1E3A8A]">
          <span className="inline-flex items-center gap-1 font-semibold">
            <IconClock className="h-3.5 w-3.5 text-[#EA580C]" />
            ATD: <strong>{flight.actualDepartureTime ? formatDateTime(flight.actualDepartureTime) : '—'}</strong>
          </span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <IconCheckCircle className="h-3.5 w-3.5 text-emerald-700" />
            ATA: <strong>{flight.actualArrivalTime ? formatDateTime(flight.actualArrivalTime) : '—'}</strong>
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <label className="occ-label mb-0">State Machine tiến trình tuần tự</label>
            <span className="text-[10px] font-semibold text-slate-500">Chặn nhảy lùi / bỏ cóc</span>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {OPERATION_PHASES.map((p) => {
              const isAllowed = allowedSet.has(p.id);
              const isCurrent = p.id === currentPhase;
              const isPast = p.idx < currentIdx;
              return (
                <label
                  key={p.id}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    !isAllowed
                      ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400'
                      : operationPhase === p.id
                      ? 'cursor-pointer border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'cursor-pointer border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="operationPhase"
                      value={p.id}
                      disabled={!isAllowed}
                      checked={operationPhase === p.id}
                      onChange={() => setOperationPhase(p.id)}
                      className="accent-[#1E3A8A]"
                    />
                    <span>{p.label}</span>
                  </span>
                  <span className="text-[10px] font-bold">
                    {isCurrent ? (
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[#1E3A8A]">Hiện tại</span>
                    ) : isPast ? (
                      <span className="text-emerald-700">Đã xong</span>
                    ) : isAllowed ? (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">Bước kế tiếp</span>
                    ) : (
                      <span className="font-mono opacity-50">Chưa tới</span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="occ-label">Cổng (Gate)</label>
            <input
              type="text"
              disabled={isTerminal}
              value={gate}
              onChange={(e) => setGate(e.target.value.toUpperCase())}
              placeholder="G04"
              maxLength={10}
              className="occ-input w-full font-mono uppercase"
            />
          </div>
          <div className="col-span-2">
            <label className="occ-label">Ghi chú khai thác</label>
            <input
              type="text"
              disabled={isTerminal}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Đang tiếp nhiên liệu tại bến đỗ 12"
              className="occ-input w-full"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="occ-btn-ghost px-4 py-2 text-xs">
            Đóng
          </button>
          {!isTerminal && (
            <button type="submit" disabled={saving} className="occ-btn-primary px-4 py-2 text-xs">
              {saving ? 'Đang lưu...' : 'Lưu tiến trình'}
            </button>
          )}
        </div>
      </form>
    </OccModal>
  );
}
