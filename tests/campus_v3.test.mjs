import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CAMPUS,
  ZONES,
  CAMERA_VIEWS,
  TOUR_SEQUENCE,
  CREW_DATA,
  MEETING_MODES,
  MEETING_SEATS,
} from "../src/world/campus.js";
import { SEASONS, SEASON_ORDER } from "../src/world/weather.js";
import { CLIENT_SHOP_X } from "../src/world/vehicles.js";
import { buildCampusNavGrid, findCampusPath, EMOTION_DEFS, EMOTION_SCENARIOS } from "../src/world/employees.js";
import { VIDEO_REVIEW_CHAPTERS } from "../src/video_studio.js";
import {
  formatMoneySpeech,
  cleanSpeechText,
  rankVietnameseVoice,
  splitSpeechChunks,
} from "../src/voice.js";
import {
  seed,
  start,
  advance,
  rawMaterials,
  restockRaw,
  restockAllLowRaw,
  bomCapacity,
  inventoryValue,
  debtTotal,
  collectionRate,
  batchSyncDelivered,
  validateBackup,
  logIntegration,
  ask,
} from "../src/model.js";

test("Quy hoạch khuôn viên V3.0 đạt chuẩn 120m x 90m (10.800 m2) với 7 khu độc lập không chồng lấn", () => {
  assert.equal(CAMPUS.width, 120);
  assert.equal(CAMPUS.depth, 90);
  assert.equal(CAMPUS.width * CAMPUS.depth, 10800);

  // Kiểm tra 5 khối công trình chính độc lập (A, B, C, D, Căn tin F) không giao cắt chồng lấn lên nhau
  const boxes = [
    ["Khu A Hành chính", ZONES.admin],
    ["Khu B Nhà máy", ZONES.factory],
    ["Khu C Kho NVL", ZONES.rawWarehouse],
    ["Khu D Kho TP", ZONES.finishedWarehouse],
    ["Khu F Căn tin", ZONES.amenity.canteen],
  ];
  for (let i = 0; i < boxes.length; i++) {
    const [n1, b1] = boxes[i];
    // Phải nằm hoàn toàn bên trong hàng rào khuôn viên
    assert.ok(b1.x1 > CAMPUS.fenceMinX && b1.x2 < CAMPUS.fenceMaxX, `${n1} vượt rào trục X`);
    assert.ok(b1.z1 > CAMPUS.fenceMinZ && b1.z2 < CAMPUS.fenceMaxZ, `${n1} vượt rào trục Z`);
    for (let j = i + 1; j < boxes.length; j++) {
      const [n2, b2] = boxes[j];
      const overlapX = b1.x1 < b2.x2 && b2.x1 < b1.x2;
      const overlapZ = b1.z1 < b2.z2 && b2.z1 < b1.z2;
      assert.ok(!(overlapX && overlapZ), `${n1} và ${n2} bị chồng lấn mặt bằng!`);
    }
  }
});

test("Tách hoàn toàn luồng Cổng Chính (Tây) và Cổng Xe Tải Logistics (Đông)", () => {
  assert.ok(CAMPUS.mainGateX < 0, "Cổng chính phải ở cánh Tây trước Tòa nhà Hành chính");
  assert.ok(CAMPUS.truckGateX > 35, "Cổng xe tải phải ở cánh Đông khu Logistics");
  assert.ok(
    CAMPUS.truckGateX - CAMPUS.mainGateX >= 60,
    "Hai cổng cần cách xa nhau để tách luồng an toàn",
  );
});

test("Đủ 15 góc camera 5 tầng & 7 khu, Auto-Tour từ Cổng chính và đủ 40 nhân vật NPC đa dạng", () => {
  for (const k of [
    "all",
    "gate",
    "office",
    "officeF1",
    "officeF2",
    "officeF3",
    "officeF4",
    "officeF5",
    "officeTower",
    "meeting",
    "line",
    "rawWarehouse",
    "warehouse",
    "logistics",
    "amenity",
    "parking",
  ]) {
    assert.ok(CAMERA_VIEWS[k], `Thiếu góc camera ${k}`);
  }
  assert.equal(TOUR_SEQUENCE[0], "gate", "Auto-Tour bắt đầu từ Cổng chính công ty");
  assert.equal(TOUR_SEQUENCE.at(-1), "all", "Auto-Tour kết thúc ở Toàn cảnh công ty");
  assert.equal(CREW_DATA.length, 40);
  const towerUpperCount = CREW_DATA.filter((c) => (c.y ?? 0) > 7.0).length;
  assert.equal(towerUpperCount, 8, "Phải có 8 nhân sự làm việc trong Tầng 3–5 Tháp Trụ sở");
  const outdoorCount = CREW_DATA.filter((c) => c.outdoor).length;
  assert.ok(outdoorCount >= 6, "Cần nhiều NPC ngoài trời để bung ô khi mưa");
});

