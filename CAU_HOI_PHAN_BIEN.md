# 30 Câu hỏi Phản biện & Trả lời Chuẩn — NovaPop V4.0 Enterprise Ultimate

Bộ 30 câu hỏi trọng tâm thường gặp khi bảo vệ đồ án môn **Hội nhập và Quản trị phần mềm doanh nghiệp**, kèm câu trả lời chính xác bám sát mã nguồn thực tế của **NovaPop V4.0**.

---

## Nhóm I — Kiến trúc Hệ thống, SQLite & Bảo mật RBAC (Câu 1–8)

**1. Tại sao nhóm chọn SQLite kết hợp Node.js thay vì MySQL hay SQL Server?**  
→ Theo yêu cầu môn học và mục tiêu triển khai cục bộ gọn nhẹ, Node.js (`v26.14.0`) tích hợp sẵn module `node:sqlite` (`DatabaseSync`), không cần cài dịch vụ DBMS nặng hay cấu hình mật khẩu root phức tạp. Hệ thống vẫn đảm bảo chuẩn ACID đầy đủ với `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`, giao dịch `withTransaction()` và đủ 22 bảng quan hệ + 10 bảng mở rộng trong tệp `data/novapop.db`.

**2. Làm sao hệ thống ngăn chặn tuyệt đối lỗi tồn kho âm?**  
→ Nhóm bảo vệ ở cả 2 lớp: (1) Lớp ứng dụng kiểm tra tồn kho trước khi xuất và tự động sinh lệnh sản xuất bù phần thiếu; (2) Lớp CSDL gắn ràng buộc cứng `CHECK(qty >= 0)` trên bảng `inventory` và `CHECK(stock >= 0)` trên bảng `materials` — mọi truy vấn cố tình trừ âm đều bị SQLite từ chối ngay lập tức (đã có bài kiểm thử tự động chứng minh).

**3. Hệ thống chống ghi nhận doanh thu trùng lặp bằng cách nào?**  
→ Bảng `invoices` có ràng buộc `order_id TEXT NOT NULL UNIQUE`, và endpoint `POST /api/orders/:id/advance` chạy bên trong giao dịch `withTransaction()`: nếu đơn đã đạt `status_stage = 6`, hệ thống trả `alreadyDone: true` và không sinh hóa đơn hay cộng doanh thu lần thứ hai.

**4. Tại sao không cho phép xóa trực tiếp hoặc hủy đơn hàng đã giao hoàn tất?**  
→ Trong kế toán doanh nghiệp, xóa giao dịch đã hoàn tất sẽ làm sai lệch báo cáo tài chính, công nợ và sổ xuất kho. Do đó API `POST /api/orders/:id/cancel` chặn cứng (`HTTP 400`) với các đơn đã đạt trạng thái hoàn tất (`stage >= 6`), đồng thời lưu dấu vết toàn bộ thao tác trong bảng `audit_logs`.

**5. Mật khẩu người dùng được lưu trữ và xác thực như thế nào?**  
→ Trong `backend/auth.js`, mỗi tài khoản có chuỗi muối ngẫu nhiên 16 byte (`crypto.randomBytes(16)`) và mật khẩu được băm bằng `crypto.scryptSync` (64 byte), khi đăng nhập so sánh bằng `crypto.timingSafeEqual` chống tấn công đo thời gian (timing attack). Không bao giờ lưu mật khẩu dạng chữ rõ.

**6. Phân quyền 8 vai trò có được kiểm tra phía máy chủ không, hay chỉ ẩn nút trên giao diện?**  
→ Kiểm tra bắt buộc phía máy chủ thông qua hàm `guard(scope)` trong `backend/api.js` kết hợp `hasPermission(user, scope)` trong `backend/auth.js`. Nếu tài khoản `logistics` gửi trực tiếp HTTP request vào `GET /api/users` hoặc `POST /api/hrm/payroll/generate`, máy chủ lập tức từ chối bằng mã `HTTP 403 Forbidden` (đã kiểm thử tự động).

