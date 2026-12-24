# Hướng dẫn Kết nối & Tự động hóa n8n — NovaPop V4.0

Hội nhập phần mềm thông qua **REST API + Webhook n8n** là trọng tâm của môn học *Hội nhập và Quản trị phần mềm doanh nghiệp*. NovaPop V4.0 cung cấp sẵn **5 tệp Workflow JSON** trong thư mục `n8n/` sẵn sàng import trực tiếp vào n8n cục bộ.

---

## 1. Danh sách 5 Workflow n8n Đi kèm

| STT | Tệp JSON (trong thư mục `n8n/`) | Webhook Path | Mục đích Nghiệp vụ |
| :-: | :--- | :--- | :--- |
| 1 | `n8n/01_tiep_nhan_don_hang.json` | `/webhook/novapop-don-hang-moi` | Tiếp nhận đơn hàng mới từ ERP, chuẩn hóa chứng từ & phân nhánh thông báo |
| 2 | `n8n/02_canh_bao_ton_kho.json` | `/webhook/novapop-canh-bao-ton-kho` | Phát cảnh báo khẩn khi thành phẩm Khu D hoặc nguyên liệu BOM Khu C dưới ngưỡng |
| 3 | `n8n/03_thong_bao_giao_hang.json` | `/webhook/novapop-giao-hang` | Xác nhận giao hàng thành công, hạch toán doanh thu/công nợ & phản hồi về ERP |
| 4 | `n8n/04_nhac_nho_cong_no.json` | `/webhook/novapop-nhac-cong-no` | Tổng hợp các hóa đơn đến hạn/quá hạn để gửi nhắc thanh toán tới đại lý |
| 5 | `n8n/05_bao_cao_cuoi_ngay.json` | `/webhook/novapop-bao-cao-ngay` | Tổng hợp doanh thu, đơn hàng, lợi nhuận cuối ngày gửi Ban Giám đốc |

> Ngoài ra tệp `novapop_n8n_workflow.json` của phiên bản V3 vẫn được giữ nguyên để đảm bảo tương thích ngược với API `/api/n8n`.

---

## 2. Các Bước Cài đặt & Import vào n8n Cục bộ

### Bước 1: Khởi chạy n8n trên máy cục bộ (cổng 5678)
```powershell
npx n8n
```
Sau khi khởi động, mở trình duyệt tại **`http://localhost:5678`**.

### Bước 2: Import 5 Workflow JSON
1. Trong giao diện n8n, nhấn **Workflows → Add workflow → Menu (⋯) → Import from File**.
2. Lần lượt chọn 5 tệp trong thư mục `NovaPop-AI/n8n/`:
   - `01_tiep_nhan_don_hang.json`
   - `02_canh_bao_ton_kho.json`
   - `03_thong_bao_giao_hang.json`
   - `04_nhac_nho_cong_no.json`
   - `05_bao_cao_cuoi_ngay.json`
3. Bật công tắc **Active** (màu xanh) cho từng workflow muốn chạy thật.

### Bước 3: Kiểm tra Kết nối từ NovaPop V4.0
1. Đăng nhập vào `http://localhost:3015` (tài khoản `ceo` hoặc `admin`).
2. Vào mục **Hội nhập & n8n** trên Sidebar.
3. Trong bảng **Cấu hình 5 Kênh Hội nhập Tùy chọn**, nhấn **Kiểm tra kết nối** ở dòng **Webhook n8n Cục bộ (:5678)** → hệ thống gửi HTTP POST thật và hiển thị phản hồi thực tế.
4. Nhấn **Chạy thử thật tới n8n** trên từng workflow để kiểm chứng luồng dữ liệu.

---

## 3. Cấu hình Các Kênh Tùy chọn (Gmail, Telegram, Google Sheets, Zalo OA)

Các kênh bên ngoài được tích hợp theo cơ chế an toàn:
1. **Không lưu API Key trong mã nguồn Frontend:** Mọi mã bí mật (Bot Token, OAuth secret, Webhook Secret) được gửi lên server và lưu trong bảng `integration_configs` của SQLite (`data/novapop.db`); API trả về trình duyệt chỉ hiện cờ `has_secret: true/false`.
2. **Chế độ An toàn (`Safe Mode`):** Được **BẬT MẶC ĐỊNH** cho cả 4 kênh Gmail, Telegram Bot, Google Sheets, Zalo OA. Khi kiểm thử hoặc bảo vệ đồ án, Safe Mode ghi nhật ký kiểm thử hợp lệ mà **không gửi email/tin nhắn thật** ra ngoài làm phiền khách hàng.
3. Khi muốn gửi thật ra kênh bên ngoài (ví dụ Gmail hoặc Telegram qua n8n):
   - Gắn node Gmail / Telegram / Google Sheets / HTTP Request Zalo OA vào sau node xử lý trong tệp workflow n8n tương ứng.
   - Nhập URL Webhook tương ứng tại màn hình **Hội nhập & n8n**, tắt **Safe Mode** cho kênh đó và nhấn **Lưu → Kiểm tra kết nối**.

---

## 4. Cơ chế Đảm bảo Độ tin cậy (Idempotency & Retry)

- **Không bao giờ báo thành công giả:** Khi n8n chưa chạy hoặc tắt cổng `5678`, NovaPop ghi nhận trung thực `status = failed` kèm mã lỗi thật (ví dụ `fetch failed` / `ECONNREFUSED`) và tự động đẩy cảnh báo lên Chuông Thông báo.
- **Chống xử lý trùng lặp:** Mỗi lần gửi sinh khóa băm `SHA-256` (`idempotency_key`) từ `(workflowCode, channel, orderId, payload)`. Nếu sự kiện đã gửi `success` trước đó, lần gửi lặp sẽ trả `deduplicated: true` mà không tạo chứng từ trùng.
- **Thử lại khi có kết nối trở lại:** Sau khi bật n8n, chỉ cần nhấn nút **Thử lại** trên dòng nhật ký lỗi trong bảng **Nhật ký Gửi / Nhận Hội nhập** — hệ thống gửi lại đúng payload ban đầu và tăng `retry_count`.
