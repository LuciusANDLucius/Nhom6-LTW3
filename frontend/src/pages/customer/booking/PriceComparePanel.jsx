import React, { useEffect, useState } from 'react';
import { getErrorMessage, priceCompareApi } from '../../../api/client';

const REASON_TEXT = {
  QUOTA_EXCEEDED: 'Hôm nay đã hết lượt tra cứu giá tham khảo. Vui lòng thử lại vào ngày mai.',
  PROVIDER_ERROR: 'Nguồn giá tham khảo đang không phản hồi. Bạn vẫn đặt vé bình thường.',
  NO_DATA: 'Chưa có dữ liệu giá tham khảo cho chặng và ngày này.',
  NO_API_KEY: 'Tính năng chưa được cấu hình.',
  DISABLED: 'Tính năng so sánh giá đang tắt.',
};

const money = (v) => `${new Intl.NumberFormat('vi-VN').format(v)}₫`;
const hhmm = (iso) => (iso ? String(iso).slice(11, 16) : '--:--');

/**
 * Khối mở rộng "So sánh giá thị trường". Hoàn toàn độc lập với luồng đặt vé:
 * tắt ở backend thì khối này không hiện; lỗi thì chỉ báo trong khối này.
 */
export default function PriceComparePanel({ from, to, date, user, onRequireLogin }) {
  const [enabled, setEnabled] = useState(false);
  const [remaining, setRemaining] = useState(null);
  const [state, setState] = useState({ status: 'idle', data: null, error: '' });

  useEffect(() => {
    let active = true;
    priceCompareApi
      .status()
      .then((s) => {
        if (active) {
          setEnabled(Boolean(s.enabled));
          setRemaining(s.remainingToday);
        }
      })
      .catch(() => active && setEnabled(false));
    return () => {
      active = false;
    };
  }, []);

  // Đổi chặng hoặc ngày thì xóa kết quả cũ
  useEffect(() => {
    setState({ status: 'idle', data: null, error: '' });
  }, [from, to, date]);

  if (!enabled) return null;

  const load = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    setState({ status: 'loading', data: null, error: '' });
    try {
      const data = await priceCompareApi.compare(from, to, date);
      setState({ status: 'done', data, error: '' });
      priceCompareApi.status().then((s) => setRemaining(s.remainingToday)).catch(() => {});
    } catch (err) {
      setState({ status: 'error', data: null, error: getErrorMessage(err) });
    }
  };

  const { status, data, error } = state;

  return (
    <div className="rounded-lg bg-white border border-slate-200 px-5 py-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-extrabold text-slate-900">So sánh giá thị trường</div>
          <div className="text-xs text-slate-500">
            Giá tham khảo từ Google Flights, chỉ để đối chiếu. Các chuyến này không đặt được qua hệ thống.
          </div>
        </div>
        {status !== 'done' && (
          <button
            type="button"
            onClick={load}
            disabled={status === 'loading'}
            className="rounded-md border border-slate-300 hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition disabled:opacity-60"
          >
            {status === 'loading' ? 'Đang tra cứu...' : 'Xem giá tham khảo'}
          </button>
        )}
      </div>

      {status === 'error' && <p className="mt-3 text-xs text-vj-red">{error}</p>}

      {status === 'done' && data && !data.available && (
        <p className="mt-3 text-xs text-amber-700">{REASON_TEXT[data.reason] || 'Chưa lấy được giá tham khảo.'}</p>
      )}

      {status === 'done' && data?.available && (
        <div className="mt-3">
          <div className="text-xs font-bold text-slate-600 mb-1.5">Giá thấp nhất của từng hãng ({data.source})</div>
          <ul className="divide-y divide-slate-100 border border-slate-100 rounded-md">
            {data.cheapestByAirline.map((q) => (
              <li key={q.airline} className="flex items-center justify-between px-3 py-2">
                <span className="text-slate-800">
                  <strong>{q.airline}</strong>{' '}
                  <span className="text-xs text-slate-500">
                    {q.flightNumber} · {hhmm(q.departureTime)} → {hhmm(q.arrivalTime)}
                  </span>
                </span>
                <strong className="text-slate-900">{money(q.price)}</strong>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Cập nhật lúc {hhmm(data.fetchedAt)}; kết quả được lưu tạm vài giờ.
            {remaining !== null && ` Còn ${remaining} lượt tra cứu hôm nay.`}
          </p>
        </div>
      )}
    </div>
  );
}
