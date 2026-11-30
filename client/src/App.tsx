import { Link, NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AdminOnly, AuthGate, useAuth, UserMenu } from './components/auth';
import { Logo } from './components/Logo';
import { ToastHost } from './components/ui';
import Customers from './pages/Customers';
import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import POS from './pages/POS';
import Products from './pages/Products';
import PurchaseForm from './pages/PurchaseForm';
import Purchases from './pages/Purchases';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Suppliers from './pages/Suppliers';

function Layout() {
  const { isAdmin } = useAuth();
  const links: [string, string, boolean][] = [
    ['/', 'Tổng quan', true],
    ['/products', 'Hàng hóa', false],
    ['/purchases', 'Nhập hàng', true],
    ['/invoices', 'Hóa đơn', false],
    ['/customers', 'Khách hàng', false],
    ['/suppliers', 'Nhà cung cấp', true],
    ['/reports', 'Báo cáo', true],
    ['/settings', 'Thiết lập', true],
  ];
  return (
    <>
      <header className="topbar">
        <Logo />
        <nav className="nav">
          {links
            .filter(([, , adminOnly]) => isAdmin || !adminOnly)
            .map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'}>
                {label}
              </NavLink>
            ))}
        </nav>
        <Link to="/pos" className="pos-btn">🛒 Bán hàng</Link>
        <UserMenu />
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}

const admin = (el: JSX.Element) => <AdminOnly>{el}</AdminOnly>;

export default function App() {
  return (
    <>
      <AuthGate>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={admin(<Dashboard />)} />
            <Route path="products" element={<Products />} />
            <Route path="purchases" element={admin(<Purchases />)} />
            <Route path="purchases/new" element={admin(<PurchaseForm />)} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="customers" element={<Customers />} />
            <Route path="suppliers" element={admin(<Suppliers />)} />
            <Route path="reports" element={admin(<Reports />)} />
            <Route path="settings" element={admin(<Settings />)} />
          </Route>
          <Route path="pos" element={<POS />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthGate>
      <ToastHost />
    </>
  );
}