test("Hệ thống thời tiết đủ 4 mùa Xuân, Hạ, Thu, Đông với bảng màu cây và hạt 3D riêng", () => {
  assert.deepEqual(SEASON_ORDER, ["spring", "summer", "autumn", "winter"]);
  for (const k of SEASON_ORDER) {
    const s = SEASONS[k];
    assert.ok(s.name && s.short && s.desc);
    assert.ok(Array.isArray(s.treeColors) && s.treeColors.length >= 4);
    assert.ok(Array.isArray(s.particleColors) && s.particleColors.length >= 3);
  }
});

test("Sản xuất tự động trừ BOM nguyên vật liệu Khu C, hỗ trợ nhập thêm NCC và ghi nhật ký hội nhập n8n", () => {
  const db = seed();
  const initialLon = db.rawStock[0];
  const o = db.orders.at(-1); // NP-1007 cần sản xuất thêm 24 thùng
  start(db, o);
  advance(db, 18); // Qua bước kiểm kho + sản xuất 24 thùng
  assert.equal(o.made, 24);
  assert.equal(db.rawStock[0], initialLon - 24 * rawMaterials[0].perCase);
  assert.ok(db.rawMoves.some((m) => m.ref === o.id && m.delta < 0));

  const afterRestock = restockRaw(db, 0, 1000, "NCC Bao bì Cần Thơ");
  assert.equal(afterRestock, initialLon - 24 * rawMaterials[0].perCase + 1000);

  logIntegration(db, {
    orderId: o.id,
    mode: "mock",
    ok: true,
    amount: 10080000,
    summary: "Đối soát thành công",
  });
  assert.equal(db.syncLogs.length, 1);
  assert.equal(db.syncLogs[0].orderId, o.id);
});

test("Trợ lý AI Nova trả lời đúng các câu hỏi mới về nguyên liệu BOM, nhân sự 40 NPC và gợi ý theo mùa", () => {
  const db = seed();
  assert.match(ask(db, "Kiểm tra nguyên liệu vỏ lon").text, /Vỏ lon/);
  assert.match(ask(db, "Ai đang phụ trách đơn hàng?").text, /40 nhân sự/);
  assert.match(ask(db, "Mùa hạ nên sản xuất gì?").text, /Cam Nắng/);
});

test("A* toàn khuôn viên 120x90m tìm đường xuyên khu và 4 đại lý có vị trí giao hàng trên Phố Việt Nam", () => {
  assert.equal(CLIENT_SHOP_X.length, 4);
  const grid = buildCampusNavGrid();
  // Đường đi từ Sảnh Khu A (-28, 16) sang bên trong Nhà máy Khu B (-6, -18)
  const p1 = findCampusPath(-28, 16, -6, -18, grid);
  assert.ok(p1.length > 10, "Phải tìm được đường A* từ Khu A sang Khu B qua đúng cửa");
  // Đường đi từ Nhà máy Khu B (-4, -21) sang Kho Thành phẩm Khu D (26, -21) qua cầu nối
  const p2 = findCampusPath(-4, -21, 26, -21, grid);
  assert.ok(p2.length > 5, "Phải tìm được đường A* từ Nhà máy B sang Kho D qua cầu nối");
});

