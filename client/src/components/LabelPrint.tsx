import { useMemo, useState } from 'react';
import { money, Product } from '../api';
import { barcodeSvg, canEncode } from '../barcode';
import { isPhone } from '../voice';
import { useAuth } from './auth';
import { Modal, toast } from './ui';

/**
 * Khổ cuộn tem thường gặp (máy in tem VD: Xprinter XP-365B).
 * paper = bề rộng cả cuộn giấy (gồm mép đế 2 bên), w × h = 1 con tem, cols = số tem nằm ngang, gap = khe giữa 2 tem.
 */
interface Preset { key: string; label: string; paper: number; w: number; h: number; cols: number; gap: number }
const PRESETS: Preset[] = [
  { key: '74x22-2', label: 'Cuộn 74 × 22 mm · 2 tem 35 × 22', paper: 74, w: 35, h: 22, cols: 2, gap: 2 },
  { key: '74x22-1', label: 'Cuộn 74 × 22 mm · 1 tem dài', paper: 74, w: 72, h: 22, cols: 1, gap: 0 },
  { key: '110x22-3', label: 'Cuộn 110 × 22 mm · 3 tem 35 × 22', paper: 110, w: 35, h: 22, cols: 3, gap: 2 },
  { key: '40x30', label: '40 × 30 mm · 1 tem', paper: 40, w: 40, h: 30, cols: 1, gap: 0 },
  { key: '50x30', label: '50 × 30 mm · 1 tem', paper: 50, w: 50, h: 30, cols: 1, gap: 0 },
  { key: '50x40', label: '50 × 40 mm · 1 tem', paper: 50, w: 50, h: 40, cols: 1, gap: 0 },
  { key: '30x20', label: '30 × 20 mm · 1 tem', paper: 30, w: 30, h: 20, cols: 1, gap: 0 },
];

interface Opts {
  preset: string; // key trong PRESETS hoặc 'custom'
  paper: number;
  w: number;
  h: number;
  cols: number;
  gap: number;
  /** Chỉnh lệch (mm): dương = sang phải / xuống dưới */
  dx: number;
  dy: number;
  showStore: boolean;
  showName: boolean;
  showPrice: boolean;
  showBarcode: boolean;
}
const P0 = PRESETS[0];
const DEFAULT: Opts = { preset: P0.key, paper: P0.paper, w: P0.w, h: P0.h, cols: P0.cols, gap: P0.gap, dx: 0, dy: 0, showStore: false, showName: true, showPrice: true, showBarcode: true };
const KEY = 'medpos_label_v2';

