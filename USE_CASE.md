# Sơ đồ & Đặc tả Chức năng (Use Case) — NovaPop V4.0

Hệ thống kiểm tra phân quyền **RBAC 8 vai trò** tại máy chủ (`backend/auth.js` + `backend/api.js`) trước mọi thao tác đọc/ghi nhạy cảm.

---

## 1. Sơ đồ Use Case Tổng quan theo 8 Vai trò

```mermaid
flowchart LR
  Admin(("Quản trị viên"))
  CEO(("Tổng Giám đốc"))
  Sales(("NV Kinh doanh"))
  Acc(("NV Kế toán"))
  Wh(("NV Kho"))
  Prod(("NV Sản xuất"))
  HR(("NV Nhân sự"))
  Log(("NV Giao hàng"))

  UC_Auth["Đăng nhập / Đổi mật khẩu / Đăng xuất"]
  UC_Users["Quản lý User, Sao lưu, Khôi phục & Reset Demo"]
  UC_Dash["Xem Executive Dashboard, Báo cáo BI & Simulator"]
  UC_CRM["Quản lý CRM 8 bước, Đại lý & Phiếu CSKH"]
  UC_Ord["Tạo đơn hàng, Hủy đơn chờ & Demo 500 thùng"]
  UC_Inv["Kiểm kho Khu D, Nhập NVL BOM Khu C"]
  UC_Prod["Duyệt Lệnh SX, Chỉnh BOM & Bảo trì Thiết bị"]
  UC_Log["Điều phối Xe tải & Cập nhật Giao hàng"]
  UC_Acc["Lập Hóa đơn, Thu công nợ & Ghi Chi phí"]
  UC_HRM["Chấm công, Duyệt nghỉ phép (3D) & Tính lương"]
  UC_AI["Trao đổi 8 Multi-AI Agents & Chuyển nhiệm vụ"]
  UC_N8N["Cấu hình 5 Workflow n8n, Test & Retry"]
  UC_3D["Quan sát & Tương tác Digital Twin 3D"]

  Admin --> UC_Users & UC_Auth & UC_N8N & UC_Dash
  CEO --> UC_Dash & UC_Ord & UC_AI & UC_N8N & UC_3D & UC_HRM
  Sales --> UC_CRM & UC_Ord & UC_AI & UC_3D
  Acc --> UC_Acc & UC_Dash & UC_AI
  Wh --> UC_Inv & UC_3D & UC_AI
  Prod --> UC_Prod & UC_3D & UC_AI
  HR --> UC_HRM & UC_3D & UC_AI
  Log --> UC_Log & UC_3D & UC_AI
```

---

## 2. Ma trận Phân quyền Chi tiết (Server-side RBAC)

| Phân hệ / Use Case | Admin | Tổng GĐ | Kinh doanh | Kế toán | Kho | Sản xuất | Nhân sự | Giao hàng |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Digital Twin 3D & Thuyết trình | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Executive Dashboard & Tìm kiếm | ✔ | ✔ | Xem | Xem | Xem | Xem | Xem | Xem |
| Tạo / Hủy đơn chờ / Demo 500 thùng | ✔ | ✔ | ✔ | Xem | Xem | Xem | — | Xem |
| CRM Khách hàng, Đại lý, Khiếu nại | ✔ | ✔ | ✔ | Xem | — | — | — | — |
| Kho TP, Nhập NVL Khu C | ✔ | ✔ | Xem | Xem | ✔ | Xem | — | Xem |
| Lệnh SX, BOM, Bảo trì thiết bị | ✔ | ✔ | — | — | Xem | ✔ | — | — |
| Vận chuyển & Báo giao chậm | ✔ | ✔ | Xem | — | Xem | — | — | ✔ |
| Hóa đơn, Thu công nợ, Chi phí | ✔ | ✔ | — | ✔ | — | — | — | — |
| HRM Nghỉ phép (ẩn/hiện 3D) & Bảng lương | ✔ | ✔ | Tự nộp | Tự nộp | Tự nộp | Tự nộp | ✔ | Tự nộp |
| 8 Multi-AI Agents & Chuyển việc | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Trung tâm Hội nhập & 5 Workflow n8n | ✔ | ✔ | — | — | — | — | — | — |
| Business Simulator (8 kịch bản) | ✔ | ✔ | — | — | — | — | — | — |
| Quản lý Tài khoản, Khôi phục & Reset Demo | ✔ | — | — | — | — | — | — | — |

---

## 3. Đặc tả Các Use Case Trọng tâm

### UC-01: Xử lý Đơn hàng Xuyên suốt (bao gồm Kịch bản Demo 500 thùng)
- **Tác nhân:** NV Kinh doanh / Tổng Giám đốc (có sự hỗ trợ tự động từ MRP, Kho, Sản xuất, Logistics, Kế toán).
- **Tiền điều kiện:** Người dùng đã đăng nhập hợp lệ; số lượng đặt > 0.
- **Luồng chính:**
  1. Tạo đơn hàng mới (nhập đại lý, sản phẩm, số lượng) → sinh mã đơn duy nhất (`NP-xxxx`) ở bước `0/1`.
  2. Hệ thống tự đối chiếu tồn kho Khu D: nếu đủ hàng → bỏ qua sản xuất; nếu thiếu → tự động tính phần thiếu và sinh lệnh sản xuất `LSX-NP-xxxx` kèm kiểm tra định mức BOM Khu C.
  3. Quản lý phê duyệt sản xuất → Nhà máy Khu B chạy dây chuyền, trừ BOM Khu C và nhập phần thiếu vào Kho D.
  4. Kho D xuất đúng số lượng đặt (đảm bảo ràng buộc `qty >= 0`).
  5. Xe tải Khu E vận chuyển và hoàn tất giao hàng.
  6. Kế toán tự động lập hóa đơn `HD-NP-xxxx` (`UNIQUE(order_id)`), cập nhật doanh thu & công nợ, gửi sự kiện `order_delivered` sang n8n và cập nhật Executive Dashboard.
- **Ngoại lệ:** Từ chối số lượng ≤ 0 (`HTTP 400`); từ chối hủy đơn sau khi đã hoàn tất giao hàng (`HTTP 400`).

### UC-02: Duyệt Nghỉ phép HRM Đồng bộ 3D
- **Tác nhân:** NV Nhân sự / Quản trị viên / Tổng Giám đốc.
- **Luồng chính:** Nhân sự phê duyệt đơn nghỉ phép → CSDL cập nhật `employees.status = 'on_leave'` → API bootstrap trả danh sách `onLeaveActorIds` → Digital Twin 3D ẩn đúng nhân vật đó khỏi bàn làm việc cho đến khi chuyển lại `working`.

### UC-03: Giao tiếp Multi-AI Agent Có Xác nhận
- **Tác nhân:** Mọi người dùng đã đăng nhập.
- **Luồng chính:** Người dùng gửi câu hỏi cho 1 trong 8 AI Agent → AI đọc dữ liệu thật trong SQLite theo đúng phạm vi → trả lời kèm nhãn cơ chế (`Quy tắc + Naive Bayes cục bộ` hoặc `LLM API thực`). Nếu phát sinh thay đổi dữ liệu quan trọng, AI chỉ trả `draft` và chờ người dùng nhấn **Xác nhận** mới gọi `POST /api/ai/confirm`.
