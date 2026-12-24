# Tài liệu REST API — NovaPop V4.0 Enterprise Ultimate

- **Base URL cục bộ:** `http://127.0.0.1:3015` (hoặc `http://localhost:3015`)
- **Định dạng:** `application/json; charset=utf-8`
- **Xác thực:** Cookie phiên `novapop_sid` (`HttpOnly; SameSite=Lax`) hoặc header `X-Session-Token: <token>` / `Authorization: Bearer <token>`.
- **Mã lỗi chuẩn:** `400` (dữ liệu không hợp lệ), `401` (chưa đăng nhập), `403` (không đủ quyền RBAC), `404` (không tìm thấy), `502` (mất kết nối n8n bên ngoài).

---

## 1. Xác thực & Quản lý Tài khoản

| Phương thức | Endpoint | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Công khai | Đăng nhập `{ username, password }` → trả `token`, cookie phiên & thông tin `user` |
| `GET` | `/api/auth/me` | Công khai | Kiểm tra phiên hiện tại + danh sách 8 tài khoản demo |
| `POST` | `/api/auth/logout` | Đã đăng nhập | Xóa phiên đăng nhập trong bảng `sessions` |
| `POST` | `/api/auth/change-password` | Đã đăng nhập | Đổi mật khẩu `{ currentPassword, newPassword }` |
| `GET` | `/api/users` | `users:read` (Admin) | Danh sách tài khoản và vai trò RBAC |
| `POST` | `/api/users` | `users:write` (Admin) | Tạo tài khoản người dùng mới |

---

## 2. Executive Dashboard, Tìm kiếm & Thông báo

| Phương thức | Endpoint | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard?range=day\|month\|quarter\|year` | `dashboard:read` | Trả 12 KPI, 4 bộ dữ liệu biểu đồ, bản đồ nhiệt 7 khu và danh sách cảnh báo |
| `GET` | `/api/erp/bootstrap` | Đã đăng nhập | Tải dữ liệu tổng hợp ban đầu (ERP + 40 NV + Thông báo + Dashboard) |
| `GET` | `/api/search?q=<từ_khóa>` | Đã đăng nhập | Tìm kiếm toàn hệ thống qua Đơn hàng, Khách hàng, Sản phẩm, Nhân sự, Nguyên liệu, Hóa đơn |
| `GET` | `/api/notifications` | Đã đăng nhập | Danh sách thông báo & số lượng chưa đọc |
| `POST` | `/api/notifications/:id/read` | Đã đăng nhập | Đánh dấu 1 thông báo đã đọc |
| `POST` | `/api/notifications/read-all` | Đã đăng nhập | Đánh dấu tất cả thông báo đã đọc |
| `GET` | `/api/audit` | `audit:read` | Nhật ký thao tác kiểm toán (`audit_logs`) |

---

## 3. Phân hệ ERP (15 Phân hệ)

| Phương thức | Endpoint | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/orders` | `orders:read` | Danh sách đơn hàng (hỗ trợ lọc trạng thái, tìm kiếm) |
| `POST` | `/api/orders` | `orders:write` | Tạo đơn hàng mới `{ customer_id, product_id, qty }` (kiểm tra `qty > 0`, tự tính thiếu kho & LSX) |
| `POST` | `/api/orders/demo-500` | `orders:write` | Tạo đơn Demo 500 thùng chuẩn trên 1 mã đơn duy nhất |
| `POST` | `/api/orders/:id/advance` | `orders:write` | Chuyển tiến độ đơn (`targetStage: 1..6`), chạy ACID: sản xuất + trừ BOM + xuất kho + giao hàng + lập hóa đơn không trùng |
| `POST` | `/api/orders/:id/cancel` | `orders:write` | Hủy đơn chưa hoàn tất (chặn hủy đơn đã giao) |
| `GET` / `POST` | `/api/products` | `products:*` | Danh sách & thêm sản phẩm mới |
| `GET` / `POST` | `/api/suppliers` | `suppliers:*` | Danh sách & thêm nhà cung cấp Khu C |
| `POST` | `/api/materials/:id/restock` | `materials:write` | Nhập kho nguyên vật liệu `{ qty }` + tự ghi sổ giao dịch & chi phí |
| `GET` / `PUT` | `/api/bom` | `bom:*` | Xem và cập nhật định mức BOM `{ id, qty_per_case }` |
| `POST` | `/api/production/:id/approve` | `production:write` | Phê duyệt lệnh sản xuất |
| `PUT` | `/api/maintenance/:id` | `maintenance:write` | Cập nhật trạng thái thiết bị (`operational` / `maintenance_due` / `fault`) → đồng bộ đèn 3D |
| `PUT` | `/api/deliveries/:id` | `deliveries:write` | Cập nhật trạng thái giao hàng (`delayed` kèm `delay_reason` tự tạo thông báo) |
| `POST` | `/api/invoices/:id/pay` | `payments:write` | Ghi nhận thanh toán hóa đơn `{ amount }` |
| `POST` | `/api/expenses` | `expenses:write` | Ghi nhận chi phí vận hành `{ category, description, amount }` |

