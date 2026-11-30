import express from 'express';
import { requireAdmin } from './auth.js';
import { db, HttpError, nextCode } from './db.js';
import {
  cancelInvoice, createInvoice, createPurchase, getInvoice, getPurchase,
} from './services.js';

export const api = express.Router();

const EXPIRY_WARN_DAYS = Number(process.env.EXPIRY_WARN_DAYS || 90);
const today = () => db.prepare("SELECT date('now','localtime') AS d").get().d;

function like(q) {
  return `%${String(q || '').trim()}%`;
}

function required(value, label) {
  if (value == null || String(value).trim() === '') throw new HttpError(400, `Vui lòng nhập ${label}`);
  return String(value).trim();
}

// ---------- Danh mục ----------
api.get('/categories', (req, res) => {
  res.json(db.prepare('SELECT * FROM categories ORDER BY name').all());
});
api.post('/categories', requireAdmin, (req, res) => {
  const name = required(req.body.name, 'tên nhóm hàng');
  const r = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)').run(name);
  res.json(db.prepare('SELECT * FROM categories WHERE name = ?').get(name) ?? { id: r.lastInsertRowid, name });
});

// ---------- Hàng hóa ----------
const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name,
    COALESCE(SUM(CASE WHEN b.expiry_date IS NULL OR b.expiry_date >= @today THEN b.quantity END), 0) AS stock,
    COALESCE(SUM(CASE WHEN b.expiry_date < @today THEN b.quantity END), 0) AS expired_stock,
    MIN(CASE WHEN b.quantity > 0 AND (b.expiry_date IS NULL OR b.expiry_date >= @today) THEN b.expiry_date END) AS nearest_expiry
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN batches b ON b.product_id = p.id
`;

/** Nhân viên không được xem giá vốn */
function hideCost(req, products) {
  if (req.user?.role === 'admin') return products;
  for (const p of products) {
    delete p.cost_price;
    for (const b of p.batches || []) delete b.cost_price;
  }
  return products;
}

function attachUnits(products) {
  if (products.length === 0) return products;
  const units = db.prepare('SELECT * FROM product_units ORDER BY factor').all();
  const map = new Map();
  for (const u of units) {
    if (!map.has(u.product_id)) map.set(u.product_id, []);
    map.get(u.product_id).push(u);
  }
  for (const p of products) p.units = map.get(p.id) || [];
  return products;
}

api.get('/products', (req, res) => {
  const { q, category_id, filter } = req.query;
  const where = ['p.active = 1'];
  const params = { today: today(), warn: `+${EXPIRY_WARN_DAYS} day` };
  if (q) {
    where.push('(p.name LIKE @q OR p.code LIKE @q OR p.barcode LIKE @q OR p.active_ingredient LIKE @q)');
    params.q = like(q);
  }
  if (category_id) {
    where.push('p.category_id = @category_id');
    params.category_id = Number(category_id);
  }
  let having = '';
  if (filter === 'low') having = 'HAVING stock <= p.min_stock';
  if (filter === 'expiring') having = "HAVING nearest_expiry <= date(@today, @warn)";
  if (filter === 'expired') having = 'HAVING expired_stock > 0';
  if (filter === 'instock') having = 'HAVING stock > 0';

  const rows = db
    .prepare(`${PRODUCT_SELECT} WHERE ${where.join(' AND ')} GROUP BY p.id ${having} ORDER BY p.name LIMIT 500`)
    .all(params);
  res.json(hideCost(req, attachUnits(rows)));
});

api.get('/products/:id', (req, res) => {
  const p = db.prepare(`${PRODUCT_SELECT} WHERE p.id = @id GROUP BY p.id`).get({ id: Number(req.params.id), today: today() });
  if (!p) throw new HttpError(404, 'Không tìm thấy hàng hóa');
  attachUnits([p]);
  p.batches = db
    .prepare('SELECT * FROM batches WHERE product_id = ? AND quantity > 0 ORDER BY expiry_date IS NULL, expiry_date')
    .all(p.id);
  hideCost(req, [p]);
  res.json(p);
});

function saveUnits(productId, units) {
  if (!Array.isArray(units)) return;
  db.prepare('DELETE FROM product_units WHERE product_id = ?').run(productId);
  const ins = db.prepare('INSERT INTO product_units (product_id, unit_name, factor, sale_price) VALUES (?, ?, ?, ?)');
  const seen = new Set();
  for (const u of units) {
    const name = String(u.unit_name || '').trim();
    const factor = Math.round(Number(u.factor));
    if (!name || !(factor > 1) || seen.has(name)) continue;
    seen.add(name);
    ins.run(productId, name, factor, Number(u.sale_price) || 0);
  }
}

function productFields(b) {
  return {
    barcode: b.barcode || null,
    name: required(b.name, 'tên hàng'),
    active_ingredient: b.active_ingredient || null,
    manufacturer: b.manufacturer || null,
    registration_no: b.registration_no || null,
    category_id: b.category_id ? Number(b.category_id) : null,
    base_unit: required(b.base_unit || 'Viên', 'đơn vị cơ bản'),
    cost_price: Number(b.cost_price) || 0,
    sale_price: Number(b.sale_price) || 0,
    min_stock: Math.max(0, Math.round(Number(b.min_stock) || 0)),
    requires_prescription: b.requires_prescription ? 1 : 0,
  };
}

api.post('/products', requireAdmin, (req, res) => {
  const f = productFields(req.body);
  const code = String(req.body.code || '').trim() || nextCode('products', 'SP');
  if (db.prepare('SELECT 1 FROM products WHERE code = ?').get(code)) throw new HttpError(400, `Mã hàng ${code} đã tồn tại`);
  const id = db.transaction(() => {
    const r = db
      .prepare(
        `INSERT INTO products (code, barcode, name, active_ingredient, manufacturer, registration_no, category_id,
           base_unit, cost_price, sale_price, min_stock, requires_prescription)
         VALUES (@code, @barcode, @name, @active_ingredient, @manufacturer, @registration_no, @category_id,
           @base_unit, @cost_price, @sale_price, @min_stock, @requires_prescription)`
      )
      .run({ ...f, code });
    saveUnits(r.lastInsertRowid, req.body.units);
    return r.lastInsertRowid;
  })();
  res.json({ id });
});

api.put('/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT 1 FROM products WHERE id = ?').get(id)) throw new HttpError(404, 'Không tìm thấy hàng hóa');
  const f = productFields(req.body);
  db.transaction(() => {
    db.prepare(
      `UPDATE products SET barcode=@barcode, name=@name, active_ingredient=@active_ingredient, manufacturer=@manufacturer,
         registration_no=@registration_no, category_id=@category_id, base_unit=@base_unit, cost_price=@cost_price,
         sale_price=@sale_price, min_stock=@min_stock, requires_prescription=@requires_prescription WHERE id=@id`
    ).run({ ...f, id });
    saveUnits(id, req.body.units);
  })();
  res.json({ id });
});

api.delete('/products/:id', requireAdmin, (req, res) => {
  db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ---------- Khách hàng ----------
api.get('/customers', (req, res) => {
  const q = req.query.q;
  const rows = q
    ? db.prepare('SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ? OR code LIKE ? ORDER BY name LIMIT 200').all(like(q), like(q), like(q))
    : db.prepare('SELECT * FROM customers ORDER BY id DESC LIMIT 500').all();
  res.json(rows);
});
api.get('/customers/:id', (req, res) => {
  const c = db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(req.params.id));
  if (!c) throw new HttpError(404, 'Không tìm thấy khách hàng');
  c.invoices = db.prepare('SELECT * FROM invoices WHERE customer_id = ? ORDER BY id DESC LIMIT 50').all(c.id);
  res.json(c);
});
api.post('/customers', (req, res) => {
  const b = req.body;
  const code = String(b.code || '').trim() || nextCode('customers', 'KH');
  const r = db
    .prepare('INSERT INTO customers (code, name, phone, address, note) VALUES (?, ?, ?, ?, ?)')
    .run(code, required(b.name, 'tên khách hàng'), b.phone || null, b.address || null, b.note || null);
  res.json(db.prepare('SELECT * FROM customers WHERE id = ?').get(r.lastInsertRowid));
});
api.put('/customers/:id', (req, res) => {
  const b = req.body;
  db.prepare('UPDATE customers SET name = ?, phone = ?, address = ?, note = ? WHERE id = ?')
    .run(required(b.name, 'tên khách hàng'), b.phone || null, b.address || null, b.note || null, Number(req.params.id));
  res.json(db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(req.params.id)));
});

// ---------- Nhà cung cấp ----------
api.get('/suppliers', requireAdmin, (req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, COALESCE(SUM(p.total), 0) AS total_purchased, COALESCE(SUM(p.total - p.paid), 0) AS debt
       FROM suppliers s LEFT JOIN purchases p ON p.supplier_id = s.id
       WHERE (@q IS NULL OR s.name LIKE @q OR s.phone LIKE @q OR s.code LIKE @q)
       GROUP BY s.id ORDER BY s.name`
    )
    .all({ q: req.query.q ? like(req.query.q) : null });
  res.json(rows);
});
api.post('/suppliers', requireAdmin, (req, res) => {
  const b = req.body;
  const code = String(b.code || '').trim() || nextCode('suppliers', 'NCC', 4);
  const r = db
    .prepare('INSERT INTO suppliers (code, name, phone, address, tax_code) VALUES (?, ?, ?, ?, ?)')
    .run(code, required(b.name, 'tên nhà cung cấp'), b.phone || null, b.address || null, b.tax_code || null);
  res.json(db.prepare('SELECT * FROM suppliers WHERE id = ?').get(r.lastInsertRowid));
});
api.put('/suppliers/:id', requireAdmin, (req, res) => {
  const b = req.body;
  db.prepare('UPDATE suppliers SET name = ?, phone = ?, address = ?, tax_code = ? WHERE id = ?')
    .run(required(b.name, 'tên nhà cung cấp'), b.phone || null, b.address || null, b.tax_code || null, Number(req.params.id));
  res.json(db.prepare('SELECT * FROM suppliers WHERE id = ?').get(Number(req.params.id)));
});

