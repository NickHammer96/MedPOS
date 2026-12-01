import { Fragment, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, Category, fmtDate, money, Product, ProductUnit, qs, qty } from '../api';
import { useAuth } from '../components/auth';
import { LabelPrintModal } from '../components/LabelPrint';
import { ExpiryBadge, Modal, toast, useDebounced, useFetch } from '../components/ui';

const FILTERS: [string, string][] = [
  ['', 'Tất cả'],
  ['instock', 'Còn hàng'],
  ['low', 'Sắp hết hàng'],
  ['expiring', 'Sắp hết hạn'],
  ['expired', 'Có lô hết hạn'],
];

export default function Products() {
  const { isAdmin, can, branchId, branchName } = useAuth();
  const showBranch = isAdmin && !branchId;
  const seeCost = can('cost');
  const cols = 7 + (seeCost ? 1 : 0) + (showBranch ? 1 : 0);
  const [params, setParams] = useSearchParams();
  const filter = params.get('filter') || '';
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const dq = useDebounced(q);
  const { data: products, reload } = useFetch<Product[]>(`/products${qs({ q: dq, category_id: categoryId, filter })}`);
  const { data: categories, reload: reloadCats } = useFetch<Category[]>('/categories');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [label, setLabel] = useState<{ initial?: Product } | null>(null);

  const totalValue = (products || []).reduce((s, p) => s + p.stock * p.cost_price, 0);

  return (
    <>
      <div className="page-head">
        <h1>Hàng hóa <span className="muted" style={{ fontSize: 15, fontWeight: 500 }}>· {branchName}</span></h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => setLabel({})} title="In tem giá + mã vạch để dán lên hàng">🏷 In tem</button>
          {can('products') && <button className="btn primary" onClick={() => setEditing('new')}>+ Thêm hàng hóa</button>}
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <input className="input search" placeholder="Tìm theo mã, tên thuốc, hoạt chất, mã vạch..." value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Tất cả nhóm hàng</option>
            {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="tabs">
            {FILTERS.map(([v, label]) => (
              <button key={v} className={filter === v ? 'active' : ''} onClick={() => setParams(v ? { filter: v } : {})}>{label}</button>
            ))}
          </div>
          <span className="muted" style={{ marginLeft: 'auto' }}>
            {products?.length ?? 0} mặt hàng{seeCost && <> · Giá trị tồn: <b>{money(totalValue)}</b></>}
          </span>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Mã hàng</th>
                <th>Tên hàng</th>
                {showBranch && <th>Chi nhánh</th>}
                <th>Nhóm</th>
                <th>ĐVT</th>
                <th className="r">Giá bán</th>
                {seeCost && <th className="r">Giá vốn</th>}
                <th className="r">Tồn kho</th>
                <th>Hạn gần nhất</th>
              </tr>
            </thead>
            <tbody>
              {products?.length === 0 && <tr><td colSpan={cols} className="empty">Không có hàng hóa phù hợp</td></tr>}
              {products?.map((p) => (
                <Fragment key={p.id}>
                  <tr className={`clickable ${expanded === p.id ? 'selected' : ''}`} onClick={() => setExpanded(expanded === p.id ? null : p.id)}>
                    <td className="nowrap mobile-hide">{p.code}</td>
                    <td className="card-title">
                      <div className="bold">{p.name}</div>
                      <div className="small muted">
                        {p.active_ingredient}
                        {p.requires_prescription ? <span className="badge blue" style={{ marginLeft: 6 }}>Kê đơn</span> : null}
                      </div>
                    </td>
                    {showBranch && <td className="nowrap">{p.branch_name}</td>}
                    <td className="mobile-hide">{p.category_name || '—'}</td>
                    <td className="mobile-hide">{p.base_unit}</td>
                    <td className="r">{money(p.sale_price)} <span className="small muted">/{p.base_unit}</span></td>
                    {seeCost && <td className="r muted mobile-hide">{money(p.cost_price)}</td>}
                    <td className="r">
                      <span className={p.stock <= p.min_stock ? 'badge ' + (p.stock === 0 ? 'red' : 'yellow') : 'bold'}>{qty(p.stock)}</span>
                      {p.expired_stock > 0 && <div className="small down">+{qty(p.expired_stock)} hết hạn</div>}
                    </td>
                    <td><ExpiryBadge date={p.nearest_expiry} /></td>
                  </tr>
                  {expanded === p.id && (
                    <tr>
                      <td colSpan={cols} className="detail">
                        <ProductDetail id={p.id} onEdit={(full) => setEditing(full)} onDeleted={() => { setExpanded(null); reload(); }} onLabel={(p) => setLabel({ initial: p })} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {label && <LabelPrintModal products={products || []} initial={label.initial} onClose={() => setLabel(null)} />}
      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          categories={categories || []}
          onCategoryCreated={reloadCats}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
    </>
  );
}

function ProductDetail({ id, onEdit, onDeleted, onLabel }: { id: number; onEdit: (p: Product) => void; onDeleted: () => void; onLabel: (p: Product) => void }) {
  const { isAdmin, can } = useAuth();
  const { data: p } = useFetch<Product>(`/products/${id}`);
  if (!p) return <div className="muted">Đang tải...</div>;

  const remove = async () => {
    if (!confirm(`Ngừng kinh doanh "${p.name}"? Hàng hóa sẽ bị ẩn khỏi danh sách.`)) return;
    await api.del(`/products/${p.id}`);
    toast('Đã ngừng kinh doanh hàng hóa');
    onDeleted();
  };

  return (
    <>
      <div className="detail-grid">
        <div><span>Mã vạch</span>{p.barcode || '—'}</div>
        <div><span>Hoạt chất</span>{p.active_ingredient || '—'}</div>
        <div><span>Hãng sản xuất</span>{p.manufacturer || '—'}</div>
        <div><span>Số đăng ký</span>{p.registration_no || '—'}</div>
        <div><span>Định mức tồn tối thiểu</span>{qty(p.min_stock)} {p.base_unit}</div>
        <div>
          <span>Đơn vị quy đổi</span>
          {p.units.length === 0 ? '—' : p.units.map((u) => `1 ${u.unit_name} = ${u.factor} ${p.base_unit} (${money(u.sale_price)})`).join('; ')}
        </div>
        <div><span>Thuốc kê đơn</span>{p.requires_prescription ? 'Có' : 'Không'}</div>
      </div>
      <div className="bold" style={{ marginBottom: 6 }}>Tồn kho theo lô</div>
      <table className="table" style={{ background: '#fff', marginBottom: 12 }}>
        <thead><tr><th>Số lô</th><th>Hạn sử dụng</th><th>Ngày nhập</th>{can('cost') && <th className="r">Giá vốn</th>}<th className="r">Tồn</th></tr></thead>
        <tbody>
          {p.batches?.length === 0 && <tr><td colSpan={5} className="empty">Chưa có tồn kho</td></tr>}
          {p.batches?.map((b) => (
            <tr key={b.id}>
              <td>{b.lot_no}</td>
              <td><ExpiryBadge date={b.expiry_date} /></td>
              <td>{fmtDate(b.received_at)}</td>
              {can('cost') && <td className="r">{money(b.cost_price)}</td>}
              <td className="r bold">{qty(b.quantity)} {p.base_unit}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        <button className="btn" onClick={() => onLabel(p)}>🏷 In tem</button>
        {isAdmin && <button className="btn danger" onClick={remove}>Ngừng kinh doanh</button>}
        {can('products') && <button className="btn primary" onClick={() => onEdit(p)}>✎ Cập nhật</button>}
      </div>
    </>
  );
}

function ProductForm(props: {
  product: Product | null;
  categories: Category[];
  onCategoryCreated: () => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const p = props.product;
  const { branchId, branches } = useAuth();
  const [productBranch, setProductBranch] = useState<string>(p ? String(p.branch_id) : branchId ? String(branchId) : '');
  const [f, setF] = useState({
    code: p?.code || '',
    barcode: p?.barcode || '',
    name: p?.name || '',
    active_ingredient: p?.active_ingredient || '',
    manufacturer: p?.manufacturer || '',
    registration_no: p?.registration_no || '',
    category_id: p?.category_id ? String(p.category_id) : '',
    base_unit: p?.base_unit || 'Viên',
    sale_price: p?.sale_price ?? 0,
    cost_price: p?.cost_price ?? 0,
    min_stock: p?.min_stock ?? 0,
    requires_prescription: !!p?.requires_prescription,
  });
  const [units, setUnits] = useState<ProductUnit[]>(p?.units.map((u) => ({ ...u })) || []);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f, v: string | number | boolean) => setF((s) => ({ ...s, [k]: v }));

  const seeCost = useAuth().can('cost');
  const addCategory = async () => {
    const name = prompt('Tên nhóm hàng mới');
    if (!name) return;
    const c = await api.post<Category>('/categories', { name });
    props.onCategoryCreated();
    set('category_id', String(c.id));
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      if (!p && !productBranch) throw new Error('Vui lòng chọn chi nhánh cho hàng hóa');
      const body = { ...f, units, branch_id: Number(productBranch) };
      if (p) await api.put(`/products/${p.id}`, body);
      else await api.post('/products', body);
      toast(p ? 'Đã cập nhật hàng hóa' : 'Đã thêm hàng hóa');
      props.onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={p ? `Cập nhật: ${p.name}` : 'Thêm hàng hóa'}
      onClose={props.onClose}
      wide
      footer={
        <>
          <button className="btn" onClick={props.onClose}>Bỏ qua</button>
          <button className="btn primary" onClick={save} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
        </>
      }
    >
      {error && <div className="alert">{error}</div>}
      <div className="form-grid">
        <div className="field full">
          <label>Chi nhánh *</label>
          {p || branchId ? (
            <div className="bold" style={{ padding: '6px 0' }}>🏪 {branches.find((b) => String(b.id) === productBranch)?.name}</div>
          ) : (
            <select className="select" value={productBranch} onChange={(e) => setProductBranch(e.target.value)}>
              <option value="">— Chọn nhà thuốc sẽ bán mặt hàng này —</option>
              {branches.filter((b) => b.active).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
        </div>
        <div className="field">
          <label>Mã hàng</label>
          <input className="input" value={f.code} disabled={!!p} placeholder="Tự động" onChange={(e) => set('code', e.target.value)} />
        </div>
        <div className="field">
          <label>Mã vạch</label>
          <input className="input" value={f.barcode} onChange={(e) => set('barcode', e.target.value)} />
        </div>
        <div className="field full">
          <label>Tên hàng *</label>
          <input className="input" value={f.name} autoFocus onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="field">
          <label>Hoạt chất</label>
          <input className="input" value={f.active_ingredient} onChange={(e) => set('active_ingredient', e.target.value)} />
        </div>
        <div className="field">
          <label>Hãng sản xuất</label>
          <input className="input" value={f.manufacturer} onChange={(e) => set('manufacturer', e.target.value)} />
        </div>
        <div className="field">
          <label>Nhóm hàng</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <select className="select" style={{ flex: 1 }} value={f.category_id} onChange={(e) => set('category_id', e.target.value)}>
              <option value="">— Chọn nhóm —</option>
              {props.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button className="btn add-icon" type="button" title="Thêm nhóm hàng mới" aria-label="Thêm nhóm hàng mới" onClick={addCategory}>+</button>
          </div>
        </div>
        <div className="field">
          <label>Số đăng ký</label>
          <input className="input" value={f.registration_no} onChange={(e) => set('registration_no', e.target.value)} />
        </div>
        <div className="field">
          <label>Đơn vị cơ bản (nhỏ nhất) *</label>
          <input className="input" value={f.base_unit} onChange={(e) => set('base_unit', e.target.value)} />
        </div>
        <div className="field">
          <label>Tồn tối thiểu (cảnh báo)</label>
          <input className="input num" type="number" min={0} value={f.min_stock} onChange={(e) => set('min_stock', Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Giá bán (₫) / {f.base_unit || 'đơn vị'}</label>
          <input className="input num" type="number" min={0} value={f.sale_price} onChange={(e) => set('sale_price', Number(e.target.value))} />
        </div>
        {seeCost && (
          <div className="field">
            <label>Giá vốn (₫) / {f.base_unit || 'đơn vị'}</label>
            <input className="input num" type="number" min={0} value={f.cost_price} onChange={(e) => set('cost_price', Number(e.target.value))} />
          </div>
        )}
        <label className="check full">
          <input type="checkbox" checked={f.requires_prescription} onChange={(e) => set('requires_prescription', e.target.checked)} />
          Thuốc kê đơn (cần đơn của bác sĩ)
        </label>
      </div>

      <div style={{ marginTop: 18 }}>
        <div className="bold" style={{ marginBottom: 6 }}>Đơn vị quy đổi</div>
        <table className="table">
          <thead><tr><th>Tên đơn vị</th><th className="r">Quy đổi ({f.base_unit})</th><th className="r">Giá bán (₫)</th><th></th></tr></thead>
          <tbody>
            {units.map((u, i) => (
              <tr key={i}>
                <td><input className="input sm" placeholder="VD: Vỉ, Hộp" value={u.unit_name} onChange={(e) => setUnits(units.map((x, j) => j === i ? { ...x, unit_name: e.target.value } : x))} /></td>
                <td className="r"><input className="input sm num" type="number" min={2} value={u.factor} onChange={(e) => setUnits(units.map((x, j) => j === i ? { ...x, factor: Number(e.target.value) } : x))} /></td>
                <td className="r"><input className="input sm num" type="number" min={0} value={u.sale_price} onChange={(e) => setUnits(units.map((x, j) => j === i ? { ...x, sale_price: Number(e.target.value) } : x))} /></td>
                <td className="c"><button className="icon-btn" onClick={() => setUnits(units.filter((_, j) => j !== i))}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          className="btn sm add"
          style={{ marginTop: 8 }}
          onClick={() => setUnits([...units, { unit_name: '', factor: 10, sale_price: f.sale_price * 10 }])}
        >
          + Thêm đơn vị
        </button>
      </div>
    </Modal>
  );
}
