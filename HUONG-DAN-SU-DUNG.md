# Hướng dẫn sử dụng nhanh MedPOS

Dành cho người mới bắt đầu. Đọc khoảng 10 phút.

---

## 1. Bắt đầu

- Mở trang **https://medposmc.io.vn** trên máy tính hoặc điện thoại.
  Trên máy quầy cũng có thể mở **http://localhost:4000**.
- Đăng nhập bằng **tên đăng nhập và mật khẩu** do chủ cửa hàng cấp.
- Nhập sai mật khẩu **5 lần liên tiếp** thì tài khoản bị **tạm khóa 15 phút**. Muốn đăng nhập lại sớm, nhờ chủ cửa hàng bấm **Mở khóa**.
- Đổi mật khẩu: bấm vào **tên của bạn** (góc phải trên cùng), chọn **Đổi mật khẩu**.
  Mật khẩu cần ít nhất 8 ký tự, có chữ và số, có chữ in hoa hoặc ký tự đặc biệt (A, @, #, !...).
- Trên điện thoại, menu nằm trong nút **☰** ở góc trái.

### Hai loại tài khoản

| | Chủ cửa hàng | Nhân viên |
|---|---|---|
| Bán hàng, xem hàng hóa, hóa đơn, khách hàng | ✅ | ✅ (chỉ nhà thuốc của mình) |
| Xem tổng quan, báo cáo, lợi nhuận, giá vốn | ✅ | ❌ |
| Thêm/sửa thuốc, nhập hàng, hủy hóa đơn | ✅ | ❌ |
| Quản lý nhân viên, chi nhánh, sao lưu | ✅ | ❌ |

---

## 2. Bán hàng (dùng nhiều nhất)

Bấm nút **🛒 Bán hàng** trên thanh menu.

1. **Tìm thuốc** ở ô tìm kiếm (phím tắt **F3**): gõ tên, mã, hoạt chất hoặc mã vạch.
   Dùng phím ↑ ↓ để chọn, **Enter** để thêm vào giỏ.
2. **Chọn đơn vị** (Viên / Vỉ / Hộp...). Giá tự đổi theo đơn vị.
3. **Sửa số lượng** bằng nút − / +, hoặc gõ trực tiếp.
4. **Khách hàng** (không bắt buộc): tìm theo tên hoặc số điện thoại, hoặc bấm **+ Thêm mới**. Để trống là **khách lẻ**.
5. Nhập **giảm giá** nếu có, rồi chọn **Tiền mặt / Chuyển khoản / Thẻ**.
6. Nhập số tiền khách đưa, hoặc bấm nhanh các nút mệnh giá. Phần mềm tự tính **tiền thừa**.
7. Bấm **THANH TOÁN** (phím tắt **F9**), rồi bấm **🖨 In hóa đơn** nếu cần.

**Cần biết khi bán:**
- Phần mềm **tự lấy lô có hạn dùng gần nhất** để bán trước, và **không bán lô đã hết hạn**.
- Thuốc có nhãn **Kê đơn** cần kiểm tra đơn thuốc của khách.
- Nếu báo **"Không đủ tồn kho"**, nghĩa là số lượng còn hạn trong kho không đủ để bán.
- Ghi chú (đơn thuốc của bác sĩ, liều dùng...) nhập ở ô **Ghi chú** dưới giỏ hàng.

---

## 3. Các màn hình khác

| Màn hình | Dùng để |
|---|---|
| **Tổng quan** *(chủ)* | Doanh thu, lợi nhuận hôm nay; biểu đồ 7 ngày; thuốc bán chạy; **cảnh báo lô sắp hết hạn và thuốc sắp hết hàng** |
| **Hàng hóa** | Tra cứu thuốc, giá, tồn kho. Bấm vào một thuốc để xem **tồn kho theo từng lô và hạn dùng**. Lọc nhanh theo: Còn hàng / Sắp hết hàng / Sắp hết hạn / Có lô hết hạn |
| **Nhập hàng** *(chủ)* | Tạo, sửa, hủy phiếu nhập hàng từ nhà cung cấp |
| **Hóa đơn** | Xem lại hóa đơn đã bán (lọc theo ngày, khách, trạng thái); chủ cửa hàng hủy được hóa đơn |
| **Khách hàng** | Danh sách khách, lịch sử mua hàng, tổng tiền đã mua |
| **Nhà cung cấp** *(chủ)* | Danh sách nhà cung cấp, tổng tiền mua, **công nợ** |
| **Báo cáo** *(chủ)* | Doanh thu, giá vốn, lợi nhuận theo ngày / theo thuốc / theo chi nhánh |
| **Nhân viên** *(chủ)* | Tạo tài khoản, gán chi nhánh, khóa hoặc mở khóa, đặt lại mật khẩu |
| **Thiết lập** *(chủ)* | Quản lý chi nhánh, sao lưu dữ liệu |

---

## 4. Dành cho chủ cửa hàng

### Chọn chi nhánh
Ô **🏪 chi nhánh** trên thanh menu dùng để xem **từng nhà thuốc** hoặc **Tất cả chi nhánh**.
- Khi chọn **Tất cả**: trang Tổng quan có bảng **so sánh các chi nhánh**, và các danh sách có thêm cột "Chi nhánh".
- **Bán hàng và nhập hàng** luôn phải chọn một nhà thuốc cụ thể.

### Thêm thuốc mới
Vào **Hàng hóa** và bấm **+ Thêm hàng hóa**, rồi điền:
- **Tên thuốc**, hoạt chất, nhóm hàng, chi nhánh bán.
- **Đơn vị cơ bản**: đơn vị nhỏ nhất, ví dụ *Viên*. Tồn kho luôn được tính theo đơn vị này.
- **Đơn vị quy đổi**: ví dụ *Vỉ = 10 viên*, *Hộp = 100 viên*, mỗi đơn vị có giá bán riêng.
- **Tồn tối thiểu**: tồn kho xuống dưới số này thì thuốc hiện trong cảnh báo "Sắp hết hàng".
- Đánh dấu **Thuốc kê đơn** nếu cần đơn của bác sĩ.

Thuốc mới thêm có tồn kho bằng 0. Phải **nhập hàng** thì mới bán được.

### Nhập hàng
Vào **Nhập hàng** và bấm **+ Nhập hàng**.
1. Tìm và thêm từng thuốc. Với mỗi dòng, nhập **số lô**, **hạn sử dụng**, đơn vị, số lượng, giá nhập.
2. Chọn **nhà cung cấp**, nhập **tiền đã trả**. Phần chưa trả được tính vào **công nợ**.
3. Bấm **Hoàn thành nhập hàng**. Hàng vào kho ngay.

**Sửa hoặc hủy phiếu nhập:** mở phiếu, rồi bấm **✎ Sửa phiếu** hoặc **Hủy phiếu**.
- Hàng của phiếu **chưa bán**: sửa được toàn bộ, hoặc hủy được (hàng sẽ rút khỏi kho).
- Hàng **đã bán**: chỉ sửa được nhà cung cấp, tiền đã trả và ghi chú; không hủy được. Cách này giữ đúng tồn kho và giá vốn.

### Hủy hóa đơn bán
Vào **Hóa đơn**, mở hóa đơn và bấm **Hủy hóa đơn**. Hàng được trả lại kho, đúng vào các lô đã xuất.

### Nhân viên và chi nhánh
- **Thiết lập → Chi nhánh**: thêm hoặc sửa nhà thuốc. Tên, địa chỉ, điện thoại sẽ in trên hóa đơn.
- **Nhân viên → + Thêm tài khoản**: chọn vai trò và **chi nhánh làm việc**. Có thể bấm **🎲 Tạo mật khẩu ngẫu nhiên**.
- Khi nhân viên nghỉ việc: mở tài khoản đó, bấm **Sửa**, rồi bỏ chọn **Cho phép đăng nhập**.

### Sao lưu
- Phần mềm **tự sao lưu mỗi 24 giờ**. Muốn sao lưu ngay, vào **Thiết lập → Sao lưu dữ liệu** và bấm **Sao lưu ngay**.
- Nên đặt thư mục sao lưu trong **Google Drive** để có bản sao trên mạng. Xem *HUONG-DAN-CAI-DAT.md*, Bước 6.

---

## 5. Câu hỏi thường gặp

**Không tìm thấy thuốc khi bán?**
Thuốc chưa được thêm, đã hết hàng, hoặc chỉ còn lô hết hạn. Bạn kiểm tra ở **Hàng hóa**.

**Thuốc còn trong kho nhưng không bán được?**
Có thể toàn bộ số còn lại thuộc **lô đã hết hạn**. Vào **Hàng hóa → Có lô hết hạn** để xem.

**Bán nhầm?**
Báo chủ cửa hàng **hủy hóa đơn**, rồi bán lại cho đúng.

**Nhân viên không thấy menu Tổng quan, Báo cáo, Nhập hàng?**
Đúng như thiết kế: các mục này chỉ dành cho chủ cửa hàng.

**Báo "Tài khoản đang tạm khóa"?**
Do nhập sai mật khẩu nhiều lần. Chờ 15 phút, hoặc nhờ chủ cửa hàng mở khóa ở mục **Nhân viên**.

**Trang không vào được từ bên ngoài (báo lỗi 502 / 1033)?**
Máy quầy đang tắt, mất mạng, hoặc MedPOS chưa chạy. Kiểm tra lại máy quầy.