// ---------- Hóa đơn ----------
api.get('/invoices', (req, res) => {
  const { from, to, q, status } = req.query;
  const rows = db
    .prepare(
      `SELECT i.*, c.name AS customer_name, u.full_name AS seller_name FROM invoices i
       LEFT JOIN customers c ON c.id = i.customer_id LEFT JOIN users u ON u.id = i.user_id
       WHERE (@from IS NULL OR date(i.created_at) >= @from)
         AND (@to IS NULL OR date(i.created_at) <= @to)
         AND (@status IS NULL OR i.status = @status)
         AND (@q IS NULL OR i.code LIKE @q OR c.name LIKE @q OR c.phone LIKE @q)
       ORDER BY i.id DESC LIMIT 500`
    )
    .all({ from: from || null, to: to || null, status: status || null, q: q ? like(q) : null });
  res.json(rows);
});
api.get('/invoices/:id', (req, res) => res.json(getInvoice(Number(req.params.id))));
api.post('/invoices', (req, res) => res.json(createInvoice({ ...req.body, user_id: req.user.id })));
api.post('/invoices/:id/cancel', requireAdmin, (req, res) => res.json(cancelInvoice(Number(req.params.id))));

// ---------- Nhập hàng ----------
api.get('/purchases', requireAdmin, (req, res) => {
  const { from, to, q } = req.query;
  const rows = db
    .prepare(
      `SELECT p.*, s.name AS supplier_name FROM purchases p LEFT JOIN suppliers s ON s.id = p.supplier_id
       WHERE (@from IS NULL OR date(p.created_at) >= @from)
         AND (@to IS NULL OR date(p.created_at) <= @to)
         AND (@q IS NULL OR p.code LIKE @q OR s.name LIKE @q)
       ORDER BY p.id DESC LIMIT 500`
    )
    .all({ from: from || null, to: to || null, q: q ? like(q) : null });
  res.json(rows);
});
api.get('/purchases/:id', requireAdmin, (req, res) => res.json(getPurchase(Number(req.params.id))));
api.post('/purchases', requireAdmin, (req, res) => res.json(createPurchase({ ...req.body, user_id: req.user.id })));

