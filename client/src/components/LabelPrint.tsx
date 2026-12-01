import { useMemo, useState } from 'react';
import { money, Product } from '../api';
import { barcodeSvg, canEncode } from '../barcode';
import { isPhone } from '../voice';
import { useAuth } from './auth';
import { Modal, toast } from './ui';

/** Khổ tem thường gặp của máy in tem (VD: Xprinter XP-365B) */
const SIZES: [string, number, number][] = [
  ['40 × 30 mm', 40, 30],
  ['50 × 30 mm', 50, 30],
  ['35 × 22 mm', 35, 22],
  ['30 × 20 mm', 30, 20],
  ['50 × 40 mm', 50, 40],
];

interface Opts {
  w: number;
  h: number;
  cols: number;
  gap: number;
  showStore: boolean;
  showName: boolean;
  showPrice: boolean;
  showBarcode: boolean;
}
const DEFAULT: Opts = { w: 40, h: 30, cols: 1, gap: 2, showStore: false, showName: true, showPrice: true, showBarcode: true };
const KEY = 'medpos_label';

function loadOpts(): Opts {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULT;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Mã in lên tem: mã vạch của hàng (nếu in được), không thì mã hàng SP… */
export const labelCode = (p: Product) => (p.barcode && canEncode(p.barcode.trim()) ? p.barcode.trim() : p.code);

const unitPrice = (p: Product, unit: string) => (unit === p.base_unit ? p.sale_price : p.units.find((u) => u.unit_name === unit)?.sale_price ?? p.sale_price);

/** CSS của tem (dùng cho cả xem trước và trang in) */
function labelCss(o: Opts) {
  const small = o.h < 25;
  return `
.tem { width: ${o.w}mm; height: ${o.h}mm; box-sizing: border-box; padding: ${small ? 1 : 1.5}mm 1.5mm; overflow: hidden;
  display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center;
  font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; line-height: 1.15; }
.tem-store { font-size: ${small ? 5.5 : 6.5}pt; }
.tem-name { font-size: ${small ? 7 : 8.5}pt; font-weight: 700; max-height: 2.35em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-word; }
.tem-price { font-size: ${small ? 10 : o.h >= 38 ? 15 : 12.5}pt; font-weight: 800; white-space: nowrap; }
.tem-price small { font-size: 0.6em; font-weight: 600; }
.tem-bc { display: flex; flex-direction: column; align-items: center; }
.tem-bc svg { display: block; fill: #000; }
.tem-code { font-size: ${small ? 5.5 : 6.5}pt; letter-spacing: 0.3px; margin-top: 0.3mm; }
`;
}

function labelHtml(p: Product, unit: string, o: Opts, store: string) {
  const code = labelCode(p);
  const bcH = Math.max(4, Math.round(o.h * (o.h < 25 ? 0.28 : 0.3)));
  return `<div class="tem">
${o.showStore && store ? `<div class="tem-store">${esc(store)}</div>` : ''}
${o.showName ? `<div class="tem-name">${esc(p.name)}</div>` : ''}
${o.showPrice ? `<div class="tem-price">${esc(money(unitPrice(p, unit)))}<small> /${esc(unit)}</small></div>` : ''}
${o.showBarcode ? `<div class="tem-bc">${barcodeSvg(code, o.w - 3, bcH)}<div class="tem-code">${esc(code)}</div></div>` : ''}
</div>`;
}

/** Trang in: mỗi "trang" là 1 hàng tem (1–3 tem ngang), đúng khổ giấy của máy in tem */
function printDoc(items: string[], o: Opts) {
  const pageW = o.cols * o.w + (o.cols - 1) * o.gap;
  const rows: string[] = [];
  for (let i = 0; i < items.length; i += o.cols) rows.push(`<div class="row">${items.slice(i, i + o.cols).join('')}</div>`);
  return `<!doctype html><html><head><meta charset="utf-8"><title>In tem</title><style>
@page { size: ${pageW}mm ${o.h}mm; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; }
.row { width: ${pageW}mm; height: ${o.h}mm; display: flex; gap: ${o.gap}mm; overflow: hidden; break-after: page; page-break-after: always; }
.row:last-child { break-after: auto; page-break-after: auto; }
${labelCss(o)}
</style></head><body>${rows.join('')}</body></html>`;
}

function printHtml(html: string) {
  // Điện thoại: mở trang riêng rồi in. Máy tính: in qua khung ẩn (không mở thêm cửa sổ)
  if (isPhone()) {
    const w = window.open('', '_blank');
    if (!w) return toast('Trình duyệt chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại.', true);
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 300);
    return;
  }
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(f);
  const d = f.contentDocument!;
  d.open();
  d.write(html);
  d.close();
  setTimeout(() => {
    f.contentWindow!.focus();
    f.contentWindow!.print();
    setTimeout(() => f.remove(), 2000);
  }, 300);
}

