# Lịch sử Nâng cấp (CHANGELOG) — NovaPop AI Office

---

## [V4.0 Enterprise Ultimate] — 2026-12-21

### Bổ sung mới (Nâng cấp toàn diện Enterprise + SQLite + Multi-AI + n8n)
- **Cơ sở dữ liệu SQLite cục bộ (`backend/db.js`, `data/novapop.db`):**
  - Chuyển dữ liệu nghiệp vụ từ `localStorage` sang SQLite (`node:sqlite`, `WAL`, `foreign_keys = ON`) với đầy đủ **22 bảng bắt buộc** + 10 bảng mở rộng.
  - Bổ sung giao dịch ACID, ràng buộc `CHECK(qty >= 0)` chống tồn kho âm, `UNIQUE(order_id)` chống ghi trùng doanh thu, công cụ sao lưu/khôi phục JSON, di chuyển dữ liệu từ V3 sang SQLite và nút đặt lại dữ liệu Demo riêng biệt.
- **Bảo mật & Phân quyền RBAC 8 vai trò (`backend/auth.js`):**
  - Màn hình đăng nhập chuyên nghiệp kèm 8 tài khoản mẫu (Admin, Tổng Giám đốc, Kinh doanh, Kế toán, Kho, Sản xuất, Nhân sự, Giao hàng).
  - Băm mật khẩu `scrypt` + muối ngẫu nhiên, phiên cookie `HttpOnly` / `X-Session-Token`, đổi mật khẩu, đăng xuất, kiểm tra quyền phía máy chủ và bảng `audit_logs`.
- **Executive Dashboard & ERP 15 Phân hệ (`backend/api.js`, `src/v4_enterprise.js`):**
  - 12 chỉ số KPI + 4 biểu đồ động + bộ lọc `Ngày / Tháng / Quý / Năm` + xuất Excel / CSV / In PDF.
  - Hoàn thiện 15 phân hệ ERP (Sản phẩm, Đơn hàng, Khách hàng, Đại lý, Nhà cung cấp, Nguyên liệu, Kho TP, Kế hoạch SX, BOM, Nhập/Xuất kho có phân trang, Vận chuyển, Hóa đơn, Chi phí, Công nợ, Bảo trì thiết bị).
- **CRM 8 giai đoạn & HRM đồng bộ 3D:**
  - CRM: quản lý Lead/Đại lý, phễu 8 bước, chiết khấu, hạn mức công nợ, rủi ro rời bỏ (`churn_risk`), lịch sử tư vấn & khiếu nại CSKH.
  - HRM: hồ sơ 40 nhân sự, ca làm việc, chấm công, phê duyệt nghỉ phép **đồng bộ ẩn/hiện trực tiếp trên Digital Twin 3D**, tính lương KPI & xuất Excel.
- **Đội ngũ 8 Multi-AI Agents (`backend/ai_agents.js`):**
  - 8 trợ lý chuyên môn liên kết nhân vật 3D, gắn nhãn rõ chế độ `Quy tắc + Naive Bayes cục bộ` (mặc định miễn phí) hoặc `LLM API thực` (tùy chọn), bắt buộc xác nhận trước khi thay đổi dữ liệu và hỗ trợ chuyển nhiệm vụ giữa các phòng ban.
- **Trung tâm Hội nhập & 5 Workflow n8n (`backend/n8n.js`, `n8n/*.json`):**
  - Tạo sẵn 5 tệp JSON import trực tiếp vào n8n (`01_tiep_nhan_don_hang.json` → `05_bao_cao_cuoi_ngay.json`), cấu hình 5 kênh tùy chọn (Webhook, Gmail, Telegram, Google Sheets, Zalo OA), kiểm tra kết nối thật, chống trùng lặp SHA-256, thử lại khi lỗi và chế độ Safe Mode.
- **Business Simulator (`backend/simulator.js`):**
  - 8 tình huống khủng hoảng kinh doanh với đề xuất AI, quyết định quản lý và bảng so sánh KPI Trước/Sau hoàn toàn tách biệt khỏi sổ vận hành.
- **Digital Twin 3D V4 (`src/world/digital_twin_v4.js`, `campus.js`, `camera.js`, `employees.js`):**
  - Thêm góc nhìn thứ nhất (`firstPerson` FPV), góc nhìn từ trên cao (`topDown`), Bản đồ nhiệt 7 khu (`Heatmap 3D`), Đèn cảnh báo sự cố máy / tồn kho thấp, click phòng ban xem nhiệm vụ và ẩn nhân sự đang nghỉ phép HRM.
- **UI/UX & Thuyết trình nâng cấp (`src/template.html`, `src/style.css`, `src/main.js`):**
  - Sidebar thu gọn tối ưu cho `1366×768` & Full HD, Dark Mode / Light Mode, Tìm kiếm toàn cục, Chuông Thông báo thông minh, Banner ghi rõ giới hạn khi mở tệp HTML độc lập.
  - Chế độ thuyết trình tùy chỉnh **3 phút / 5 phút / 10 phút** kèm phụ đề tiếng Việt & kịch bản **Demo 500 thùng** trên **1 mã đơn duy nhất**.
- **Bộ 13 Tài liệu Bàn giao đầy đủ & 28 bài kiểm thử tự động PASS 100%.**

---

## [V3.0 Smart Industrial Campus] — 2026-12-18 → 2026-12-21
- Mở rộng quy mô khuôn viên lên 120m × 90m (10.800 m²) với 7 phân khu độc lập (A–G), Tháp Trụ sở Tập đoàn 5 tầng xuyên kính có thang máy kính và sân bay trực thăng.
- Nâng cấp 40 nhân sự 3D (mô hình Chiikawa / Hachiware / Usagi), TGĐ Lê Hải Anh & Phó CT HĐQT Bùi Duy Khánh, 8 kịch bản họp công ty 40/40, 4 mùa Xuân–Hạ–Thu–Đông + mưa rào, trực thăng bay tuần tra, giọng lồng tiếng AI tiếng Việt & 17 phân cảnh tự trình bày.
- Bổ sung định mức nguyên liệu BOM Khu C, đối soát Webhook n8n V3 (`novapop_n8n_workflow.json`), In phiếu xuất kho VAT & Báo cáo BI.

## [V2.0 NovaPop AI Office] — Giai đoạn nâng cấp 3D
- Tách `scene.js` thành kiến trúc module, thuật toán tìm đường A*, 9 khu vực văn phòng–nhà máy–kho, 12 nhân viên có hoạt ảnh, dây chuyền sản xuất 4 hương vị, xe nâng, xe tải, chế độ ngày/đêm & 3 mức đồ họa.

## [V1.0 Khởi tạo]
- Ứng dụng ERP mini & văn phòng 3D cơ bản lưu dữ liệu bằng `localStorage`, trợ lý Naive Bayes cơ bản và kết nối `/api/n8n`.