// ---------- Tổng quan ----------
api.get('/dashboard', requireAdmin, (req, res) => {
  const t = today();
  const sumDay = db.prepare(
    `SELECT COUNT(*) AS invoices, COALESCE(SUM(total), 0) AS revenue, COALESCE(SUM(total - cost_total), 0) AS profit
     FROM invoices WHERE status = 'completed' AND date(created_at) = ?`
  );
  const last7 = db
    .prepare(
      `WITH RECURSIVE days(d) AS (SELECT date(@t, '-6 day') UNION ALL SELECT date(d, '+1 day') FROM days WHERE d < @t)
       SELECT days.d AS date, COALESCE(SUM(i.total), 0) AS revenue, COALESCE(SUM(i.total - i.cost_total), 0) AS profit
       FROM days LEFT JOIN invoices i ON date(i.created_at) = days.d AND i.status = 'completed'
       GROUP BY days.d ORDER BY days.d`
    )
    .all({ t });
  const topProducts = db
    .prepare(
      `SELECT p.id, p.name, SUM(ii.quantity * ii.factor) AS qty, p.base_unit, SUM(ii.amount) AS revenue
       FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id JOIN products p ON p.id = ii.product_id
       WHERE i.status = 'completed' AND date(i.created_at) >= date(?, '-29 day')
       GROUP BY p.id ORDER BY revenue DESC LIMIT 5`
    )
    .all(t);
  const expiring = db
    .prepare(
      `SELECT b.id, b.lot_no, b.expiry_date, b.quantity, p.id AS product_id, p.name, p.base_unit,
         CAST(julianday(b.expiry_date) - julianday(@t) AS INTEGER) AS days_left
       FROM batches b JOIN products p ON p.id = b.product_id
       WHERE p.active = 1 AND b.quantity > 0 AND b.expiry_date IS NOT NULL AND b.expiry_date <= date(@t, @warn)
       ORDER BY b.expiry_date LIMIT 20`
    )
    .all({ t, warn: `+${EXPIRY_WARN_DAYS} day` });
  const lowStock = db
    .prepare(
      `SELECT p.id, p.name, p.base_unit, p.min_stock,
         COALESCE(SUM(CASE WHEN b.expiry_date IS NULL OR b.expiry_date >= @t THEN b.quantity END), 0) AS stock
       FROM products p LEFT JOIN batches b ON b.product_id = p.id
       WHERE p.active = 1 GROUP BY p.id HAVING stock <= p.min_stock ORDER BY stock LIMIT 20`
    )
    .all({ t });
  const recent = db
    .prepare(
      `SELECT i.id, i.code, i.total, i.created_at, i.status, c.name AS customer_name
       FROM invoices i LEFT JOIN customers c ON c.id = i.customer_id ORDER BY i.id DESC LIMIT 8`
    )
    .all();

  res.json({
    today: sumDay.get(t),
    yesterday: sumDay.get(db.prepare("SELECT date(?, '-1 day') AS d").get(t).d),
    last7,
    topProducts,
    expiring,
    lowStock,
    recent,
    counts: {
      products: db.prepare('SELECT COUNT(*) AS n FROM products WHERE active = 1').get().n,
      customers: db.prepare('SELECT COUNT(*) AS n FROM customers').get().n,
    },
    expiryWarnDays: EXPIRY_WARN_DAYS,
  });
});

