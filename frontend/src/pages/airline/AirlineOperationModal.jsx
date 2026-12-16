import React, { useState } from 'react';

export const OPERATION_PHASES = [
  { id: 'SCHEDULED', label: 'Đã lên lịch' },
  { id: 'REFUELING', label: 'Đang nạp nhiên liệu' },
  { id: 'BOARDING', label: 'Đang lên máy bay' },
  { id: 'PREPARING_TAKEOFF', label: 'Đang chuẩn bị cất cánh' },
  { id: 'DEPARTING', label: 'Đang khởi hành' },
  { id: 'IN_FLIGHT', label: 'Đang bay' },
  { id: 'LANDED', label: 'Đã hạ cánh' },
];

// Modal cập nhật tiến trình đang khai thác của chuyến bay (chỉ AIRLINE_ADMIN / FLIGHT_OPERATOR)
export default function AirlineOperationModal({ flight, saving, onSave, onClose }) {
  const [operationPhase, setOperationPhase] = useState(
    flight.operationPhase && flight.operationPhase !== 'CANCELLED' ? flight.operationPhase : 'REFUELING'
  );
  const [gate, setGate] = useState(flight.gate || 'G01');
  const [note, setNote] = useState(flight.operationNote || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      operationPhase,
      gate: gate.trim().toUpperCase(),
      note: note.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h3 className="text-lg font-extrabold text-slate-900">
          Cập nhật tiến trình khai thác · {flight.flightNumber}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          {flight.from} → {flight.to} · Tàu bay {flight.aircraftCode || '—'} ({flight.aircraftType || '—'})
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="adm-label">Tiến trình khai thác hiện tại</label>
            <div className="mt-1.5 grid grid-cols-1 gap-2">
              {OPERATION_PHASES.map((p) => (
                <label
                  key={p.id}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                    operationPhase === p.id
                      ? 'border-vj-red bg-red-50/70 text-vj-red'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="operationPhase"
                      value={p.id}
                      checked={operationPhase === p.id}
                      onChange={() => setOperationPhase(p.id)}
                      className="accent-vj-red"
                    />
                    <span>{p.label}</span>
                  </span>
                  <span className="font-mono text-[10px] opacity-60">{p.id}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="adm-label">Cổng (Gate)</label>
              <input
                type="text"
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
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Đang tiếp nhiên liệu tại bến đỗ 12"
                className="adm-input w-full"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button type="button" onClick={onClose} className="adm-btn-ghost px-4 py-2 text-sm">
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-vj-red px-4 py-2 text-sm font-semibold text-white hover:bg-vj-redDark disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : 'Lưu tiến trình'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
