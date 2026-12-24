# Kiến trúc Hệ thống NovaPop V4.0 Enterprise Ultimate

Tài liệu mô tả kiến trúc phân tầng, luồng đồng bộ dữ liệu giữa nghiệp vụ ERP/CRM/HRM và mô hình Digital Twin 3D, cùng kiến trúc hội nhập n8n.

---

## 1. Sơ đồ Kiến trúc Tổng thể

```mermaid
flowchart TB
  subgraph Client["Trình duyệt Web (Chrome / Edge · WebGL 2)"]
    UI["Giao diện V4.0 (Sidebar, Dark/Light, Search, Thông báo)"]
    V4Mod["Module Enterprise V4 (Dashboard, ERP 15, CRM, HRM, AI, n8n, Simulator)"]
    Twin3D["Digital Twin 3D (Three.js · 15 Module trong src/world/)"]
    Voice["Động cơ Giọng AI Tiếng Việt + 17-Slide Thuyết trình"]
    UI --> V4Mod
    V4Mod <--> Twin3D
    UI --> Voice
  end

  subgraph Server["Máy chủ Node.js Cục bộ (server.mjs · localhost:3015)"]
    Auth["Lớp Bảo mật & RBAC 8 vai trò (backend/auth.js · scrypt)"]
    API["REST API Gateway (backend/api.js · 40+ endpoints)"]
    AI["8 Multi-AI Agents (backend/ai_agents.js · Rules/Naive Bayes + LLM tùy chọn)"]
    Sim["Business Simulator (backend/simulator.js · Read-only baseline)"]
    Int["Integration Engine (backend/n8n.js · Idempotency + Retry + Safe Mode)"]
    DB[("CSDL SQLite WAL (data/novapop.db · 22+ bảng · FK & CHECK)")]

    API --> Auth
    API --> DB
    API --> AI
    API --> Sim
    API --> Int
    AI --> DB
    Sim -. "Chỉ đọc nền KPI" .-> DB
    Int --> DB
  end

  subgraph External["Hệ sinh thái Hội nhập (Tùy chọn cấu hình)"]
    N8N["n8n Automation Engine (:5678 · 5 Workflow JSON)"]
    ExtSvc["Gmail · Telegram Bot · Google Sheets · Zalo OA · Webhook"]
    N8N --> ExtSvc
  end

  V4Mod <-->|"HTTP JSON + Cookie/Token"| API
  Int <-->|"HTTP POST / Webhook thật"| N8N
```

---

## 2. Phân tầng Kỹ thuật

### 2.1 Tầng Trình diễn & Digital Twin 3D (`src/`)
- **Đóng gói cục bộ (`build.mjs`):** Sử dụng `esbuild` gom toàn bộ mã nguồn ES Module, Three.js, font chữ Inter nội bộ và giao diện thành 1 tệp `NovaPop.html` không phụ thuộc CDN ngoài Internet.
- **Kiến trúc Module 3D (`src/world/`):** Không dồn vào một file duy nhất mà tách rõ trách nhiệm:
  - `campus.js`: Quy hoạch tọa độ 120m × 90m, 7 phân khu A–G, 17 preset camera (gồm `firstPerson` & `topDown`).
  - `buildings.js`, `office.js`, `office_tower.js`: Tòa nhà công nghiệp & Tháp Trụ sở 5 tầng có thang máy kính, sân bay trực thăng.
  - `factory.js`, `warehouse.js`, `logistics.js`, `vehicles.js`: Nhà máy 3 dây chuyền + 2 robot, kho kệ 4 tầng đồng bộ tồn kho, 2 xe nâng, 4 xe tải.
  - `employees.js`, `navigation_campus.js`: 40 nhân sự 3D tìm đường A*, 8 kịch bản họp công ty, hàm `setOnLeaveActorIds()` đồng bộ HRM.
  - `digital_twin_v4.js`: Bản đồ nhiệt 7 khu, đèn cảnh báo sự cố máy / thiếu tồn kho 3D và lớp tương tác click phòng ban.
  - `lighting.js`, `weather.js`, `camera.js`, `textures.js`, `index.js`: Ánh sáng ngày/đêm, 4 mùa + mưa, điều khiển camera mượt & tối ưu 30–60 FPS (3 mức đồ họa Thấp / Trung bình / Cao-4K).

