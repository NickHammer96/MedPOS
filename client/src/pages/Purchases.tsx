import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, fmtDateTime, money, Purchase, qs, qty, todayISO } from '../api';
import { useAuth } from '../components/auth';
import { useDebounced, useFetch } from '../components/ui';

export default function Purchases() {
  const { branchId, branchName } = useAuth();
  const showBranch = !branchId;
  const cols = showBranch ? 7 : 6;
  const [from, setFrom] = useState(todayISO(-89));
  const [to, setTo] = useState(todayISO());
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const { data } = useFetch<Purchase[]>(`/purchases${qs({ from, to, q: dq })}`);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <div className="page-head">
        <h1>Phiếu nhập hàng <span className="muted" style={{ fontSize: 15, fontWeight: 500 }}>· {branchName}</span></h1>
        <Link to="/purchases/new" className="btn primary">+ Nhập hàng</Link>
      </div>
      <div className="card">
        <div className="toolbar">
          <input className="input search" placeholder="Tìm mã phiếu, nhà cung cấp" value={q} onChange={(e) => setQ(e.target.value)} />
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="muted">→</span>
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Mã phiếu</th><th>Thời gian</th>{showBranch && <th>Chi nhánh</th>}<th>Nhà cung cấp</th><th className="r">Tổng tiền</th><th className="r">Đã trả</th><th className="r">Còn nợ</th></tr></thead>
            <tbody>
              {data?.length === 0 && <tr><td colSpan={cols} className="empty">Chưa có phiếu nhập</td></tr>}
              {data?.map((p) => (
                <Fragment key={p.id}>
                  <tr className={`clickable ${open === p.id ? 'selected' : ''}`} onClick={() => setOpen(open === p.id ? null : p.id)}>
                    <td className="bold card-title" style={{ color: 'var(--accent)' }}>{p.code}</td>
                    <td>{fmtDateTime(p.created_at)}</td>
                    {showBranch && <td className="nowrap">{p.branch_name}</td>}
                    <td>{p.supplier_name || '—'}</td>
                    <td className="r bold">{money(p.total)}</td>
                    <td className="r">{money(p.paid)}</td>
                    <td className="r">{p.total - p.paid > 0 ? <span className="badge red">{money(p.total - p.paid)}</span> : '0'}</td>
                  </tr>
                  {open === p.id && <tr><td colSpan={cols} className="detail"><PurchaseDetail id={p.id} /></td></tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function PurchaseDetail({ id }: { id: number }) {
  const { data: p } = useFetch<Purchase>(`/purchases/${id}`);
  if (!p) return <div className="muted">Đang tải...</div>;
  return (
    <>
      <table className="table" style={{ background: '#fff' }}>
        <thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>Số lô</th><th>Hạn dùng</th><th className="r">Số lượng</th><th className="r">Giá nhập</th><th className="r">Thành tiền</th></tr></thead>
        <tbody>
          {p.items?.map((it) => (
            <tr key={it.id}>
              <td>{it.product_code}</td>
              <td>{it.product_name}</td>
              <td>{it.lot_no}</td>
              <td>{fmtDate(it.expiry_date)}</td>
              <td className="r">{qty(it.quantity)} {it.unit_name}</td>
              <td className="r">{money(it.unit_cost)}</td>
              <td className="r bold">{money(it.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {p.note && <div className="muted" style={{ marginTop: 8 }}>Ghi chú: {p.note}</div>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
        {p.updated_at && <span className="small muted" style={{ marginRight: 'auto' }}>Đã sửa lúc {fmtDateTime(p.updated_at)}{p.updated_by_name ? ` bởi ${p.updated_by_name}` : ''}</span>}
        <Link to={`/purchases/${p.id}/edit`} className="btn primary">✎ Sửa phiếu</Link>
      </div>
    </>
  );
}
