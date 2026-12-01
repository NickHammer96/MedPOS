import { Fragment, useState } from 'react';
import { fmtDate, money, PAYMENT_LABEL, qs, qty, ROLE_LABEL, todayISO, User } from '../api';
import { useAuth } from '../components/auth';
import { BarChart, useFetch } from '../components/ui';

interface SalesReport {
  from: string;
  to: string;
  byDay: { date: string; invoices: number; subtotal: number; discount: number; revenue: number; cost: number; profit: number }[];
  byProduct: { id: number; code: string; name: string; base_unit: string; branch_name: string; qty: number; revenue: number; cost: number; profit: number }[];
  byPayment: { payment_method: string; invoices: number; revenue: number }[];
  byBranch: { id: number; name: string; invoices: number; revenue: number; cost: number; profit: number }[];
}

const PRESETS: [string, number][] = [['7 ngày', 6], ['30 ngày', 29], ['90 ngày', 89]];

export default function Reports() {
  const { branchId, branchName } = useAuth();
  const all = !branchId;
  const [from, setFrom] = useState(todayISO(-29));
  const [to, setTo] = useState(todayISO());
  const [tab, setTab] = useState<'day' | 'product' | 'branch' | 'staff'>(all ? 'branch' : 'day');
  const { data } = useFetch<SalesReport>(`/reports/sales${qs({ from, to })}`);

  const t = (data?.byDay || []).reduce(
    (s, d) => ({ invoices: s.invoices + d.invoices, revenue: s.revenue + d.revenue, cost: s.cost + d.cost, profit: s.profit + d.profit, discount: s.discount + d.discount }),
    { invoices: 0, revenue: 0, cost: 0, profit: 0, discount: 0 }
  );

  return (
    <>
      <div className="page-head">
        <h1>Báo cáo bán hàng <span className="muted" style={{ fontSize: 15, fontWeight: 500 }}>· {branchName}</span></h1>
        <div className="toolbar" style={{ margin: 0 }}>
          {PRESETS.map(([label, d]) => (
            <button key={label} className="btn sm" onClick={() => { setFrom(todayISO(-d)); setTo(todayISO()); }}>{label}</button>
          ))}
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="muted">→</span>
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="card"><div className="kpi-label">Doanh thu thuần</div><div className="kpi-value">{money(t.revenue)}</div></div>
        <div className="card"><div className="kpi-label">Giá vốn hàng bán</div><div className="kpi-value">{money(t.cost)}</div></div>
        <div className="card"><div className="kpi-label">Lợi nhuận gộp</div><div className="kpi-value up">{money(t.profit)}</div><div className="kpi-sub muted">Biên LN: {t.revenue ? ((t.profit / t.revenue) * 100).toFixed(1) : 0}%</div></div>
        <div className="card">
          <div className="kpi-label">Số hóa đơn</div><div className="kpi-value">{t.invoices}</div>
          <div className="kpi-sub muted">
            {data?.byPayment.map((p) => `${PAYMENT_LABEL[p.payment_method] || p.payment_method}: ${money(p.revenue)}`).join(' · ')}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>
          Doanh thu & lợi nhuận theo ngày
          <span className="legend"><span><i style={{ background: 'var(--brand)' }} />Doanh thu</span><span><i style={{ background: '#38bdf8' }} />Lợi nhuận</span></span>
        </h2>
        <BarChart
          labels={(data?.byDay || []).map((d) => d.date.slice(8, 10) + '/' + d.date.slice(5, 7))}
          series={[
            { name: 'Doanh thu', values: (data?.byDay || []).map((d) => d.revenue) },
            { name: 'Lợi nhuận', values: (data?.byDay || []).map((d) => d.profit), alt: true },
          ]}
        />
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs">
            {all && <button className={tab === 'branch' ? 'active' : ''} onClick={() => setTab('branch')}>Theo chi nhánh</button>}
            <button className={tab === 'day' ? 'active' : ''} onClick={() => setTab('day')}>Theo ngày</button>
            <button className={tab === 'product' ? 'active' : ''} onClick={() => setTab('product')}>Theo hàng hóa</button>
            <button className={tab === 'staff' ? 'active' : ''} onClick={() => setTab('staff')}>Theo nhân viên</button>
          </div>
        </div>
        <div className="table-wrap">
          {tab === 'staff' ? (
            <StaffReport from={from} to={to} />
          ) : tab === 'branch' ? (
            <table className="table">
              <thead><tr><th>Chi nhánh</th><th className="r">Số HĐ</th><th className="r">Doanh thu</th><th className="r">Giá vốn</th><th className="r">Lợi nhuận</th><th className="r">Tỷ trọng doanh thu</th></tr></thead>
              <tbody>
                {data?.byBranch.map((b) => (
                  <tr key={b.id}>
                    <td className="bold">🏪 {b.name}</td><td className="r">{b.invoices}</td><td className="r bold">{money(b.revenue)}</td>
                    <td className="r">{money(b.cost)}</td><td className="r up bold">{money(b.profit)}</td>
                    <td className="r">{t.revenue ? ((b.revenue / t.revenue) * 100).toFixed(1) : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === 'day' ? (
            <table className="table">
              <thead><tr><th>Ngày</th><th className="r">Số HĐ</th><th className="r">Tiền hàng</th><th className="r">Giảm giá</th><th className="r">Doanh thu</th><th className="r">Giá vốn</th><th className="r">Lợi nhuận</th></tr></thead>
              <tbody>
                {data?.byDay.length === 0 && <tr><td colSpan={7} className="empty">Không có dữ liệu</td></tr>}
                {data?.byDay.map((d) => (
                  <tr key={d.date}>
                    <td>{fmtDate(d.date)}</td><td className="r">{d.invoices}</td><td className="r">{money(d.subtotal)}</td>
                    <td className="r">{money(d.discount)}</td><td className="r bold">{money(d.revenue)}</td>
                    <td className="r">{money(d.cost)}</td><td className="r up bold">{money(d.profit)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td>Tổng</td><td className="r">{t.invoices}</td><td className="r">{money(t.revenue + t.discount)}</td><td className="r">{money(t.discount)}</td><td className="r">{money(t.revenue)}</td><td className="r">{money(t.cost)}</td><td className="r">{money(t.profit)}</td></tr>
              </tfoot>
            </table>
          ) : (
            <table className="table">
              <thead><tr><th>Mã hàng</th><th>Tên hàng</th><th className="r">SL bán</th><th className="r">Doanh thu</th><th className="r">Giá vốn</th><th className="r">Lợi nhuận</th></tr></thead>
              <tbody>
                {data?.byProduct.length === 0 && <tr><td colSpan={6} className="empty">Không có dữ liệu</td></tr>}
                {data?.byProduct.map((p) => (
                  <tr key={p.id}>
                    <td>{p.code}</td><td className="bold">{p.name}{all && <div className="small muted">{p.branch_name}</div>}</td><td className="r">{qty(p.qty)} {p.base_unit}</td>
                    <td className="r">{money(p.revenue)}</td><td className="r">{money(p.cost)}</td><td className="r up bold">{money(p.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}

// ---------- Theo nhân viên (tính lương / hoa hồng) ----------
interface StaffRow {
  user_id: number | null;
  full_name: string | null;
  username: string | null;
  role: User['role'] | null;
  branch_name: string | null;
  invoices: number;
  subtotal: number;
  discount: number;
  revenue: number;
  profit: number;
  days: number;
}
interface StaffItem { user_id: number | null; product_id: number; code: string; name: string; base_unit: string; qty: number; invoices: number; revenue: number; profit: number }

const staffName = (r: { full_name: string | null; user_id: number | null }) => r.full_name || (r.user_id ? 'Tài khoản đã xóa' : 'Không rõ người bán');

/** Tải file CSV mở được bằng Excel (có BOM để hiện đúng tiếng Việt) */
function downloadCsv(name: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const t = String(v ?? '');
    return /[",;\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  const csv = '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function StaffReport({ from, to }: { from: string; to: string }) {
  const { data, error } = useFetch<{ staff: StaffRow[]; items: StaffItem[] }>(`/reports/staff${qs({ from, to })}`);
  const [open, setOpen] = useState<string | null>(null);
  const [rate, setRate] = useState(() => {
    try { return Number(localStorage.getItem('medpos_commission') || 0); } catch { return 0; }
  });
  const setRateSave = (v: number) => {
    setRate(v);
    try { localStorage.setItem('medpos_commission', String(v)); } catch { /* bỏ qua */ }
  };
  if (error) {
    return (
      <div className="alert" style={{ margin: 12 }}>
        Không tải được báo cáo: {error}
        {/Không tìm thấy API/.test(error) && <div className="small" style={{ marginTop: 4 }}>Máy chủ đang chạy bản cũ. Hãy khởi động lại MedPOS trên máy quầy (tắt cửa sổ MedPOS rồi mở lại) để dùng báo cáo này.</div>}
      </div>
    );
  }
  if (!data) return <div className="muted" style={{ padding: 12 }}>Đang tải...</div>;
  const key = (id: number | null) => String(id ?? 'none');
  const itemsOf = (id: number | null) => data.items.filter((i) => key(i.user_id) === key(id));
  const commission = (v: number) => Math.round((v * rate) / 100);
  const total = data.staff.reduce((s, r) => ({ invoices: s.invoices + r.invoices, revenue: s.revenue + r.revenue, profit: s.profit + r.profit }), { invoices: 0, revenue: 0, profit: 0 });

  const exportCsv = () => {
    const rows: (string | number)[][] = [[`Doanh thu theo nhân viên từ ${fmtDate(from)} đến ${fmtDate(to)}`], []];
    rows.push(['Nhân viên', 'Tên đăng nhập', 'Số ngày bán', 'Số hóa đơn', 'Tiền hàng', 'Giảm giá', 'Doanh thu', 'Lợi nhuận', ...(rate ? [`Hoa hồng ${rate}%`] : [])]);
    for (const r of data.staff) rows.push([staffName(r), r.username || '', r.days, r.invoices, r.subtotal, r.discount, r.revenue, r.profit, ...(rate ? [commission(r.revenue)] : [])]);
    rows.push([], ['Chi tiết theo hàng hóa'], ['Nhân viên', 'Mã hàng', 'Tên hàng', 'Số lượng', 'Đơn vị', 'Số hóa đơn', 'Doanh thu (trước giảm giá HĐ)', 'Lợi nhuận']);
    for (const r of data.staff) for (const i of itemsOf(r.user_id)) rows.push([staffName(r), i.code, i.name, i.qty, i.base_unit, i.invoices, i.revenue, i.profit]);
    downloadCsv(`doanh-thu-nhan-vien_${from}_${to}.csv`, rows);
  };

  return (
    <>
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <label className="check small" title="Tính nhanh tiền hoa hồng = doanh thu × %">
          Hoa hồng
          <input className="input sm num" type="number" min={0} max={100} step={0.5} style={{ width: 80 }} value={rate || ''} placeholder="0" onChange={(e) => setRateSave(Math.max(0, Number(e.target.value) || 0))} />
          % doanh thu
        </label>
        <button className="btn sm add" disabled={!data.staff.length} onClick={exportCsv}>⬇ Tải file Excel (CSV)</button>
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>Nhân viên</th><th className="r">Số ngày bán</th><th className="r">Số HĐ</th><th className="r">Giảm giá</th>
            <th className="r">Doanh thu</th><th className="r">Lợi nhuận</th>{rate > 0 && <th className="r">Hoa hồng {rate}%</th>}<th />
          </tr>
        </thead>
        <tbody>
          {data.staff.length === 0 && <tr><td colSpan={8} className="empty">Không có hóa đơn trong khoảng thời gian này</td></tr>}
          {data.staff.map((r) => {
            const k = key(r.user_id);
            const isOpen = open === k;
            return (
              <Fragment key={k}>
                <tr className={`clickable ${isOpen ? 'selected' : ''}`} onClick={() => setOpen(isOpen ? null : k)}>
                  <td className="bold card-title">
                    {staffName(r)}
                    <div className="small muted" style={{ fontWeight: 400 }}>
                      {r.role ? ROLE_LABEL[r.role] : ''}{r.branch_name ? ` · ${r.branch_name}` : ''}
                    </div>
                  </td>
                  <td className="r">{r.days}</td>
                  <td className="r">{r.invoices}</td>
                  <td className="r">{money(r.discount)}</td>
                  <td className="r bold">{money(r.revenue)}</td>
                  <td className="r up">{money(r.profit)}</td>
                  {rate > 0 && <td className="r bold" style={{ color: 'var(--brand)' }}>{money(commission(r.revenue))}</td>}
                  <td className="r"><span className="card-link">{isOpen ? 'Ẩn' : 'Theo hàng hóa'}</span></td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={8} className="detail">
                      <table className="table">
                        <thead><tr><th>Mã hàng</th><th>Tên hàng</th><th className="r">Số lượng</th><th className="r">Số HĐ</th><th className="r">Doanh thu</th><th className="r">Lợi nhuận</th></tr></thead>
                        <tbody>
                          {itemsOf(r.user_id).map((i) => (
                            <tr key={i.product_id}>
                              <td>{i.code}</td><td className="bold card-title">{i.name}</td>
                              <td className="r">{qty(i.qty)} {i.base_unit}</td><td className="r">{i.invoices}</td>
                              <td className="r">{money(i.revenue)}</td><td className="r up">{money(i.profit)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {r.discount > 0 && <p className="small muted" style={{ margin: '6px 0 0' }}>Doanh thu từng mặt hàng tính trước giảm giá trên hóa đơn ({money(r.discount)}).</p>}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
        {data.staff.length > 0 && (
          <tfoot>
            <tr>
              <td>Tổng</td><td /><td className="r">{total.invoices}</td><td /><td className="r">{money(total.revenue)}</td><td className="r">{money(total.profit)}</td>
              {rate > 0 && <td className="r">{money(data.staff.reduce((s, r) => s + commission(r.revenue), 0))}</td>}<td />
            </tr>
          </tfoot>
        )}
      </table>
    </>
  );
}
