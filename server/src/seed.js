import './config.js';
import { db, DB_FILE } from './db.js';
import { createInvoice, createPurchase } from './services.js';

function dateOffset(days, time = '08:00:00') {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}${time ? ' ' + time : ''}`;
}

// Bộ sinh số ngẫu nhiên cố định để dữ liệu mẫu ổn định giữa các lần chạy
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

export function seedDemoData() {
  const run = db.transaction(() => {
    const cats = ['Giảm đau - Hạ sốt', 'Kháng sinh', 'Vitamin - Khoáng chất', 'Tiêu hóa', 'Hô hấp - Ho', 'Dụng cụ y tế'];
    const catId = {};
    for (const name of cats) {
      catId[name] = db.prepare('INSERT INTO categories (name) VALUES (?)').run(name).lastInsertRowid;
    }

    // [tên, hoạt chất, hãng, nhóm, đvcb, giá bán đvcb, giá vốn đvcb, tồn tối thiểu, kê đơn, đơn vị quy đổi]
    const products = [
      ['Paracetamol 500mg', 'Paracetamol', 'DHG Pharma', 'Giảm đau - Hạ sốt', 'Viên', 1000, 600, 200, 0, [['Vỉ', 10, 9500], ['Hộp', 100, 90000]]],
      ['Panadol Extra', 'Paracetamol, Caffeine', 'GSK', 'Giảm đau - Hạ sốt', 'Viên', 2000, 1400, 100, 0, [['Vỉ', 12, 23000], ['Hộp', 180, 330000]]],
      ['Efferalgan 500mg sủi', 'Paracetamol', 'UPSA', 'Giảm đau - Hạ sốt', 'Viên', 4000, 2900, 50, 0, [['Tuýp', 16, 62000]]],
      ['Amoxicillin 500mg', 'Amoxicillin', 'Domesco', 'Kháng sinh', 'Viên', 1500, 900, 200, 1, [['Vỉ', 10, 14000], ['Hộp', 100, 135000]]],
      ['Augmentin 625mg', 'Amoxicillin, Acid clavulanic', 'GSK', 'Kháng sinh', 'Viên', 18000, 14000, 30, 1, [['Vỉ', 7, 125000], ['Hộp', 14, 245000]]],
      ['Cefuroxim 500mg', 'Cefuroxim', 'Imexpharm', 'Kháng sinh', 'Viên', 6000, 4200, 50, 1, [['Vỉ', 10, 58000]]],
      ['Vitamin C 500mg', 'Acid ascorbic', 'Mekophar', 'Vitamin - Khoáng chất', 'Viên', 500, 250, 300, 0, [['Lọ', 100, 45000]]],
      ['Berocca', 'Vitamin nhóm B, C, Kẽm, Magie', 'Bayer', 'Vitamin - Khoáng chất', 'Viên', 8000, 6000, 30, 0, [['Tuýp', 10, 78000]]],
      ['Smecta', 'Diosmectit', 'Ipsen', 'Tiêu hóa', 'Gói', 4000, 2800, 60, 0, [['Hộp', 30, 115000]]],
      ['Berberin 100mg', 'Berberin', 'Mekophar', 'Tiêu hóa', 'Viên', 200, 100, 500, 0, [['Lọ', 100, 18000]]],
      ['Siro ho Prospan 100ml', 'Cao lá thường xuân', 'Engelhard', 'Hô hấp - Ho', 'Chai', 85000, 68000, 10, 0, []],
      ['Eugica', 'Tinh dầu tràm, gừng, tần', 'OPC', 'Hô hấp - Ho', 'Viên', 800, 500, 200, 0, [['Vỉ', 10, 7500], ['Hộp', 100, 72000]]],
      ['Khẩu trang y tế 4 lớp', null, 'Nam Anh', 'Dụng cụ y tế', 'Cái', 1000, 500, 200, 0, [['Hộp', 50, 45000]]],
      ['Nhiệt kế điện tử', null, 'Omron', 'Dụng cụ y tế', 'Cái', 120000, 85000, 3, 0, []],
    ];

    const insP = db.prepare(
      `INSERT INTO products (code, name, active_ingredient, manufacturer, category_id, base_unit, sale_price, cost_price, min_stock, requires_prescription)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insU = db.prepare('INSERT INTO product_units (product_id, unit_name, factor, sale_price) VALUES (?, ?, ?, ?)');
    const productRows = products.map((p, i) => {
      const id = insP.run(`SP${String(i + 1).padStart(6, '0')}`, p[0], p[1], p[2], catId[p[3]], p[4], p[5], p[6], p[7], p[8]).lastInsertRowid;
      for (const [u, f, price] of p[9]) insU.run(id, u, f, price);
      return { id, name: p[0], base_unit: p[4], price: p[5], cost: p[6], units: p[9] };
    });

    const insS = db.prepare('INSERT INTO suppliers (code, name, phone, address) VALUES (?, ?, ?, ?)');
    const s1 = insS.run('NCC0001', 'Công ty Dược phẩm Trung ương 2', '02838551234', 'Q.1, TP.HCM').lastInsertRowid;
    const s2 = insS.run('NCC0002', 'Công ty CP Dược Hậu Giang', '02923891433', 'Ninh Kiều, Cần Thơ').lastInsertRowid;

    const insC = db.prepare('INSERT INTO customers (code, name, phone, address) VALUES (?, ?, ?, ?)');
    const customers = [
      ['Nguyễn Văn An', '0901234567', 'Q.3, TP.HCM'],
      ['Trần Thị Bình', '0912345678', 'Q.10, TP.HCM'],
      ['Lê Hoàng Cường', '0987654321', 'Thủ Đức, TP.HCM'],
      ['Phạm Thu Dung', '0934567890', 'Bình Thạnh, TP.HCM'],
    ].map((c, i) => insC.run(`KH${String(i + 1).padStart(6, '0')}`, ...c).lastInsertRowid);

    // Nhập hàng 40 ngày trước: mỗi sản phẩm 1 lô, có lô sắp hết hạn và lô đã hết hạn để minh họa cảnh báo
    createPurchase({
      supplier_id: s1,
      created_at: dateOffset(-40),
      items: productRows.map((p, i) => ({
        product_id: p.id,
        lot_no: `L${2400 + i}`,
        expiry_date: i === 2 ? dateOffset(45, null) : i === 9 ? dateOffset(25, null) : dateOffset(400 + i * 20, null),
        unit_name: p.base_unit,
        quantity: p.price >= 50000 ? 12 : p.price >= 5000 ? 150 : 1500,
        unit_cost: p.cost,
      })),
    });
    createPurchase({
      supplier_id: s2,
      created_at: dateOffset(-35),
      items: [
        { product_id: productRows[0].id, lot_no: 'DHG0921', expiry_date: dateOffset(-5, null), unit_name: 'Viên', quantity: 60, unit_cost: 580 },
        { product_id: productRows[6].id, lot_no: 'MK1108', expiry_date: dateOffset(600, null), unit_name: 'Viên', quantity: 800, unit_cost: 240 },
      ],
      paid: 0,
    });

    // Hóa đơn bán hàng 14 ngày gần nhất
    for (let day = -13; day <= 0; day++) {
      const n = 3 + Math.floor(rand() * 6);
      for (let k = 0; k < n; k++) {
        const hour = String(8 + Math.floor(rand() * 12)).padStart(2, '0');
        const minute = String(Math.floor(rand() * 60)).padStart(2, '0');
        const lines = 1 + Math.floor(rand() * 3);
        const used = new Set();
        const items = [];
        for (let l = 0; l < lines; l++) {
          const p = pick(productRows);
          if (used.has(p.id)) continue;
          used.add(p.id);
          const unit = p.units.length && rand() < 0.5 ? p.units[0] : null;
          items.push({
            product_id: p.id,
            unit_name: unit ? unit[0] : p.base_unit,
            quantity: unit ? 1 : p.price >= 50000 ? 1 : 2 + Math.floor(rand() * 8),
            unit_price: unit ? unit[2] : p.price,
          });
        }
        try {
          createInvoice({
            customer_id: rand() < 0.4 ? pick(customers) : null,
            payment_method: rand() < 0.3 ? 'transfer' : 'cash',
            created_at: dateOffset(day, `${hour}:${minute}:00`),
            items,
          });
        } catch {
          /* bỏ qua nếu hết hàng */
        }
      }
    }
  });
  run();
}

// Chạy trực tiếp: node src/seed.js [--reset]
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  if (process.argv.includes('--reset')) {
    db.exec(`
      DELETE FROM invoice_item_batches; DELETE FROM invoice_items; DELETE FROM invoices;
      DELETE FROM purchase_items; DELETE FROM purchases; DELETE FROM batches;
      DELETE FROM product_units; DELETE FROM products; DELETE FROM categories;
      DELETE FROM customers; DELETE FROM suppliers;
    `);
  }
  seedDemoData();
  console.log('Đã tạo dữ liệu mẫu tại', DB_FILE);
}
