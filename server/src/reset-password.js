// Đặt lại mật khẩu khi quên (chạy trên máy quầy):
//   npm run reset-password -- <tên_đăng_nhập> <mật_khẩu_mới>
import './config.js';
import { hashPassword } from './auth.js';
import { db } from './db.js';

const [username, password] = process.argv.slice(2);
if (!username || !password) {
  console.log('Cách dùng: npm run reset-password -- <ten_dang_nhap> <mat_khau_moi>');
  const users = db.prepare('SELECT username, full_name, role, active FROM users ORDER BY id').all();
  if (users.length) {
    console.log('\nCác tài khoản hiện có:');
    for (const u of users) console.log(`  ${u.username}  (${u.full_name}, ${u.role === 'admin' ? 'chủ cửa hàng' : 'nhân viên'}${u.active ? '' : ', đã khóa'})`);
  }
  process.exit(1);
}
if (password.length < 6) {
  console.error('Mật khẩu phải có ít nhất 6 ký tự.');
  process.exit(1);
}
const u = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
if (!u) {
  console.error(`Không tìm thấy tài khoản "${username}".`);
  process.exit(1);
}
db.prepare('UPDATE users SET password_hash = ?, active = 1, failed_attempts = 0, locked_until = NULL WHERE id = ?')
  .run(hashPassword(password), u.id);
db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
console.log(`Đã đặt lại mật khẩu và mở khóa tài khoản "${username}".`);