**7. Chế độ mở trực tiếp tệp `NovaPop.html` khác gì khi chạy qua `server.mjs` (`localhost:3015`)?**  
→ Khi mở trực tiếp `NovaPop.html`, người dùng vẫn xem được toàn bộ Digital Twin 3D và nghiệp vụ V3 lưu trên `localStorage`, nhưng hệ thống tự hiện banner cảnh báo rõ giới hạn không có máy chủ SQLite/RBAC/n8n. Khi chạy `server.mjs` (`localhost:3015`), toàn bộ 22 bảng SQLite, đăng nhập RBAC 8 vai trò, 8 AI Agent và 5 Workflow n8n hoạt động đầy đủ.

**8. Nếu người dùng đã có dữ liệu ở phiên bản V3 (`localStorage`), chuyển sang SQLite V4 thế nào?**  
→ Trong hộp thoại Tài khoản có nút **Chuyển dữ liệu V3 → SQLite** gọi `POST /api/system/migrate-legacy`, tự động nhập các đại lý và đơn hàng từ `localStorage` sang bảng `customers` và `orders` mà không ghi đè hay làm mất dữ liệu hiện có.

---

## Nhóm II — ERP, MRP/BOM, CRM, HRM & Executive Dashboard (Câu 9–15)

**9. MRP/BOM hoạt động cụ thể ra sao khi khách đặt 500 thùng nước ngọt?**  
→ Khi đặt 500 thùng Nova Cola mà tồn kho mẫu chỉ có 48 thùng, ERP tính phần thiếu = 452 thùng, tra bảng `bom_items` (24 vỏ lon, 1.8 kg đường, 0.35 lít hương liệu, 0.25 kg CO2, 1 thùng carton cho mỗi thùng thành phẩm), tự động sinh lệnh sản xuất `LSX-NP-xxxx`, trừ đúng lượng nguyên liệu ở bảng `materials` và ghi sổ `inventory_transactions`.

**10. Các con số trên Executive Dashboard có phải số liệu giả cố định không?**  
→ Hoàn toàn không. Hàm `computeDashboard()` trong `backend/api.js` truy vấn trực tiếp từ các bảng `orders`, `expenses`, `invoices`, `employees`, `production_orders`, `inventory`, `materials`, `equipment_maintenance` và thay đổi tức thì theo bộ lọc `Ngày / Tháng / Quý / Năm` cũng như sau mỗi đơn hàng hay phiếu thu mới.

**11. CRM của hệ thống giải quyết những bài toán quản trị khách hàng nào?**  
→ Quản lý hồ sơ phân loại Đại lý / Khách doanh nghiệp / Khách tiềm năng (Lead), quy trình bán hàng 8 giai đoạn (có thể kéo/chọn chuyển bước trực tiếp), chính sách chiết khấu, hạn mức công nợ, lịch sử tư vấn chăm sóc, phiếu khiếu nại CSKH và cảnh báo khách hàng có nguy cơ rời bỏ (`churn_risk`).

**12. HRM đồng bộ với mô hình Digital Twin 3D như thế nào?**  
→ Mỗi bản ghi trong bảng `employees` (40 nhân sự) được liên kết bằng trường `actor_id` với nhân vật 3D trong `src/world/employees.js`. Khi phòng Nhân sự duyệt đơn nghỉ phép (`status = 'on_leave'`), hàm `setOnLeaveActorIds()` lập tức ẩn nhân vật đó khỏi bàn làm việc 3D; khi nhân viên quay lại làm việc (`working`), nhân vật xuất hiện lại.

**13. Bảng lương HRM được tính theo công thức nào?**  
→ `Thực lĩnh = Lương cơ bản + Phụ cấp + Thưởng KPI (tính theo mức vượt KPI từ 90% trở lên) − Khấu trừ`. Hỗ trợ tính hàng loạt cho 40 nhân sự và xuất trực tiếp tệp Excel (`.xls`).

**14. Business Simulator có làm sai lệch dữ liệu kinh doanh thật không?**  
→ Không. `backend/simulator.js` chỉ **đọc** chỉ số nền hiện tại từ SQLite để làm cột "Trước xử lý", tính toán tác động của 8 kịch bản khủng hoảng và quyết định quản lý rồi lưu tách biệt vào bảng `simulator_runs` có cờ `is_simulation = 1`. Không đụng vào bất kỳ bảng vận hành nào.

