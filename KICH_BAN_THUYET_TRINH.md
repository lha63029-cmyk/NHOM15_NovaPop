# Kịch bản Thuyết trình Bảo vệ Đồ án — NovaPop V4.0 Enterprise Ultimate

> **Đề tài:** Văn phòng AI 3D quản lý Công ty Cổ phần Nước giải khát NovaPop (Phiên bản V4.0 Enterprise Ultimate)  
> **Môn học:** Hội nhập và Quản trị phần mềm doanh nghiệp  
> **Nhóm 15 · CNTT 18-03:** Lê Hải Anh & Bùi Duy Khánh  
> **Trình chiếu trực tiếp tại:** `http://localhost:3015` (đã tích hợp sẵn nút **Thuyết trình** hỗ trợ chọn **3 phút / 5 phút / 10 phút**, giọng đọc AI tiếng Việt & phụ đề tiếng Việt).

---

## 1. Chuẩn bị Trước giờ Bảo vệ (30 giây)

1. Nhấp đúp **`CHAY_NOVAPOP.bat`** → kiểm tra terminal báo `http://127.0.0.1:3015 (SQLite: data/novapop.db)`.
2. Mở **`http://localhost:3015`** trên **Microsoft Edge** (có giọng AI tiếng Việt Hoài My / Nam Minh tự nhiên).
3. Nếu muốn làm mới số liệu sạch sẽ trước khi trình bày: đăng nhập `admin` / `Admin@123` → nhấn thẻ tài khoản góc trên phải → **Đặt lại dữ liệu Demo V4** → đăng xuất và đăng nhập lại bằng **`ceo` / `Ceo@123`** (Tổng Giám đốc **Lê Hải Anh**).
4. (Tùy chọn nếu trình diễn n8n thật): mở thêm 1 cửa sổ PowerShell chạy `npx n8n` và bật **Active** các workflow đã import từ thư mục `n8n/`.

---

## 2. Ba Chế độ Thời lượng Thuyết trình (Tích hợp sẵn trên Thanh Trình chiếu)

### Chế độ A — Thuyết trình Nhanh **3 Phút** (Chọn nút `3p` trên thanh Thuyết trình)
- **0:00 – 0:35 (Mở đầu & Đăng nhập RBAC):** Giới thiệu tên đề tài, nhóm thực hiện, màn hình đăng nhập RBAC 8 vai trò và CSDL SQLite 22 bảng cục bộ (không MySQL, không API trả phí).
- **0:35 – 1:15 (Digital Twin 3D):** Bật toàn cảnh Khu công nghiệp 120×90m (7 phân khu, Tháp 5 tầng, 40 nhân sự A*, Góc nhìn FPV, Top-Down, Bản đồ nhiệt 3D).
- **1:15 – 2:15 (Demo Xuyên suốt 500 Thùng — 1 Mã đơn duy nhất):** Bấm **Demo 500 thùng** chạy trọn 6 bước trên cùng 1 mã đơn → ERP phát hiện thiếu hàng → MRP tính BOM Khu C → Nhà máy SX → Kho xuất không âm → Xe tải giao → Kế toán lập HĐ `UNIQUE` → n8n ghi nhật ký → Dashboard cập nhật & AI TGĐ báo cáo.
- **2:15 – 3:00 (Hội nhập n8n & Kết luận):** Mở màn hình **Hội nhập & n8n** chỉ 5 tệp workflow JSON, Safe Mode, cơ chế chống trùng lặp & kết thúc cảm ơn Hội đồng.

### Chế độ B — Thuyết trình Tiêu chuẩn **5 Phút** (Chọn nút `5p` — Mặc định khuyên dùng)
- **0:00 – 0:45:** Giới thiệu bài toán quản trị & hội nhập doanh nghiệp nước giải khát NovaPop; đăng nhập tài khoản `ceo` (Lê Hải Anh), chỉ rõ thanh Sidebar thu gọn, Dark/Light Mode, Tìm kiếm toàn cục và Chuông Thông báo.
- **0:45 – 2:00:** Trình diễn **Digital Twin 3D** (Tách 5 tầng Tháp Trụ sở, thang máy kính, Họp Công ty 40/40, Trực thăng bay tuần tra, Bản đồ nhiệt 3D, FPV, Đèn cảnh báo thiết bị).
- **2:00 – 3:15:** Chạy **Demo 500 thùng** (1 mã đơn duy nhất) từng bước để Hội đồng quan sát đồng bộ dữ liệu thật trong SQLite từ đặt hàng → MRP/BOM → sản xuất → xuất kho → giao hàng → hóa đơn/công nợ → Dashboard 12 KPI.
- **3:15 – 4:10:** Trình diễn **HRM nghỉ phép ẩn nhân vật trên 3D**, **CRM 8 bước**, **8 Multi-AI Agents** (gắn nhãn cơ chế Quy tắc + Naive Bayes cục bộ và bắt buộc xác nhận trước khi sửa dữ liệu).
- **4:10 – 5:00:** Trình diễn **Trung tâm Hội nhập n8n** (5 Workflow JSON, báo lỗi thật khi mất kết nối, Retry, Safe Mode) + **Business Simulator** tách biệt dữ liệu vận hành → Tổng kết.

