# Hướng dẫn Sử dụng NovaPop V4.0 Enterprise Ultimate

Tài liệu này hướng dẫn thao tác chi tiết trên toàn bộ các phân hệ của **NovaPop V4.0 Enterprise Ultimate** tại `http://localhost:3015`.

---

## 1. Đăng nhập, Phân quyền & Cài đặt Giao diện

1. **Đăng nhập hệ thống:** Khi truy cập `http://localhost:3015`, màn hình đăng nhập hiển thị **8 tài khoản mẫu** (Quản trị viên, Tổng Giám đốc, Kinh doanh, Kế toán, Kho hàng, Sản xuất, Nhân sự, Giao hàng). Nhấn vào một ô tài khoản mẫu để tự điền nhanh hoặc nhập tay rồi nhấn **Đăng nhập hệ thống**.
2. **Xem nhanh 3D (Chế độ Khách):** Nhấn **Xem 3D nhanh (Chế độ Khách)** để vào ngay mô hình Digital Twin 3D; khi bấm vào các phân hệ V4 bảo mật, hệ thống sẽ mời đăng nhập lại.
3. **Thu gọn Sidebar:** Nhấn biểu tượng bảng bên (`PanelLeft`) góc trên trái để mở rộng hoặc thu gọn thanh điều hướng (tối ưu cho màn hình `1366×768` và Full HD).
4. **Dark Mode / Light Mode:** Nhấn biểu tượng Mặt trăng / Mặt trời trên thanh tiêu đề để chuyển toàn bộ ứng dụng giữa Giao diện Tối (Navy) và Giao diện Sáng (Trắng – Xanh Cyan).
5. **Tìm kiếm toàn cục:** Gõ từ khóa vào ô tìm kiếm trên thanh tiêu đề (ví dụ: `Nova Cola`, `Minh Phát`, `Lê Hải Anh`, `NP-`) để nhảy thẳng tới đơn hàng, khách hàng, nhân viên hoặc sản phẩm.
6. **Trung tâm Thông báo:** Nhấn biểu tượng Chuông góc trên phải để xem các cảnh báo (Thông tin, Thành công, Cảnh báo, Khẩn cấp). Nhấn trực tiếp vào từng thông báo để đi tới đúng màn hình xử lý.
7. **Tài khoản & Sao lưu SQLite:** Nhấn vào thẻ tên người dùng góc trên phải để **Đổi mật khẩu**, **Sao lưu SQLite (.json)**, **Chuyển dữ liệu V3 từ LocalStorage sang SQLite**, **Đặt lại dữ liệu Demo** (chỉ Quản trị viên) hoặc **Đăng xuất**.

---

## 2. Digital Twin 3D — Tương tác & Quan sát

- **Xoay & Phóng to:** Giữ chuột trái kéo để xoay 360°, cuộn chuột để phóng to/thu nhỏ, giữ chuột phải kéo để di chuyển góc nhìn, nhấn đúp vào sân để về Toàn cảnh.
- **Chọn khu vực & góc nhìn mới V4:** Dùng menu **7 Khu & Góc nhìn…** hoặc nút **Công cụ** để chọn:
  - **Góc nhìn thứ nhất (FPV):** Đặt camera ở tầm mắt người đi bộ tại Quảng trường trước Tháp 5 tầng.
  - **Từ trên cao (Top-Down):** Nhìn thẳng đứng quy hoạch toàn khu 120×90m.
  - **Bản đồ nhiệt 3D:** Bật/tắt lớp nhiệt hoạt động màu xanh – vàng – đỏ trên 7 phân khu (tính từ tải đơn hàng/sản xuất/nhân sự SQLite).
