import { useState } from 'react';
import { api, Branch, fmtDate, fmtDateTime, User, Perm, PERMS, ROLE_LABEL } from '../api';
import { useAuth } from '../components/auth';
import { DEFAULT_FOOTER } from './POS';
import { PasswordField } from '../components/PasswordField';
import { isStrong } from '../passwordPolicy';
import { Modal, toast, useFetch } from '../components/ui';

interface BackupInfo {
  dir: string;
  keep: number;
  intervalHours: number;
  lastError: string | null;
  backups: { file: string; size: number; created_at: string }[];
}

export default function Settings() {
  return (
    <>
      <div className="page-head"><h1>Thiết lập</h1></div>
      <div className="grid" style={{ gap: 16 }}>
        <Branches />
        <Users />
        <Backups />
        <ResetData />
      </div>
    </>
  );
}

/** Trang riêng "Nhân viên" trên menu: quản lý tài khoản nhân viên */
export function StaffPage() {
  const { isAdmin, branchName } = useAuth();
  return (
    <>
      <div className="page-head"><h1>Nhân viên{!isAdmin && <span className="muted" style={{ fontSize: 14, fontWeight: 400 }}> · {branchName}</span>}</h1></div>
      <Users />
    </>
  );
}

function Branches() {
  const { reloadBranches } = useAuth();
  const { data, reload } = useFetch<Branch[]>('/branches');
  const [editing, setEditing] = useState<Branch | 'new' | null>(null);
  return (
    <div className="card">
      <h2>
        Chi nhánh (nhà thuốc)
        <button className="btn primary sm" onClick={() => setEditing('new')}>+ Thêm chi nhánh</button>
      </h2>
      <p className="small muted" style={{ marginTop: -6, marginBottom: 12 }}>
        Mỗi chi nhánh có <b>danh mục hàng hóa, tồn kho, hóa đơn và phiếu nhập riêng</b>. Khách hàng, nhà cung cấp và nhóm hàng dùng chung.
        Tên, địa chỉ, số điện thoại chi nhánh được in trên hóa đơn.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Mã</th><th>Tên chi nhánh</th><th>Địa chỉ</th><th>Điện thoại</th><th>Trạng thái</th><th /></tr></thead>
          <tbody>
            {data?.map((b) => (
              <tr key={b.id}>
                <td>{b.code}</td>
                <td className="bold">🏪 {b.name}</td>
                <td>{b.address || '—'}</td>
                <td>{b.phone || '—'}</td>
                <td>{b.active ? <span className="badge green">Đang hoạt động</span> : <span className="badge gray">Ngừng hoạt động</span>}</td>
                <td className="r"><button className="btn sm" onClick={() => setEditing(b)}>Sửa</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <BranchForm
          branch={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); reloadBranches(); }}
        />
      )}
    </div>
  );
}

function BranchForm({ branch, onClose, onSaved }: { branch: Branch | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    name: branch?.name || '',
    address: branch?.address || '',
    phone: branch?.phone || '',
    receipt_footer: branch?.receipt_footer ?? DEFAULT_FOOTER,
    active: branch ? !!branch.active : true,
  });
  const [error, setError] = useState('');
  const save = async () => {
    try {
      if (branch) await api.put(`/branches/${branch.id}`, f);
      else await api.post('/branches', f);
      toast('Đã lưu chi nhánh');
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Modal
      title={branch ? `Sửa chi nhánh: ${branch.name}` : 'Thêm chi nhánh'}
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Bỏ qua</button><button className="btn primary" onClick={save}>Lưu</button></>}
    >
      {error && <div className="alert">{error}</div>}
      <div className="form-grid">
        <div className="field full"><label>Tên chi nhánh *</label><input className="input" autoFocus placeholder="VD: Nhà thuốc Minh Châu 2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="field full"><label>Địa chỉ</label><input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
        <div className="field"><label>Điện thoại</label><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <div className="field full">
          <label>Lời nhắn cuối hóa đơn (chính sách đổi trả, lời cảm ơn – mỗi ý một dòng)</label>
          <textarea className="input" rows={5} value={f.receipt_footer} onChange={(e) => setF({ ...f, receipt_footer: e.target.value })} />
          <span className="small muted">Tên, địa chỉ, điện thoại ở trên và lời nhắn này được in trên hóa đơn của chi nhánh.</span>
        </div>
        {branch && (
          <label className="check full">
            <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
            Đang hoạt động (bỏ chọn nếu chi nhánh đóng cửa – dữ liệu cũ vẫn được giữ)
          </label>
        )}
      </div>
    </Modal>
  );
}

