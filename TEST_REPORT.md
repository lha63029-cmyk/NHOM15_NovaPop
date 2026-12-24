# Báo cáo Kết quả Kiểm thử (TEST REPORT) — NovaPop V4.0 Enterprise Ultimate

> **Ngày kiểm thử:** 21/12/2026  
> **Môi trường:** Windows · Node.js `v26.14.0` (`D:\T3`) · `node:sqlite` (SQLite WAL) · Máy chủ `http://127.0.0.1:3015`  
> **Nguyên tắc lập báo cáo:** Chỉ ghi nhận kết quả thực sự đã chạy sau chỉnh sửa cuối cùng và nêu trung thực phần kiểm thử nào chưa tự động hóa được trên môi trường hiện tại.

---

## 1. Kết quả Bộ Kiểm thử Tự động (`npm test`)

Lệnh thực thi:
```powershell
npm.cmd test
```

**Tổng kết thực tế:** **`28 / 28 PASS`** · **`0 FAIL`** · **`0 SKIPPED`** · Thời gian chạy: **`2.33 giây`** (`2328.28 ms`).

| Nhóm kiểm thử (File) | Số test | Kết quả | Hạng mục đã kiểm chứng |
| :--- | :-: | :-: | :--- |
| `tests/business.test.mjs` | 7 | **7/7 PASS** | Thiếu hàng chỉ SX đúng phần thiếu, đủ hàng bỏ qua SX, tạm dừng/lưu không trừ kho 2 lần, chặn hủy sai trạng thái, kiểm tra đầu vào, trợ lý Naive Bayes, chạy 300 đơn liên tiếp khớp sổ kho & doanh thu. |
| `tests/navigation_v2.test.mjs` | 3 | **3/3 PASS** | Đủ 9 khu văn phòng/nhà máy/kho V2, 12 nhân sự V2, thuật toán tìm đường A* trên lưới mở rộng tránh tường. |
| `tests/campus_v3.test.mjs` | 11 | **11/11 PASS** | Quy hoạch 120×90m (7 khu không chồng lấn), tách Cổng chính & Cổng Logistics, 15+ camera & 40 NPC, thời tiết 4 mùa, trừ BOM Khu C, trợ lý AI BOM/mùa, A* toàn khuôn viên, Phòng Họp 40 chỗ & 8 kịch bản, Giọng AI, tệp `novapop_n8n_workflow.json`. |
| `tests/enterprise_v4.test.mjs` | 7 | **7/7 PASS** | Chi tiết từng ca kiểm thử V4 ở bảng dưới. |

### Chi tiết 7 Ca Kiểm thử V4.0 Enterprise Ultimate (`tests/enterprise_v4.test.mjs`)

| STT | Tên ca kiểm thử | Kết quả | Thời gian | Nội dung đã xác minh |
| :-: | :--- | :-: | :-: | :--- |
| 1 | CSDL SQLite 22 bảng, khóa ngoại & chặn tồn kho âm | **PASS** | 304 ms | Xác nhận đủ 22 bảng bắt buộc trong `sqlite_master`; xác nhận `UPDATE inventory SET qty = -5` bị SQLite ném lỗi `CHECK constraint failed`. |
| 2 | Đăng nhập, băm `scrypt`, đổi mật khẩu & RBAC 8 vai trò | **PASS** | 534 ms | Chưa đăng nhập → `401`; sai mật khẩu → `401`; vai trò `logistics` gọi `/api/users` và `/api/hrm/payroll/generate` → bị chặn `403`; `admin` đổi mật khẩu thành công, đăng xuất xóa phiên → `401`. |
| 3 | Kịch bản Demo 500 thùng (1 mã đơn duy nhất) & chống trùng doanh thu | **PASS** | 348 ms | `POST /api/orders/demo-500` tạo 1 mã đơn duy nhất, phát hiện thiếu hàng, hoàn tất 6 bước, gọi lặp `advance` không tạo hóa đơn thứ 2 (`COUNT = 1`), chặn hủy đơn đã giao (`400`), thu tiền giảm công nợ chính xác. |
| 4 | HRM nghỉ phép đồng bộ 3D, Multi-AI Agent cần xác nhận & Simulator tách biệt | **PASS** | 334 ms | Duyệt nghỉ phép chuyển `employees.status = 'on_leave'`; 8 AI Agents gắn nhãn `rules_naive_bayes_local` và không tự tạo đơn trước khi gọi `/api/ai/confirm`; chạy Business Simulator giữ nguyên 100% doanh thu vận hành thật. |
| 5 | Hội nhập n8n: 5 tệp JSON, mất kết nối, chống trùng lặp, Retry & Backup/Restore | **PASS** | 334 ms | Xác thực cả 5 tệp `n8n/01..05*.json`; khi n8n mất kết nối ghi `status = failed` (không giả lập thành công); khi n8n bật lại nhấn Retry chuyển `status = success` (`retry_count = 1`); gửi trùng `idempotency_key` trả `deduplicated: true`; Backup, Migrate V3→SQLite và Restore đều thành công. |
| 6 | Nhiều đơn hàng đồng thời, hủy đơn chờ, Tìm kiếm toàn cục & Thông báo | **PASS** | 354 ms | Tạo song song 3 đơn (`Promise.all`) sinh 3 mã khác nhau; chặn `qty = -5` (`400`); hủy đơn chờ giữ nguyên tồn kho & doanh thu; hoàn tất song song 2 đơn cộng doanh thu đúng tổng; `/api/search` và `/api/notifications` trả kết quả thật. |
| 7 | Digital Twin 3D V4 (FPV, Top-Down) & gói build `NovaPop.html` | **PASS** | 2.8 ms | Xác nhận `CAMERA_VIEWS.firstPerson`, `CAMERA_VIEWS.topDown` tồn tại và `NovaPop.html` chứa đầy đủ các phần tử V4 (`v4Sidebar`, `globalSearch`, `notifBell`, `loginOverlay`, `presSubtitle`). |