test("Các hàm quản trị nâng cao ERP: năng lực BOM, định giá kho, tỷ lệ thu hồi, đối soát hàng loạt, sao lưu JSON & báo cáo CEO", () => {
  const db = seed();
  const cap = bomCapacity(db);
  assert.ok(cap.maxCases > 0 && cap.bottleneck, "Phải tính được năng lực sản xuất tối đa theo BOM");
  assert.ok(inventoryValue(db) > 0, "Phải định giá được tổng tồn kho thành phẩm");
  assert.ok(debtTotal(db) > 0 && collectionRate(db) > 0 && collectionRate(db) < 100);

  // Giả lập thiếu 1 nguyên liệu và chạy nhập tự động 1 chạm
  db.rawStock[0] = 100;
  const replenished = restockAllLowRaw(db);
  assert.equal(replenished, 1);
  assert.ok(db.rawStock[0] >= rawMaterials[0].low * 2);

  // Đối soát hàng loạt các đơn đã giao chưa đồng bộ
  const syncedCount = batchSyncDelivered(db);
  assert.equal(syncedCount, 6);
  assert.equal(batchSyncDelivered(db), 0, "Không đối soát trùng đơn đã đồng bộ");

  // Kiểm chuẩn sao lưu JSON
  const restored = validateBackup(JSON.parse(JSON.stringify(db)));
  assert.equal(restored.orders.length, db.orders.length);
  assert.throws(() => validateBackup({ version: 99 }));

  // Trợ lý AI Nova trả lời Báo cáo tổng quan CEO kèm nút thao tác nhanh
  const ceo = ask(db, "Báo cáo tổng quan CEO");
  assert.match(ceo.text, /Doanh thu lũy kế/);
  assert.equal(ceo.action?.act, "page:reports");
});

test("Phòng Họp Ban Điều Hành có góc camera riêng, đủ 8 kịch bản họp doanh nghiệp và 40 vị trí ngồi không chồng lấn", () => {
  assert.ok(CAMERA_VIEWS.meeting, "Phải có góc camera Phòng họp riêng");
  assert.ok(CAMERA_VIEWS.officeTower, "Phải có góc camera Nội thất Tháp Tầng 3–5");
  assert.equal(Object.keys(MEETING_MODES).length, 8, "Phải có đủ 8 kịch bản họp doanh nghiệp");
  assert.equal(MEETING_MODES.allHands.ids.length, 40);
  assert.equal(MEETING_MODES.executive.ids.length, 12);
  assert.equal(MEETING_MODES.executive.ids[0], 7, "TGĐ Lê Hải Anh (id 7) chủ trì cuộc họp");
  assert.equal(CREW_DATA[7].name, "Lê Hải Anh", "Tổng Giám đốc phải là Lê Hải Anh");
  assert.equal(CREW_DATA[38].name, "Bùi Duy Khánh", "Phó Chủ tịch HĐQT Tầng 5 phải là Bùi Duy Khánh");
  assert.equal(MEETING_MODES.urgentErp.ids.length, 40);
  for (const [k, m] of Object.entries(MEETING_MODES)) {
    assert.ok(m.ids.includes(7), `Kịch bản ${k} phải có TGĐ Lê Hải Anh`);
    assert.ok(m.ids.includes(m.reporterId), `Kịch bản ${k} phải có Trưởng phòng báo cáo trong danh sách tham dự`);
    assert.ok(m.actionLabel && m.actionCode, `Kịch bản ${k} phải có nút Thực thi Nghị quyết 1 chạm`);
    assert.ok(Array.isArray(m.agenda) && m.agenda.length === 3, `Kịch bản ${k} phải có đủ 3 lượt chương trình`);
  }
  assert.equal(MEETING_SEATS.length, 40);

  // Kiểm tra cả 32 chỗ đều nằm gọn trong Phòng Họp Tầng 2 (X: -34.2..-21.8, Z: 2.4..13.5) và cách nhau >= 1.05m
  for (let i = 0; i < MEETING_SEATS.length; i++) {
    const a = MEETING_SEATS[i];
    assert.ok(a.x > -34.0 && a.x < -22.0, `Ghế ${i} sát/vượt tường X`);
    assert.ok(a.z > 3.2 && a.z < 13.2, `Ghế ${i} sát/vượt tường Z`);
    for (let j = i + 1; j < MEETING_SEATS.length; j++) {
      const b = MEETING_SEATS[j];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      assert.ok(d >= 1.05, `Ghế ${i} và ghế ${j} quá sát nhau (${d.toFixed(2)}m)`);
    }
  }
});