- **Mở mái / Tách 5 tầng / Chọn tầng T1–T5:** Dùng nút **Mở mái**, **Tách 5T** hoặc thanh dọc **5T · T5 · T4 · T3 · T2 · T1** ở cạnh trái 3D để quan sát nội thất từng tầng và thang máy kính.
- **Nhấn trực tiếp vào vật thể 3D:**
  - **Nhân viên (40 NPC):** Xem họ tên, chức vụ, phòng ban, trạng thái, KPI, giao việc di chuyển bằng A* hoặc theo dõi camera.
  - **Phòng ban / Phân khu:** Xem tổng nhân sự phụ trách, mức nhiệt hoạt động và danh sách nhân sự tại khu vực.
  - **Nhà máy / Máy móc (Khu B):** Xem trạng thái 3 dây chuyền, sản lượng đã sản xuất, nút bật/tắt chạy thử.
  - **Kho thành phẩm (Khu D) & Kho nguyên liệu (Khu C):** Xem số tồn kho thực tế và nhập bù nguyên liệu BOM.
  - **Xe tải (Khu E):** Xem biển số, tài xế Nguyễn Văn Minh, đơn hàng hiện tại và bám theo camera xe tải.
- **Họp Công ty 40/40 & Trực thăng:** Nhấn **Họp 40** để chọn 1 trong 8 kịch bản họp do TGĐ Lê Hải Anh chủ trì; nhấn **Trực thăng** để bay tuần tra trên không.

---

## 3. Executive Dashboard V4.0

1. Chọn **Executive Dashboard** trên Sidebar.
2. Dùng bộ lọc **Ngày / Tháng / Quý / Năm** để cập nhật toàn bộ 12 chỉ số KPI và 4 biểu đồ (Doanh thu vs Chi phí, Cơ cấu 4 hương vị, Hiệu suất nhân sự theo phòng ban, Xếp hạng đại lý).
3. Nhấn **Xuất Excel**, **Xuất CSV** hoặc **In PDF** để tải báo cáo ngay lập tức.
4. Nhấn **⚡ Demo 500 thùng (1 mã đơn)** để chạy trình hướng dẫn Demo xuyên suốt từ đặt hàng đến báo cáo CEO.

---

## 4. ERP 15 Phân hệ

Chọn **ERP 15 Phân hệ** và chuyển đổi giữa 9 tab con:
- **Sản phẩm & BOM:** Thêm sản phẩm mới, xem giá vốn/giá bán/tồn kho và sửa định mức BOM trên 1 thùng.
- **Nhà cung cấp & NVL:** Thêm nhà cung cấp mới và nhập kho nguyên liệu Khu C (tự động cập nhật tồn kho & chi phí).
- **Kế hoạch SX:** Xem danh sách lệnh sản xuất, nhấn **Phê duyệt SX** hoặc **Chạy bước tiếp**.
- **Vận chuyển:** Theo dõi chuyến xe giao hàng, đánh dấu sự cố **Báo giao chậm** (tự động phát thông báo cảnh báo).
- **Hóa đơn & Thu tiền:** Xem danh sách hóa đơn (`UNIQUE` theo từng đơn hàng), nhấn **Ghi nhận thu tiền** (có hộp thoại xác nhận).
- **Chi phí & Lãi lỗ:** Ghi nhận chi phí vận hành thực tế (nguyên liệu, điện nước, logistics, bảo trì, marketing).
- **Bảo trì Thiết bị:** Chuyển trạng thái máy giữa `operational` và `fault` — khi có máy lỗi, **đèn cảnh báo 3D trên Nhà máy Khu B lập tức nhấp nháy đỏ**!
- **Nhập / Xuất kho:** Tra cứu có tìm kiếm & phân trang mọi biến động kho thành phẩm & nguyên liệu.
- **Nhật ký Thao tác:** Kiểm toán mọi hành động tạo/sửa/duyệt/đăng nhập trong hệ thống.

---

## 5. CRM & HRM Đồng bộ 3D

