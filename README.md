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
| **Hóa đơn** | Lọc theo ngày/trạng thái, xem chi tiết lô đã xuất, hủy hóa đơn (tự hoàn kho đúng lô) |
| **Khách hàng / Nhà cung cấp** | Danh sách, thêm/sửa, lịch sử mua hàng, tổng mua và công nợ |
| **Báo cáo** | Doanh thu, giá vốn, lợi nhuận gộp theo ngày và theo hàng hóa; theo phương thức thanh toán |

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

Lần chạy đầu tiên, hệ thống tự tạo **dữ liệu mẫu** (14 mặt hàng, khách hàng, nhà cung cấp, hóa đơn 14 ngày). Tạo lại dữ liệu mẫu: `npm run seed`. Tắt dữ liệu mẫu: đặt `SEED_DEMO=0`.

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
```

## Hướng phát triển tiếp
- Đăng nhập, phân quyền nhân viên, nhiều chi nhánh
- Liên thông Cổng dược quốc gia, đơn thuốc điện tử
- Kiểm kho, trả hàng nhập, trả hàng bán, sổ quỹ
- Quét mã vạch bằng camera, ứng dụng di động
