import { useEffect, useMemo, useRef, useState, Fragment } from 'react';
import { Link } from 'react-router-dom';
import { api, Customer, fmtDateTime, Invoice, money, PAYMENT_LABEL, Product, qty } from '../api';
import { BranchSwitcher, useAuth, UserMenu } from '../components/auth';
import { Logo } from '../components/Logo';
import { Autocomplete, ExpiryBadge, Modal, toast, useResponsiveTables } from '../components/ui';
import { useVoiceSale, VoiceCartLine, VoiceSalePanel } from '../components/VoiceSale';

interface Line {
  key: string;
  product: Product;
  unit_name: string;
  factor: number;
  unit_price: number;
  quantity: number;
}

function unitOptions(p: Product) {
  return [{ unit_name: p.base_unit, factor: 1, sale_price: p.sale_price }, ...p.units];
}

export default function POS() {
  const { can, branchId } = useAuth();
  const [lines, setLines] = useState<Line[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [discount, setDiscount] = useState(0);
  const [paid, setPaid] = useState<number | null>(null);
  const [method, setMethod] = useState('cash');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Invoice | null>(null);
  const [newCustomer, setNewCustomer] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useResponsiveTables(rootRef);

  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const total = Math.max(0, subtotal - discount);
  const customerPays = paid ?? total;
  const change = customerPays - total;

  // Tổng số lượng (theo đơn vị cơ bản) của từng sản phẩm trong giỏ để kiểm tra tồn kho
  const usedBase = useMemo(() => {
    const m = new Map<number, number>();
    for (const l of lines) m.set(l.product.id, (m.get(l.product.id) || 0) + l.quantity * l.factor);
    return m;
  }, [lines]);

  const hasRx = lines.some((l) => l.product.requires_prescription);

  const addProduct = (p: Product) => {
    setError('');
    setLines((ls) => {
      const existing = ls.find((l) => l.product.id === p.id && l.factor === 1);
      if (existing) return ls.map((l) => (l === existing ? { ...l, quantity: l.quantity + 1 } : l));
      return [...ls, { key: `${p.id}-${Date.now()}`, product: p, unit_name: p.base_unit, factor: 1, unit_price: p.sale_price, quantity: 1 }];
    });
  };

  // Bán hàng bằng giọng nói: cộng dồn nếu đã có cùng hàng + cùng đơn vị trong giỏ
  const addVoiceLines = (add: VoiceCartLine[]) => {
    setError('');
    setLines((ls) => {
      let next = ls;
      for (const a of add) {
        const ex = next.find((l) => l.product.id === a.product.id && l.unit_name === a.unit_name);
        next = ex
          ? next.map((l) => (l === ex ? { ...l, quantity: l.quantity + a.quantity } : l))
          : [...next, { key: `${a.product.id}-${Date.now()}-${next.length}`, ...a }];
      }
      return next;
    });
  };
  const voice = useVoiceSale(branchId, addVoiceLines);

  const update = (key: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const reset = (focus = true) => {
    setLines([]);
    setCustomer(null);
    setDiscount(0);
    setPaid(null);
    setMethod('cash');
    setNote('');
    setError('');
    if (focus) searchRef.current?.focus();
  };

  const checkout = async () => {
    if (lines.length === 0) return setError('Chưa có hàng hóa trong hóa đơn');
    setSaving(true);
    setError('');
    try {
      const inv = await api.post<Invoice>('/invoices', {
        branch_id: branchId,
        customer_id: customer?.id,
        discount,
        paid: customerPays,
        payment_method: method,
        note,
        items: lines.map((l) => ({ product_id: l.product.id, unit_name: l.unit_name, quantity: l.quantity, unit_price: l.unit_price })),
      });
      toast(`Đã thanh toán hóa đơn ${inv.code}`);
      searchRef.current?.blur();
      setReceipt(inv);
      reset(false);
    } catch (e) {
      setError((e as Error).message);
      toast((e as Error).message, true);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F3') { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'F9') { e.preventDefault(); checkout(); }
      if (e.key === 'F4' && voice.supported) { e.preventDefault(); voice.toggle(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => searchRef.current?.focus(), []);

  const quickCash = [total, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000, Math.ceil(total / 500000) * 500000]
    .filter((v, i, a) => v > 0 && a.indexOf(v) === i);

  return (
    <div className="pos" ref={rootRef}>
      <header className="topbar">
        <Logo />
        <Autocomplete<Product>
          className="pos-search"
          inputRef={searchRef}
          placeholder="Tìm thuốc theo tên, mã, hoạt chất, mã vạch (F3)"
          fetchUrl={(q) => `/products?filter=instock&q=${encodeURIComponent(q)}`}
          onSelect={addProduct}
          exact={(p, t) => p.code.toLowerCase() === t.toLowerCase() || (!!p.barcode && p.barcode.trim() === t)}
          emptyText="Không tìm thấy hàng còn tồn kho"
          renderItem={(p) => (
            <>
              <div>
                <div className="bold">{p.name} {p.requires_prescription ? <span className="badge blue">Kê đơn</span> : null}</div>
                <div className="small muted">{p.code} · {p.active_ingredient || '—'} · Tồn: {qty(p.stock)} {p.base_unit}</div>
              </div>
              <div className="bold nowrap">{money(p.sale_price)}<span className="small muted"> /{p.base_unit}</span></div>
            </>
          )}
        />
        {voice.supported && (
          <button
            className={`pos-btn voice-pos-btn${voice.listening ? ' on' : ''}`}
            onClick={voice.toggle}
            disabled={voice.busy}
            title="Bán hàng bằng giọng nói (F4): nói tên hàng và số lượng"
          >
            {voice.listening ? '■' : '🎤'}<span className="hide-mobile"> {voice.listening ? 'Xong' : 'Nói (F4)'}</span>
          </button>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
          <BranchSwitcher allowAll={false} />
          <Link to="/invoices" className="pos-btn hide-mobile" style={{ background: 'rgba(255,255,255,.15)', color: '#fff' }}>Hóa đơn</Link>
          <Link to={can('reports') ? '/' : '/products'} className="pos-btn" style={{ background: 'rgba(255,255,255,.15)', color: '#fff' }} title="Về trang quản lý">←<span className="hide-mobile"> Quản lý</span></Link>
          <UserMenu />
        </div>
      </header>

      <div className="pos-body">
        <div className="card pos-cart">
          <VoiceSalePanel v={voice} />
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 36 }}>#</th>
                  <th>Hàng hóa</th>
                  <th>Đơn vị</th>
                  <th className="c">Số lượng</th>
                  <th className="r">Đơn giá (₫)</th>
                  <th className="r">Thành tiền</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lines.length === 0 && (
                  <tr>
                    <td colSpan={7} className="empty" style={{ padding: '80px 10px' }}>
                      <div style={{ fontSize: 40 }}>🛒</div>
                      Tìm và chọn thuốc ở ô tìm kiếm phía trên để thêm vào hóa đơn
                      {voice.supported && <div className="small" style={{ marginTop: 6 }}>hoặc bấm 🎤 (F4) và nói{voice.example ? `, VD: “${voice.example}”` : ''}</div>}
                    </td>
                  </tr>
                )}
                {lines.map((l, i) => {
                  const over = (usedBase.get(l.product.id) || 0) > l.product.stock;
                  return (
                    <tr key={l.key}>
                      <td className="muted mobile-hide">{i + 1}</td>
                      <td className="card-title">
                        <div className="bold">{l.product.name}</div>
                        <div className="small muted">
                          {l.product.code} · HSD gần nhất: <ExpiryBadge date={l.product.nearest_expiry} />
                        </div>
                        {over && <div className="small down">Vượt tồn kho (còn {qty(l.product.stock)} {l.product.base_unit})</div>}
                      </td>
                      <td>
                        <select
                          className="select"
                          value={l.unit_name}
                          onChange={(e) => {
                            const u = unitOptions(l.product).find((x) => x.unit_name === e.target.value)!;
                            update(l.key, { unit_name: u.unit_name, factor: u.factor, unit_price: u.sale_price });
                          }}
                        >
                          {unitOptions(l.product).map((u) => (
                            <option key={u.unit_name} value={u.unit_name}>{u.unit_name}{u.factor > 1 ? ` (${u.factor})` : ''}</option>
                          ))}
                        </select>
                      </td>
                      <td className="c">
                        <span className="qty-box">
                          <button onClick={() => update(l.key, { quantity: Math.max(1, l.quantity - 1) })}>−</button>
                          <input
                            type="number"
                            min={1}
                            value={l.quantity}
                            onChange={(e) => update(l.key, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                          />
                          <button onClick={() => update(l.key, { quantity: l.quantity + 1 })}>+</button>
                        </span>
                      </td>
                      <td className="r">
                        <input
                          className="input sm num"
                          style={{ width: 110 }}
                          type="number"
                          min={0}
                          value={l.unit_price}
                          onChange={(e) => update(l.key, { unit_price: Number(e.target.value) || 0 })}
                        />
                      </td>
                      <td className="r bold">{money(l.unit_price * l.quantity)}</td>
                      <td className="c">
                        <button className="icon-btn" title="Xóa" onClick={() => setLines(lines.filter((x) => x.key !== l.key))}>🗑</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ padding: 12, borderTop: '1px solid var(--border)' }}>
            <input className="input" style={{ width: '100%' }} placeholder="Ghi chú đơn hàng (VD: đơn thuốc của BS..., liều dùng)" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>

        <div className="pos-side">
          <div className="card">
            <h2>
              Khách hàng
              <button className="btn sm add" onClick={() => setNewCustomer(true)}>+ Thêm mới</button>
            </h2>
            {customer ? (
              <div className="list-item" style={{ background: 'var(--brand-soft)', padding: 10, borderRadius: 8 }}>
                <div>
                  <div className="bold">{customer.name}</div>
                  <div className="small muted">{customer.phone || customer.code} · Đã mua: {money(customer.total_spent)}</div>
                </div>
                <button className="icon-btn" onClick={() => setCustomer(null)}>✕</button>
              </div>
            ) : (
              <Autocomplete<Customer>
                placeholder="Tìm khách hàng (tên, SĐT) – để trống: khách lẻ"
                fetchUrl={(q) => `/customers?q=${encodeURIComponent(q)}`}
                onSelect={setCustomer}
                minChars={1}
                renderItem={(c) => (
                  <>
                    <span className="bold">{c.name}</span>
                    <span className="muted">{c.phone}</span>
                  </>
                )}
              />
            )}
          </div>

          <div className="card">
            {error && <div className="alert">{error}</div>}
            {hasRx && <div className="alert" style={{ background: '#eff6ff', color: 'var(--accent)' }}>Hóa đơn có thuốc kê đơn – kiểm tra đơn thuốc của khách.</div>}
            <div className="pos-row"><span>Tổng tiền hàng ({lines.length} mặt hàng)</span><b>{money(subtotal)}</b></div>
            <div className="pos-row">
              <span>Giảm giá (₫)</span>
              <input className="input num" type="number" min={0} value={discount} onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div className="pos-row total"><span>Khách cần trả</span><span className="v">{money(total)}</span></div>
            <div className="pos-row" style={{ marginTop: 6 }}>
              <span>Phương thức</span>
            </div>
            <div className="pay-methods">
              {Object.entries(PAYMENT_LABEL).map(([k, v]) => (
                <button key={k} className={method === k ? 'active' : ''} onClick={() => setMethod(k)}>{v}</button>
              ))}
            </div>
            <div className="pos-row" style={{ marginTop: 8 }}>
              <span>Khách thanh toán (₫)</span>
              <input className="input num" type="number" min={0} value={customerPays} onChange={(e) => setPaid(Number(e.target.value) || 0)} />
            </div>
            {method === 'cash' && total > 0 && (
              <div className="quick-cash">
                {quickCash.map((v) => (
                  <button key={v} className="btn sm" onClick={() => setPaid(v)}>{money(v)}</button>
                ))}
              </div>
            )}
            <div className="pos-row">
              <span>{change >= 0 ? 'Tiền thừa trả khách' : 'Khách còn nợ'}</span>
              <b className={change >= 0 ? '' : 'down'}>{money(Math.abs(change))}</b>
            </div>
            <button className="btn primary lg" style={{ width: '100%', justifyContent: 'center', marginTop: 10 }} onClick={checkout} disabled={saving || lines.length === 0}>
              {saving ? 'Đang xử lý...' : 'THANH TOÁN (F9)'}
            </button>
            {lines.length > 0 && (
              <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} onClick={() => reset()}>Hủy đơn đang nhập</button>
            )}
          </div>
        </div>
      </div>

      <div className="pos-paybar">
        <div>
          <div className="small muted">Khách cần trả · {lines.length} mặt hàng</div>
          <div className="bold" style={{ fontSize: 21, color: 'var(--brand)' }}>{money(total)}</div>
        </div>
        <button className="btn primary lg" onClick={checkout} disabled={saving || lines.length === 0}>
          {saving ? 'Đang xử lý...' : 'Thanh toán'}
        </button>
      </div>

      {receipt && <ReceiptModal invoice={receipt} onClose={() => { setReceipt(null); searchRef.current?.focus(); }} />}
      {newCustomer && <QuickCustomer onClose={() => setNewCustomer(false)} onCreated={(c) => { setCustomer(c); setNewCustomer(false); }} />}
    </div>
  );
}

function QuickCustomer({ onClose, onCreated }: { onClose: () => void; onCreated: (c: Customer) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const save = async () => {
    try {
      onCreated(await api.post<Customer>('/customers', { name, phone }));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Modal title="Thêm khách hàng" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Bỏ qua</button><button className="btn primary" onClick={save}>Lưu</button></>}>
      {error && <div className="alert">{error}</div>}
      <div className="form-grid">
        <div className="field"><label>Tên khách hàng *</label><input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field"><label>Số điện thoại</label><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      </div>
    </Modal>
  );
}

export function ReceiptModal({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  return (
    <Modal
      title={`Hóa đơn ${invoice.code}`}
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Đóng</button><button className="btn primary" onClick={() => window.print()}>🖨 In hóa đơn</button></>}
    >
      <div className="alert ok">Thanh toán thành công · {fmtDateTime(invoice.created_at)}</div>
      <ReceiptBody invoice={invoice} />
      <div className="receipt"><ReceiptBody invoice={invoice} print /></div>
    </Modal>
  );
}

/** Lời nhắn cuối hóa đơn mặc định (sửa ở Thiết lập → Chi nhánh) */
export const DEFAULT_FOOTER = 'Cảm ơn quý khách!';

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
/** Đọc 1 nhóm 3 chữ số; full = có nhóm lớn hơn đứng trước (phải đọc "không trăm", "linh") */
function readTriple(n: number, full: boolean) {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10;
  const w: string[] = [];
  if (h || full) w.push(DIGITS[h], 'trăm');
  if (t === 0) {
    if (u && (h || full)) w.push('linh');
  } else if (t === 1) w.push('mười');
  else w.push(DIGITS[t], 'mươi');
  if (u) w.push(u === 1 && t >= 2 ? 'mốt' : u === 5 && t >= 1 ? 'lăm' : DIGITS[u]);
  return w.join(' ');
}
/** Số tiền bằng chữ: 353000 → "Ba trăm năm mươi ba nghìn đồng chẵn" */
export function moneyWords(amount: number) {
  let n = Math.round(Math.abs(amount));
  if (n === 0) return 'Không đồng';
  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];
  const groups: number[] = [];
  while (n > 0) { groups.push(n % 1000); n = Math.floor(n / 1000); }
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (!groups[i]) continue;
    parts.push(readTriple(groups[i], i < groups.length - 1) + (units[i] ? ' ' + units[i] : ''));
  }
  const s = parts.join(' ') + (Math.round(Math.abs(amount)) % 1000 === 0 ? ' đồng chẵn' : ' đồng');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/** Số kiểu hóa đơn: 65,000 */
const num = (n: number) => Math.round(n).toLocaleString('en-US');

/** Bản in hóa đơn khổ 80 mm (theo mẫu của nhà thuốc) */
function PrintReceipt({ invoice: inv }: { invoice: Invoice }) {
  const pct = inv.subtotal > 0 ? Math.round((inv.discount / inv.subtotal) * 1000) / 10 : 0;
  const footer = (inv.branch_receipt_footer ?? DEFAULT_FOOTER).split('\n').map((l) => l.trim()).filter(Boolean);
  return (
    <div className="rc">
      <div className="rc-store">{(inv.branch_name || 'Nhà thuốc').toUpperCase()}</div>
      {inv.branch_address && <div className="rc-center">{inv.branch_address}</div>}
      {inv.branch_phone && <div className="rc-center">Điện thoại: {inv.branch_phone}</div>}
      <div className="rc-title">HÓA ĐƠN BÁN HÀNG</div>
      <div className="rc-info">
        <div>NGÀY: {fmtDateTime(inv.created_at)}</div>
        <div>ĐƠN HÀNG: {inv.code}</div>
        {inv.seller_name && <div>NHÂN VIÊN: {inv.seller_name}</div>}
        <div>KHÁCH HÀNG: {inv.customer_name || 'Khách lẻ'}</div>
        {inv.customer_phone && <div>SĐT: {inv.customer_phone}</div>}
        {inv.customer_address && <div>ĐỊA CHỈ: {inv.customer_address}</div>}
      </div>
      <table className="rc-table">
        <thead><tr><th>Đơn giá</th><th className="c">SL</th><th className="r">Thành tiền</th></tr></thead>
        <tbody>
          {inv.items?.map((it) => (
            <Fragment key={it.id}>
              <tr className="rc-name"><td colSpan={3}>{it.product_name} ({it.unit_name})</td></tr>
              <tr className="rc-line"><td>{num(it.unit_price)}</td><td className="c">{qty(it.quantity)}</td><td className="r">{num(it.amount)}</td></tr>
            </Fragment>
          ))}
        </tbody>
      </table>
      <table className="rc-sum">
        <tbody>
          <tr><td>Tổng tiền hàng:</td><td>{num(inv.subtotal)}</td></tr>
          <tr><td>Chiết khấu {pct}%:</td><td>{num(inv.discount)}</td></tr>
          <tr className="rc-total"><td>Tổng thanh toán:</td><td>{num(inv.total)}</td></tr>
          {inv.paid > inv.total && (
            <>
              <tr className="rc-small"><td>Khách đưa ({PAYMENT_LABEL[inv.payment_method] || inv.payment_method}):</td><td>{num(inv.paid)}</td></tr>
              <tr className="rc-small"><td>Tiền thừa:</td><td>{num(inv.paid - inv.total)}</td></tr>
            </>
          )}
        </tbody>
      </table>
      <div className="rc-words">({moneyWords(inv.total)})</div>
      {footer.length > 0 && <div className="rc-footer">{footer.map((l, i) => <div key={i}>{l}</div>)}</div>}
    </div>
  );
}

export function ReceiptBody({ invoice, print }: { invoice: Invoice; print?: boolean }) {
  if (print) return <PrintReceipt invoice={invoice} />;
  return (
    <div>
      {print && (
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <b>{(invoice.branch_name || 'Nhà thuốc').toUpperCase()}</b>
          {invoice.branch_address && <><br />{invoice.branch_address}</>}
          {invoice.branch_phone && <><br />ĐT: {invoice.branch_phone}</>}
          <br />HÓA ĐƠN BÁN HÀNG<br />{invoice.code} · {fmtDateTime(invoice.created_at)}
        </div>
      )}
      <div style={{ marginBottom: 8 }}>
        Khách hàng: <b>{invoice.customer_name || 'Khách lẻ'}</b>
        {invoice.seller_name && <> · Thu ngân: <b>{invoice.seller_name}</b></>}
      </div>
      <table className={print ? '' : 'table'}>
        <thead>{!print && <tr><th>Hàng hóa</th><th className="r">SL</th><th className="r">Đơn giá</th><th className="r">T.Tiền</th></tr>}</thead>
        <tbody>
          {invoice.items?.map((it) => (
            <tr key={it.id}>
              <td>
                {it.product_name}
                {!print && <div className="small muted">Lô: {it.batches.map((b) => `${b.lot_no} (${b.quantity})`).join(', ')}</div>}
              </td>
              <td className="r nowrap">{qty(it.quantity)} {it.unit_name}</td>
              <td className="r">{money(it.unit_price)}</td>
              <td className="r">{money(it.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 10 }}>
        <div className="pos-row"><span>Tổng tiền hàng</span><span>{money(invoice.subtotal)}</span></div>
        {invoice.discount > 0 && <div className="pos-row"><span>Giảm giá</span><span>-{money(invoice.discount)}</span></div>}
        <div className="pos-row bold"><span>Tổng thanh toán</span><span>{money(invoice.total)}</span></div>
        <div className="pos-row"><span>Khách đưa ({PAYMENT_LABEL[invoice.payment_method] || invoice.payment_method})</span><span>{money(invoice.paid)}</span></div>
        {invoice.paid - invoice.total > 0 && <div className="pos-row"><span>Tiền thừa</span><span>{money(invoice.paid - invoice.total)}</span></div>}
      </div>
      {print && <div style={{ textAlign: 'center', marginTop: 10 }}>Cảm ơn quý khách!</div>}
    </div>
  );
}
