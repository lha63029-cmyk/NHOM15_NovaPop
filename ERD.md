# Sơ đồ Cơ sở Dữ liệu SQLite (ERD) — NovaPop V4.0

Hệ thống sử dụng **SQLite** cục bộ (`data/novapop.db`, chế độ `WAL`, bật `PRAGMA foreign_keys = ON`) gồm **22 bảng nghiệp vụ bắt buộc** và **10 bảng hỗ trợ chuyên sâu** (tổng cộng 32 bảng).

---

## 1. Sơ đồ Quan hệ Thực thể (Mermaid `erDiagram`)

```mermaid
erDiagram
  roles ||--o{ users : "gán vai trò"
  employees ||--o| users : "liên kết tài khoản"
  departments ||--o{ employees : "quản lý nhân sự"
  users ||--o{ sessions : "phiên đăng nhập"

  customers ||--o{ orders : "đặt hàng"
  customers ||--o{ crm_activities : "lịch sử tư vấn"
  customers ||--o{ crm_tickets : "khiếu nại CSKH"
  orders ||--|{ order_items : "gồm chi tiết"
  products ||--o{ order_items : "sản phẩm"
  products ||--|| inventory : "tồn kho Khu D"

  suppliers ||--o{ materials : "cung cấp NVL"
  products ||--o{ bom_items : "định mức BOM"
  materials ||--o{ bom_items : "thành phần BOM"

  orders ||--o{ production_orders : "lệnh sản xuất"
  products ||--o{ production_orders : "sản xuất"
  orders ||--o{ deliveries : "chuyến giao hàng"
  employees ||--o{ deliveries : "tài xế phụ trách"

  orders ||--o| invoices : "lập hóa đơn (UNIQUE)"
  customers ||--o{ invoices : "chủ nợ"
  invoices ||--o{ payments : "lần thanh toán"
  departments ||--o{ expenses : "phát sinh chi phí"

  products ||--o{ inventory_transactions : "biến động TP"
  materials ||--o{ inventory_transactions : "biến động NVL"

  employees ||--o{ attendance : "chấm công"
  employees ||--o{ leave_requests : "đơn nghỉ phép"
  employees ||--o{ payroll : "bảng lương"

  users ||--o{ audit_logs : "nhật ký kiểm toán"
```

---

## 2. Danh mục 22 Bảng Bắt buộc & Ràng buộc Toàn vẹn

| STT | Tên bảng | Khóa chính | Khóa ngoại & Ràng buộc nổi bật | Mục đích |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `roles` | `id` | `code UNIQUE` | 8 vai trò RBAC + danh sách quyền JSON |
| 2 | `users` | `id` | `username UNIQUE`, FK `role_id`, `employee_id` | Tài khoản đăng nhập, mật khẩu `scrypt` (`password_hash`, `password_salt`) |
| 3 | `departments` | `id` | `code UNIQUE` | 10 phòng ban gắn mã phân khu 3D (`zone_code`) |
| 4 | `employees` | `id` | `emp_code UNIQUE`, FK `department_id` | 40 nhân sự đồng bộ `actor_id` trên 3D, ca làm, lương CB, KPI, `status` (`working`/`on_leave`) |
| 5 | `customers` | `id` | `code UNIQUE` | Hồ sơ Đại lý, Khách B2B, Lead CRM, chiết khấu, hạn mức công nợ, `churn_risk` |
| 6 | `suppliers` | `id` | `code UNIQUE` | Nhà cung cấp nguyên vật liệu Khu C |
| 7 | `products` | `id` | `code UNIQUE`, `CHECK(unit_price > 0)` | Danh mục sản phẩm NovaPop (giá bán, giá vốn, màu nhận diện) |
| 8 | `materials` | `id` | `code UNIQUE`, FK `supplier_id`, `CHECK(stock >= 0)` | Nguyên vật liệu BOM Khu C (chặn tồn âm) |
| 9 | `inventory` | `id` | FK `product_id UNIQUE`, **`CHECK(qty >= 0)`** | Tồn kho thành phẩm Khu D theo mã kệ (`A01–D02`), chặn xuất âm kho ở mức CSDL |
| 10 | `orders` | `id` (`NP-...`) | FK `customer_id`, `created_by`, `CHECK(total_amount >= 0)` | Đơn hàng theo 7 trạng thái (`0..6`, `7=hủy`) |
| 11 | `order_items` | `id` | FK `order_id`, `product_id`, `CHECK(qty > 0)` | Chi tiết mặt hàng, số lượng, đơn giá, thành tiền |
| 12 | `inventory_transactions` | `id` | FK `product_id`, `material_id`, `created_by` | Nhật ký nhập/xuất kho thành phẩm & nguyên liệu |
| 13 | `production_orders` | `id` | `code UNIQUE`, FK `order_id`, `product_id`, `approved_by` | Lệnh sản xuất Khu B gắn với đơn thiếu hàng |
| 14 | `deliveries` | `id` | `code UNIQUE`, FK `order_id`, `driver_employee_id` | Điều phối giao hàng Khu E, biển số, trạng thái giao chậm |
| 15 | `invoices` | `id` | `invoice_no UNIQUE`, **`order_id UNIQUE`**, FK `customer_id` | Hóa đơn VAT — ràng buộc `UNIQUE(order_id)` ngăn ghi nhận doanh thu trùng lặp |
| 16 | `payments` | `id` | FK `invoice_id`, `recorded_by`, `CHECK(amount > 0)` | Lịch sử thu tiền theo từng hóa đơn |
| 17 | `expenses` | `id` | FK `department_id`, `created_by`, `CHECK(amount >= 0)` | Quản lý chi phí vận hành theo phòng ban |
| 18 | `attendance` | `id` | `UNIQUE(employee_id, work_date)`, FK `employee_id` | Chấm công theo ngày, ca làm việc, giờ vào/ra |
| 19 | `payroll` | `id` | `UNIQUE(employee_id, period)`, FK `employee_id` | Bảng lương theo kỳ (CB + phụ cấp + thưởng KPI − khấu trừ) |
| 20 | `notifications` | `id` | `level IN ('info','success','warning','urgent')` | Trung tâm thông báo thông minh dẫn tới đúng màn hình xử lý |
| 21 | `audit_logs` | `id` | FK `user_id` | Nhật ký thao tác kiểm toán toàn hệ thống |
| 22 | `integration_logs` | `id` | `idempotency_key UNIQUE` | Nhật ký gửi/nhận n8n & kênh ngoài (chống trùng, số lần thử lại) |

### 10 Bảng Mở rộng Hỗ trợ Chuyên sâu
- `sessions`: Quản lý phiên đăng nhập & thời hạn token.
- `bom_items`: Định mức nguyên vật liệu theo từng sản phẩm (`UNIQUE(product_id, material_id)`).
- `leave_requests`: Đăng ký & phê duyệt nghỉ phép đồng bộ trạng thái 3D.
- `equipment_maintenance`: Trạng thái thiết bị sản xuất kích hoạt đèn cảnh báo 3D.
- `crm_activities`, `crm_tickets`: Lịch sử tư vấn, chăm sóc và khiếu nại khách hàng.
- `integration_configs`: Cấu hình URL, Safe Mode và secret (lưu server-side) cho 5 kênh hội nhập.
- `ai_tasks`, `ai_history`: Hàng đợi nhiệm vụ liên phòng ban và lịch sử hội thoại 8 Multi-AI Agents.
- `simulator_runs`: Lưu riêng kết quả 8 kịch bản Business Simulator (`is_simulation = 1`), tách biệt khỏi sổ vận hành.