**15. Quản lý Bảo trì Thiết bị liên kết gì với cảnh báo trực quan 3D?**  
→ Khi kỹ sư hoặc quản trị viên đổi trạng thái một máy sản xuất trong bảng `equipment_maintenance` sang `fault` hoặc `maintenance_due`, API đồng bộ cờ `alerts.factoryFault = true` khiến khối đèn cảnh báo 3D trên Nhà máy Khu B lập tức bật sáng nhấp nháy đỏ và gửi thông báo khẩn lên Chuông.

---

## Nhóm III — Hội nhập Phần mềm & Tự động hóa n8n (Câu 16–22)

**16. Hệ thống có bao nhiêu Workflow n8n và có import trực tiếp được không?**  
→ Có đúng **5 tệp Workflow JSON** chuẩn trong thư mục `n8n/` (`01_tiep_nhan_don_hang.json` đến `05_bao_cao_cuoi_ngay.json`) cộng 1 tệp tương thích V3 (`novapop_n8n_workflow.json`). Tất cả đã được kiểm tra cú pháp JSON hợp lệ, có đủ node Webhook Trigger, xử lý nghiệp vụ và Respond to Webhook.

**17. Nếu tắt n8n hoặc mất mạng, hệ thống có báo "Thành công" giả không?**  
→ Tuyệt đối không. Trong `backend/n8n.js`, hàm `dispatchWorkflow` gửi HTTP `POST` thật qua `fetch()`; nếu mất kết nối (`ECONNREFUSED` / timeout / HTTP ≥ 400), hệ thống ghi nhận trung thực `status = 'failed'` kèm thông báo lỗi thực tế vào bảng `integration_logs` và hiển thị nút **Thử lại**.

**18. Cơ chế chống xử lý trùng lặp (Idempotency) trong hội nhập n8n hoạt động thế nào?**  
→ Trước khi gửi, server tạo mã băm `SHA-256` từ `(workflowCode, channel, orderId, payload)` lưu vào cột `idempotency_key UNIQUE`. Nếu sự kiện đó đã từng gửi thành công (`status = 'success'`), hệ thống trả ngay `deduplicated: true` và không bắn trùng sang n8n.

**19. API Key của Gmail / Telegram / Zalo OA có bị lộ ở mã nguồn Frontend không?**  
→ Không. Mã bí mật được lưu tại cột `secret_value` trong bảng SQLite `integration_configs` phía server. API `GET /api/integrations` loại bỏ hoàn toàn `secret_value` trước khi trả về trình duyệt, chỉ gửi cờ boolean `has_secret`.

**20. Chế độ Safe Mode trong trung tâm hội nhập dùng để làm gì?**  
→ Safe Mode được bật mặc định cho các kênh ngoài (Gmail, Telegram, Google Sheets, Zalo OA) để trong lúc kiểm thử và thuyết trình, hệ thống không gửi nhầm email hay tin nhắn thật đến khách hàng thực tế, đồng thời vẫn chứng minh được luồng cấu hình và nhật ký hội nhập.

**21. Vì sao sơ đồ hội nhập lại đặt AI Agent và n8n kết nối hai chiều với lõi ERP?**  
→ Bởi vì ERP là nguồn dữ liệu chuẩn duy nhất (Single Source of Truth): AI Agent đọc dữ liệu ERP để phân tích và đề xuất hành động (có xác nhận); còn n8n nhận sự kiện ERP để tự động hóa thông báo/đồng bộ đa kênh và phản hồi kết quả đối soát về nhật ký `integration_logs`.

**22. Hệ thống hỗ trợ thử lại (Retry) khi n8n gặp sự cố như thế nào?**  
→ Mọi bản ghi `integration_logs` ở trạng thái `failed` đều lưu nguyên vẹn `payload_json` và `endpoint_url`. Khi n8n hoạt động lại, người dùng nhấn nút **Thử lại** (`POST /api/integrations/logs/:id/retry`) → server gửi lại đúng payload cũ, tăng `retry_count` và chuyển trạng thái sang `success` khi nhận phản hồi HTTP 2xx.

---

## Nhóm IV — Multi-AI Agent & Digital Twin 3D (Câu 23–30)