test("Hệ thống Giọng lồng tiếng AI chuẩn hóa số tiền, viết tắt ERP, chọn đúng giọng Tiếng Việt và chia đoạn an toàn", () => {
  assert.equal(formatMoneySpeech(22440000), "22 triệu 440 nghìn đồng");
  assert.equal(formatMoneySpeech(10000000), "10 triệu đồng");
  const clean = cleanSpeechText("• Doanh thu 22.440.000 ₫ · Đơn NP-1007 · BOM Khu C & TGĐ ↔ n8n (120×90m)");
  assert.match(clean, /22 triệu 440 nghìn đồng/);
  assert.match(clean, /N P 1007/);
  assert.match(clean, /định mức nguyên liệu/);
  assert.match(clean, /Tổng Giám đốc/);
  assert.match(clean, /120 nhân 90 mét/);

  const namMinh = rankVietnameseVoice({ name: "Microsoft NamMinh Online (Natural) - Vietnamese (Vietnam)", lang: "vi-VN" });
  const msAn = rankVietnameseVoice({ name: "Microsoft An - Vietnamese (Vietnam)", lang: "vi-VN" });
  const googleVi = rankVietnameseVoice({ name: "Google Tiếng Việt", lang: "vi-VN" });
  const hoaiMy = rankVietnameseVoice({ name: "Microsoft HoaiMy Online (Natural) - Vietnamese (Vietnam)", lang: "vi-VN" });
  const eng = rankVietnameseVoice({ name: "Microsoft David", lang: "en-US" });
  assert.ok(namMinh > hoaiMy && msAn > googleVi && googleVi > eng && eng === 0);

  const chunks = splitSpeechChunks("Câu một rất rõ ràng để MC đọc. Câu hai nói về tồn kho thành phẩm 4 hương vị. Câu ba tổng kết doanh thu công ty NovaPop và kế hoạch sản xuất.", 65);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every((c) => c.length <= 80));
});

test("Tệp Workflow n8n (novapop_n8n_workflow.json) hợp lệ, khớp đúng Webhook /novapop-giao-hang và có đủ nhánh kế toán", () => {
  const wf = JSON.parse(readFileSync(new URL("../novapop_n8n_workflow.json", import.meta.url), "utf8"));
  assert.ok(wf.name && Array.isArray(wf.nodes) && wf.nodes.length >= 6);
  const trigger = wf.nodes.find((n) => n.type === "n8n-nodes-base.webhook");
  assert.ok(trigger, "Thiếu node Webhook trigger");
  assert.equal(trigger.parameters.path, "novapop-giao-hang");
  assert.equal(trigger.parameters.httpMethod, "POST");
  assert.ok(wf.nodes.some((n) => n.type === "n8n-nodes-base.if"), "Thiếu nhánh phân loại Đã thu / Công nợ");
  assert.ok(wf.nodes.some((n) => n.type === "n8n-nodes-base.respondToWebhook"), "Thiếu node phản hồi xác nhận về NovaPop");
});

test("Hệ thống Kịch bản Cảm xúc 40 NPC (Gói 1) có đủ 7+ biểu cảm 3D và 6 kịch bản tập thể hợp lệ", () => {
  for (const m of ["celebrate", "happy", "focus", "relax", "stressed", "tired", "urgent", "salute", "party"]) {
    assert.ok(EMOTION_DEFS[m]?.bubble && EMOTION_DEFS[m]?.label, `Thiếu biểu cảm ${m}`);
  }
  const keys = Object.keys(EMOTION_SCENARIOS);
  assert.equal(keys.length, 6, "Phải có đủ 6 kịch bản cảm xúc tập thể 1 chạm");
  for (const k of keys) {
    const sc = EMOTION_SCENARIOS[k];
    assert.ok(sc.title && sc.short && sc.desc && sc.voice && sc.durationMs >= 15000);
    for (const emp of CREW_DATA) {
      const picked = sc.pickMood(emp);
      assert.ok(EMOTION_DEFS[picked], `Kịch bản ${k} trả về cảm xúc không hợp lệ: ${picked}`);
    }
  }
});

test("Studio Quay Video Review có đủ 14 chặng bao phủ toàn bộ 3D, ERP, CRM, HRM, 8 AI Agent, Simulator & Zalo Bot", () => {
  assert.equal(VIDEO_REVIEW_CHAPTERS.length, 14);
  const bothCount = VIDEO_REVIEW_CHAPTERS.filter((c) => c.scope === "both").length;
  const fullCount = VIDEO_REVIEW_CHAPTERS.filter((c) => c.scope === "full").length;
  assert.ok(bothCount >= 7, "Phải có tối thiểu 7 chặng quay 3D");
  assert.ok(fullCount >= 6, "Phải có tối thiểu 6 chặng quay phân hệ quản trị ERP/CRM/HRM/AI");
  for (const ch of VIDEO_REVIEW_CHAPTERS) {
    assert.ok(ch.id && ch.badge && ch.title && ch.sub && ch.voice && ch.duration >= 8);
    assert.equal(typeof ch.run, "function");
  }
});
