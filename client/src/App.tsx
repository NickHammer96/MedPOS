import { Link, NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Logo } from './components/Logo';
import { ToastHost } from './components/ui';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Purchases from './pages/Purchases';
import PurchaseForm from './pages/PurchaseForm';
import Invoices from './pages/Invoices';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Reports from './pages/Reports';
import POS from './pages/POS';

function Layout() {
  const links = [
    ['/', 'Tổng quan'],
    ['/products', 'Hàng hóa'],
    ['/purchases', 'Nhập hàng'],
    ['/invoices', 'Hóa đơn'],
    ['/customers', 'Khách hàng'],
    ['/suppliers', 'Nhà cung cấp'],
    ['/reports', 'Báo cáo'],
  ];
  return (
    <>
      <header className="topbar">
        <Logo />
        <nav className="nav">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              {label}
            </NavLink>
          ))}
        </nav>
        <Link to="/pos" className="pos-btn">🛒 Bán hàng</Link>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="purchases" element={<Purchases />} />
          <Route path="purchases/new" element={<PurchaseForm />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="customers" element={<Customers />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="reports" element={<Reports />} />
        </Route>
        <Route path="pos" element={<POS />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastHost />
    </>
  );
}