**23. Đội ngũ 8 Multi-AI Agent dùng mô hình gì? Có cần mua API OpenAI trả phí không?**  
→ Không bắt buộc API trả phí. Mặc định cả 8 AI Agent (TGĐ, Kinh doanh, Kế toán, Nhân sự, Kho, Sản xuất, Logistics, CSKH) chạy hoàn toàn miễn phí và cục bộ bằng **Bộ quy tắc ERP kết hợp phân loại Naive Bayes** đọc dữ liệu thật từ SQLite, có gắn nhãn rõ `Quy tắc + Naive Bayes cục bộ`. Nếu người dùng muốn, có thể bật tùy chọn cấu hình LLM API ngoài.

**24. Làm sao đảm bảo AI không tự ý phá hỏng hay sửa sai dữ liệu doanh nghiệp?**  
→ Theo thiết kế Human-in-the-loop, khi người dùng yêu cầu AI tạo đơn hàng hoặc nhập kho, endpoint `/api/ai/chat` chỉ sinh `draft` kèm cờ `requiresConfirm: true` và tuyệt đối **không ghi vào CSDL**. Chỉ khi người dùng đọc kỹ và bấm nút **Xác nhận thực thi đề xuất này** (`POST /api/ai/confirm`), hệ thống mới thực hiện giao dịch (đã kiểm thử tự động).

**25. Các AI Agent có thể phối hợp liên phòng ban không?**  
→ Có. Mỗi Agent đều có nút **Chuyển việc sang phòng khác** (`POST /api/ai/tasks/transfer`) tạo nhiệm vụ mới trong bảng `ai_tasks`, hiển thị ngay tại hàng đợi nhiệm vụ của Agent phòng ban đích và phát thông báo trên Trung tâm Thông báo.

**26. Digital Twin 3D của NovaPop có phải ảnh tĩnh hay video dựng sẵn không?**  
→ Không. Toàn bộ khuôn viên 120×90m, Tháp 5 tầng, nhà máy 3 dây chuyền, kho 4 tầng, 4 xe tải, trực thăng và 40 nhân sự Chiikawa/Hachiware/Usagi đều dựng thời gian thực bằng **Three.js WebGL 2**, hỗ trợ xoay 360°, phóng to/thu nhỏ, góc nhìn thứ nhất (FPV), góc nhìn từ trên cao (Top-Down), mở mái, tách 5 tầng và click trực tiếp từng vật thể.

**27. Nhân vật 3D di chuyển thế nào để không đi xuyên tường hay đi ngẫu nhiên vô nghĩa?**  
→ Các nhân sự sử dụng thuật toán tìm đường **A*** trên lưới điều hướng `navigation_campus.js` né tường, bàn ghế và máy móc. Hành trình của từng nhân vật gắn với vai trò nghiệp vụ (kinh doanh, vận hành máy, kiểm kho, tuần tra, họp công ty theo 8 kịch bản).

**28. Bản đồ nhiệt 3D (3D Heatmap) hiển thị điều gì?**  
→ Khi bật nút **Bản đồ nhiệt 3D** trong bảng Công cụ, lớp phủ màu xanh–vàng–đỏ xuất hiện trên mặt sàn 7 phân khu A–G với cường độ tính từ số đơn hàng, lệnh sản xuất, cảnh báo tồn kho và số nhân sự đang hoạt động trong SQLite.

**29. Hệ thống tối ưu hiệu năng 3D như thế nào để chạy mượt trên laptop phổ thông?**  
→ Sử dụng tái sử dụng geometry/material, InstancedMesh cho các nhóm vật thể lặp, điều chỉnh pixel ratio / shadow map / mật độ NPC theo **3–4 mức đồ họa** (Thấp 22 NPC · Trung bình 34 NPC · Cao Full HD 40 NPC · 4K Sắc nét), dùng `delta time` chuẩn hóa tốc độ và thu gọn HUD 1 chạm.

**30. Hạn chế hiện tại và hướng phát triển tiếp theo của đồ án là gì?**  
→ Hiện tại các kênh bên ngoài như Gmail, Telegram, Google Sheets, Zalo OA và LLM API là tùy chọn cần người triển khai tự điền thông tin tài khoản/credential ngoài thực tế, còn n8n chạy ở máy chủ cục bộ `:5678`. Hướng phát triển tương lai: bổ sung WebSocket thời gian thực đa người dùng, quét mã QR thực tế cho kho thành phẩm Khu D và triển khai đồng bộ dữ liệu IoT cảm biến thực từ dây chuyền sản xuất.