### Chế độ C — Thuyết trình Chuyên sâu **10 Phút** (Chọn nút `10p`)
- Chạy đầy đủ **17 phân cảnh tự động** có giọng MC AI + phụ đề tiếng Việt, dừng ở các điểm nhấn để Hội đồng trực tiếp kiểm thử:
  1. Kiểm thử RBAC trực tiếp: đăng nhập `logistics` chứng minh bị chặn 403 khi truy cập bảng lương / quản lý user.
  2. Kiểm thử nghiệp vụ sạch: chứng minh không xuất âm kho (`CHECK(qty >= 0)`), không ghi trùng doanh thu (`UNIQUE(order_id)`), không hủy đơn đã giao.
  3. Kiểm thử Bảo trì thiết bị → bật lỗi máy `fault` trong ERP → quay về 3D thấy đèn đỏ nhấp nháy ngay trên Nhà máy Khu B.
  4. Kiểm thử HRM duyệt nghỉ phép → quay về 3D thấy nhân viên biến mất khỏi bàn làm việc.
  5. Kiểm thử Business Simulator → chọn khủng hoảng "Đơn hàng tăng đột biến" → so sánh KPI Trước/Sau và chứng minh doanh thu thật không đổi.
  6. Kiểm thử n8n mất kết nối → ghi `failed` thật → bật n8n & bấm Retry thành công.

---

## 3. Lời đọc Chi tiết cho Kịch bản Demo Xuyên suốt 500 Thùng (1 Mã đơn duy nhất)

> *(Bấm nút **⚡ Demo 500 thùng** ở góc dưới Sidebar hoặc trên Executive Dashboard / thanh Thuyết trình)*

1. **Bước 1 — Tiếp nhận đơn hàng:** *"Kính thưa thầy cô, em vừa khởi tạo đơn hàng 500 thùng Nova Cola cho Đại lý Minh Phát. Toàn bộ 6 bước sau đây sẽ dùng **duy nhất 1 mã đơn** này trong CSDL SQLite."*
2. **Bước 2 — AI & ERP Kiểm kho + MRP/BOM:** *"Vì tồn kho mẫu Nova Cola chỉ có 48 thùng, ERP lập tức phát hiện thiếu 452 thùng và tính toán nhu cầu nguyên vật liệu theo định mức BOM tại Kho Khu C (vỏ lon, đường tinh luyện, hương liệu, CO2, thùng carton)."*
3. **Bước 3 — Phê duyệt & Nhà máy 3D Sản xuất:** *"Sau khi quản lý phê duyệt lệnh sản xuất `LSX-...`, Nhà máy Khu B tiến hành sản xuất đúng 452 thùng thiếu, tự động trừ nguyên liệu BOM Khu C và nhập kho thành phẩm Khu D."*
4. **Bước 4 — Kho Xuất hàng (Không âm kho):** *"Kho thành phẩm Khu D xuất đủ 500 thùng cho đơn hàng, đảm bảo ràng buộc CSDL `CHECK(qty >= 0)` không bao giờ cho phép xuất âm kho."*
5. **Bước 5 — Logistics Giao hàng:** *"Đội xe tải Khu E (biển số 65C-150.26) thực hiện giao hàng tới Đại lý Minh Phát."*
6. **Bước 6 — Kế toán + n8n + Dashboard + AI TGĐ:** *"Hệ thống lập duy nhất 1 hóa đơn `HD-...` (có khóa `UNIQUE(order_id)` ngăn ghi trùng doanh thu), cập nhật doanh thu & công nợ trên Executive Dashboard, đẩy sự kiện `order_delivered` sang Nhật ký n8n (chống gửi trùng bằng SHA-256), và AI Tổng Giám đốc tổng hợp ngay báo cáo kết quả cho Ban lãnh đạo."*