### 2.2 Tầng Nghiệp vụ & Bảo mật (`backend/`)
- **`backend/auth.js`:** Băm mật khẩu bằng `crypto.scryptSync` (16-byte random salt, so sánh `timingSafeEqual`), lưu phiên trong bảng `sessions` (hết hạn 7 ngày), gắn cookie `HttpOnly; SameSite=Lax`, kiểm tra quyền `hasPermission(user, scope)` tại mọi endpoint.
- **`backend/db.js`:** Khởi tạo SQLite qua module chuẩn `node:sqlite` (`DatabaseSync`), bật `PRAGMA foreign_keys = ON` và `PRAGMA journal_mode = WAL`, cung cấp `withTransaction(db, fn)` cho các thao tác nhiều bước (xuất kho + sản xuất + lập hóa đơn) nhằm đảm bảo tính nguyên tử ACID.
- **`backend/api.js`:** Cung cấp REST API đồng nhất cho toàn bộ ERP 15 phân hệ, CRM, HRM, Dashboard, Multi-AI Agent, n8n, Simulator, Global Search, Notifications, Audit Logs, Backup/Restore & Legacy Migration.

### 2.3 Tầng Hội nhập & Tự động hóa (`backend/n8n.js` + `n8n/`)
- Giữ nguyên khả năng tương thích ngược với endpoint `/api/n8n` của V3.
- Mở rộng thành trung tâm hội nhập 5 Workflow chuẩn với:
  - **Idempotency Key (SHA-256):** Chống gửi trùng lặp sự kiện trên cùng một đơn hàng / nghiệp vụ.
  - **Nhật ký thật (`integration_logs`):** Lưu `pending` → cập nhật `success` hoặc `failed` dựa trên mã phản hồi HTTP thực tế, kèm `retry_count` và nút **Thử lại**.
  - **Bảo mật khóa:** Secret/API Key lưu server-side trong bảng `integration_configs`, không trả về frontend (chỉ trả cờ `has_secret`).
  - **Safe Mode:** Bật mặc định để chặn gửi thông báo ra người thật trong quá trình kiểm thử đồ án.

---

## 3. Cơ chế Đồng bộ Nghiệp vụ ↔ Digital Twin 3D

| Sự kiện Nghiệp vụ (SQLite / API) | Phản hồi trực quan trên Digital Twin 3D |
| :--- | :--- |
| Tạo đơn hàng mới / Chạy Demo 500 thùng | Tăng chỉ số nhiệt Khu A & Khu B, nhân viên kinh doanh nhận việc, nhà máy nhận lệnh SX nếu thiếu hàng |
| Duyệt lệnh sản xuất & sản xuất | 3 dây chuyền Khu B vận hành, 2 robot gắp thùng, trừ định mức BOM Khu C, nhập thành phẩm lên kệ Khu D |
| Tồn kho TP Khu D hoặc NVL Khu C dưới ngưỡng | Tự động bật **đèn cảnh báo 3D nhấp nháy** tại Khu D / Khu C + hiện thông báo trên Chuông |
| Thiết bị sản xuất báo lỗi (`fault`) | Tự động bật **đèn cảnh báo đỏ nhấp nháy** phía trên Nhà máy Khu B |
| HRM duyệt **Nghỉ phép** cho nhân viên | Hàm `setOnLeaveActorIds()` ẩn nhân vật đó khỏi bàn làm việc 3D cho tới khi quay lại làm việc |
| Hoàn tất giao hàng & lập hóa đơn | Xe tải Khu E hoàn thành chuyến, Dashboard 3D & Executive Dashboard cập nhật doanh thu/công nợ, ghi sự kiện n8n |
