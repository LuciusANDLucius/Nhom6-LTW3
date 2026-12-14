import React, { useState } from 'react';

const INPUT = 'adm-input w-full';

// Form tạo chuyến mới (flight === null) hoặc sửa giờ/giá một chuyến (flight có sẵn).
// Hãng chỉ được sửa giờ đi, giờ đến và giá; số hiệu và tuyến cố định sau khi tạo.
export default function AirlineFlightModal({ flight, airports, saving, onSave, onClose }) {
  const editing = Boolean(flight);
  const [form, setForm] = useState(() =>
    editing
      ? {
          departureTime: (flight.departureTime || '').slice(0, 16),
          arrivalTime: (flight.arrivalTime || '').slice(0, 16),
          baseFare: flight.baseFare,
        }
      : {
          flightNumber: '',
          airline: 'Vi Vu Air',
          from: airports[0]?.code || '',
          to: airports[1]?.code || airports[0]?.code || '',
          departureTime: '',
          arrivalTime: '',
          baseFare: '',
        }
  );

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      departureTime: form.departureTime,
      arrivalTime: form.arrivalTime,
      baseFare: Number(form.baseFare),
    };
    if (!editing) {
      payload.flightNumber = form.flightNumber.trim().toUpperCase();
      payload.airline = form.airline.trim();
      payload.from = form.from;
      payload.to = form.to;
    }
    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <h3 className="mb-1 text-lg font-extrabold text-slate-900">
          {editing ? `Sửa chuyến ${flight.flightNumber}` : 'Tạo chuyến bay mới'}
        </h3>
        <p className="mb-4 text-xs text-slate-500">
          {editing
            ? 'Chỉ sửa được giờ bay và giá. Sàn nhận thay đổi ngay qua RabbitMQ.'
            : 'Chuyến mới sẽ được đẩy sang sàn bán vé ngay sau khi lưu.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!editing && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="adm-label">Số hiệu chuyến bay</label>
                  <input
                    type="text"
                    required
                    value={form.flightNumber}
                    onChange={set('flightNumber')}
                    placeholder="VV777"
                    className={`${INPUT} uppercase`}
                  />
                </div>
                <div>
                  <label className="adm-label">Hãng</label>
                  <input type="text" value={form.airline} onChange={set('airline')} className={INPUT} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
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
            </>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="adm-label">Giờ cất cánh</label>
              <input
                type="datetime-local"
                required
                value={form.departureTime}
                onChange={set('departureTime')}
                className={INPUT}
              />
            </div>
            <div>
              <label className="adm-label">Giờ hạ cánh</label>
              <input
                type="datetime-local"
                required
                value={form.arrivalTime}
                onChange={set('arrivalTime')}
                className={INPUT}
              />
            </div>
          </div>

          <div>
            <label className="adm-label">Giá cơ bản (VND)</label>
            <input
              type="number"
              required
              min="1000"
              step="1000"
              value={form.baseFare}
              onChange={set('baseFare')}
              placeholder="1290000"
              className={INPUT}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="adm-btn-ghost px-4 py-2 text-sm"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-vj-red px-4 py-2 text-sm font-semibold text-white hover:bg-vj-redDark disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo chuyến'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
