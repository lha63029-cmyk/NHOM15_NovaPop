# Danh sách Chức năng & Phân loại Minh bạch — NovaPop V4.0

Tài liệu phân định rõ ràng và trung thực ba nhóm chức năng trong **NovaPop V4.0 Enterprise Ultimate**:
1. **Chức năng Thực tế (Chạy thật cục bộ, dữ liệu thật, không giả lập)**
2. **Chức năng Mô phỏng (Phục vụ trực quan hóa 3D & diễn tập quản trị)**
3. **Chức năng Cần cấu hình Bên ngoài (Tùy chọn tích hợp dịch vụ ngoài)**

---

## 1. Chức năng Thực tế (Production-style Local Execution)

| Nhóm chức năng | Mô tả thực tế đã triển khai & kiểm chứng |
| :--- | :--- |
| **CSDL SQLite 22+ bảng** | Chạy thật trên `data/novapop.db` qua `node:sqlite`, bật `PRAGMA foreign_keys = ON`, `WAL`, giao dịch ACID, ràng buộc `CHECK(qty >= 0)` chặn tồn kho âm và `UNIQUE(order_id)` chặn ghi trùng doanh thu. |
| **Đăng nhập & RBAC 8 vai trò** | Xác thực thật phía máy chủ (`backend/auth.js`), băm mật khẩu `scrypt` + muối ngẫu nhiên, phiên `sessions` với cookie `HttpOnly`, kiểm tra quyền `401`/`403` cho tất cả API, đổi mật khẩu và ghi nhật ký `audit_logs`. |
| **ERP 15 Phân hệ & Demo 500 thùng** | Tạo/lọc/phân trang/cập nhật dữ liệu thật cho sản phẩm, đơn hàng, khách hàng, đại lý, NCC, NVL BOM, kho thành phẩm, LSX, vận chuyển, hóa đơn, thanh toán, chi phí, bảo trì thiết bị; 1 mã đơn duy nhất xuyên suốt 6 bước. |
| **CRM & HRM SQLite** | Quản lý hồ sơ CRM 8 giai đoạn, chiết khấu, hạn mức nợ, phiếu CSKH; quản lý 40 nhân sự, chấm công, duyệt nghỉ phép đồng bộ ẩn/hiện nhân vật 3D, tính bảng lương và xuất tệp Excel thật (`.xls`). |
| **Executive Dashboard & Xuất báo cáo** | Toàn bộ 12 KPI và 4 biểu đồ được truy vấn SQL trực tiếp từ SQLite theo bộ lọc `Ngày/Tháng/Quý/Năm`; xuất thật tệp Excel, CSV, sao lưu JSON và in PDF trình duyệt. |
| **Tìm kiếm toàn cục & Thông báo** | Truy vấn SQL thực tế qua 6 bảng nghiệp vụ (`GET /api/search`) và lưu/đọc thông báo thật trong bảng `notifications`. |
| **Trợ lý AI Cục bộ (8 Multi-AI Agents)** | Chạy thuật toán **Quy tắc ERP + Naive Bayes cục bộ** đọc số liệu thật từ SQLite (gắn nhãn rõ `Quy tắc + Naive Bayes cục bộ`), sinh đơn nháp yêu cầu xác nhận trước khi ghi DB, quản lý hàng đợi nhiệm vụ liên phòng ban thật. |
| **Hội nhập REST API & Nhật ký n8n** | Gửi HTTP POST thật tới URL cấu hình, ghi nhận trung thực trạng thái `success` / `failed` (không báo thành công giả), chống gửi trùng bằng khóa `SHA-256`, thử lại (`retry`), lưu 5 tệp JSON chuẩn n8n trong `n8n/`. |
| **Sao lưu, Khôi phục & Chuyển dữ liệu V3** | Xuất/nhập toàn bộ dữ liệu SQLite (`.json`), chuyển đơn/đại lý từ `localStorage` V3 sang SQLite, đặt lại dữ liệu Demo riêng biệt (`is_demo = 1`). |

---

## 2. Chức năng Mô phỏng (Simulation & Digital Twin Visualization)

| Nhóm chức năng | Phạm vi mô phỏng & Cách đánh dấu minh bạch |
| :--- | :--- |
| **Digital Twin 3D (Three.js WebGL 2)** | Mô phỏng trực quan khuôn viên 120×90m, Tháp 5 tầng, 40 nhân sự đi bộ A*, 3 dây chuyền đóng lon/chai/thùng, 2 robot, 2 xe nâng, 4 xe tải, trực thăng, thời tiết 4 mùa và Bản đồ nhiệt 7 khu. Các trạng thái vận hành (tồn kho, sản xuất, lỗi máy, nghỉ phép HRM) được đồng bộ từ dữ liệu thật. |
| **Business Simulator (8 tình huống)** | Mô phỏng tác động quản trị của 8 tình huống khủng hoảng (tăng đơn đột biến, thiếu NVL, máy hỏng, xe sự cố, khách chậm trả, tăng giá NVL, giảm doanh thu, nhân viên nghỉ đột xuất). Mọi bản ghi gắn cờ `is_simulation = 1` trong bảng riêng `simulator_runs`, **tách biệt 100% khỏi dữ liệu vận hành thật**. |
| **Dữ liệu Mẫu Khởi tạo (Seed Data)** | 40 nhân sự, 4 sản phẩm, 5 NCC, 6 khách hàng/đại lý, 7 đơn hàng mẫu, chi phí và thông báo mẫu được tạo sẵn phục vụ bảo vệ đồ án, đánh dấu rõ `is_demo = 1` và có nút đặt lại riêng. |
| **Chế độ mở trực tiếp tệp `NovaPop.html`** | Chế độ Demo 3D Offline dùng `localStorage` khi không chạy `server.mjs`; giao diện hiển thị banner ghi rõ các giới hạn so với bản chạy máy chủ `localhost:3015`. |

---

## 3. Chức năng Cần Cấu hình Bên ngoài (Optional External Integrations)

| Kênh / Dịch vụ | Yêu cầu để kích hoạt thực tế bên ngoài |
| :--- | :--- |
| **n8n Automation Engine (`:5678`)** | Cần chạy `npx n8n` (hoặc cài n8n trên máy/server), import 5 tệp JSON trong thư mục `n8n/` và bật công tắc **Active**. Khi n8n chưa bật, NovaPop báo lỗi kết nối thật để người dùng biết. |
| **Gmail / Telegram Bot / Google Sheets / Zalo OA** | Cần người triển khai tự cấu hình credential (OAuth Gmail, Bot Token Telegram, Google Sheets API, Zalo OA Access Token) trong n8n hoặc nhập Webhook URL & tắt **Safe Mode** tại trang **Hội nhập & n8n**. Mặc định bật Safe Mode để không gửi tin nhắn thật khi kiểm thử. |
| **Mô hình Ngôn ngữ Lớn (LLM API thực)** | Tùy chọn trong nút **Cấu hình LLM tùy chọn** tại trang **8 Multi-AI Agents** (nhập Endpoint tương thích OpenAI, Model và API Key trong phiên). Không bắt buộc để sử dụng bất kỳ tính năng cốt lõi nào của hệ thống. |
| **Giọng đọc AI Tiếng Việt nâng cao** | Sử dụng `Web Speech API` có sẵn của trình duyệt (miễn phí). Mở trên **Microsoft Edge** sẽ có giọng tiếng Việt tự nhiên (Hoài My / Nam Minh); trình duyệt không có voice tiếng Việt vẫn hiển thị đầy đủ phụ đề tiếng Việt. |
