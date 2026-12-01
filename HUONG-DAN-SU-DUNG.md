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

### Ba loại tài khoản

| | Chủ cửa hàng | Quản lý chi nhánh | Nhân viên |
|---|---|---|---|
| Bán hàng, xem hàng hóa, hóa đơn, khách hàng | ✅ mọi nhà thuốc | ✅ nhà thuốc của mình | ✅ nhà thuốc của mình |
| Sửa hàng hóa, xem giá vốn, nhập hàng, hủy hóa đơn, xem báo cáo | ✅ | ✅ mặc định có (chủ bỏ bớt được) | ❌ mặc định không (chủ cấp thêm được) |
| Quản lý tài khoản nhân viên | ✅ tất cả | ✅ chỉ nhân viên nhà thuốc mình | ❌ |
| Xóa dữ liệu, chi nhánh, sao lưu, thiết lập | ✅ | ❌ | ❌ |

**Cấp quyền cho từng người:** vào **Nhân viên → Sửa**, đánh dấu các quyền ở mục **Quyền**. Có 5 quyền: *Thêm, sửa hàng hóa và nhóm hàng* · *Xem giá vốn* · *Nhập hàng, nhà cung cấp* · *Hủy hóa đơn* · *Xem Tổng quan, Báo cáo*. Quyền có hiệu lực ngay, không cần đăng nhập lại.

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

### Bán hàng bằng giọng nói 🎤 (mọi nhân viên)

1. Bấm nút **🎤 Nói** cạnh ô tìm kiếm (phím tắt **F4**). Lần đầu trình duyệt hỏi quyền micro: bấm **Cho phép**.
2. Nói tên hàng và số lượng, VD: *"2 hộp Paracetamol, 1 chai siro ho Prospan, 5 gói Smecta"*.
   Chữ hiện ngay trong lúc nói. Nói xong ngừng khoảng 2 giây là phần mềm tự dừng, hoặc bấm **■ Xong**.
3. Hàng nhận ra chắc chắn được **thêm thẳng vào giỏ** với đúng đơn vị và giá bán. Nói thêm hàng đã có trong giỏ thì số lượng được cộng dồn.
4. Tên chưa rõ (VD chỉ nói "500mg") hiện ở khung trên giỏ hàng: **bấm chọn đúng hàng**, hoặc ✕ để bỏ qua.
5. Kiểm tra giỏ hàng rồi **THANH TOÁN** như bình thường. Nói **không** tự tạo hóa đơn.

**Mẹo:** nói số lượng **trước** tên (VD "2 hộp Panadol") hoặc **sau** tên (VD "Panadol 2 hộp") đều được; không nói số lượng thì tính là 1.
Dùng trên **Chrome, Edge hoặc Safari** và cần Internet. Hầu hết câu nói được xử lý ngay trên máy chủ (không tốn lượt AI); chỉ câu khó mới nhờ AI (nếu chủ cửa hàng đã cài khóa AI ở mục 7).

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
| **Báo cáo** *(chủ, người có quyền Báo cáo)* | Doanh thu, giá vốn, lợi nhuận theo ngày / theo thuốc / theo chi nhánh / **theo nhân viên** |
| **Nhân viên** *(chủ, quản lý chi nhánh)* | Tạo tài khoản, gán chi nhánh, khóa hoặc mở khóa, đặt lại mật khẩu |
| **Thiết lập** *(chủ)* | Quản lý chi nhánh, sao lưu dữ liệu |

---

## 4. Thiết lập chi nhánh (nhiều nhà thuốc)

MedPOS dùng chung cho nhiều nhà thuốc của cùng một chủ. Mỗi nhà thuốc là một **chi nhánh**.

### Dữ liệu nào riêng, dữ liệu nào chung