function loadOpts(): Opts {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULT;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Mã in lên tem: mã vạch của hàng (nếu in được), không thì mã hàng SP… */
export const labelCode = (p: Product) => (p.barcode && canEncode(p.barcode.trim()) ? p.barcode.trim() : p.code);

const unitPrice = (p: Product, unit: string) => (unit === p.base_unit ? p.sale_price : p.units.find((u) => u.unit_name === unit)?.sale_price ?? p.sale_price);

/** Bề rộng phần tem (không gồm mép đế) */
const contentW = (o: Opts) => o.cols * o.w + (o.cols - 1) * o.gap;
/** Lề trái để dãy tem nằm giữa cuộn + chỉnh lệch */
const leftOf = (o: Opts) => Math.max(0, (o.paper - contentW(o)) / 2 + o.dx);

/** CSS của tem + hàng tem (dùng cho cả xem trước và trang in) */
function labelCss(o: Opts) {
  // Cỡ chữ theo chiều cao tem (chuẩn: tem cao 22 mm)
  const k = Math.max(0.85, Math.min(1.6, o.h / 22));
  const pt = (n: number) => `${r1(n * k)}pt`;
  return `
.tem-row { position: relative; width: ${o.paper}mm; height: ${o.h}mm; overflow: hidden; background: #fff; }
.tem-in { position: absolute; left: ${r1(leftOf(o))}mm; top: ${r1(o.dy)}mm; display: flex; gap: ${o.gap}mm; }
.tem { width: ${o.w}mm; height: ${o.h}mm; box-sizing: border-box; padding: 1mm; overflow: hidden;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5mm; text-align: center;
  font-family: Arial, Helvetica, sans-serif; color: #000; line-height: 1.12; }
.tem-store { font-size: ${pt(5.5)}; }
.tem-name { font-size: ${pt(6.5)}; font-weight: 600; max-height: 2.3em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-word; }
.tem-bc { display: flex; flex-direction: column; align-items: center; width: 100%; }
.tem-bc svg { display: block; fill: #000; }
.tem-code { font-size: ${pt(6)}; font-weight: 600; letter-spacing: 0.3px; line-height: 1; margin-top: 0.3mm; }
.tem-price { font-size: ${pt(8.5)}; font-weight: 800; white-space: nowrap; }
`;
}

/** Giá kiểu tem: 178,000 VND/Hộp */
const priceText = (n: number, unit: string) => `${Math.round(n).toLocaleString('en-US')} VND/${unit}`;

/** Bố cục tem: Tên (đơn vị) → mã vạch → mã → giá, gom sát nhau ở giữa tem (máy đẩy giấy lệch nhẹ cũng không mất chữ) */
function labelHtml(p: Product, unit: string, o: Opts, store: string) {
  const code = labelCode(p);
  const bcH = r1(Math.max(4, Math.min(12, o.h * 0.27)));
  return `<div class="tem">
${o.showStore && store ? `<div class="tem-store">${esc(store)}</div>` : ''}
${o.showName ? `<div class="tem-name">${esc(p.name)} (${esc(unit)})</div>` : ''}
${o.showBarcode ? `<div class="tem-bc">${barcodeSvg(code, o.w - 0.8, bcH)}<div class="tem-code">${esc(code)}</div></div>` : ''}
${o.showPrice ? `<div class="tem-price">${esc(priceText(unitPrice(p, unit), unit))}</div>` : ''}
</div>`;
}

const rowHtml = (items: string[]) => `<div class="tem-row"><div class="tem-in">${items.join('')}</div></div>`;

/** Trang in: mỗi trang là 1 hàng tem, đúng bề rộng cuộn giấy */
function printDoc(items: string[], o: Opts) {
  const rows: string[] = [];
  for (let i = 0; i < items.length; i += o.cols) rows.push(rowHtml(items.slice(i, i + o.cols)));
  return `<!doctype html><html><head><meta charset="utf-8"><title>In tem</title><style>
@page { size: ${o.paper}mm ${o.h}mm; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; }
.tem-row { break-after: page; page-break-after: always; }
.tem-row:last-child { break-after: auto; page-break-after: auto; }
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

/** Ô số nhỏ có nút − / + (dùng cho chỉnh lệch) */
function Nudge({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.max(-10, Math.min(10, r1(v))));
  return (
    <div className="nudge">
      <span className="small muted">{label}</span>
      <button type="button" className="btn sm" onClick={() => set(value - 0.5)}>−</button>
      <b className="nudge-v">{value > 0 ? '+' : ''}{value} mm</b>
      <button type="button" className="btn sm" onClick={() => set(value + 0.5)}>+</button>
    </div>
  );
}

/** Hộp chọn hàng và in tem giá + mã vạch */
export function LabelPrintModal({ products, initial, onClose }: { products: Product[]; initial?: Product; onClose: () => void }) {
  const { branchName, branchId, branches, user } = useAuth();
  const store = branchId ? branchName : branches.find((b) => b.id === user.branch_id)?.name || '';
  const [o, setO] = useState<Opts>(loadOpts);
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Record<number, Row>>(() => (initial ? { [initial.id]: { qty: o.cols, unit: initial.base_unit } } : {}));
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
    else n[p.id] = { qty: o.cols, unit: p.base_unit };
    return n;
  });
  const setRow = (p: Product, patch: Partial<Row>) => setRows((s) => ({ ...s, [p.id]: { ...(s[p.id] || { qty: 1, unit: p.base_unit }), ...patch } }));

  const first = picked[0] || (list[0] ? { p: list[0], r: { qty: 1, unit: list[0].base_unit } } : null);
  const tooWide = contentW(o) > o.paper + 0.01;

  const build = (limit?: number) => {
    const items: string[] = [];
    for (const { p, r } of picked) for (let i = 0; i < r.qty; i++) items.push(labelHtml(p, r.unit, o, store));
    return limit ? items.slice(0, limit) : items;
  };
  const print = () => {
    if (!count) return toast('Chưa chọn hàng nào để in tem', true);
    if (count > 500) return toast('In tối đa 500 tem mỗi lần', true);
    printHtml(printDoc(build(), o));
  };
  // In thử đúng 1 hàng tem để canh lề, đỡ phí cả cuộn
  const printTest = () => {
    if (!first) return;
    printHtml(printDoc(Array(o.cols).fill(labelHtml(first.p, first.r.unit, o, store)), o));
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
          <button className="btn" disabled={!first} onClick={printTest} title="In 1 hàng tem để kiểm tra có lệch không">In thử 1 hàng</button>
          <button className="btn primary" disabled={!count} onClick={print}>🖨 In {count || ''} tem</button>
        </>
      }
    >
      <div className="label-layout">
        <div>
          <div className="field" style={{ marginBottom: 10 }}>
            <label>Khổ cuộn tem (xem trên vỏ cuộn)</label>
            <select
              className="select"
              value={o.preset}
              onChange={(e) => {
                const p = PRESETS.find((x) => x.key === e.target.value);
                if (p) setOpt({ preset: p.key, paper: p.paper, w: p.w, h: p.h, cols: p.cols, gap: p.gap });
                else setOpt({ preset: 'custom' });
              }}
            >
              {PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
              <option value="custom">Khổ khác (tự nhập)...</option>
            </select>
          </div>
          {o.preset === 'custom' && (
            <div className="label-custom">
              {([['paper', 'Rộng cả cuộn'], ['w', 'Rộng 1 tem'], ['h', 'Cao 1 tem'], ['gap', 'Khe giữa 2 tem']] as [keyof Opts, string][]).map(([k, l]) => (
                <label key={k} className="field">
                  <span className="small muted">{l} (mm)</span>
                  <input className="input num sm" type="number" min={0} max={120} step={0.5} value={o[k] as number}
                    onChange={(e) => setOpt({ [k]: Math.max(0, Math.min(120, Number(e.target.value) || 0)) })} />
                </label>
              ))}
              <label className="field">
                <span className="small muted">Số tem ngang</span>
                <select className="select sm" value={o.cols} onChange={(e) => setOpt({ cols: Number(e.target.value) })}>
                  <option value={1}>1</option><option value={2}>2</option><option value={3}>3</option>
                </select>
              </label>
            </div>
          )}
          {tooWide && <div className="alert" style={{ marginTop: 8 }}>Các tem rộng hơn cuộn giấy – kiểm tra lại số đo.</div>}

          <div className="label-opts">
            {([['showName', 'Tên hàng'], ['showPrice', 'Giá bán'], ['showBarcode', 'Mã vạch'], ['showStore', 'Tên nhà thuốc']] as [keyof Opts, string][]).map(([k, l]) => (
              <label key={k} className={`perm-item ${o[k] ? 'on' : ''}`}>
                <input type="checkbox" checked={!!o[k]} onChange={(e) => setOpt({ [k]: e.target.checked })} /> {l}
              </label>
            ))}
          </div>

          <div className="label-preview-box">
            <div className="small muted" style={{ marginBottom: 6 }}>Xem trước 1 hàng tem trên cuộn {o.paper} mm (đúng kích thước thật)</div>
            <style>{labelCss(o)}</style>
            {first ? (
              <div className="label-preview" dangerouslySetInnerHTML={{ __html: rowHtml(Array(o.cols).fill(labelHtml(first.p, first.r.unit, o, store))) }} />
            ) : (
              <div className="muted small">Chưa có hàng hóa</div>
            )}
            <div className="label-nudges">
              <span className="small bold">In bị lệch? Chỉnh:</span>
              <Nudge label="Ngang" value={o.dx} onChange={(dx) => setOpt({ dx })} />
              <Nudge label="Dọc" value={o.dy} onChange={(dy) => setOpt({ dy })} />
            </div>
            <div className="small muted" style={{ marginTop: 4, textAlign: 'center' }}>
              Chữ lệch sang phải → bấm <b>−</b> ở Ngang. Lệch xuống dưới → bấm <b>−</b> ở Dọc. Mỗi lần 0,5 mm, rồi bấm <b>In thử 1 hàng</b>.
            </div>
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
          {o.cols > 1 && <p className="small muted" style={{ margin: '6px 0 0' }}>Cuộn {o.cols} tem ngang: nên chọn số tem là bội của {o.cols} để không bỏ trống tem.</p>}
        </div>
      </div>
    </Modal>
  );
}
