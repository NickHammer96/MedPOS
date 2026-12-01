# MedPOS – Phần mềm quản lý nhà thuốc

*One Internal Management System for Every Pharmacy.*

Ứng dụng web quản lý bán hàng cho nhà thuốc: bán hàng tại quầy, quản lý kho **theo lô và hạn sử dụng**, nhập hàng, khách hàng, nhà cung cấp và báo cáo doanh thu/lợi nhuận.

> Giao diện và luồng nghiệp vụ được thiết kế **tham khảo** các phần mềm quản lý bán hàng phổ biến tại Việt Nam. Đây là sản phẩm độc lập, không sử dụng mã nguồn, thương hiệu hay tài nguyên của bên thứ ba.

## Tính năng

| Màn hình | Chức năng |
|---|---|
| **Tổng quan** | Doanh thu, số hóa đơn, lợi nhuận hôm nay (so với hôm qua), biểu đồ 7 ngày, top hàng bán chạy, cảnh báo lô sắp hết hạn / hết hàng, hoạt động gần đây |
| **Bán hàng (POS)** | Tìm thuốc theo tên/mã/hoạt chất/mã vạch, bán theo nhiều đơn vị (Viên/Vỉ/Hộp), chọn khách hàng, giảm giá, tiền thừa, gợi ý mệnh giá, cảnh báo thuốc kê đơn, in hóa đơn. Phím tắt: `F3` tìm hàng, `F9` thanh toán |
| **Hàng hóa** | Thêm/sửa thuốc, nhóm hàng, hoạt chất, hãng SX, số đăng ký, đơn vị quy đổi, tồn tối thiểu; lọc còn hàng / sắp hết hàng / sắp hết hạn / có lô hết hạn; xem tồn kho từng lô |
| **Nhập hàng** | Tạo phiếu nhập theo lô + hạn dùng, theo đơn vị bất kỳ; ghi nhận công nợ nhà cung cấp |
| **Nhập kho bằng giọng nói** | Đọc nhiều mặt hàng một lần → AI miễn phí (Google Gemini / Cloudflare Workers AI / Groq, tự chuyển dự phòng khi một dịch vụ lỗi) tách tên, mã, số lượng, đơn vị, giá → đối chiếu danh mục, gợi ý khi tên chưa chính xác, tạo hàng mới → người dùng kiểm tra, sửa rồi xác nhận. Kho chỉ thay đổi khi xác nhận. Khóa API chỉ ở máy chủ |
| **Hóa đơn** | Lọc theo ngày/trạng thái, xem chi tiết lô đã xuất, hủy hóa đơn (tự hoàn kho đúng lô) |
| **Khách hàng / Nhà cung cấp** | Danh sách, thêm/sửa, lịch sử mua hàng, tổng mua và công nợ |
| **Báo cáo** | Doanh thu, giá vốn, lợi nhuận gộp theo ngày và theo hàng hóa; theo phương thức thanh toán |
| **Thiết lập** | Chi nhánh, tài khoản nhân viên (chủ cửa hàng / nhân viên theo chi nhánh), sao lưu dữ liệu |

### Nhiều nhà thuốc (đa chi nhánh)
- Một hệ thống dùng chung cho nhiều nhà thuốc của cùng một chủ. Mỗi chi nhánh có **danh mục hàng hóa, tồn kho, hóa đơn, phiếu nhập riêng**; khách hàng, nhà cung cấp, nhóm hàng **dùng chung**.
- **Nhân viên** được gán vào một chi nhánh, chỉ thấy và nhập liệu cho chi nhánh đó.
- **Chủ cửa hàng** chọn chi nhánh ở thanh menu hoặc xem **Tất cả chi nhánh**: Tổng quan có bảng so sánh, Báo cáo có tab theo chi nhánh.
- Tên, địa chỉ, điện thoại chi nhánh in trên hóa đơn.