interface Row { qty: number; unit: string }

/** Hộp chọn hàng và in tem giá + mã vạch */
export function LabelPrintModal({ products, initial, onClose }: { products: Product[]; initial?: Product; onClose: () => void }) {
  const { branchName, branchId, branches, user } = useAuth();
  const store = branchId ? branchName : branches.find((b) => b.id === user.branch_id)?.name || '';
  const [o, setO] = useState<Opts>(loadOpts);
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Record<number, Row>>(() => (initial ? { [initial.id]: { qty: 1, unit: initial.base_unit } } : {}));
  const setOpt = (patch: Partial<Opts>) => {
    const next = { ...o, ...patch };
    setO(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* bỏ qua */ }
  };

  const list = useMemo(() => {
    const all = initial && !products.some((p) => p.id === initial.id) ? [initial, ...products] : products;
    const t = q.trim().toLowerCase();
    return t ? all.filter((p) => `${p.name} ${p.code} ${p.barcode || ''}`.toLowerCase().includes(t)) : all;
  }, [products, initial, q]);
  const byId = useMemo(() => new Map([...(initial ? [initial] : []), ...products].map((p) => [p.id, p])), [products, initial]);

  const picked = Object.entries(rows).filter(([, r]) => r.qty > 0).map(([id, r]) => ({ p: byId.get(Number(id))!, r })).filter((x) => x.p);
  const count = picked.reduce((s, x) => s + x.r.qty, 0);
  const toggle = (p: Product) => setRows((s) => {
    const n = { ...s };
    if (n[p.id]) delete n[p.id];
    else n[p.id] = { qty: 1, unit: p.base_unit };
    return n;
  });
  const setRow = (p: Product, patch: Partial<Row>) => setRows((s) => ({ ...s, [p.id]: { ...(s[p.id] || { qty: 1, unit: p.base_unit }), ...patch } }));

  const first = picked[0] || (list[0] ? { p: list[0], r: { qty: 1, unit: list[0].base_unit } } : null);
  const preset = SIZES.find(([, w, h]) => w === o.w && h === o.h)?.[0];
  const [custom, setCustom] = useState(!preset);
  const sizeKey = custom || !preset ? 'custom' : preset;

  const print = () => {
    if (!count) return toast('Chưa chọn hàng nào để in tem', true);
    if (count > 500) return toast('In tối đa 500 tem mỗi lần', true);
    const items: string[] = [];
    for (const { p, r } of picked) for (let i = 0; i < r.qty; i++) items.push(labelHtml(p, r.unit, o, store));
    printHtml(printDoc(items, o));
  };

  return (
    <Modal
      title="🏷 In tem giá, mã vạch"
      onClose={onClose}
      wide
      footer={
        <>
          <span className="muted small" style={{ marginRight: 'auto' }}>{picked.length} mặt hàng · {count} tem</span>
          <button className="btn" onClick={onClose}>Đóng</button>
          <button className="btn primary" disabled={!count} onClick={print}>🖨 In {count || ''} tem</button>
        </>
      }
    >
      <div className="label-layout">
        <div>
          <div className="form-grid" style={{ marginBottom: 10 }}>
            <div className="field">
              <label>Khổ tem</label>
              <select
                className="select"
                value={sizeKey}
                onChange={(e) => {
                  const s = SIZES.find(([k]) => k === e.target.value);
                  setCustom(!s);
                  if (s) setOpt({ w: s[1], h: s[2] });
                }}
              >
                {SIZES.map(([k]) => <option key={k} value={k}>{k}</option>)}
                <option value="custom">Khổ khác...</option>
              </select>
            </div>
            <div className="field">
              <label>Số tem trên 1 hàng (cuộn tem)</label>
              <select className="select" value={o.cols} onChange={(e) => setOpt({ cols: Number(e.target.value) })}>
                <option value={1}>1 tem</option>
                <option value={2}>2 tem</option>
                <option value={3}>3 tem</option>
              </select>
            </div>
            {sizeKey === 'custom' && (
              <div className="field full" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <span className="small muted">Rộng</span>
                <input className="input num sm" type="number" min={15} max={100} style={{ width: 70 }} value={o.w} onChange={(e) => setOpt({ w: Math.max(15, Math.min(100, Number(e.target.value) || 40)) })} />
                <span className="small muted">× Cao</span>
                <input className="input num sm" type="number" min={10} max={100} style={{ width: 70 }} value={o.h} onChange={(e) => setOpt({ h: Math.max(10, Math.min(100, Number(e.target.value) || 30)) })} />
                <span className="small muted">mm</span>
              </div>
            )}
          </div>
          <div className="label-opts">
            {([['showName', 'Tên hàng'], ['showPrice', 'Giá bán'], ['showBarcode', 'Mã vạch'], ['showStore', 'Tên nhà thuốc']] as [keyof Opts, string][]).map(([k, l]) => (
              <label key={k} className={`perm-item ${o[k] ? 'on' : ''}`}>
                <input type="checkbox" checked={!!o[k]} onChange={(e) => setOpt({ [k]: e.target.checked })} /> {l}
              </label>
            ))}
          </div>
          <div className="label-preview-box">
            <div className="small muted" style={{ marginBottom: 6 }}>Xem trước (đúng kích thước thật)</div>
            <style>{labelCss(o)}</style>
            {first ? (
              <div className="label-preview" dangerouslySetInnerHTML={{ __html: labelHtml(first.p, first.r.unit, o, store) }} />
            ) : (
              <div className="muted small">Chưa có hàng hóa</div>
            )}
          </div>
        </div>

        <div>
          <input className="input" style={{ width: '100%', marginBottom: 8 }} placeholder="Tìm hàng cần in tem..." value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="label-list">
            {list.length === 0 && <div className="muted small" style={{ padding: 12 }}>Không tìm thấy hàng hóa</div>}
            {list.map((p) => {
              const r = rows[p.id];
              const units = [p.base_unit, ...p.units.map((u) => u.unit_name)];
              return (
                <div key={p.id} className={`label-item ${r ? 'on' : ''}`}>
                  <label className="check" style={{ flex: 1, minWidth: 0 }}>
                    <input type="checkbox" checked={!!r} onChange={() => toggle(p)} />
                    <span style={{ minWidth: 0 }}>
                      <span className="bold">{p.name}</span>
                      <span className="small muted" style={{ display: 'block' }}>{labelCode(p)} · {money(p.sale_price)}/{p.base_unit}{!branchId && p.branch_name ? ` · ${p.branch_name}` : ''}</span>
                    </span>
                  </label>
                  {r && (
                    <span className="label-item-ctl">
                      {units.length > 1 && (
                        <select className="select sm" value={r.unit} onChange={(e) => setRow(p, { unit: e.target.value })} title="Giá in trên tem theo đơn vị này">
                          {units.map((u) => <option key={u} value={u}>{u}</option>)}
                        </select>
                      )}
                      <input className="input num sm" type="number" min={1} max={500} style={{ width: 64 }} value={r.qty} onChange={(e) => setRow(p, { qty: Math.max(0, Math.min(500, Math.round(Number(e.target.value) || 0))) })} title="Số tem" />
                      <span className="small muted">tem</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
