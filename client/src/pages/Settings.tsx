import { useState } from 'react';
import { api, fmtDate, fmtDateTime, User } from '../api';
import { useAuth } from '../components/auth';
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
        <Users />
        <Backups />
      </div>
    </>
  );
}

function Users() {
  const { user: me } = useAuth();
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

  return (
    <div className="card">
      <h2>
        Tài khoản nhân viên
        <button className="btn primary sm" onClick={() => setEditing('new')}>+ Thêm tài khoản</button>
      </h2>
      <p className="small muted" style={{ marginTop: -6, marginBottom: 12 }}>
        <b>Chủ cửa hàng</b>: toàn quyền. <b>Nhân viên</b>: bán hàng, xem hàng hóa, hóa đơn và quản lý khách hàng; không xem được báo cáo, lợi nhuận, nhập hàng và không hủy được hóa đơn.
        <br />
        Tài khoản nhập sai mật khẩu nhiều lần liên tiếp sẽ bị <b>tạm khóa</b> (không áp dụng khi đăng nhập trên chính máy quầy). Bấm <b>Mở khóa</b> để cho đăng nhập lại ngay.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Họ tên</th><th>Tên đăng nhập</th><th>Vai trò</th><th>Trạng thái</th><th>Ngày tạo</th><th /></tr></thead>
          <tbody>
            {data?.map((u) => (
              <tr key={u.id}>
                <td className="bold">{u.full_name}{u.id === me.id && <span className="muted small"> (bạn)</span>}</td>
                <td>{u.username}</td>
                <td>{u.role === 'admin' ? <span className="badge blue">Chủ cửa hàng</span> : <span className="badge gray">Nhân viên</span>}</td>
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
                  {u.active && u.locked_until ? (
                    <button className="btn sm" style={{ marginRight: 6 }} onClick={() => unlock(u)}>Mở khóa</button>
                  ) : null}
                  <button className="btn sm" onClick={() => setEditing(u)}>Sửa</button>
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
  const [f, setF] = useState({
    full_name: user?.full_name || '',
    username: user?.username || '',
    role: user?.role || 'staff',
    active: user ? !!user.active : true,
    password: '',
  });
  const [error, setError] = useState('');

  const save = async () => {
    setError('');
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
          <select className="select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as User['role'] })}>
            <option value="staff">Nhân viên</option>
            <option value="admin">Chủ cửa hàng</option>
          </select>
        </div>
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

function hhmm(ms: number) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function toLocal(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
