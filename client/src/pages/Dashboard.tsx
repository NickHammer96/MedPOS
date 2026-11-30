import { Link } from 'react-router-dom';
import { fmtDate, fmtDateTime, money, qty, todayISO } from '../api';
import { useAuth } from '../components/auth';
import { BarChart, useFetch } from '../components/ui';

interface DashboardData {
  today: { invoices: number; revenue: number; profit: number };
  yesterday: { invoices: number; revenue: number; profit: number };
  last7: { date: string; revenue: number; profit: number }[];
  topProducts: { id: number; name: string; qty: number; base_unit: string; revenue: number }[];
  expiring: { id: number; lot_no: string; expiry_date: string; quantity: number; name: string; base_unit: string; days_left: number; branch_name: string }[];
  lowStock: { id: number; name: string; base_unit: string; min_stock: number; stock: number; branch_name: string }[];
  recent: { id: number; code: string; total: number; created_at: string; status: string; customer_name: string | null; branch_name: string }[];
  byBranch: { id: number; name: string; today_revenue: number; today_invoices: number; revenue_30d: number; profit_30d: number }[];
  expiryWarnDays: number;
}

function Change({ now, prev }: { now: number; prev: number }) {
  if (!prev) return <span className="muted">Hôm qua: 0</span>;
  const pct = ((now - prev) / prev) * 100;
  return (
    <span className={pct >= 0 ? 'up' : 'down'}>
      {pct >= 0 ? '▲' : '▼'} {Math.abs(pct).toFixed(1)}% so với hôm qua
    </span>
  );
}

