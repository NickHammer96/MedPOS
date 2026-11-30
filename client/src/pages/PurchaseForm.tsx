import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, money, Product, Purchase, Supplier } from '../api';
import { useAuth } from '../components/auth';
import { Autocomplete, toast, useFetch } from '../components/ui';

interface Line {
  key: string;
  product: Product;
  unit_name: string;
  lot_no: string;
  expiry_date: string;
  quantity: number;
  unit_cost: number;
}

export default function PurchaseForm() {
  const { branchId, branchName } = useAuth();
  const nav = useNavigate();
  const { data: suppliers } = useFetch<Supplier[]>('/suppliers');
  const [supplierId, setSupplierId] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [paid, setPaid] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const total = lines.reduce((s, l) => s + l.quantity * l.unit_cost, 0);
  const update = (key: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const factorOf = (p: Product, unit: string) => (unit === p.base_unit ? 1 : p.units.find((u) => u.unit_name === unit)?.factor || 1);

  const add = (p: Product) =>
    setLines((ls) => [
      ...ls,
      { key: `${p.id}-${Date.now()}`, product: p, unit_name: p.base_unit, lot_no: '', expiry_date: '', quantity: 1, unit_cost: Math.round(p.cost_price) },
    ]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const p = await api.post<Purchase>('/purchases', {
        branch_id: branchId,
        supplier_id: supplierId ? Number(supplierId) : null,
        paid: paid ?? total,
        note,
        items: lines.map((l) => ({
          product_id: l.product.id, unit_name: l.unit_name, lot_no: l.lot_no, expiry_date: l.expiry_date || null,
          quantity: l.quantity, unit_cost: l.unit_cost,
        })),
      });
      toast(`Đã tạo phiếu nhập ${p.code}`);
      nav('/purchases');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-head"><h1>Nhập hàng <span className="muted" style={{ fontSize: 15, fontWeight: 500 }}>· {branchName}</span></h1></div>
      <div className="grid grid-main">
        <div className="card">
          <Autocomplete<Product>
            placeholder="Tìm hàng hóa để thêm vào phiếu nhập..."
            fetchUrl={(q) => `/products?q=${encodeURIComponent(q)}`}
            onSelect={add}
            renderItem={(p) => (
              <>
                <div><div className="bold">{p.name}</div><div className="small muted">{p.code} · Tồn: {p.stock} {p.base_unit}</div></div>
                <span className="muted">Giá vốn {money(p.cost_price)}</span>
              </>
            )}
          />
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table className="table">
              <thead>
                <tr><th>Hàng hóa</th><th>Số lô *</th><th>Hạn sử dụng</th><th>Đơn vị</th><th className="r">SL</th><th className="r">Giá nhập (VND)</th><th className="r">Thành tiền</th><th /></tr>
              </thead>
              <tbody>
                {lines.length === 0 && <tr><td colSpan={8} className="empty">Chưa có hàng hóa. Tìm và chọn ở ô phía trên.</td></tr>}
                {lines.map((l) => (
                  <tr key={l.key}>
                    <td><div className="bold">{l.product.name}</div><div className="small muted">{l.product.code}</div></td>
                    <td><input className="input sm" style={{ width: 100 }} value={l.lot_no} onChange={(e) => update(l.key, { lot_no: e.target.value })} /></td>
                    <td><input className="input sm" type="date" value={l.expiry_date} onChange={(e) => update(l.key, { expiry_date: e.target.value })} /></td>
                    <td>
                      <select
                        className="select"
                        value={l.unit_name}
                        onChange={(e) => {
                          const oldF = factorOf(l.product, l.unit_name);
                          const newF = factorOf(l.product, e.target.value);
                          update(l.key, { unit_name: e.target.value, unit_cost: Math.round((l.unit_cost / oldF) * newF) });
                        }}
                      >
                        <option value={l.product.base_unit}>{l.product.base_unit}</option>
                        {l.product.units.map((u) => <option key={u.unit_name} value={u.unit_name}>{u.unit_name} ({u.factor})</option>)}
                      </select>
                    </td>
                    <td className="r"><input className="input sm num" style={{ width: 80 }} type="number" min={1} value={l.quantity} onChange={(e) => update(l.key, { quantity: Number(e.target.value) || 0 })} /></td>
                    <td className="r"><input className="input sm num" style={{ width: 110 }} type="number" min={0} value={l.unit_cost} onChange={(e) => update(l.key, { unit_cost: Number(e.target.value) || 0 })} /></td>
                    <td className="r bold">{money(l.quantity * l.unit_cost)}</td>
                    <td><button className="icon-btn" onClick={() => setLines(lines.filter((x) => x.key !== l.key))}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card" style={{ alignSelf: 'start' }}>
          {error && <div className="alert">{error}</div>}
          <div className="field" style={{ marginBottom: 12 }}>
            <label>Nhà cung cấp</label>
            <select className="select" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">— Chọn nhà cung cấp —</option>
              {suppliers?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="pos-row total"><span>Tổng tiền hàng</span><span className="v">{money(total)}</span></div>
          <div className="pos-row">
            <span>Tiền trả NCC (VND)</span>
            <input className="input num" type="number" min={0} value={paid ?? total} onChange={(e) => setPaid(Number(e.target.value) || 0)} />
          </div>
          <div className="pos-row"><span>Tính vào công nợ</span><b>{money(Math.max(0, total - (paid ?? total)))}</b></div>
          <div className="field" style={{ marginTop: 8 }}>
            <label>Ghi chú</label>
            <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <button className="btn primary lg" style={{ width: '100%', justifyContent: 'center', marginTop: 12 }} disabled={saving || lines.length === 0} onClick={save}>
            {saving ? 'Đang lưu...' : 'Hoàn thành nhập hàng'}
          </button>
        </div>
      </div>
    </>
  );
}