---

## 2. Kết quả Build & Kiểm thử Trực tiếp Máy chủ `http://127.0.0.1:3015`

1. **Build đóng gói (`npm.cmd run build`):**
   - Kết quả: **THÀNH CÔNG** (`Đã tạo NovaPop.html · 2231 KiB`, không có cảnh báo hay lỗi esbuild).
   - Kiểm tra cú pháp JavaScript bên trong thẻ `<script>` của `NovaPop.html` bằng `node:vm` (`new vm.Script(...)`): **PASS (`BUNDLE_SYNTAX_OK: 2,283,428 chars`, 0 lỗi cú pháp)**.
2. **Kiểm thử trực tiếp trên máy chủ `server.mjs` kết nối CSDL thật `data/novapop.db`:**
   - `GET /` → **`HTTP 200`**, có cờ `data-local="true" data-v4="true"` và tiêu đề `NovaPop V4.0 Enterprise Ultimate`.
   - `POST /api/auth/login` (`ceo`/`Ceo@123`) → **`HTTP 200`**, nhận đúng `Tổng giám đốc · Lê Hải Anh`.
   - Kiểm thử giữ phiên qua cookie `HttpOnly` (mô phỏng tải lại trình duyệt F5 `GET /api/auth/me`) → **`HTTP 200`**, giữ nguyên phiên đăng nhập.
   - `GET /api/dashboard` → **`HTTP 200`**, `REV = 16,296,000 đ`, `DEBT = 3,240,000 đ`, `EMP = 40`, `PRODEFF = 75%`.
   - `GET /api/ai/agents` → **8 Agent**, `GET /api/integrations` → **5 Workflow & 5 kênh**, `GET /api/simulator` → **8 kịch bản**.
   - Chạy trực tiếp **Demo 500 thùng** trên SQLite thật → sinh `NP-1008`, `shortage = 464`, hoàn tất `stage = 6`, lập đúng 1 hóa đơn `HD-NP-1008`.
   - Duyệt nghỉ phép HRM & bật sự cố bảo trì máy → `/api/erp/bootstrap` trả đúng `onLeaveCount = 1` và `eqAlerts = 2` để đồng bộ sang Digital Twin 3D.
   - Gọi `POST /api/integrations/dispatch` khi n8n chưa bật → trả trung thực `ok = false`, `status = failed` (không báo thành công giả).
   - Chạy Business Simulator (`machine_breakdown`) → `is_simulation = true`, `revUnchanged = true`.
   - Gọi `POST /api/system/reset-demo` → **`HTTP 200`**, đặt lại dữ liệu Demo sạch sẽ trên `data/novapop.db`.

---

## 3. Ghi nhận Trung thực về Kiểm thử Trình duyệt Tự động & Hạng mục Cần Người dùng Xác nhận Trực quan

- **Giới hạn môi trường chạy công cụ Chrome DevTools tự động:** Khi tác nhân kiểm thử trình duyệt cố khởi chạy `chrome_devtools` MCP trên phiên hiện tại, công cụ báo lỗi:  
  `server name chrome_devtools failed to load: "npx" is not installed or not on PATH`  
  *(Nguyên nhân: Node.js/npx được cài đặt tại thư mục riêng `D:\T3` chưa thêm vào biến môi trường `PATH` hệ thống của Windows).*
- **Trạng thái trung thực:** Do đó, **kiểm thử tự động bên trong trình duyệt Chrome thực cho bản build V4 cuối cùng chưa tự chạy được qua MCP** (các phép kiểm tra ở Mục 1 & 2 đã xác minh toàn bộ backend SQLite, RBAC, HTTP cookie reload, 28 unit/integration tests và cú pháp 100% của bundle JS `NovaPop.html`).
- **Khuyến nghị kiểm tra trực quan 30 giây trên máy:** Mở trực tiếp **`http://localhost:3015`** bằng **Microsoft Edge** hoặc **Google Chrome**, nhấn `F12` → tab **Console** để xác nhận 0 lỗi WebGL/Console và kiểm tra FPS (ở bản V3 cùng lõi WebGL 2 trên máy này đo được **60–78 FPS** ở mức `4K Sắc nét`; nếu máy yếu hơn có thể hạ về mức **Thấp** hoặc **Trung bình** trong nút **Công cụ** để giữ 30–60 FPS).
