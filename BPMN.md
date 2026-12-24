# Quy trình Nghiệp vụ Chuẩn (BPMN) — NovaPop V4.0

Tài liệu mô hình hóa hai quy trình cốt lõi của đồ án:
1. Quy trình hội nhập khép kín **CRM → ERP → MRP → Kho → Logistics → Kế toán → n8n → AI CEO** (kịch bản Demo 500 thùng trên 1 mã đơn duy nhất).
2. Quy trình vận hành **Hội nhập n8n chống trùng lặp & xử lý lỗi mất kết nối**.

---

## 1. Quy trình Xuyên suốt Đơn hàng 500 Thùng (Swimlane BPMN)

```mermaid
flowchart TD
  Start(("Bắt đầu: Khách đặt 500 thùng")) --> S1["[CRM / Kinh doanh]\nTiếp nhận & tạo 1 mã đơn duy nhất NP-xxxx"]
  S1 --> S2["[AI Kho & ERP]\nKiểm tra tồn kho thành phẩm Khu D"]
  S2 --> G1{"Đủ tồn kho?"}

  G1 -- "Không (Thiếu hàng theo mẫu)" --> S3["[MRP / BOM Khu C]\nTính nhu cầu Vỏ lon, Đường, Hương liệu, CO2, Thùng"]
  S3 --> S4["[Quản lý Sản xuất]\nPhê duyệt Lệnh Sản xuất LSX-NP-xxxx"]
  S4 --> S5["[Nhà máy 3D Khu B]\nChạy dây chuyền · Trừ BOM Khu C · Nhập phần thiếu vào Kho D"]
  S5 --> S6

  G1 -- "Có (Đủ hàng)" --> S6["[Kho Thành phẩm Khu D]\nXuất 500 thùng (ràng buộc qty >= 0)"]
  S6 --> S7["[Logistics Khu E]\nXe tải 65C-150.26 giao hàng tới Đại lý"]
  S7 --> S8["[Kế toán SQLite]\nLập HĐ HD-NP-xxxx (UNIQUE order_id) · Cập nhật Doanh thu & Công nợ"]
  S8 --> S9["[Hội nhập n8n]\nGửi sự kiện order_delivered (Idempotency Key)"]
  S9 --> S10["[Executive Dashboard & AI TGĐ]\nCập nhật 12 KPI & Tổng hợp báo cáo điều hành"]
  S10 --> End(("Kết thúc quy trình"))
```

---

## 2. Quy trình Hội nhập n8n & Phục hồi Lỗi Kết nối

```mermaid
flowchart LR
  Ev["Sự kiện ERP\n(Đơn mới / Tồn thấp / Giao hàng /\nNhắc nợ / Báo cáo ngày)"] --> Hash["Sinh khóa chống trùng\nSHA-256 Idempotency Key"]
  Hash --> CheckDup{"Khóa đã gửi\nthành công trước đó?"}
  CheckDup -- "Có" --> Skip["Bỏ qua gửi trùng\n(deduplicated: true)"]
  CheckDup -- "Chưa" --> Safe{"Kênh ngoài & bật\nSafe Mode?"}
  Safe -- "Có" --> LogSafe["Ghi nhật ký Safe Mode\n(không gửi ra người thật)"]
  Safe -- "Không" --> Call["Gửi HTTP POST thật\ntới n8n (:5678)"]
  Call --> Res{"Nhận HTTP 2xx\ntừ n8n?"}
  Res -- "Có" --> Ok["Cập nhật integration_logs\nstatus = success"]
  Res -- "Không / ECONNREFUSED" --> Fail["Ghi nhận thật status = failed\n+ Tạo Thông báo cảnh báo"]
  Fail --> Retry["Người dùng bật n8n &\nbấm nút Thử lại (Retry)"]
  Retry --> Call
```

---

## 3. Quy trình Chăm sóc Khách hàng CRM (8 Giai đoạn)

`1. Khách hàng tiềm năng (lead)` → `2. Tư vấn (consulting)` → `3. Báo giá (quoted)` → `4. Xác nhận đơn hàng (ordered)` → `5. Sản xuất (producing)` → `6. Giao hàng (delivering)` → `7. Thanh toán (paid)` → `8. Chăm sóc sau bán hàng (aftercare)`.

---

## 4. Quy trình Nghỉ phép & Tính lương HRM Đồng bộ 3D

1. Nhân viên hoặc phòng Nhân sự tạo đơn nghỉ phép (`POST /api/hrm/leaves`) → sinh thông báo gửi phòng Nhân sự.
2. Phòng Nhân sự phê duyệt (`approved`) → `employees.status` chuyển thành `on_leave` → mô hình Digital Twin 3D ẩn nhân vật khỏi vị trí làm việc.
3. Cuối tháng, phòng Nhân sự bấm **Tính lại Bảng lương** (`POST /api/hrm/payroll/generate`) → hệ thống tính `net_salary = base_salary + allowance + thưởng_KPI - khấu_trừ` cho toàn bộ 40 nhân sự và hỗ trợ xuất Excel.
