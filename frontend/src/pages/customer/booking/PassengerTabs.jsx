import React from 'react';
import { fullName } from './passengers';

// Các ô chữ nhật chọn hành khách ở đầu bảng chọn ghế / dịch vụ
export default function PassengerTabs({ passengers, activeKey, onSelect, note, fromCode, toCode }) {
  return (
    <div className="flex gap-2.5 overflow-x-auto pb-1">
      {passengers.map((p) => {
        const active = p.key === activeKey;
        return (
          <button
            key={p.key}
            type="button"
            onClick={() => onSelect(p.key)}
            className={`min-w-[190px] shrink-0 overflow-hidden rounded-lg border text-center shadow-sm ${
              active ? 'border-vj-red' : 'border-slate-200 opacity-70'
            }`}
          >
            <div className={`px-3 py-1.5 ${active ? 'bg-vj-red text-white' : 'bg-slate-200 text-slate-600'}`}>
              <div className="text-[11px]">{p.label}</div>
              <div className="truncate text-xs font-extrabold uppercase">{fullName(p) || p.label}</div>
            </div>
            <div className="bg-white px-2 py-1.5">
              <div className="text-xs font-extrabold text-slate-900">
                {fromCode} <span className="text-vj-red">✈</span> {toCode}
              </div>
              <div className="truncate text-[11px] font-semibold text-emerald-700">{note(p) || '\u00a0'}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
