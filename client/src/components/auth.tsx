import { createContext, FormEvent, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api, User } from '../api';
import { isStrong } from '../passwordPolicy';
import { PasswordField } from './PasswordField';
import { Modal, toast } from './ui';

interface AuthState {
  user: User;
  isAdmin: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong AuthGate');
  return ctx;
}

interface Status {
  needsSetup: boolean;
  setupAllowed: boolean;
  user: User | null;
}

/** Chỉ hiển thị ứng dụng khi đã đăng nhập; nếu chưa thì hiện màn hình đăng nhập / thiết lập lần đầu */
export function AuthGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    api
      .get<Status>('/auth/status')
      .then((s) => (setStatus(s), setError('')))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(refresh, [refresh]);
  useEffect(() => {
    const onUnauthorized = () => setStatus((s) => (s ? { ...s, user: null } : s));
    window.addEventListener('medpos:unauthorized', onUnauthorized);
    return () => window.removeEventListener('medpos:unauthorized', onUnauthorized);
  }, []);

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    setStatus((s) => (s ? { ...s, user: null } : s));
  }, []);

  if (error) {
    return (
      <AuthShell title="Không kết nối được máy chủ">
        <div className="alert">{error}</div>
        <button className="btn primary" style={{ width: '100%', justifyContent: 'center' }} onClick={refresh}>Thử lại</button>
      </AuthShell>
    );
  }
  if (!status) return <div className="auth-page"><div className="muted">Đang tải...</div></div>;

  if (!status.user) {
    if (status.needsSetup) {
      return status.setupAllowed ? (
        <SetupForm onDone={(user) => setStatus({ needsSetup: false, setupAllowed: false, user })} />
      ) : (
        <AuthShell title="MedPOS chưa được thiết lập">
          <p className="muted" style={{ lineHeight: 1.6 }}>
            Hãy mở <b>http://localhost:4000</b> trên chính máy tính đang chạy MedPOS (máy ở quầy) để tạo tài khoản chủ cửa hàng đầu tiên.
          </p>
        </AuthShell>
      );
    }
    return <LoginForm onDone={(user) => setStatus({ ...status, user })} />;
  }

  const value: AuthState = { user: status.user, isAdmin: status.user.role === 'admin', logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Trang chỉ dành cho chủ cửa hàng: nhân viên bị chuyển về màn hình bán hàng */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return isAdmin ? <>{children}</> : <Navigate to="/pos" replace />;
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <span className="logo-mark big">
            <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
              <path d="M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8z" fill="#fff" />
            </svg>
          </span>
          <span>MedPOS</span>
        </div>
        <h1>{title}</h1>
        {subtitle && <p className="muted" style={{ marginTop: 4 }}>{subtitle}</p>}
        <div style={{ marginTop: 18 }}>{children}</div>
      </div>
    </div>
  );
}

function LoginForm({ onDone }: { onDone: (u: User) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api.post<{ user: User }>('/auth/login', { username, password });
      onDone(r.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Đăng nhập" subtitle="Quản lý nhà thuốc">
      <form onSubmit={submit} className="auth-form">
        {error && <div className="alert">{error}</div>}
        <div className="field">
          <label htmlFor="u">Tên đăng nhập</label>
          <input id="u" className="input" autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="p">Mật khẩu</label>
          <input id="p" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn primary lg" type="submit" disabled={busy || !username || !password}>
          {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>
    </AuthShell>
  );
}

function SetupForm({ onDone }: { onDone: (u: User) => void }) {
  const [f, setF] = useState({ full_name: '', username: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isStrong(f.password, f.username)) return setError('Mật khẩu chưa đủ mạnh, hãy xem các điều kiện bên dưới ô mật khẩu');
    if (f.password !== f.confirm) return setError('Mật khẩu nhập lại không khớp');
    setBusy(true);
    setError('');
    try {
      const r = await api.post<{ user: User }>('/auth/setup', f);
      onDone(r.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Thiết lập lần đầu" subtitle="Tạo tài khoản chủ cửa hàng (toàn quyền quản lý)">
      <form onSubmit={submit} className="auth-form">
        {error && <div className="alert">{error}</div>}
        <div className="field"><label>Họ tên</label><input className="input" autoFocus value={f.full_name} onChange={set('full_name')} /></div>
        <div className="field"><label>Tên đăng nhập</label><input className="input" autoComplete="username" placeholder="VD: chucuahang" value={f.username} onChange={set('username')} /></div>
        <PasswordField label="Mật khẩu" value={f.password} onChange={(v) => setF({ ...f, password: v })} username={f.username} />
        <div className="field"><label>Nhập lại mật khẩu</label><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} /></div>
        <button className="btn primary lg" type="submit" disabled={busy}>{busy ? 'Đang tạo...' : 'Tạo tài khoản & bắt đầu'}</button>
      </form>
    </AuthShell>
  );
}

export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [f, setF] = useState({ current_password: '', new_password: '', confirm: '' });
  const [error, setError] = useState('');
  const save = async () => {
    if (!isStrong(f.new_password, user.username)) return setError('Mật khẩu mới chưa đủ mạnh, hãy xem các điều kiện bên dưới');
    if (f.new_password !== f.confirm) return setError('Mật khẩu nhập lại không khớp');
    try {
      await api.post('/auth/change-password', f);
      toast('Đã đổi mật khẩu');
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Modal title="Đổi mật khẩu" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Bỏ qua</button><button className="btn primary" onClick={save}>Lưu</button></>}>
      {error && <div className="alert">{error}</div>}
      <div className="form-grid">
        <div className="field full"><label>Mật khẩu hiện tại</label><input className="input" type="password" autoFocus value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} /></div>
        <div className="full"><PasswordField label="Mật khẩu mới" value={f.new_password} onChange={(v) => setF({ ...f, new_password: v })} username={user.username} /></div>
        <div className="field full"><label>Nhập lại mật khẩu mới</label><input className="input" type="password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></div>
      </div>
      <p className="small muted" style={{ marginTop: 12 }}>Sau khi đổi, tài khoản sẽ tự đăng xuất trên các thiết bị khác.</p>
    </Modal>
  );
}

/** Nút tên người dùng trên thanh menu: đổi mật khẩu, đăng xuất */
export function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [changing, setChanging] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    setTimeout(() => document.addEventListener('click', close), 0);
    return () => document.removeEventListener('click', close);
  }, [open]);
  return (
    <div className="user-menu">
      <button className="user-btn" onClick={() => setOpen(!open)} title={user.username}>
        <span className="avatar">{user.full_name.trim().split(/\s+/).pop()?.[0]?.toUpperCase()}</span>
        <span className="user-name">{user.full_name}</span>
      </button>
      {open && (
        <div className="menu">
          <div className="menu-head">
            <div className="bold">{user.full_name}</div>
            <div className="small muted">@{user.username} · {user.role === 'admin' ? 'Chủ cửa hàng' : 'Nhân viên'}</div>
          </div>
          <button onClick={() => setChanging(true)}>🔑 Đổi mật khẩu</button>
          <button onClick={logout}>↩ Đăng xuất</button>
        </div>
      )}
      {changing && <ChangePasswordModal onClose={() => setChanging(false)} />}
    </div>
  );
}