export default function Dashboard() {
  const { branchId, branchName, setBranch } = useAuth();
  const all = !branchId;
  const { data, error } = useFetch<DashboardData>('/dashboard');
  if (error) return <div className="alert">{error}</div>;
  if (!data) return <div className="muted">Đang tải...</div>;
  const { today, yesterday } = data;

  return (
    <>
      <div className="page-head">
        <h1>Tổng quan <span className="muted" style={{ fontSize: 15, fontWeight: 500 }}>· {branchName}</span></h1>
        <span className="muted">Hôm nay {fmtDate(todayISO())}</span>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="card kpi">
          <div className="kpi-icon" style={{ background: '#ecfdf5' }}>💰</div>
          <div>
            <div className="kpi-label">Doanh thu hôm nay</div>
            <div className="kpi-value">{money(today.revenue)}</div>
            <div className="kpi-sub"><Change now={today.revenue} prev={yesterday.revenue} /></div>
          </div>
        </div>
        <div className="card kpi">
          <div className="kpi-icon" style={{ background: '#eff6ff' }}>🧾</div>
          <div>
            <div className="kpi-label">Hóa đơn hôm nay</div>
            <div className="kpi-value">{today.invoices}</div>
            <div className="kpi-sub muted">Hôm qua: {yesterday.invoices}</div>
          </div>
        </div>
        <div className="card kpi">
          <div className="kpi-icon" style={{ background: '#fefce8' }}>📈</div>
          <div>
            <div className="kpi-label">Lợi nhuận gộp hôm nay</div>
            <div className="kpi-value">{money(today.profit)}</div>
            <div className="kpi-sub"><Change now={today.profit} prev={yesterday.profit} /></div>
          </div>
        </div>
        <div className="card kpi">
          <div className="kpi-icon" style={{ background: '#fef2f2' }}>⚠️</div>
          <div>
            <div className="kpi-label">Cần chú ý</div>
            <div className="kpi-value">{data.expiring.length + data.lowStock.length}</div>
            <div className="kpi-sub muted">{data.expiring.length} lô sắp hết hạn · {data.lowStock.length} sắp hết hàng</div>
          </div>
        </div>
      </div>

      {all && data.byBranch.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h2>So sánh chi nhánh</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Chi nhánh</th><th className="r">Doanh thu hôm nay</th><th className="r">HĐ hôm nay</th><th className="r">Doanh thu 30 ngày</th><th className="r">Lợi nhuận 30 ngày</th><th /></tr>
              </thead>
              <tbody>
                {data.byBranch.map((b) => (
                  <tr key={b.id}>
                    <td className="bold">🏪 {b.name}</td>
                    <td className="r bold">{money(b.today_revenue)}</td>
                    <td className="r">{b.today_invoices}</td>
                    <td className="r">{money(b.revenue_30d)}</td>
                    <td className="r up">{money(b.profit_30d)}</td>
                    <td className="r"><button className="btn sm" onClick={() => setBranch(String(b.id))}>Xem chi tiết</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-main" style={{ marginBottom: 16 }}>
        <div className="card">
          <h2>
            Doanh thu 7 ngày gần nhất
            <span className="legend">
              <span><i style={{ background: 'var(--brand)' }} />Doanh thu</span>
              <span><i style={{ background: '#93c5fd' }} />Lợi nhuận</span>
            </span>
          </h2>
          <BarChart
            labels={data.last7.map((d) => d.date.slice(8, 10) + '/' + d.date.slice(5, 7))}
            series={[
              { name: 'Doanh thu', values: data.last7.map((d) => d.revenue) },
              { name: 'Lợi nhuận', values: data.last7.map((d) => d.profit), alt: true },
            ]}
          />
        </div>
        <div className="card">
          <h2>Top hàng bán chạy (30 ngày)</h2>
          <div className="list">
            {data.topProducts.length === 0 && <div className="muted">Chưa có dữ liệu</div>}
            {data.topProducts.map((p, i) => (
              <div className="list-item" key={p.id}>
                <div>
                  <div className="bold">{i + 1}. {p.name}</div>
                  <div className="small muted">{qty(p.qty)} {p.base_unit}</div>
                </div>
                <div className="bold nowrap">{money(p.revenue)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <h2>
            Lô sắp hết hạn / đã hết hạn (≤ {data.expiryWarnDays} ngày)
            <Link to="/products?filter=expiring" className="small" style={{ color: 'var(--accent)' }}>Xem tất cả</Link>
          </h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Hàng hóa</th><th>Lô</th><th>Hạn dùng</th><th className="r">Tồn</th></tr></thead>
              <tbody>
                {data.expiring.length === 0 && <tr><td colSpan={4} className="empty">Không có lô nào sắp hết hạn 👍</td></tr>}
                {data.expiring.map((b) => (
                  <tr key={b.id}>
                    <td>{b.name}{all && <div className="small muted">{b.branch_name}</div>}</td>
                    <td>{b.lot_no}</td>
                    <td>
                      <span className={`badge ${b.days_left < 0 ? 'red' : 'yellow'}`}>
                        {fmtDate(b.expiry_date)} · {b.days_left < 0 ? 'Đã hết hạn' : `còn ${b.days_left} ngày`}
                      </span>
                    </td>
                    <td className="r">{qty(b.quantity)} {b.base_unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <h2>
            Sắp hết hàng
            <Link to="/purchases/new" className="small" style={{ color: 'var(--accent)' }}>+ Nhập hàng</Link>
          </h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Hàng hóa</th><th className="r">Tồn kho</th><th className="r">Định mức tối thiểu</th></tr></thead>
              <tbody>
                {data.lowStock.length === 0 && <tr><td colSpan={3} className="empty">Tồn kho đủ 👍</td></tr>}
                {data.lowStock.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}{all && <div className="small muted">{p.branch_name}</div>}</td>
                    <td className="r"><span className={`badge ${p.stock === 0 ? 'red' : 'yellow'}`}>{qty(p.stock)} {p.base_unit}</span></td>
                    <td className="r muted">{qty(p.min_stock)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>
          Hoạt động gần đây
          <Link to="/invoices" className="small" style={{ color: 'var(--accent)' }}>Xem hóa đơn</Link>
        </h2>
        <div className="list">
          {data.recent.map((r) => (
            <div className="list-item" key={r.id}>
              <div>
                <span className="bold">{r.customer_name || 'Khách lẻ'}</span> vừa mua hóa đơn{' '}
                <span style={{ color: 'var(--accent)' }}>{r.code}</span>
                {r.status === 'cancelled' && <span className="badge red" style={{ marginLeft: 6 }}>Đã hủy</span>}
                <div className="small muted">{fmtDateTime(r.created_at)}{all && ` · ${r.branch_name}`}</div>
              </div>
              <div className="bold">{money(r.total)}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
