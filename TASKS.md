# Theo dõi Tiến độ Nâng cấp — NOVAPOP V4.0 ENTERPRISE ULTIMATE

- **Trạng thái tổng thể:** **HOÀN THÀNH 8 / 8 GIAI ĐOẠN** (21/12/2026)
- **Máy chủ cục bộ đang chạy:** `http://localhost:3015` (SQLite: `data/novapop.db`)
- **Kiểm thử tự động (`npm test`):** `28 / 28 PASS` (`0 FAIL`) · **Build (`NovaPop.html`):** `2231 KiB` (0 lỗi cú pháp)

---

## Giai đoạn 1 — Phân tích Mã nguồn, Sao lưu V3 & Kiểm thử Nền `[HOÀN THÀNH]`
- [x] Kiểm tra môi trường Node.js `v26.14.0` (`D:\T3`) hỗ trợ sẵn `node:sqlite` (`DatabaseSync`).
- [x] Sao lưu sạch phiên bản V3.0 sang `NHOM15_LEHAIANH/NovaPop-AI-backup-v3` (giữ nguyên toàn bộ `SOURCE/`).
- [x] Chạy bộ kiểm thử nền V1–V3 (`21/21 PASS`).

## Giai đoạn 2 — CSDL SQLite 22+ Bảng, Backend, Đăng nhập & RBAC 8 Vai trò `[HOÀN THÀNH]`
- [x] Tạo `backend/db.js`: 22 bảng bắt buộc + 10 bảng mở rộng, khóa ngoại (`foreign_keys = ON`), giao dịch ACID (`WAL`), chặn tồn kho âm (`CHECK(qty >= 0)`), chặn trùng doanh thu (`UNIQUE(order_id)`).
- [x] Tạo `backend/auth.js`: Băm mật khẩu `scrypt` + muối 16 byte, phiên `HttpOnly` cookie / `X-Session-Token`, đổi mật khẩu, đăng xuất & kiểm tra quyền RBAC 8 vai trò phía máy chủ.
- [x] Nâng cấp `server.mjs`: Gắn `backend/api.js`, giữ cổng `http://127.0.0.1:3015`, giữ tương thích ngược `/api/n8n` V3 và `NovaPop.html`.

## Giai đoạn 3 — ERP 15 Phân hệ, CRM 8 Bước, HRM & Executive Dashboard `[HOÀN THÀNH]`
- [x] Hoàn thiện toàn bộ REST API ERP 15 phân hệ trong `backend/api.js` (kèm tìm kiếm, lọc, phân trang, kiểm toán `audit_logs`, chặn tồn âm, chặn hủy sau giao).
- [x] Xây dựng Executive Dashboard với 12 KPI thực từ SQLite, 4 biểu đồ động, bộ lọc Ngày/Tháng/Quý/Năm, xuất Excel/CSV/PDF.
- [x] Xây dựng CRM (phễu 8 bước, chiết khấu, hạn mức công nợ, rủi ro rời bỏ, tư vấn, phiếu khiếu nại) & HRM (40 nhân sự, ca làm, chấm công, phê duyệt nghỉ phép, bảng lương Excel).

## Giai đoạn 4 — Hội nhập Phần mềm, REST API & 5 Workflow n8n `[HOÀN THÀNH]`
- [x] Tạo `backend/n8n.js`: 5 workflow, 5 kênh cấu hình tùy chọn (Webhook, Gmail, Telegram, Google Sheets, Zalo OA), kiểm tra kết nối thật (không giả lập thành công), chống trùng lặp SHA-256, thử lại khi lỗi, Safe Mode bảo vệ kiểm thử, không lộ API Key ra Frontend.
- [x] Tạo 5 tệp JSON chuẩn Import vào n8n trong `n8n/01_tiep_nhan_don_hang.json` → `n8n/05_bao_cao_cuoi_ngay.json`.

