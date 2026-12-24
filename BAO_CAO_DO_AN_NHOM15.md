# BÁO CÁO ĐỒ ÁN HỌC PHẦN: HỘI NHẬP VÀ QUẢN TRỊ PHẦN MỀM DOANH NGHIỆP

> **Trường:** Đại học Đại Nam (DNU) — Khoa Công nghệ Thông tin  
> **Đề tài:** Văn phòng AI 3D quản lý Công ty Cổ phần Nước giải khát NovaPop (**NovaPop AI-ERP V4.0 Enterprise Ultimate**)  
> **Nhóm thực hiện:** Nhóm 15 · Lớp CNTT 18-03 — **Lê Hải Anh** (CEO 3D) & **Bùi Duy Khánh** (Phó Chủ tịch HĐQT 3D)  
> **Giảng viên hướng dẫn:** Thầy Lê Trung Hiếu · Thầy Nguyễn Thế Huy Hoàng  
> **Kho mã nguồn GitHub:** https://github.com/lha63029-cmyk/NHOM15_NovaPop

---

## 1. Tổng quan & Mục tiêu
Hệ thống **NovaPop AI-ERP V4.0 Enterprise Ultimate** giải quyết bài toán hội nhập dữ liệu doanh nghiệp sản xuất nước giải khát (FMCG) bằng cách kết hợp:
- **Bản sao số 3D (Digital Twin)** chạy trực tiếp trên trình duyệt (Three.js WebGL PBR) đồng bộ thời gian thực với dữ liệu nghiệp vụ.
- **Nền tảng ERP 15 phân hệ · CRM 8 giai đoạn · HRM đồng bộ 3D** lưu trữ bền vững trên **SQLite 22 bảng** (không cần MySQL, không yêu cầu API trả phí).
- **Đội ngũ 8 Multi-AI Agents**, **Business Simulator** giả lập 8 kịch bản rủi ro, **5 Workflow n8n** và tích hợp chính thức **Zalo Bot API (`Bot Nova AI`)**.

## 2. Quy hoạch Không gian 3D & Thành phố Việt Nam
- **Khu Công nghiệp Thông minh NovaPop (`120m × 90m = 10.800 m²`):** Gồm 7 phân khu độc lập (Khu A Tháp Trụ sở 5 tầng tách lớp & bãi đỗ trực thăng; Khu B Nhà máy 3 dây chuyền & 2 Robot; Khu C Kho nguyên liệu BOM; Khu D Kho thành phẩm 4 tầng; Khu E Trung tâm Logistics 4 xe tải GPS 3D; Khu F Căn tin & Công viên; Khu G Cổng chính, Quảng trường & Trạm sạc EV).
- **Thành phố Việt Nam thu nhỏ (`380m × 320m`):** Landmark 81 (84m), Tháp Bitexco có sân trực thăng, Hồ Sen & Tháp Rùa 3 tầng, Cầu Thê Húc, Chợ Bến Thành, Cầu Dây Văng Nhật Tân, Cầu Vòm Ánh Sáng, Tuyến Metro 3 toa chạy thật, Bệnh viện, Mega Mall, Đại học Công nghệ & 3 Tua-bin Điện gió.
- **Hội trường Phòng Họp VIP 40 chỗ (Tầng 2):** Sân khấu diễn giả nâng cao 2 bậc cho TGĐ Lê Hải Anh, tường lam gỗ tiêu âm, cờ Tổ quốc & NovaPop, màn hình LED cập nhật trực tiếp doanh thu/tồn kho từ ERP, hỗ trợ 8 kịch bản họp doanh nghiệp.
- **40 Nhân sự Chiikawa/Hachiware/Usagi 3D:** Tìm đường A*, 6 Kịch bản Cảm xúc 3D 1 chạm (Tiệc nhảy sóng, Thưởng nóng 360°, Chạy Deadline, Báo động kho, Mời NovaPop, Sếp vi hành), Trung tâm Ra lệnh NPC (Web, Micro, Chỉ điểm 3D, Zalo `/lenh`) & 4 mùa Xuân–Hạ–Thu–Đông + Mưa + Đêm Neon.

![Thành phố Việt Nam 3D](./screenshots/01_thanh_pho_vn_3d.jpg)
![Hội trường VIP 40 chỗ](./screenshots/03_hoi_truong_vip_40.jpg)

## 3. Phân hệ Quản trị Doanh nghiệp & Bảo mật RBAC
- **Executive Dashboard V4.0:** 12 chỉ số KPI + 4 biểu đồ thời gian thực từ SQLite 22 bảng, hỗ trợ xuất Excel, CSV và in PDF.
- **ERP 15 phân hệ:** Sản phẩm, Đơn hàng, Đại lý, Nhà cung cấp, Định mức BOM, Kho chặn xuất âm, Kế hoạch SX, Hóa đơn, Công nợ, Chi phí, Bảo trì & Nhật ký thao tác.
- **CRM 8 bước & HRM 3D:** Quản lý hạn mức công nợ, khiếu nại, chấm công, bảng lương và đồng bộ nhân viên nghỉ phép trực tiếp lên 40 nhân vật 3D.
- **8 Multi-AI Agents & Business Simulator:** Xác nhận an toàn trước khi thay đổi dữ liệu quan trọng; giả lập 8 tình huống kinh doanh tách biệt dữ liệu vận hành thật.
- **Bảo mật & Phân quyền RBAC 8 vai trò:** Mật khẩu băm `scrypt` + salt, kiểm tra quyền phía máy chủ, sao lưu/khôi phục SQLite 1 chạm.

![Executive Dashboard V4.0](./screenshots/05_executive_dashboard.jpg)

## 4. Hội nhập Zalo Bot API (`Bot Nova AI`), n8n & Kết quả Kiểm thử
- **Zalo Bot API chính thức (`zalo_bot.mjs`):** Hỗ trợ `getUpdates` & `sendMessage`, bảo mật Token trong `.env` (bị chặn bởi `.gitignore`), phục vụ khách hàng tra cứu tồn kho, báo giá, đặt hàng có bước `XÁC NHẬN` và cho lãnh đạo gửi lệnh `/lenh` điều khiển 40 NPC 3D từ xa.
- **5 Workflow n8n (`n8n/*.json`):** Sẵn sàng Import vào n8n với cơ chế chống xử lý trùng lặp và thử lại khi mất kết nối.
- **Kết quả kiểm thử tự động:** **34 / 34 bài kiểm thử PASS (100%)** across 5 bộ test (`business`, `navigation_v2`, `campus_v3`, `enterprise_v4`, `zalo_bot`).

---
*Nhóm 15 (Lê Hải Anh & Bùi Duy Khánh — CNTT 18-03) xin chân thành cảm ơn Thầy Lê Trung Hiếu và Thầy Nguyễn Thế Huy Hoàng!*
