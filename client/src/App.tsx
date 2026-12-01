import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AdminOnly, NeedPerm, AuthGate, BranchSwitcher, RequireBranch, useAuth, UserMenu } from './components/auth';
import type { Perm } from './api';
import { Logo } from './components/Logo';
import { ToastHost, useResponsiveTables } from './components/ui';
import Customers from './pages/Customers';
import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import POS from './pages/POS';
import Products from './pages/Products';
import PurchaseForm from './pages/PurchaseForm';
import Purchases from './pages/Purchases';
import Reports from './pages/Reports';
import Settings, { StaffPage } from './pages/Settings';
import Suppliers from './pages/Suppliers';
import VoicePurchase from './pages/VoicePurchase';

function Layout() {
  const { isAdmin, isManager, can, branchId } = useAuth();
  // [đường dẫn, tên, ai thấy được]
  const links: [string, string, boolean][] = [
    ['/', 'Tổng quan', can('reports')],
    ['/products', 'Hàng hóa', true],
    ['/purchases', 'Nhập hàng', can('purchases')],
    ['/invoices', 'Hóa đơn', true],
    ['/customers', 'Khách hàng', true],
    ['/suppliers', 'Nhà cung cấp', can('purchases')],
    ['/reports', 'Báo cáo', can('reports')],
    ['/staff', 'Nhân viên', isAdmin || isManager],
    ['/settings', 'Thiết lập', isAdmin],
  ];
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setMenuOpen(false), [location.pathname]);
  const mainRef = useRef<HTMLElement>(null);
  useResponsiveTables(mainRef);

  return (
    <>
      <header className="topbar layout-topbar">
        <button className="menu-toggle" aria-label="Mở menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? '✕' : '☰'}
        </button>
        <Logo />
        <nav className={`nav ${menuOpen ? 'open' : ''}`}>
          {links
            .filter(([, , visible]) => visible)
            .map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'}>
                {label}
              </NavLink>
            ))}
        </nav>
        <BranchSwitcher />
        <Link to="/pos" className="pos-btn" title="Bán hàng">🛒<span className="hide-mobile"> Bán hàng</span></Link>
        <UserMenu />
      </header>
      {/* key theo chi nhánh: đổi chi nhánh thì các trang tải lại dữ liệu */}
      {menuOpen && <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="page" key={branchId ?? 'all'} ref={mainRef}>
        <Outlet />
      </main>
    </>
  );
}

const admin = (el: JSX.Element) => <AdminOnly>{el}</AdminOnly>;
const need = (perm: Perm | 'staff', el: JSX.Element) => <NeedPerm perm={perm}>{el}</NeedPerm>;

/** Màn hình bán hàng: luôn gắn với 1 chi nhánh; đổi chi nhánh thì làm mới giỏ hàng */
function POSPage() {
  const { branchId } = useAuth();
  if (!branchId) {
    return (
      <div className="pos">
        <header className="topbar">
          <Link to="/" className="pos-btn" style={{ background: 'rgba(255,255,255,.15)', color: '#fff' }}>← Quản lý</Link>
        </header>
        <RequireBranch action="bán hàng">{null}</RequireBranch>
      </div>
    );
  }
  return <POS key={branchId} />;
}

export default function App() {
  return (
    <>
      <AuthGate>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={need('reports', <Dashboard />)} />
            <Route path="products" element={<Products />} />
            <Route path="purchases" element={need('purchases', <Purchases />)} />
            <Route path="purchases/new" element={need('purchases', <RequireBranch action="nhập hàng"><PurchaseForm /></RequireBranch>)} />
            <Route path="purchases/voice" element={need('purchases', <RequireBranch action="nhập hàng"><VoicePurchase /></RequireBranch>)} />
            <Route path="purchases/:id/edit" element={need('purchases', <PurchaseForm />)} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="customers" element={<Customers />} />
            <Route path="suppliers" element={need('purchases', <Suppliers />)} />
            <Route path="reports" element={need('reports', <Reports />)} />
            <Route path="settings" element={admin(<Settings />)} />
            <Route path="staff" element={need('staff', <StaffPage />)} />
          </Route>
          <Route path="pos" element={<POSPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthGate>
      <ToastHost />
    </>
  );
}
