import React, { useMemo, useState } from 'react';
import { airportApi, getErrorMessage } from '../../api/client';
import { EmptyRow, PageHeader } from '../../components/adminUi';

const EMPTY_FORM = { code: '', name: '', city: '' };

export default function AirportsPage({ airports, flights = [], onRefresh, notify }) {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Số chuyến bay đi và đến của từng sân bay
  const flightCount = useMemo(() => {
    const map = {};
    flights.forEach((f) => {
      (map[f.departureAirportId] = map[f.departureAirportId] || { dep: 0, arr: 0 }).dep += 1;
      (map[f.arrivalAirportId] = map[f.arrivalAirportId] || { dep: 0, arr: 0 }).arr += 1;
    });
    return map;
  }, [flights]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return airports.filter(
      (a) => !q || a.code?.toLowerCase().includes(q) || a.name?.toLowerCase().includes(q) || a.city?.toLowerCase().includes(q)
    );
  }, [airports, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (airport) => {
    setEditingId(airport.id);
    setForm({ code: airport.code, name: airport.name, city: airport.city });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await airportApi.update(editingId, form);
        notify('success', 'Cập nhật sân bay thành công!');
      } else {
        await airportApi.create(form);
        notify('success', 'Thêm sân bay mới thành công!');
      }
      setShowModal(false);
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (airport) => {
    if (!window.confirm(`Xóa sân bay ${airport.code} - ${airport.name}?`)) return;
    try {
      await airportApi.remove(airport.id);
      notify('success', `Đã xóa sân bay ${airport.code}`);
      await onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Danh mục sân bay"
        subtitle="Quản lý mã IATA và địa điểm cất/hạ cánh"
        actions={
          <>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã, tên, thành phố..."
              className="adm-input w-64"
            />
            <button onClick={openCreate} className="adm-btn-primary">
              + Thêm sân bay
            </button>
          </>
        }
      />

      <div className="adm-card overflow-hidden">
        <table className="adm-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Mã IATA</th>
              <th>Tên sân bay</th>
              <th>Thành phố</th>
              <th className="text-right">Chuyến đi</th>
              <th className="text-right">Chuyến đến</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((airport) => {
              const c = flightCount[airport.id] || { dep: 0, arr: 0 };
              return (
                <tr key={airport.id}>
                  <td className="text-xs text-slate-400">#{airport.id}</td>
                  <td>
                    <span className="inline-block rounded-md bg-slate-900 px-2.5 py-1 text-xs font-bold tracking-wider text-white">
                      {airport.code}
                    </span>
                  </td>
                  <td className="font-semibold text-slate-900">{airport.name}</td>
                  <td className="text-slate-600">{airport.city}</td>
                  <td className="text-right font-semibold text-slate-700">{c.dep}</td>
                  <td className="text-right font-semibold text-slate-700">{c.arr}</td>
                  <td className="space-x-2 whitespace-nowrap text-right">
                    <button onClick={() => openEdit(airport)} className="adm-btn-ghost">
                      Sửa
                    </button>
                    <button onClick={() => handleDelete(airport)} className="adm-btn-danger">
                      Xóa
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && <EmptyRow colSpan={7} icon="🛫" text="Chưa có sân bay nào." />}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-extrabold text-slate-900">
              {editingId ? 'Chỉnh sửa sân bay' : 'Thêm sân bay mới'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="adm-label">Mã IATA (3 ký tự)</label>
                <input
                  type="text"
                  required
                  maxLength={3}
                  minLength={3}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="SGN"
                  className="adm-input w-full uppercase"
                />
              </div>
              <div>
                <label className="adm-label">Tên sân bay</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Sân bay Tân Sơn Nhất"
                  className="adm-input w-full"
                />
              </div>
              <div>
                <label className="adm-label">Thành phố</label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="TP. Hồ Chí Minh"
                  className="adm-input w-full"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="adm-btn-ghost px-4 py-2 text-sm">
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="adm-btn-primary">
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