- **CRM Khách hàng:** Xem phễu 8 giai đoạn (Tiềm năng → Chăm sóc sau bán), đổi giai đoạn trực tiếp trên từng khách hàng, theo dõi mức chiết khấu, hạn mức công nợ, rủi ro rời bỏ (`churn_risk`), ghi lịch sử tư vấn và mở/đóng phiếu khiếu nại CSKH.
- **HRM Nhân sự:**
  - Nhấn **+ Đăng ký Nghỉ phép** hoặc nhấn **Duyệt nghỉ (Ẩn 3D)** / **Cho nghỉ phép** trên bất kỳ nhân viên nào → nhân viên đó lập tức **ẩn khỏi bàn làm việc trong không gian 3D**!
  - Nhấn **Đi làm lại** → nhân viên quay lại vị trí làm việc 3D.
  - Nhấn **Tính lại Bảng lương tháng** để tự động tính lương CB + phụ cấp + thưởng KPI cho toàn bộ 40 nhân sự, sau đó nhấn **Xuất Bảng lương Excel**.

---

## 6. Đội ngũ 8 Multi-AI Agents

1. Chọn **8 Multi-AI Agents** trên Sidebar và chọn 1 trong 8 trợ lý: AI Tổng Giám đốc, AI Kinh doanh, AI Kế toán, AI Nhân sự, AI Kho hàng, AI Sản xuất, AI Logistics, AI CSKH.
2. Hệ thống luôn hiển thị rõ huy hiệu cơ chế hoạt động: **Quy tắc + Naive Bayes cục bộ** (hoặc **LLM API thực** nếu bạn bật trong nút **Cấu hình LLM tùy chọn**).
3. Nhấn câu hỏi gợi ý hoặc nhập câu hỏi. Nếu AI đề xuất thao tác làm thay đổi dữ liệu (ví dụ: tạo đơn hàng mới, nhập nguyên liệu), AI chỉ sinh **Đơn nháp** và hiển thị nút **✓ Xác nhận thực thi đề xuất này** — dữ liệu chỉ thay đổi khi người dùng bấm xác nhận.
4. Nhấn **Định vị nhân vật 3D** để camera 3D bay tới đúng nhân sự đại diện, hoặc **Chuyển việc sang phòng khác** để giao nhiệm vụ liên phòng ban.

---

## 7. Trung tâm Hội nhập & Tự động hóa n8n

1. Chọn **Hội nhập & n8n** để xem sơ đồ hội nhập tương tác thời gian thực `CRM → ERP → MRP → Kho → Logistics → Kế toán ↕ AI Agent ↕ n8n ↕ Dịch vụ ngoài`.
2. Nhấn **Chạy thử thật tới n8n** trên bất kỳ workflow nào trong 5 workflow. Nếu n8n chưa bật, nhật ký sẽ ghi trung thực trạng thái **Thất bại** (không bao giờ giả lập thành công).
3. Cấu hình URL Webhook & bật/tắt **Safe Mode** cho 5 kênh (Webhook, Gmail, Telegram, Google Sheets, Zalo OA), nhấn **Kiểm tra kết nối** và **Thử lại** trực tiếp trên dòng nhật ký lỗi.

---

## 8. Business Simulator & Chế độ Thuyết trình Tự động

- **Business Simulator:** Chọn bất kỳ tình huống nào trong 8 kịch bản khủng hoảng (Đơn hàng tăng đột biến, Thiếu NVL, Máy hỏng, Xe gặp sự cố, Khách chậm trả, Giá NVL tăng, Doanh thu giảm, Nhân viên nghỉ đột xuất) → đọc Đề xuất AI → chọn 1 quyết định quản lý → xem ngay bảng so sánh **KPI Trước vs Sau**. Toàn bộ kết quả lưu tách biệt (`is_simulation = 1`), không tác động dữ liệu vận hành.
- **Chế độ Thuyết trình:** Nhấn nút **Thuyết trình** trên thanh tiêu đề → chọn chế độ **3p / 5p / 10p** → theo dõi phụ đề tiếng Việt & giọng đọc MC AI qua 17 phân cảnh. Dùng phím `←`, `→`, `Space`, `Esc` để điều khiển nhanh, hoặc bấm nút **Demo 500th** ngay trên thanh trình chiếu để chạy kịch bản 500 thùng trực tiếp.
