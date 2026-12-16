import React, { useMemo, useState } from 'react';
import { getErrorMessage, voucherApi } from '../../api/client';
import {
  IconCheckCircle,
  IconClose,
  IconEdit,
  IconMoney,
  IconPause,
  IconPlay,
  IconPlus,
  IconSearch,
  IconTrash,
  IconVoucher,
} from '../../components/adminIcons';
import { Badge, EmptyRow, StatCard } from '../../components/adminUi';

const fmtMoney = (v) => `${Number(v || 0).toLocaleString('vi-VN')} đ`;

const toInputDateTime = (iso) => {
  if (!iso) return '';
  return String(iso).slice(0, 16);
};

const defaultForm = () => {
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return {
    code: '',
    description: '',
    discountType: 'PERCENT',
    discountValue: '10',
    maxDiscountAmount: '300000',
    minOrderAmount: '500000',
    usageLimit: '100',
    perUserLimit: '1',
    startAt: fmt(now),
    endAt: fmt(nextMonth),
    active: true,
  };
};

export default function VouchersPage({ vouchers, onRefresh, notify }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const now = Date.now();

  const getStatusInfo = (v) => {
    const start = v.startAt ? new Date(v.startAt).getTime() : 0;
    const end = v.endAt ? new Date(v.endAt).getTime() : Infinity;
    if (!v.active) return { key: 'PAUSED', tone: 'gray', label: 'Tạm ngưng' };
    if (now < start) return { key: 'UPCOMING', tone: 'blue', label: 'Sắp diễn ra' };
    if (now > end) return { key: 'EXPIRED', tone: 'red', label: 'Hết hạn' };
    if (v.usageLimit != null && v.usedCount >= v.usageLimit) {
      return { key: 'DEPLETED', tone: 'amber', label: 'Hết lượt' };
    }
    return { key: 'ACTIVE', tone: 'green', label: 'Đang hoạt động' };
  };

  const stats = useMemo(() => {
    let activeCount = 0;
    let totalUsed = 0;
    (vouchers || []).forEach((v) => {
      if (getStatusInfo(v).key === 'ACTIVE') activeCount++;
      totalUsed += Number(v.usedCount || 0);
    });
    return { total: (vouchers || []).length, activeCount, totalUsed };
  }, [vouchers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (vouchers || []).filter((v) => {
      const info = getStatusInfo(v);
      if (statusFilter !== 'ALL' && info.key !== statusFilter) return false;
      if (q) {
        const hay = `${v.code || ''} ${v.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vouchers, search, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(defaultForm());
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditingId(v.id);
    setForm({
      code: v.code || '',
      description: v.description || '',
      discountType: v.discountType || 'PERCENT',
      discountValue: String(v.discountValue ?? ''),
      maxDiscountAmount: v.maxDiscountAmount != null ? String(v.maxDiscountAmount) : '',
      minOrderAmount: String(v.minOrderAmount ?? 0),
      usageLimit: v.usageLimit != null ? String(v.usageLimit) : '',
      perUserLimit: String(v.perUserLimit ?? 1),
      startAt: toInputDateTime(v.startAt),
      endAt: toInputDateTime(v.endAt),
      active: Boolean(v.active),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue || 0),
        maxDiscountAmount:
          form.discountType === 'PERCENT' && form.maxDiscountAmount !== ''
            ? Number(form.maxDiscountAmount)
            : null,
        minOrderAmount: Number(form.minOrderAmount || 0),
        usageLimit: form.usageLimit !== '' ? Number(form.usageLimit) : null,
        perUserLimit: Number(form.perUserLimit || 1),
        startAt: form.startAt.length === 16 ? `${form.startAt}:00` : form.startAt,
        endAt: form.endAt.length === 16 ? `${form.endAt}:00` : form.endAt,
        active: form.active,
      };
      if (editingId) {
        await voucherApi.update(editingId, payload);
        notify('success', `Đã cập nhật voucher ${payload.code}!`);
      } else {
        await voucherApi.create(payload);
        notify('success', `Đã tạo voucher ${payload.code}!`);
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (v) => {
    setBusyId(v.id);
    try {
      await voucherApi.toggle(v.id);
      notify('success', `Đã ${v.active ? 'tạm ngưng' : 'kích hoạt'} voucher ${v.code}.`);
      onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (v) => {
    if (!window.confirm(`Xóa voucher "${v.code}"?`)) return;
    setBusyId(v.id);
    try {
      await voucherApi.remove(v.id);
      notify('success', `Đã xóa voucher ${v.code}.`);
      onRefresh();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={<IconVoucher className="h-5 w-5" />}
          label="Tổng số voucher"
          value={stats.total}
          sub="Mã khuyến mãi đã phát hành"
          tone="red"
        />
        <StatCard
          icon={<IconCheckCircle className="h-5 w-5" />}
          label="Đang hoạt động"
          value={stats.activeCount}
          sub="Còn hạn và còn lượt dùng"
          tone="green"
        />
        <StatCard
          icon={<IconMoney className="h-5 w-5" />}
          label="Tổng lượt đã áp dụng"
          value={stats.totalUsed}
          sub="Lượt sử dụng trên các đơn vé"
          tone="amber"
        />
      </div>

      <div className="adm-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-64 max-w-full">
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo mã hoặc mô tả..."
                className="adm-input w-full pl-8"
              />
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {[
                ['ALL', 'Tất cả'],
                ['ACTIVE', 'Đang chạy'],
                ['PAUSED', 'Tạm ngưng'],
                ['EXPIRED', 'Hết hạn'],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setStatusFilter(k)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    statusFilter === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <button type="button" onClick={openCreate} className="adm-btn-primary">
            <IconPlus className="h-4 w-4" />
            <span>Tạo voucher mới</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Mã / Mô tả</th>
                <th>Mức giảm</th>
                <th>Đơn tối thiểu</th>
                <th>Lượt dùng</th>
                <th>Hiệu lực</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <EmptyRow
                  colSpan={7}
                  icon={<IconVoucher className="h-5 w-5" />}
                  text="Chưa có voucher nào phù hợp."
                />
              ) : (
                filtered.map((v) => {
                  const st = getStatusInfo(v);
                  const isBusy = busyId === v.id;
                  return (
                    <tr key={v.id}>
                      <td>
                        <span className="inline-block rounded-md bg-red-50 px-2 py-0.5 font-mono text-xs font-extrabold text-vj-red">
                          {v.code}
                        </span>
                        <div className="mt-0.5 text-xs text-slate-500">{v.description || '—'}</div>
                      </td>
                      <td className="whitespace-nowrap font-semibold text-slate-800">
                        {v.discountType === 'PERCENT' ? (
                          <div>
                            <span>Giảm {v.discountValue}%</span>
                            {v.maxDiscountAmount != null && (
                              <div className="text-[11px] font-normal text-slate-400">
                                Tối đa {fmtMoney(v.maxDiscountAmount)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span>Giảm {fmtMoney(v.discountValue)}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-xs font-medium tabular-nums text-slate-700">
                        {fmtMoney(v.minOrderAmount)}
                      </td>
                      <td className="whitespace-nowrap text-xs tabular-nums text-slate-700">
                        <div className="font-bold">
                          {v.usedCount || 0} / {v.usageLimit ?? '∞'}
                        </div>
                        <div className="text-[11px] text-slate-400">{v.perUserLimit || 1} lượt/khách</div>
                      </td>
                      <td className="whitespace-nowrap text-xs tabular-nums text-slate-600">
                        <div>{v.startAt ? new Date(v.startAt).toLocaleDateString('vi-VN') : '—'}</div>
                        <div className="text-slate-400">
                          → {v.endAt ? new Date(v.endAt).toLocaleDateString('vi-VN') : '—'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      <td className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" disabled={isBusy} onClick={() => openEdit(v)} className="adm-btn-ghost">
                            <IconEdit className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </button>
                          <button type="button" disabled={isBusy} onClick={() => handleToggle(v)} className="adm-btn-warn">
                            {v.active ? <IconPause className="h-3.5 w-3.5" /> : <IconPlay className="h-3.5 w-3.5" />}
                            <span>{v.active ? 'Tạm ngưng' : 'Bật lại'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || (v.usedCount || 0) > 0}
                            title={(v.usedCount || 0) > 0 ? 'Đã có lượt dùng, hãy bấm Tạm ngưng' : 'Xóa voucher'}
                            onClick={() => handleDelete(v)}
                            className="adm-btn-danger"
                          >
                            <IconTrash className="h-3.5 w-3.5" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-rose-100 bg-rose-50/50 px-6 py-4">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingId ? 'Cập nhật voucher' : 'Tạo voucher mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="adm-btn-ghost px-2.5 py-1.5 text-xs"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-6 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="adm-label">Mã voucher *</label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="VD: HE2026"
                    className="adm-input w-full font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="adm-label">Loại giảm giá *</label>
                  <select
                    value={form.discountType}
                    onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                    className="adm-input w-full"
                  >
                    <option value="PERCENT">Theo phần trăm (%)</option>
                    <option value="FIXED">Số tiền cố định (VND)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="adm-label">Mô tả</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="VD: Giảm 10% giá vé cơ bản (tối đa 300.000đ)"
                  className="adm-input w-full"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="adm-label">
                    {form.discountType === 'PERCENT' ? 'Phần trăm giảm (%) *' : 'Số tiền giảm (VND) *'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={form.discountType === 'PERCENT' ? 100 : undefined}
                    required
                    value={form.discountValue}
                    onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                    className="adm-input w-full tabular-nums"
                  />
                </div>
                {form.discountType === 'PERCENT' ? (
                  <div>
                    <label className="adm-label">Giảm tối đa (VND, trống = không trần)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.maxDiscountAmount}
                      onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                      className="adm-input w-full tabular-nums"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="adm-label">Giá trị đơn tối thiểu (VND)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.minOrderAmount}
                      onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                      className="adm-input w-full tabular-nums"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {form.discountType === 'PERCENT' && (
                  <div>
                    <label className="adm-label">Đơn tối thiểu (VND)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.minOrderAmount}
                      onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                      className="adm-input w-full tabular-nums"
                    />
                  </div>
                )}
                <div>
                  <label className="adm-label">Tổng lượt (trống = ∞)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.usageLimit}
                    onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                    className="adm-input w-full tabular-nums"
                  />
                </div>
                <div>
                  <label className="adm-label">Lượt / khách</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.perUserLimit}
                    onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })}
                    className="adm-input w-full tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="adm-label">Bắt đầu *</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.startAt}
                    onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                    className="adm-input w-full"
                  />
                </div>
                <div>
                  <label className="adm-label">Kết thúc *</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.endAt}
                    onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                    className="adm-input w-full"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="h-4 w-4 rounded accent-vj-red"
                />
                Kích hoạt ngay sau khi lưu
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="adm-btn-ghost">
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="adm-btn-primary">
                  {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Tạo voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
