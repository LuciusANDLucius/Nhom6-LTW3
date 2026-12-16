import React, { useMemo, useState } from 'react';
import { IconCheckCircle, IconClock, IconClose, IconSliders } from '../../components/adminIcons';
import { formatDateTime } from '../../utils/formatters';

export const OPERATION_PHASES = [
  { id: 'SCHEDULED', label: 'Đã lên lịch', idx: 0 },
  { id: 'REFUELING', label: 'Đang nạp nhiên liệu', idx: 1 },
  { id: 'BOARDING', label: 'Đang lên máy bay', idx: 2 },
  { id: 'PREPARING_TAKEOFF', label: 'Đang chuẩn bị cất cánh', idx: 3 },
  { id: 'DEPARTING', label: 'Đang khởi hành (tự ghi ATD)', idx: 4 },
  { id: 'IN_FLIGHT', label: 'Đang bay', idx: 5 },
  { id: 'LANDED', label: 'Đã hạ cánh (tự ghi ATA)', idx: 6 },
];

// Modal cập nhật tiến trình khai thác theo State Machine tuần tự (chỉ cho tiến bước kế tiếp hoặc giữ nguyên đổi cổng/ghi chú)
export default function AirlineOperationModal({ flight, saving, onSave, onClose }) {
  const currentPhase = flight.operationPhase || 'SCHEDULED';
  const currentIdx = OPERATION_PHASES.find((p) => p.id === currentPhase)?.idx ?? 0;

  const allowedSet = useMemo(() => {
    if (Array.isArray(flight.nextAllowedPhases) && flight.nextAllowedPhases.length > 0) {
      return new Set(flight.nextAllowedPhases);
    }
    // Fallback an toàn theo quy tắc State Machine tuần tự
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
    const forward = [...allowedSet].find((p) => p !== currentPhase);
    return forward || currentPhase;
  }, [allowedSet, currentPhase]);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-1 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <IconSliders className="h-4 w-4" />
            </span>
            <h3 className="text-lg font-extrabold text-slate-900">
              Tiến trình khai thác · {flight.flightNumber}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          {flight.from} → {flight.to} · Tàu bay {flight.aircraftCode || '—'} ({flight.aircraftType || '—'})
        </p>

        {/* Mốc giờ thực tế ATD / ATA */}
        {(flight.actualDepartureTime || flight.actualArrivalTime) && (
          <div className="mt-3 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold">
              <IconClock className="h-3.5 w-3.5 text-amber-600" />
              ATD: <strong>{flight.actualDepartureTime ? formatDateTime(flight.actualDepartureTime) : '—'}</strong>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold">
              <IconCheckCircle className="h-3.5 w-3.5 text-emerald-600" />
              ATA: <strong>{flight.actualArrivalTime ? formatDateTime(flight.actualArrivalTime) : '—'}</strong>
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <label className="adm-label">Chuyển bước tiến trình tuần tự</label>
              <span className="text-[10px] font-semibold text-slate-400">Không cho nhảy lùi / bỏ cóc</span>
            </div>
            <div className="mt-1.5 grid grid-cols-1 gap-1.5">
              {OPERATION_PHASES.map((p) => {
                const isAllowed = allowedSet.has(p.id);
                const isCurrent = p.id === currentPhase;
                const isPast = p.idx < currentIdx;
                return (
                  <label
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      !isAllowed
                        ? 'cursor-not-allowed border-slate-100 bg-slate-50/70 text-slate-400'
                        : operationPhase === p.id
                        ? 'cursor-pointer border-vj-red bg-red-50/70 text-vj-red shadow-2xs'
                        : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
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
                        className="accent-vj-red"
                      />
                      <span>{p.label}</span>
                    </span>
                    <span className="text-[10px] font-bold">
                      {isCurrent ? (
                        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-700">Hiện tại</span>
                      ) : isPast ? (
                        <span className="text-emerald-600">Đã xong</span>
                      ) : isAllowed ? (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-700">Bước kế tiếp</span>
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
              <label className="adm-label">Cổng (Gate)</label>
              <input
                type="text"
                disabled={isTerminal}
                value={gate}
                onChange={(e) => setGate(e.target.value.toUpperCase())}
                placeholder="G04"
                maxLength={10}
                className="adm-input w-full uppercase"
              />
            </div>
            <div className="col-span-2">
              <label className="adm-label">Ghi chú khai thác</label>
              <input
                type="text"
                disabled={isTerminal}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Đang tiếp nhiên liệu tại bến đỗ 12"
                className="adm-input w-full"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} className="adm-btn-ghost px-4 py-2 text-sm">
              Đóng
            </button>
            {!isTerminal && (
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-vj-red px-4 py-2 text-sm font-semibold text-white hover:bg-vj-redDark disabled:opacity-60"
              >
                {saving ? 'Đang lưu...' : 'Lưu tiến trình'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