| Riêng từng chi nhánh | Dùng chung cho mọi chi nhánh |
|---|---|
| Danh mục thuốc, giá bán | Khách hàng (lịch sử mua ở mọi nhà thuốc) |
| Tồn kho theo lô và hạn dùng | Nhà cung cấp và công nợ |
| Hóa đơn bán hàng | Nhóm hàng (Kháng sinh, Vitamin...) |
| Phiếu nhập hàng | Tài khoản chủ cửa hàng |
| Nhân viên làm việc tại đó | |

### Thiết lập lần đầu (làm một lần)

**Bước 1. Đặt tên các nhà thuốc**
1. Vào **Thiết lập → Chi nhánh (nhà thuốc)**.
2. Hệ thống có sẵn **"Chi nhánh 1"**. Bấm **Sửa** và điền:
   - **Tên chi nhánh:** tên thật, ví dụ *Nhà thuốc Minh Châu 1*.
   - **Địa chỉ** và **Điện thoại**. Hai thông tin này **in trên hóa đơn** của nhà thuốc đó.
3. Bấm **+ Thêm chi nhánh** để thêm nhà thuốc thứ 2, thứ 3... với thông tin tương tự.

**Bước 2. Tạo tài khoản nhân viên cho từng nhà thuốc**
1. Vào **Nhân viên → + Thêm tài khoản**.
2. Điền họ tên, tên đăng nhập, vai trò **Nhân viên**.
3. Ở ô **Chi nhánh làm việc**, chọn nhà thuốc nhân viên đó làm. Ô này **bắt buộc**.
4. Đặt mật khẩu, hoặc bấm **🎲 Tạo mật khẩu ngẫu nhiên**, rồi ghi lại để đưa cho nhân viên.

Mỗi nhân viên chỉ thuộc **một** nhà thuốc. Nếu một người làm ở 2 nơi, hãy tạo 2 tài khoản.

**Bước 3. Nhập danh mục thuốc và tồn kho cho từng nhà thuốc**
1. Ở ô **🏪 chọn chi nhánh** trên thanh menu, chọn nhà thuốc cần thiết lập.
2. Vào **Hàng hóa → + Thêm hàng hóa** để thêm thuốc. Thuốc sẽ thuộc nhà thuốc đang chọn.
3. Vào **Nhập hàng → + Nhập hàng** để nhập tồn kho ban đầu (số lô, hạn dùng, số lượng).
4. Lặp lại cho các nhà thuốc còn lại.

Mỗi nhà thuốc có **danh mục thuốc riêng**. Nếu 2 nhà thuốc cùng bán Paracetamol thì mỗi nơi phải thêm thuốc này một lần, giá bán có thể khác nhau.

### Làm việc hằng ngày

**Chủ cửa hàng:** dùng ô **🏪 chi nhánh** trên thanh menu.
- Chọn **một nhà thuốc** để xem và thao tác riêng nhà thuốc đó.
- Chọn **Tất cả chi nhánh** để xem tổng:
  - Trang **Tổng quan** có bảng **So sánh chi nhánh** (doanh thu hôm nay, doanh thu và lợi nhuận 30 ngày). Bấm **Xem chi tiết** để chuyển sang nhà thuốc đó.
  - Trang **Báo cáo** có tab **Theo chi nhánh** (doanh thu, lợi nhuận, tỷ trọng).
  - Danh sách hàng hóa, hóa đơn, phiếu nhập có thêm cột **Chi nhánh**.
- **Bán hàng và nhập hàng** luôn phải chọn một nhà thuốc cụ thể. Nếu đang ở "Tất cả", phần mềm sẽ hỏi nhà thuốc trước khi cho làm tiếp.

**Nhân viên:** không cần chọn gì. Thanh menu luôn hiện tên nhà thuốc của mình (🏪), và nhân viên chỉ thấy, chỉ bán được thuốc của nhà thuốc đó.

### Các tình huống thường gặp