// ---------- Báo cáo ----------
api.get('/reports/sales', requireAdmin, (req, res) => {
  const to = req.query.to || today();
  const from = req.query.from || db.prepare("SELECT date(?, '-29 day') AS d").get(to).d;
  const byDay = db
    .prepare(
      `SELECT date(created_at) AS date, COUNT(*) AS invoices, SUM(subtotal) AS subtotal, SUM(discount) AS discount,
         SUM(total) AS revenue, SUM(cost_total) AS cost, SUM(total - cost_total) AS profit
       FROM invoices WHERE status = 'completed' AND date(created_at) BETWEEN ? AND ?
       GROUP BY date(created_at) ORDER BY date`
    )
    .all(from, to);
  const byProduct = db
    .prepare(
      `SELECT p.id, p.code, p.name, p.base_unit, SUM(ii.quantity * ii.factor) AS qty,
         SUM(ii.amount) AS revenue, SUM(ii.cost_amount) AS cost, SUM(ii.amount - ii.cost_amount) AS profit
       FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id JOIN products p ON p.id = ii.product_id
       WHERE i.status = 'completed' AND date(i.created_at) BETWEEN ? AND ?
       GROUP BY p.id ORDER BY revenue DESC LIMIT 50`
    )
    .all(from, to);
  const byPayment = db
    .prepare(
      `SELECT payment_method, COUNT(*) AS invoices, SUM(total) AS revenue FROM invoices
       WHERE status = 'completed' AND date(created_at) BETWEEN ? AND ? GROUP BY payment_method`
    )
    .all(from, to);
  res.json({ from, to, byDay, byProduct, byPayment });
});
