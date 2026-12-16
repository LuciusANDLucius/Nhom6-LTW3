import React, { useState } from 'react';
import { IconPlane } from '../../components/adminIcons';
import { OccModal } from './AirlineUi';

const INPUT = 'occ-input w-full';
const FALLBACK_AIRCRAFT = [
  { aircraftCode: 'VN-A601', aircraftType: 'Airbus A321neo', status: 'ACTIVE' },
  { aircraftCode: 'VN-A602', aircraftType: 'Airbus A321neo', status: 'ACTIVE' },
  { aircraftCode: 'VN-A603', aircraftType: 'Airbus A320neo', status: 'ACTIVE' },
  { aircraftCode: 'VN-A604', aircraftType: 'Airbus A320neo', status: 'ACTIVE' },
  { aircraftCode: 'VN-A605', aircraftType: 'Airbus A320', status: 'ACTIVE' },
  { aircraftCode: 'VN-A606', aircraftType: 'Boeing 787-9', status: 'ACTIVE' },
];

// Form tạo chuyến mới (hỗ trợ DRAFT hoặc PUBLISHED) hoặc sửa giờ/máy bay/giá gốc hãng
export default function AirlineFlightModal({ flight, airports, fleet = [], saving, onSave, onClose }) {
  const editing = Boolean(flight);
  const aircraftOptions = fleet.length > 0 ? fleet : FALLBACK_AIRCRAFT;

  const [form, setForm] = useState(() =>
    editing
      ? {
          departureTime: (flight.departureTime || '').slice(0, 16),
          arrivalTime: (flight.arrivalTime || '').slice(0, 16),
          baseFare: flight.baseFare,
          aircraftCode: flight.aircraftCode || aircraftOptions[0]?.aircraftCode || 'VN-A601',
          gate: flight.gate || 'G01',
        }
      : {
          flightNumber: '',
          airline: 'Vi Vu Air',
          from: airports[0]?.code || 'SGN',
          to: airports[1]?.code || airports[0]?.code || 'HAN',
          departureTime: '',
          arrivalTime: '',
          baseFare: '',
          aircraftCode: aircraftOptions.find((a) => !a.status || a.status === 'ACTIVE')?.aircraftCode || 'VN-A606',
          gate: 'G01',
          publishStatus: 'PUBLISHED',
        }
  );

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      departureTime: form.departureTime,
      arrivalTime: form.arrivalTime,
      baseFare: Number(form.baseFare),
      aircraftCode: form.aircraftCode,
      gate: form.gate.trim().toUpperCase(),
    };
    if (!editing) {
      payload.flightNumber = form.flightNumber.trim().toUpperCase();
      payload.airline = form.airline.trim();
      payload.from = form.from;
      payload.to = form.to;
      payload.publishStatus = form.publishStatus;
    }
    onSave(payload);
  };

  return (
    <OccModal
      title={editing ? `Cập nhật chuyến bay ${flight.flightNumber}` : 'Tạo chuyến bay mới'}
      subtitle="Tự động kiểm tra quay đầu tàu bay tối thiểu 35 phút và tình trạng kỹ thuật AOG/Bảo dưỡng."
      icon={<IconPlane className="h-4 w-4" />}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!editing && (
          <>
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="occ-label">Số hiệu chuyến bay</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.flightNumber}
                  onChange={set('flightNumber')}
                  placeholder="VV777"
                  className={`${INPUT} font-mono uppercase`}
                />
              </div>
              <div>
                <label className="occ-label">Hãng khai thác</label>
                <input type="text" value={form.airline} onChange={set('airline')} className={INPUT} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="occ-label">Sân bay đi</label>
                <select required value={form.from} onChange={set('from')} className={INPUT}>
                  {airports.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} - {a.city}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="occ-label">Sân bay đến</label>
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

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className="occ-label">Tàu bay khai thác</label>
            <select value={form.aircraftCode} onChange={set('aircraftCode')} className={INPUT}>
              {aircraftOptions.map((ac) => {
                const code = ac.aircraftCode || ac.code;
                const type = ac.aircraftType || '';
                const st = ac.status && ac.status !== 'ACTIVE' ? ` [${ac.status}]` : '';
                return (
                  <option key={code} value={code}>
                    {code} · {type}
                    {st}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="occ-label">Cổng khởi hành</label>
            <input
              type="text"
              value={form.gate}
              onChange={(e) => setForm({ ...form, gate: e.target.value.toUpperCase() })}
              placeholder="G01"
              className={`${INPUT} font-mono uppercase`}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className="occ-label">Giờ cất cánh</label>
            <input
              type="datetime-local"
              required
              value={form.departureTime}
              onChange={set('departureTime')}
              className={`${INPUT} font-mono`}
            />
          </div>
          <div>
            <label className="occ-label">Giờ hạ cánh</label>
            <input
              type="datetime-local"
              required
              value={form.arrivalTime}
              onChange={set('arrivalTime')}
              className={`${INPUT} font-mono`}
            />
          </div>
        </div>

        <div className={editing ? '' : 'grid grid-cols-2 gap-3.5'}>
          <div>
            <label className="occ-label">Giá gốc hãng (VND)</label>
            <input
              type="number"
              required
              min="1000"
              step="1000"
              value={form.baseFare}
              onChange={set('baseFare')}
              placeholder="1290000"
              className={`${INPUT} font-mono`}
            />
          </div>
          {!editing && (
            <div>
              <label className="occ-label">Trạng thái phát hành</label>
              <select value={form.publishStatus} onChange={set('publishStatus')} className={INPUT}>
                <option value="PUBLISHED">PUBLISHED · Mở bán lên Sàn</option>
                <option value="DRAFT">DRAFT · Lưu nháp nội bộ</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="occ-btn-ghost px-4 py-2 text-xs">
            Hủy bỏ
          </button>
          <button type="submit" disabled={saving} className="occ-btn-primary px-4 py-2 text-xs">
            {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo chuyến bay'}
          </button>
        </div>
      </form>
    </OccModal>
  );
}