| Tình huống | Cách làm |
|---|---|
| Mở thêm nhà thuốc mới | Thiết lập → **+ Thêm chi nhánh**, rồi làm Bước 2 và Bước 3 |
| Chuyển nhân viên sang nhà thuốc khác | Nhân viên → **Sửa** → đổi **Chi nhánh làm việc**. Nhân viên sẽ bị đăng xuất và phải đăng nhập lại |
| Một nhà thuốc đóng cửa | Thiết lập → Chi nhánh → **Sửa** → bỏ chọn **Đang hoạt động**. Dữ liệu cũ vẫn được giữ, xem lại được trong Báo cáo |
| Đổi địa chỉ hoặc số điện thoại in trên hóa đơn | Thiết lập → Chi nhánh → **Sửa** |
| Chuyển hàng từ nhà thuốc này sang nhà thuốc khác | **Chưa hỗ trợ**, vì mỗi nhà thuốc có danh mục riêng. Tạm thời: hủy hoặc điều chỉnh phiếu nhập ở nơi chuyển đi, rồi nhập hàng ở nơi nhận |

---

## 5. Dành cho chủ cửa hàng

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

### Nhân viên
- Thêm, sửa nhà thuốc: xem **Mục 4. Thiết lập chi nhánh**.
- **Nhân viên → + Thêm tài khoản**: chọn vai trò (**Nhân viên** / **Quản lý chi nhánh** / **Chủ cửa hàng**), **chi nhánh làm việc** và đánh dấu **Quyền**. Có thể bấm **🎲 Tạo mật khẩu ngẫu nhiên**.
- **Quản lý chi nhánh** cũng vào được mục **Nhân viên**: chỉ thấy và quản lý nhân viên thường của nhà thuốc mình, và chỉ cấp được những quyền chính mình đang có.
- Khi nhân viên nghỉ việc: mở tài khoản đó, bấm **Sửa**, rồi bỏ chọn **Cho phép đăng nhập**.

### Xóa dữ liệu
- **Khách hàng / Nhà cung cấp:** bấm **Xóa** ở cuối dòng. Hóa đơn, phiếu nhập cũ vẫn được giữ (khách cũ ghi là *Khách lẻ*). Nhà cung cấp còn nợ thì phải trả hết nợ mới xóa được.
- **Hàng hóa:** mở hàng hóa và bấm **Xóa**.
- **Hóa đơn / Phiếu nhập:** phải **Hủy** trước (để hàng được trả lại / rút khỏi kho), sau đó mới có nút **🗑 Xóa hẳn**.
- **Tài khoản nhân viên:** bấm **Xóa** nếu tài khoản chưa bán / nhập hàng lần nào. Đã có hóa đơn thì chỉ khóa được (bỏ chọn *Cho phép đăng nhập*), để hóa đơn cũ vẫn biết ai bán.
- **Xóa toàn bộ dữ liệu** (Thiết lập, cuối trang): xóa hết hàng hóa, tồn kho, hóa đơn, phiếu nhập, khách hàng, nhà cung cấp – dùng để **xóa dữ liệu mẫu trước khi bán thật**. Giữ lại tài khoản và chi nhánh. Phải gõ chữ **XOA** để xác nhận; phần mềm tự sao lưu trước khi xóa.

### Doanh thu theo nhân viên (tính lương, hoa hồng)
1. Vào **Báo cáo**, chọn khoảng thời gian (VD: từ ngày 1 đến cuối tháng).
2. Bấm tab **Theo nhân viên**: mỗi người có số ngày bán, số hóa đơn, giảm giá, doanh thu, lợi nhuận.
3. Bấm vào một nhân viên để xem **từng mặt hàng** người đó đã bán (số lượng, doanh thu).
4. Muốn tính hoa hồng: gõ số % vào ô **Hoa hồng**, cột *Hoa hồng* tự tính = doanh thu × %.
5. Bấm **⬇ Tải file Excel (CSV)** để lấy bảng tổng + chi tiết theo hàng hóa, mở bằng Excel để tính lương.

