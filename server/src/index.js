import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { api } from './api.js';
import { db } from './db.js';
import { seedDemoData } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);

// Lần chạy đầu tiên: tạo dữ liệu mẫu (tắt bằng SEED_DEMO=0)
if (process.env.SEED_DEMO !== '0' && db.prepare('SELECT COUNT(*) AS n FROM products').get().n === 0) {
  seedDemoData();
  console.log('Đã tạo dữ liệu mẫu.');
}

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use('/api', api);

app.use('/api', (req, res) => res.status(404).json({ error: 'Không tìm thấy API' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || (err.code?.startsWith?.('SQLITE_CONSTRAINT') ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Lỗi máy chủ' : err.message });
});

// Bản build của giao diện (npm run build) được phục vụ cùng cổng
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.listen(PORT, () => console.log(`Server chạy tại http://localhost:${PORT}`));