### Bảo mật & vận hành
- **Đăng nhập & phân quyền**: chủ cửa hàng toàn quyền; nhân viên chỉ bán hàng, xem hàng hóa/hóa đơn, quản lý khách hàng. **Bắt buộc mật khẩu mạnh** (≥ 8 ký tự, có chữ và số, có chữ in hoa hoặc ký tự đặc biệt, không chứa tên đăng nhập, không thuộc danh sách mật khẩu phổ biến), mật khẩu mã hóa scrypt, phiên đăng nhập 30 ngày, chặn dò mật khẩu theo IP và **tạm khóa từng tài khoản** sau 5 lần sai liên tiếp (chủ cửa hàng mở khóa được trong Thiết lập).
- **Tài khoản đầu tiên** chỉ tạo được trên chính máy chạy MedPOS (không tạo được qua Internet).
- **Sao lưu tự động** mỗi 24 giờ, giữ 30 bản; có thể lưu thẳng vào thư mục Google Drive.
- **Ghi nhận người bán** trên từng hóa đơn.

### Nghiệp vụ dành riêng cho nhà thuốc
- **Xuất kho FEFO**: khi bán, hệ thống tự lấy lô có hạn dùng gần nhất trước và **bỏ qua lô đã hết hạn**.
- **Đơn vị quy đổi**: tồn kho lưu theo đơn vị nhỏ nhất (VD: Viên); bán/nhập theo Vỉ, Hộp... tự quy đổi.
- **Giá vốn theo lô**: lợi nhuận tính theo giá nhập thực tế của từng lô đã xuất.
- **Cảnh báo hạn dùng**: mặc định 90 ngày (đổi bằng biến môi trường `EXPIRY_WARN_DAYS`).

## Công nghệ
- **Frontend**: React 18 + TypeScript + Vite, React Router
- **Backend**: Node.js + Express, SQLite (better-sqlite3)

## Cài đặt & chạy

Yêu cầu Node.js 18 trở lên.

```bash
npm install

# Chế độ phát triển (server :4000 + giao diện :5173, tự tải lại khi sửa code)
npm run dev
# → mở http://localhost:5173

# Chế độ chạy thật (1 cổng duy nhất)
npm run build
npm start
# → mở http://localhost:4000
```

Lần đầu mở trang trên chính máy chạy MedPOS, màn hình **Thiết lập lần đầu** sẽ hiện để tạo tài khoản chủ cửa hàng.

Cấu hình (cổng, thư mục dữ liệu, thư mục sao lưu...) đặt trong file `config.env` – sao chép từ [`config.env.example`](config.env.example).

- Dữ liệu mẫu để dùng thử (14 mặt hàng, khách hàng, hóa đơn 14 ngày): `npm run seed` (**xóa toàn bộ dữ liệu hiện có**), hoặc đặt `SEED_DEMO=1` để tự tạo khi CSDL trống.
- Quên mật khẩu: `npm run reset-password -- <tên_đăng_nhập> <mật_khẩu_mới>`

**Cài đặt cho nhà thuốc (Windows + tên miền + Google Drive): xem [HUONG-DAN-CAI-DAT.md](HUONG-DAN-CAI-DAT.md).**

**Hướng dẫn sử dụng cho người mới (bán hàng, nhập hàng, quản lý): xem [HUONG-DAN-SU-DUNG.md](HUONG-DAN-SU-DUNG.md).**

Cơ sở dữ liệu nằm ở `server/data/pharmacy.db` (đổi thư mục bằng `DATA_DIR`).

## Cấu trúc thư mục

```
client/            Giao diện React
  src/pages/       Các màn hình: Dashboard, POS, Products, Purchases, Invoices, ...
  src/components/  Thành phần dùng chung (Modal, Autocomplete, BarChart...)
server/
  src/db.js        Lược đồ CSDL SQLite
  src/services.js  Nghiệp vụ bán hàng (FEFO), hủy hóa đơn, nhập hàng
  src/api.js       REST API (/api/...)
  src/seed.js      Dữ liệu mẫu
  src/auth.js      Đăng nhập, phiên, phân quyền, tài khoản
  src/backup.js    Sao lưu tự động
scripts/windows/   Tự khởi động, dừng, cập nhật MedPOS trên Windows
```

## Hướng phát triển tiếp
- Chuyển hàng giữa các chi nhánh (nếu sau này các chi nhánh dùng chung mặt hàng)
- Liên thông Cổng dược quốc gia, đơn thuốc điện tử
- Kiểm kho, trả hàng nhập, trả hàng bán, sổ quỹ
- Quét mã vạch bằng camera, ứng dụng di động