## Giai đoạn 5 — 8 Multi-AI Agents & Business Simulator `[HOÀN THÀNH]`
- [x] Tạo `backend/ai_agents.js`: 8 AI Agent chuyên môn liên kết nhân vật 3D, chế độ cục bộ Quy tắc + Naive Bayes (miễn phí) + tùy chọn LLM API, bắt buộc xác nhận trước khi sửa dữ liệu, chuyển nhiệm vụ liên phòng ban.
- [x] Tạo `backend/simulator.js`: 8 tình huống mô phỏng khủng hoảng tách biệt 100% khỏi sổ vận hành (`simulator_runs`, `is_simulation = 1`), so sánh KPI Trước & Sau.

## Giai đoạn 6 — Đồng bộ Digital Twin 3D V4.0 `[HOÀN THÀNH]`
- [x] Tạo `src/world/digital_twin_v4.js`: Bản đồ nhiệt 7 khu 3D, đèn cảnh báo sự cố máy / thiếu tồn kho 3D, click phòng ban xem nhân sự & nhiệm vụ.
- [x] Nâng cấp `src/world/campus.js`, `src/world/camera.js`, `src/world/employees.js`, `src/world/index.js`: Thêm góc nhìn thứ nhất (`firstPerson` FPV), góc nhìn từ trên cao (`topDown`), đồng bộ ẩn/hiện nhân viên đang nghỉ phép HRM (`setOnLeaveActorIds`).

## Giai đoạn 7 — Giao diện UI/UX V4.0, Thuyết trình 3/5/10p & Demo 500 Thùng `[HOÀN THÀNH]`
- [x] Tạo `src/v4_enterprise.js` & tích hợp vào `src/template.html`, `src/style.css`, `src/main.js`.
- [x] Nâng cấp UI/UX: Sidebar thu gọn tối ưu `1366×768` & Full HD, Dark Mode / Light Mode, Tìm kiếm toàn cục, Chuông Thông báo thông minh, Màn hình đăng nhập 8 vai trò, Banner ghi rõ giới hạn bản HTML độc lập.
- [x] Nâng cấp Chế độ Thuyết trình: Chọn tốc độ **3 phút / 5 phút / 10 phút**, phụ đề tiếng Việt đồng bộ giọng AI & trình hướng dẫn **Demo 500 thùng** trên **1 mã đơn duy nhất**.

## Giai đoạn 8 — Kiểm thử Toàn diện, Chạy Server V4 & 13 Tài liệu Bàn giao `[HOÀN THÀNH]`
- [x] Mở rộng `tests/enterprise_v4.test.mjs`, chạy `npm run build` & `npm test` → **28 / 28 PASS**.
- [x] Khởi động lại máy chủ V4 SQLite trên `http://127.0.0.1:3015` và xác minh trực tiếp toàn bộ luồng HTTP + Cookie reload + Demo 500 thùng + đồng bộ 3D + n8n offline trung thực + Reset Demo.
- [x] Tạo đầy đủ **13 tài liệu bàn giao**: `README.md`, `HUONG_DAN_SU_DUNG.md`, `KIEN_TRUC_HE_THONG.md`, `ERD.md`, `USE_CASE.md`, `BPMN.md`, `API_DOCUMENTATION.md`, `HUONG_DAN_N8N.md`, `TEST_REPORT.md`, `KICH_BAN_THUYET_TRINH.md`, `CAU_HOI_PHAN_BIEN.md`, `CHANGELOG.md`, `DANH_SACH_CHUC_NANG.md`.
- [ ] *Ghi chú trung thực:* Kiểm thử tự động trên trình duyệt Chrome qua MCP `chrome_devtools` chưa thể chạy tự động do `npx` nằm trong `D:\T3` (ngoài `PATH` hệ thống); người dùng mở trực tiếp `http://localhost:3015` trên Chrome/Edge để quan sát trực quan và kiểm tra FPS/Console.