Ghi chú: chỉ tính hóa đơn **hoàn thành** (hóa đơn đã hủy không tính). Người bán là tài khoản đã đăng nhập khi lập hóa đơn. Doanh thu từng mặt hàng là trước giảm giá trên hóa đơn; doanh thu tổng của nhân viên là sau giảm giá.

### In tem giá, mã vạch (máy in tem, VD: Xprinter XP-365B)
1. Vào **Hàng hóa → 🏷 In tem** (hoặc mở một mặt hàng → **🏷 In tem**).
2. Chọn **Khổ cuộn tem** đúng với vỏ cuộn. Cuộn **74 × 22 mm** thường là **2 tem 35 × 22** nằm ngang → chọn *Cuộn 74 × 22 mm · 2 tem 35 × 22*. Khổ lạ thì chọn *Khổ khác* và nhập số đo.
3. Đánh dấu các mặt hàng cần in, chọn **số tem** cho mỗi mặt hàng. Hàng có nhiều đơn vị (Viên, Vỉ, Hộp) thì chọn đơn vị để in đúng giá (VD: tem dán hộp → chọn Hộp).
4. Lần đầu bấm **In thử 1 hàng** để kiểm tra. Trong hộp in: chọn máy in tem, *Khổ giấy* đúng cỡ cuộn (VD 74 × 22), *Lề: Không có*, *Tỷ lệ: 100%*.
5. In bị lệch thì dùng **Chỉnh: Ngang / Dọc** (mỗi lần 0,5 mm) rồi in thử lại. Máy nhớ số chỉnh cho lần sau. Đúng rồi thì bấm **🖨 In … tem**.

Mã vạch trên tem là **mã vạch của hàng** (nếu đã nhập) hoặc **mã hàng** (SP000001). Ở trang **Bán hàng**, quét tem bằng máy quét là thêm đúng món vào giỏ; quét 2 lần là số lượng 2.

Cài máy in tem lần đầu: trong driver (Printers & scanners → XP-365B → Printing preferences) tạo khổ giấy đúng cỡ cuộn, VD rộng 74 mm × cao 22 mm, khe giữa 2 hàng tem khoảng 2 mm; lắp cuộn tem xong nhấn giữ nút **Feed** vài giây để máy tự đo khoảng cách giữa các tem (không làm thì tem dễ in lệch).

### Sao lưu
- Phần mềm **tự sao lưu mỗi 24 giờ**. Muốn sao lưu ngay, vào **Thiết lập → Sao lưu dữ liệu** và bấm **Sao lưu ngay**.
- Nên đặt thư mục sao lưu trong **Google Drive** để có bản sao trên mạng. Xem *HUONG-DAN-CAI-DAT.md*, Bước 6.

---

## 6. Câu hỏi thường gặp

**Không tìm thấy thuốc khi bán?**
Thuốc chưa được thêm, đã hết hàng, hoặc chỉ còn lô hết hạn. Bạn kiểm tra ở **Hàng hóa**.

**Thuốc còn trong kho nhưng không bán được?**
Có thể toàn bộ số còn lại thuộc **lô đã hết hạn**. Vào **Hàng hóa → Có lô hết hạn** để xem.

**Bán nhầm?**
Báo chủ cửa hàng **hủy hóa đơn**, rồi bán lại cho đúng.

**Nhân viên không thấy menu Tổng quan, Báo cáo, Nhập hàng?**
Tài khoản đó chưa được cấp quyền. Chủ cửa hàng (hoặc quản lý chi nhánh) vào **Nhân viên → Sửa** và đánh dấu quyền cần thiết.

**Báo "Tài khoản đang tạm khóa"?**
Do nhập sai mật khẩu nhiều lần. Chờ 15 phút, hoặc nhờ chủ cửa hàng mở khóa ở mục **Nhân viên**.

**Trang không vào được từ bên ngoài (báo lỗi 502 / 1033)?**
Máy quầy đang tắt, mất mạng, hoặc MedPOS chưa chạy. Kiểm tra lại máy quầy.


---

## 7. Nhập kho bằng giọng nói (AI) *(chủ cửa hàng)*