---

## 4. Phân hệ CRM & HRM

| Phương thức | Endpoint | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/crm/overview` | `customers:read` | Tổng quan khách hàng/đại lý, lịch sử tư vấn & phiếu khiếu nại |
| `POST` / `PUT` | `/api/customers` / `/api/customers/:id` | `customers:write` | Thêm hồ sơ CRM hoặc chuyển bước trong quy trình 8 giai đoạn |
| `POST` | `/api/crm/activities` | `customers:write` | Ghi nhận lịch sử tư vấn, gọi điện, chăm sóc khách hàng |
| `POST` / `PUT` | `/api/crm/tickets` / `/api/crm/tickets/:id` | `customers:write` | Tạo hoặc đóng phiếu phản hồi / khiếu nại |
| `GET` | `/api/hrm/overview` | `employees:read` | Hồ sơ 40 nhân sự, phòng ban, chấm công, đơn nghỉ phép & bảng lương |
| `PUT` | `/api/employees/:id` | `employees:write` | Cập nhật ca làm, KPI hoặc trạng thái nghỉ phép (`on_leave` / `working`) |
| `POST` | `/api/hrm/attendance` | `attendance:write` | Ghi nhận chấm công theo ngày |
| `POST` | `/api/hrm/leaves` | `leaves:request` | Gửi đơn xin nghỉ phép |
| `POST` | `/api/hrm/leaves/:id/decision` | `leaves:approve` | Duyệt / từ chối nghỉ phép (tự đồng bộ trạng thái ẩn/hiện trên 3D) |
| `POST` | `/api/hrm/payroll/generate` | `payroll:write` | Tính bảng lương tháng cho toàn bộ 40 nhân sự |

---

## 5. Multi-AI Agent, Hội nhập n8n, Simulator & Hệ thống

| Phương thức | Endpoint | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/ai/agents` | `ai:use` | Danh sách 8 AI Agent, nhiệm vụ & lịch sử hỏi đáp |
| `POST` | `/api/ai/chat` | `ai:use` | Trò chuyện với 1 trong 8 AI Agent `{ agentCode, prompt, externalApi? }` |
| `POST` | `/api/ai/confirm` | `ai:use` | Xác nhận thực thi đề xuất thay đổi dữ liệu của AI `{ draft }` |
| `POST` | `/api/ai/tasks/transfer` | `ai:use` | Chuyển nhiệm vụ từ phòng ban AI này sang phòng ban khác |
| `PUT` | `/api/ai/tasks/:id` | `ai:use` | Đánh dấu hoàn thành nhiệm vụ AI |
| `GET` | `/api/integrations` | `integrations:read` | Danh sách 5 Workflow n8n, 5 kênh cấu hình & nhật ký gửi/nhận |
| `PUT` | `/api/integrations/config/:channel` | `integrations:write` | Lưu URL, trạng thái bật, Safe Mode & secret (server-side) |
| `POST` | `/api/integrations/test/:channel` | `integrations:write` | Kiểm tra kết nối thực tế tới kênh cấu hình |
| `POST` | `/api/integrations/dispatch` | `integrations:write` | Gửi sự kiện workflow (chống trùng bằng `idempotencyKey`) |
| `POST` | `/api/integrations/logs/:id/retry` | `integrations:write` | Thử gửi lại bản ghi nhật ký bị lỗi |
| `POST` | `/api/n8n` | Tương thích V3 | Chuyển tiếp sự kiện giao hàng đơn V3 tới Webhook n8n cục bộ `:5678` |
| `GET` / `POST` | `/api/simulator` / `/api/simulator/run` | `simulator:use` | Xem & chạy 8 kịch bản Business Simulator tách biệt dữ liệu vận hành |
| `GET` | `/api/system/backup` | `system:backup` | Xuất toàn bộ dữ liệu SQLite dạng JSON |
| `POST` | `/api/system/restore` | `system:restore` (Admin) | Khôi phục SQLite từ bản sao lưu JSON |
| `POST` | `/api/system/migrate-legacy` | `system:backup` | Chuyển đơn hàng & đại lý từ `localStorage` V3 sang SQLite V4 |
| `POST` | `/api/system/reset-demo` | `system:reset` (Admin) | Đặt lại CSDL về bộ dữ liệu Demo chuẩn phục vụ thuyết trình |