function Users() {
  const { user: me, isAdmin } = useAuth();
  /** Quản lý chi nhánh chỉ sửa được nhân viên thường (không phải chính mình) */
  const canManage = (u: User) => isAdmin || (u.role === 'staff' && u.id !== me.id);
  const { data, reload } = useFetch<User[]>('/users');
  const [editing, setEditing] = useState<User | 'new' | null>(null);

  const unlock = async (u: User) => {
    try {
      await api.post(`/users/${u.id}/unlock`);
      toast(`Đã mở khóa tài khoản ${u.username}`);
      reload();
    } catch (e) {
      toast((e as Error).message, true);
    }
  };

  const remove = async (u: User) => {
    if (!confirm(`Xóa tài khoản "${u.username}" (${u.full_name})? Không hoàn tác được.`)) return;
    try {
      await api.del(`/users/${u.id}`);
      toast(`Đã xóa tài khoản ${u.username}`);
      reload();
    } catch (e) {
      toast((e as Error).message, true);
    }
  };

  return (
    <div className="card">
      <h2>
        Tài khoản nhân viên
        <button className="btn primary sm" onClick={() => setEditing('new')}>+ Thêm tài khoản</button>
      </h2>
      <p className="small muted" style={{ marginTop: -6, marginBottom: 12 }}>
        <b>Chủ cửa hàng</b>: toàn quyền, mọi chi nhánh. <b>Quản lý chi nhánh</b>: làm việc ở 1 chi nhánh, quản lý được tài khoản nhân viên của chi nhánh đó.
        {' '}<b>Nhân viên</b>: bán hàng, xem hàng hóa, hóa đơn, khách hàng. Bấm <b>Sửa</b> để cấp thêm quyền (nhập hàng, xem báo cáo...).
        {' '}Xóa dữ liệu, chi nhánh, sao lưu: chỉ chủ cửa hàng.
        <br />
        Tài khoản nhập sai mật khẩu nhiều lần liên tiếp sẽ bị <b>tạm khóa</b> (không áp dụng khi đăng nhập trên chính máy quầy). Bấm <b>Mở khóa</b> để cho đăng nhập lại ngay.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Họ tên</th><th>Tên đăng nhập</th><th>Vai trò</th><th>Quyền thêm</th><th>Chi nhánh</th><th>Trạng thái</th><th>Ngày tạo</th><th /></tr></thead>
          <tbody>
            {data?.map((u) => (
              <tr key={u.id}>
                <td className="bold">{u.full_name}{u.id === me.id && <span className="muted small"> (bạn)</span>}</td>
                <td>{u.username}</td>
                <td><span className={`badge ${u.role === 'admin' ? 'blue' : u.role === 'manager' ? 'yellow' : 'gray'}`}>{ROLE_LABEL[u.role]}</span></td>
                <td className="small">{u.role === 'admin' ? <span className="muted">Toàn quyền</span> : u.permissions?.length ? <span className="perm-tags">{PERMS.filter(([p]) => u.permissions!.includes(p)).map(([p, , short]) => <span key={p} className="badge blue">{short}</span>)}</span> : <span className="muted">Chỉ bán hàng</span>}</td>
                <td>{u.role === 'admin' ? <span className="muted">Tất cả</span> : u.branch_name || <span className="badge red">Chưa gán</span>}</td>
                <td>
                  {!u.active ? (
                    <span className="badge red">Đã khóa</span>
                  ) : u.locked_until ? (
                    <span className="badge yellow" title="Do nhập sai mật khẩu nhiều lần">Tạm khóa đến {hhmm(u.locked_until)}</span>
                  ) : (
                    <span className="badge green">Đang hoạt động</span>
                  )}
                </td>
                <td>{fmtDate(u.created_at)}</td>
                <td className="r nowrap">
                  {canManage(u) && u.active && u.locked_until ? (
                    <button className="btn sm" style={{ marginRight: 6 }} onClick={() => unlock(u)}>Mở khóa</button>
                  ) : null}
                  {canManage(u) && <button className="btn sm" onClick={() => setEditing(u)}>Sửa</button>}
                  {canManage(u) && u.id !== me.id && <button className="btn sm danger" style={{ marginLeft: 6 }} onClick={() => remove(u)}>Xóa</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <UserForm
          user={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
    </div>
  );
}

function UserForm({ user, onClose, onSaved }: { user: User | null; onClose: () => void; onSaved: () => void }) {
  const { branches, branchId, isAdmin, user: me } = useAuth();
  // Quản lý chi nhánh chỉ cấp được các quyền mình đang có
  const grantable = PERMS.filter(([p]) => isAdmin || me.permissions?.includes(p));
  const [f, setF] = useState({
    branch_id: user?.branch_id ? String(user.branch_id) : branchId ? String(branchId) : isAdmin ? '' : String(me.branch_id ?? ''),
    full_name: user?.full_name || '',
    username: user?.username || '',
    role: user?.role || 'staff',
    permissions: user?.permissions || ([] as Perm[]),
    active: user ? !!user.active : true,
    password: '',
  });
  const [error, setError] = useState('');

  const save = async () => {
    setError('');
    if (f.role !== 'admin' && !f.branch_id) return setError('Vui lòng chọn chi nhánh làm việc cho nhân viên');
    if ((!user || f.password) && !isStrong(f.password, f.username)) {
      return setError('Mật khẩu chưa đủ mạnh, hãy xem các điều kiện bên dưới ô mật khẩu');
    }
    try {
      if (user) await api.put(`/users/${user.id}`, f);
      else await api.post('/users', f);
      toast('Đã lưu tài khoản');
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Modal
      title={user ? `Sửa tài khoản: ${user.username}` : 'Thêm tài khoản'}
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Bỏ qua</button><button className="btn primary" onClick={save}>Lưu</button></>}
    >
      {error && <div className="alert">{error}</div>}
      <div className="form-grid">
        <div className="field"><label>Họ tên *</label><input className="input" autoFocus value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
        <div className="field">
          <label>Tên đăng nhập *</label>
          <input className="input" disabled={!!user} value={f.username} placeholder="VD: nhanvien1" onChange={(e) => setF({ ...f, username: e.target.value })} />
        </div>
        <div className="field">
          <label>Vai trò</label>
          {isAdmin ? (
            <select
              className="select"
              value={f.role}
              onChange={(e) => {
                const role = e.target.value as User['role'];
                // Chọn "Quản lý chi nhánh" → mặc định có đủ quyền; về "Nhân viên" → chỉ bán hàng (vẫn chỉnh được bên dưới)
                setF({ ...f, role, permissions: role === 'manager' ? PERMS.map(([p]) => p) : role === 'staff' && f.role === 'manager' ? [] : f.permissions });
              }}
            >
              <option value="staff">Nhân viên</option>
              <option value="manager">Quản lý chi nhánh</option>
              <option value="admin">Chủ cửa hàng</option>
            </select>
          ) : (
            <div className="bold" style={{ padding: '8px 0' }}>Nhân viên</div>
          )}
        </div>
        <div className="field">
          <label>Chi nhánh làm việc {f.role !== 'admin' && '*'}</label>
          {f.role === 'admin' ? (
            <div className="muted" style={{ padding: '8px 0' }}>Chủ cửa hàng xem được tất cả chi nhánh</div>
          ) : !isAdmin ? (
            <div className="bold" style={{ padding: '8px 0' }}>🏪 {branches.find((b) => String(b.id) === f.branch_id)?.name}</div>
          ) : (
            <select className="select" value={f.branch_id} onChange={(e) => setF({ ...f, branch_id: e.target.value })}>
              <option value="">— Chọn chi nhánh —</option>
              {branches.filter((b) => b.active || String(b.id) === f.branch_id).map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}
        </div>
        {f.role !== 'admin' && (
          <div className="field full">
            <label>Quyền (ngoài bán hàng, xem hàng hóa, hóa đơn, khách hàng – ai cũng có)</label>
            <div className="perm-grid">
              {grantable.map(([p, label]) => (
                <label key={p} className={`perm-item ${f.permissions.includes(p) ? 'on' : ''}`}>
                  <input
                    type="checkbox"
                    checked={f.permissions.includes(p)}
                    onChange={(e) => setF({ ...f, permissions: e.target.checked ? [...f.permissions, p] : f.permissions.filter((x) => x !== p) })}
                  />
                  {label}
                </label>
              ))}
            </div>
            {f.role === 'manager' && <p className="small muted" style={{ margin: '4px 0 0' }}>Quản lý chi nhánh còn quản lý được tài khoản nhân viên của chi nhánh mình (chỉ cấp được những quyền họ đang có).</p>}
          </div>
        )}
        <div className="full">
          <PasswordField
            label={user ? 'Đặt lại mật khẩu (để trống nếu không đổi)' : 'Mật khẩu *'}
            value={f.password}
            onChange={(v) => setF({ ...f, password: v })}
            username={f.username}
            optional={!!user}
            allowGenerate
          />
          {f.password && <p className="small muted" style={{ marginTop: 6 }}>Ghi lại mật khẩu này để đưa cho nhân viên. Nhân viên nên tự đổi mật khẩu sau lần đăng nhập đầu tiên.</p>}
        </div>
        {user && (
          <label className="check full">
            <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
            Cho phép đăng nhập (bỏ chọn để khóa tài khoản, VD: nhân viên nghỉ việc)
          </label>
        )}
      </div>
    </Modal>
  );
}

function Backups() {
  const { data, reload } = useFetch<BackupInfo>('/backups');
  const [busy, setBusy] = useState(false);

  const backupNow = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ file: string }>('/backups');
      toast(`Đã sao lưu: ${r.file}`);
      reload();
    } catch (e) {
      toast((e as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>
        Sao lưu dữ liệu
        <button className="btn primary sm" onClick={backupNow} disabled={busy}>{busy ? 'Đang sao lưu...' : 'Sao lưu ngay'}</button>
      </h2>
      {data && (
        <>
          {data.lastError && <div className="alert">Lần sao lưu gần nhất bị lỗi – {data.lastError}</div>}
          <div className="detail-grid" style={{ gridTemplateColumns: '2fr 1fr 1fr' }}>
            <div><span>Thư mục sao lưu</span><code style={{ wordBreak: 'break-all' }}>{data.dir}</code></div>
            <div><span>Tự động</span>Mỗi {data.intervalHours} giờ</div>
            <div><span>Giữ lại</span>{data.keep} bản gần nhất</div>
          </div>
          <p className="small muted" style={{ marginBottom: 12 }}>
            Đổi thư mục bằng dòng <code>BACKUP_DIR</code> trong file <code>config.env</code>. Nên đặt vào thư mục Google Drive trên máy để có bản sao trên mạng.
          </p>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Tên file</th><th>Thời gian</th><th className="r">Dung lượng</th></tr></thead>
              <tbody>
                {data.backups.length === 0 && <tr><td colSpan={3} className="empty">Chưa có bản sao lưu nào</td></tr>}
                {data.backups.slice(0, 10).map((b) => (
                  <tr key={b.file}>
                    <td>{b.file}</td>
                    <td>{fmtDateTime(toLocal(b.created_at))}</td>
                    <td className="r">{(b.size / 1024).toFixed(0)} KB</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

/** Xóa toàn bộ dữ liệu kinh doanh (VD: xóa dữ liệu mẫu trước khi bán thật) */
function ResetData() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ backup: string }>('/reset-data', { confirm: text });
      toast(`Đã xóa toàn bộ dữ liệu. Bản sao lưu trước khi xóa: ${r.backup}`);
      setTimeout(() => window.location.reload(), 1500);
    } catch (e) {
      toast((e as Error).message, true);
      setBusy(false);
    }
  };
  return (
    <div className="card">
      <h2>Xóa toàn bộ dữ liệu</h2>
      <p className="small muted" style={{ marginTop: -6 }}>
        Xóa <b>hàng hóa, tồn kho, hóa đơn, phiếu nhập, khách hàng, nhà cung cấp, nhóm hàng</b> – dùng để xóa dữ liệu mẫu trước khi bán thật.
        Giữ lại tài khoản, chi nhánh. Phần mềm tự sao lưu trước khi xóa.
      </p>
      <button className="btn danger" onClick={() => { setText(''); setOpen(true); }}>🗑 Xóa toàn bộ dữ liệu…</button>
      {open && (
        <Modal
          title="Xóa toàn bộ dữ liệu"
          onClose={() => setOpen(false)}
          footer={
            <>
              <button className="btn" onClick={() => setOpen(false)}>Không xóa</button>
              <button className="btn primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }} disabled={busy || text.trim().toUpperCase() !== 'XOA'} onClick={run}>
                {busy ? 'Đang xóa...' : 'Xóa toàn bộ'}
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0, lineHeight: 1.6 }}>
            Toàn bộ hàng hóa, tồn kho, hóa đơn, phiếu nhập, khách hàng, nhà cung cấp sẽ bị xóa. Tài khoản và chi nhánh được giữ lại.
            Trước khi xóa phần mềm tự tạo một bản sao lưu.
          </p>
          <div className="field">
            <label>Gõ chữ <b>XOA</b> để xác nhận</label>
            <input className="input" autoFocus value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        </Modal>
      )}
    </div>
  );
}

function hhmm(ms: number) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function toLocal(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