Đọc cả danh sách hàng nhập một lần, AI tự tách tên hàng, mã, số lượng, đơn vị, giá. Bạn kiểm tra, sửa rồi mới lưu.

1. Vào **Nhập hàng → 🎤 Nhập bằng giọng nói**.
2. Chọn cách nhận dạng (phần mềm nhớ lựa chọn cho lần sau):
   - **⚡ Nhanh** (mặc định trên Chrome, Edge, Safari): **chữ hiện ngay trong lúc nói**, nói xong chỉ chờ khoảng 1 giây để phân tích. Nếu tên thuốc bị nghe sai, bấm **🎯 Nhận dạng lại bằng AI** (trên máy tính) để AI nghe lại chính đoạn vừa nói.
   - **🎯 Chính xác**: AI nghe sau khi bạn nói xong – chậm hơn vài giây nhưng nhận tên thuốc tốt hơn.
3. Bấm nút **🎤**, cho phép trình duyệt dùng micro, rồi đọc. Ví dụ:
   “Nhập 5 hộp Paracetamol 500 giá 90 nghìn một hộp, số lô L2401, hạn tháng 12 năm 2027. Thêm 20 vỉ Amoxicillin giá 14 nghìn, lô A55. Nhà cung cấp Dược Hậu Giang.”
   Nói xong **ngừng khoảng 2 giây** là phần mềm tự dừng và **tự phân tích ngay** (hoặc bấm **■**). Mỗi lần nói tối đa 2 phút. Có thể bấm 🎤 nói tiếp, nội dung được nối thêm.
4. Nội dung nghe được hiện trong ô chữ. Nếu sai, **sửa trực tiếp** rồi nhấn **Enter** để phân tích lại. Cũng có thể **gõ hoặc dán** nội dung thay vì nói.
5. Bảng **Kiểm tra trước khi nhập kho** hiện từng dòng:
   - 🟢 **Khớp mã / Khớp tên**: đã tìm đúng hàng có sẵn.
   - 🟡 **Gợi ý – kiểm tra lại**: tên chưa chắc chắn. Chọn đúng hàng trong danh sách gợi ý, hoặc bấm **🔍 Tìm hàng khác**.
   - 🔵 **Hàng mới**: chưa có trong danh mục. Bấm **➕ Tạo hàng mới**, nhập tên, đơn vị, **giá bán**. Hàng mới được tạo cùng lúc với phiếu nhập.
   - Dòng **tô đỏ** là còn thiếu thông tin, phải sửa mới xác nhận được.
   - Sửa được đơn vị, số lượng, giá nhập; bỏ dòng (✕) hoặc **+ Thêm dòng**.
6. Kiểm tra **nhà cung cấp** (tự chọn nếu nghe được tên), **tiền trả NCC**, rồi bấm **✔ Xác nhận nhập kho**.

**Kho chỉ thay đổi khi bạn bấm Xác nhận.** Trước đó, mọi thứ chỉ là bản nháp. Nếu có lỗi ở bất kỳ dòng nào, không dòng nào được lưu.

Mẹo:
- Nói rõ, chậm, mỗi mặt hàng một câu: *tên hàng – số lượng – đơn vị – giá*.
- Giá nói kiểu nào cũng được: *90 nghìn*, *90k*, *1 triệu 2*, *1tr2*.
- Với thuốc, nhớ đọc **số lô** (bắt buộc) và **hạn dùng** của từng dòng. Thiếu số lô, dòng đó sẽ tô đỏ để bạn bổ sung.
- Micro chỉ dùng được khi mở trang bằng **https://** (tên miền) hoặc **http://localhost** trên máy quầy.
- Nếu trang báo chưa bật tính năng: chủ cửa hàng cần thêm khóa AI miễn phí (Google Gemini, Cloudflare hoặc Groq) (xem *HUONG-DAN-CAI-DAT.md*, mục "Bật nhập kho bằng giọng nói").
