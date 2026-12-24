import * as T from "three";
import { astar } from "../navigation.ts";
import { startBlink, tickBlink } from "../blink.ts";
import {
  CAMPUS,
  CREW_DATA,
  EXECUTIVE_MEETING_IDS,
  MEETING_MODES,
  MEETING_SEATS,
  MEETING_STAGE_Y,
  PALETTE,
  PI,
  ZONES,
} from "./campus.js";
import { done } from "../model.js";

// Lưới A* toàn khuôn viên 120m x 90m (1m/ô) giúp 32 NPC tránh tường & đi qua đúng cửa/lối đi bộ!
const GRID_COLS = 120;
const GRID_ROWS = 90;
const GRID_CELL = 25;

export function buildCampusNavGrid() {
  const grid = new Uint8Array(GRID_COLS * GRID_ROWS);
  const blockRect = (x1, x2, z1, z2) => {
    const c1 = Math.max(0, Math.floor(x1 - CAMPUS.minX));
    const c2 = Math.min(GRID_COLS - 1, Math.ceil(x2 - CAMPUS.minX));
    const r1 = Math.max(0, Math.floor(z1 - CAMPUS.minZ));
    const r2 = Math.min(GRID_ROWS - 1, Math.ceil(z2 - CAMPUS.minZ));
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) grid[r * GRID_COLS + c] = 1;
    }
  };
  const clearRect = (x1, x2, z1, z2) => {
    const c1 = Math.max(0, Math.floor(x1 - CAMPUS.minX));
    const c2 = Math.min(GRID_COLS - 1, Math.ceil(x2 - CAMPUS.minX));
    const r1 = Math.max(0, Math.floor(z1 - CAMPUS.minZ));
    const r2 = Math.min(GRID_ROWS - 1, Math.ceil(z2 - CAMPUS.minZ));
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) grid[r * GRID_COLS + c] = 0;
    }
  };

  // Vẽ viền tường bao 5 tòa nhà, sau đó mở rõ các cửa ra vào & cầu nối!
  const wallBox = (z) => {
    blockRect(z.x1, z.x2, z.z1, z.z1 + 0.8);
    blockRect(z.x1, z.x2, z.z2 - 0.8, z.z2);
    blockRect(z.x1, z.x1 + 0.8, z.z1, z.z2);
    blockRect(z.x2 - 0.8, z.x2, z.z1, z.z2);
  };
  wallBox(ZONES.admin);
  wallBox(ZONES.factory);
  wallBox(ZONES.rawWarehouse);
  wallBox(ZONES.finishedWarehouse);
  wallBox(ZONES.amenity.canteen);

  // Mở các cửa ra vào chính rộng rãi cho đường đi A* xuyên khu
  clearRect(-31, -25, 18.5, 21.5); // Cửa chính Sảnh Khu A
  clearRect(-13.5, -10.5, 9.5, 13.5); // Cửa hông Đông Khu A sang Công viên
  clearRect(-15, -9, -12.5, -9.5); // Cửa cuốn Tây-Nam Nhà máy B
  clearRect(3, 9, -12.5, -9.5); // Cửa cuốn Đông-Nam Nhà máy B
  clearRect(-27.5, -18.5, -23.5, -19.5); // Cầu nối Kho C <-> Nhà máy B
  clearRect(12.5, 20.5, -23.5, -19.5); // Cầu nối Nhà máy B <-> Kho D
  clearRect(37.5, 41.0, -29.5, -15.0); // Các cửa Dock Đông Kho D
  clearRect(9.0, 12.0, 8.5, 13.5); // Cửa Tây Căn tin Khu F sang Công viên
  clearRect(15.5, 20.5, 18.5, 21.5); // Cửa Nam Căn tin Khu F thẳng hàng vỉa hè Khu A

  // Đảo bùng binh & đài phun nước là vật cản để NPC đi vòng tránh
  blockRect(42, 50, 12, 20);
  blockRect(-31.5, -24.5, 25, 31.5);
  blockRect(-22, -16.5, 24.8, 30.2);

  return grid;
}

export function findCampusPath(sx, sz, tx, tz, grid) {
  const gsx = (sx - CAMPUS.minX) * GRID_CELL;
  const gsz = (sz - CAMPUS.minZ) * GRID_CELL;
  const gtx = (tx - CAMPUS.minX) * GRID_CELL;
  const gtz = (tz - CAMPUS.minZ) * GRID_CELL;
  return astar(gsx, gsz, gtx, gtz, grid, GRID_COLS, GRID_ROWS, GRID_CELL).map((pt) => [
    pt.x / GRID_CELL + CAMPUS.minX,
    pt.y / GRID_CELL + CAMPUS.minZ,
  ]);
}

// Nhiệm vụ người dùng có thể giao trực tiếp cho bất kỳ NPC nào trong 32 nhân vật
export const ASSIGNABLE_TASKS = {
  station: {
    label: "Về vị trí chuyên môn",
    getSpot: (cfg) => cfg.waypoints[0],
  },
  plaza: {
    label: "Ra Quảng trường & Cổng chính",
    getSpot: (cfg) => ({
      x: -25 + (cfg.id % 5) * 1.9,
      z: 24 + (cfg.id % 2) * 2.5,
      y: 0,
      action: "inspect",
      label: "Kiểm tra hoạt động tại Quảng trường NovaPop",
    }),
  },
  factory: {
    label: "Sang Khu B · Nhà máy 3 Dây chuyền",
    getSpot: (cfg) => ({
      x: -11 + (cfg.id % 6) * 3.8,
      z: -16.5,
      y: 0.24,
      action: "inspect",
      label: "Giám sát 3 dây chuyền & Robot tại Khu B",
    }),
  },
  warehouse: {
    label: "Sang Khu D · Kho Thành phẩm",
    getSpot: (cfg) => ({
      x: 23 + (cfg.id % 4) * 3.2,
      z: -18.5,
      y: 0.24,
      action: "document",
      label: "Kiểm kê kệ hàng A01–D02 tại Khu D",
    }),
  },
  canteen: {
    label: "Nghỉ giải lao tại Khu F · Công viên",
    getSpot: (cfg) => ({
      x: -2.5 + (cfg.id % 5) * 2.4,
      z: 13.5,
      y: 0,
      action: "drink",
      label: "Nghỉ giải lao uống NovaPop tại Khu F",
    }),
  },
};

// 7 Trạng thái Cảm xúc 3D chính (+ Chào Sếp & Tiệc Nhảy sóng) kèm màu sắc, biểu tượng & hoạt ảnh riêng
export const EMOTION_DEFS = {
  celebrate: { id: "celebrate", label: "Ăn mừng", icon: "🎉", bubble: "emo_celebrate", color: 0xf59e0b, hex: "#F59E0B", status: "Đang ăn mừng phấn khích!" },
  happy: { id: "happy", label: "Vui vẻ", icon: "😄", bubble: "emo_happy", color: 0x10b981, hex: "#10B981", status: "Tinh thần vui vẻ, hứng khởi" },
  focus: { id: "focus", label: "Chạy KPI", icon: "🔥", bubble: "emo_focus", color: 0x00d9ff, hex: "#00D9FF", status: "Đang tập trung cháy máy chạy KPI!" },
  relax: { id: "relax", label: "Thư giãn", icon: "💖", bubble: "emo_relax", color: 0xff4d9d, hex: "#FF4D9D", status: "Đang thư giãn thưởng thức NovaPop" },
  stressed: { id: "stressed", label: "Lo lắng", icon: "😰", bubble: "emo_stressed", color: 0xf97316, hex: "#F97316", status: "Đang lo lắng, gấp rút kiểm tra!" },
  tired: { id: "tired", label: "Mệt mỏi", icon: "😴", bubble: "emo_tired", color: 0x94a3b8, hex: "#94A3B8", status: "Hơi mệt mỏi, cần nghỉ giải lao" },
  urgent: { id: "urgent", label: "Khẩn cấp", icon: "💢", bubble: "emo_urgent", color: 0xef4444, hex: "#EF4444", status: "Đang xử lý tình huống khẩn cấp!" },
  salute: { id: "salute", label: "Chào Sếp", icon: "🫡", bubble: "emo_salute", color: 0x7047eb, hex: "#7047EB", status: "Đứng nghiêm chào Tổng Giám đốc!" },
  party: { id: "party", label: "Quẩy lên", icon: "🥳", bubble: "emo_party", color: 0xec4899, hex: "#EC4899", status: "Đang nhảy đồng diễn theo sóng!" },
};

// 6 Kịch bản Cảm xúc Tập thể bấm 1 chạm cho 40 NPC Chiikawa / Hachiware / Usagi!
export const EMOTION_SCENARIOS = {
  celebrate_bonus: {
    id: "celebrate_bonus",
    short: "🎉 Chốt đơn / Thưởng",
    title: "KỊCH BẢN: CHỐT ĐƠN KHỦNG & THƯỞNG NÓNG KPI",
    desc: "Cả 40 nhân sự đồng loạt reo hò, nhảy xoay 360° ăn mừng và tung hạt sao lấp lánh!",
    voice: "Kích hoạt kịch bản chốt đơn khủng và thưởng nóng. Cả 40 nhân sự NovaPop đang đồng loạt nhảy xoay ăn mừng!",
    accent: "#F59E0B",
    durationMs: 24000,
    pickMood: (cfg) => (cfg.id % 5 === 0 ? "happy" : "celebrate"),
  },
  deadline_sprint: {
    id: "deadline_sprint",
    short: "🔥 Chạy Deadline",
    title: "KỊCH BẢN: CHẠY DEADLINE CUỐI QUÝ",
    desc: "Toàn công ty tăng tốc x1.5 chạy KPI cháy máy; một số vị trí căng thẳng đổ mồ hôi chạy kịp tiến độ!",
    voice: "Kích hoạt kịch bản chạy deadline cuối quý. Toàn bộ các phòng ban đang tăng tốc làm việc hết công suất!",
    accent: "#00D9FF",
    durationMs: 24000,
    pickMood: (cfg) => (cfg.id % 4 === 3 ? "stressed" : "focus"),
  },
  stock_alert: {
    id: "stock_alert",
    short: "😰 Báo động kho",
    title: "KỊCH BẢN: BÁO ĐỘNG THIẾU KHO & XỬ LÝ SỰ CỐ",
    desc: "Khối Kho C/D và Nhà máy báo động khẩn cấp, lo lắng kiểm kê gấp; Ban điều hành tập trung chỉ đạo!",
    voice: "Cảnh báo thiếu tồn kho. Khối kho hàng và nhà máy đang khẩn trương kiểm kê, ban điều hành tập trung chỉ đạo!",
    accent: "#EF4444",
    durationMs: 22000,
    pickMood: (cfg) => {
      if ([3, 4, 5, 14, 19, 20, 21, 24, 25].includes(cfg.id)) return cfg.id % 2 === 0 ? "urgent" : "stressed";
      if ([7, 38, 16, 1, 2].includes(cfg.id)) return "focus";
      return cfg.id % 3 === 0 ? "stressed" : "focus";
    },
  },
  novapop_break: {
    id: "novapop_break",
    short: "☕ Mời NovaPop",
    title: "KỊCH BẢN: GIỜ GIẢI LAO MỜI NƯỚC NOVAPOP",
    desc: "Toàn bộ nhân sự cầm lon nước NovaPop mát lạnh, chuyển từ mệt mỏi sang thư giãn vui vẻ & thả tim hồng!",
    voice: "Giờ giải lao mời nước giải khát NovaPop. Mọi nhân sự đang thư giãn, hồi phục năng lượng và tinh thần phấn khởi!",
    accent: "#FF4D9D",
    durationMs: 24000,
    pickMood: (cfg) => (cfg.id % 3 === 0 ? "happy" : "relax"),
  },
  boss_inspection: {
    id: "boss_inspection",
    short: "🫡 Sếp vi hành",
    title: "KỊCH BẢN: TỔNG GIÁM ĐỐC LÊ HẢI ANH VI HÀNH KIỂM TRA",
    desc: "Sếp Tổng vui vẻ đi thị sát — 39 nhân viên lập tức bật dậy đứng nghiêm xoay mặt chào Sếp cực hài hước!",
    voice: "Tổng Giám đốc Lê Hải Anh đang đi thị sát công ty. Toàn thể 39 nhân viên lập tức đứng nghiêm chào Sếp!",
    accent: "#7047EB",
    durationMs: 24000,
    pickMood: (cfg) => {
      if (cfg.id === 7) return "happy";
      if (cfg.id % 9 === 0) return "tired"; // 1 vài bạn ngái ngủ cực hài hước!
      return "salute";
    },
  },
  wave_party: {
    id: "wave_party",
    short: "🥳 Tiệc nhảy sóng",
    title: "KỊCH BẢN: TIỆC LIÊN HOAN & NHẢY ĐỒNG DIỄN THEO SÓNG",
    desc: "Cả 40 nhân vật Chiikawa, Hachiware & Usagi đồng loạt nhún nhảy theo làn sóng đầy màu sắc siêu đáng yêu!",
    voice: "Bắt đầu tiệc liên hoan công ty NovaPop. Cả 40 nhân vật 3D đang cùng nhau nhảy đồng diễn theo làn sóng!",
    accent: "#EC4899",
    durationMs: 26000,
    pickMood: () => "party",
  },
};

// Hệ thống 40 nhân vật NPC 3D sử dụng bộ nhân vật Chiikawa, Hachiware & Usagi (chiikawa_and_friends.glb)
// với hoạt ảnh lắc lư nhún nhảy squash-and-stretch, phụ kiện cầm tay, ô che mưa tự động, A* tránh vật cản & tách tầng.
export function buildEmployees(world, kit, charModels = null) {
  const navGrid = buildCampusNavGrid();
  const actors = [];
  const clickables = [];
  const umbrellaColors = [PALETTE.violet, PALETTE.cyan, PALETTE.pink, PALETTE.amber, 0x3b82f6];
  const speciesOrder = ["Chiikawa", "Hachiware", "Usagi"];
  const useCustomGlb = !!charModels?.hasModels?.();

  // Tạo sẵn 8 mẫu Bong bóng trạng thái dạng viên nang sắc nét (dùng chung cho 40 NPC -> giữ mượt 60 FPS!)
  const bubbleMats = {};
  if (typeof document !== "undefined") {
    const specs = [
      ["work", "💻 Làm việc", "#7047EB"],
      ["phone", "📞 Gọi ĐL", "#0284c7"],
      ["drink", "☕ Nghỉ ngơi", "#FF4D9D"],
      ["carry", "📦 Kho hàng", "#d97706"],
      ["operate", "⚙️ Vận hành", "#00b4d8"],
      ["inspect", "🔍 Kiểm tra", "#10B981"],
      ["meeting", "🎤 Phát biểu", "#7047EB"],
      ["order", "⚡ Xử lý đơn", "#ec4899"],
      ["command", "✅ Đã rõ Sếp!", "#00D9FF"],
      ["emo_celebrate", "🎉 Ăn mừng!", "#F59E0B"],
      ["emo_happy", "😄 Vui vẻ!", "#10B981"],
      ["emo_focus", "🔥 Chạy KPI!", "#00D9FF"],
      ["emo_relax", "💖 Chill quá!", "#FF4D9D"],
      ["emo_stressed", "😰 Lo lắng!", "#F97316"],
      ["emo_tired", "😴 Mệt quá...", "#94A3B8"],
      ["emo_urgent", "💢 Khẩn cấp!", "#EF4444"],
      ["emo_salute", "🫡 Chào Sếp!", "#7047EB"],
      ["emo_party", "🥳 Quẩy lên!", "#EC4899"],
    ];
    for (const [key, label, accent] of specs) {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 76;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "rgba(18, 26, 53, 0.92)";
      ctx.beginPath();
      ctx.roundRect(8, 8, 240, 56, 28);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 26px Inter, Segoe UI Emoji, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 128, 37, 218);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      bubbleMats[key] = new T.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
    }
  }

  const sharedSparkGeo = new T.OctahedronGeometry(0.11, 0);

  CREW_DATA.forEach((cfg) => {
    const startPt = cfg.waypoints[0];
    const baseY = cfg.y ?? 0;
    const actor = kit.group(world, startPt.x, baseY, startPt.z);
    const species = speciesOrder[cfg.id % speciesOrder.length];

    let body;
    let head = null;
    let eyes = null;
    let limbs = null;
    let charHeight = 1.65;
    let propPhone;
    let propDoc;
    let propDrink;
    let propBox;
    let propBroom;
    let umbrella;

    if (useCustomGlb) {
      kit.shade(actor, 0, 0, 1.38, 1.12, 0.02);
      body = kit.group(actor);
      const inst = charModels.create(species);
      if (inst?.group) {
        body.add(inst.group);
        charHeight = inst.height;
      }

      // Phụ kiện công việc gắn cạnh tay nhân vật Chiikawa / Hachiware / Usagi
      propPhone = kit.group(body, 0.62, 0.68, 0.28);
      kit.block(propPhone, 0, 0, 0, 0.14, 0.26, 0.04, PALETTE.navy, 0.015);
      kit.block(propPhone, 0, 0, 0.025, 0.11, 0.21, 0.01, kit.ledCyan, 0, { castShadow: false });
      propPhone.rotation.z = 0.22;
      propPhone.visible = false;

      propDoc = kit.group(body, -0.58, 0.62, 0.34);
      kit.block(propDoc, 0, 0, 0, 0.32, 0.4, 0.04, PALETTE.pureWhite, 0.01);
      kit.block(propDoc, 0, 0.09, 0.026, 0.24, 0.04, 0.01, cfg.accent);
      propDoc.rotation.set(-0.25, 0.22, -0.15);
      propDoc.visible = false;

      propDrink = kit.group(body, 0.58, 0.62, 0.36);
      kit.tube(propDrink, 0, 0, 0, 0.1, 0.28, [PALETTE.violet, PALETTE.orange, PALETTE.green, PALETTE.pink][cfg.id % 4], 0.1, 10);
      kit.tube(propDrink, 0, 0.15, 0, 0.09, 0.03, kit.chromeMat);
      propDrink.visible = false;

      propBox = kit.group(body, 0, 0.62, 0.62);
      kit.block(propBox, 0, 0, 0, 0.68, 0.48, 0.52, 0xf2b576, 0.03);
      kit.block(propBox, 0, 0.25, 0, 0.12, 0.02, 0.52, 0xffe0aa);
      kit.block(propBox, 0.12, 0, 0.27, 0.28, 0.16, 0.02, PALETTE.cyan);
      propBox.visible = false;

      propBroom = kit.group(body, 0.64, 0.66, 0.26);
      kit.tube(propBroom, 0, -0.12, 0, 0.03, 1.35, 0xa87449);
      kit.block(propBroom, 0, -0.78, 0, 0.42, 0.12, 0.12, PALETTE.cyan, 0.02);
      propBroom.rotation.x = 0.24;
      propBroom.visible = false;

      // Ô che mưa tự bung cao hơn hẳn đỉnh tai (đặc biệt chừa khoảng cho đôi tai thỏ cao của Usagi!)
      const umbY = charHeight + 0.36;
      umbrella = kit.group(body, 0.34, umbY, 0.06);
      kit.tube(umbrella, 0, -(umbY - 0.55) / 2, 0, 0.026, umbY - 0.55, kit.darkMetalMat);
      kit.tube(umbrella, 0, 0.12, 0, 0.1, 0.3, umbrellaColors[cfg.id % umbrellaColors.length], 0.88, 14);
      umbrella.visible = false;
    } else {
      actor.scale.setScalar(1.06);

      kit.shade(actor, 0, 0, 1.15, 0.85, 0.02);

      body = kit.group(actor);
      const torso = kit.group(body);

      // Đồng phục theo phòng ban + logo mini NovaPop + thẻ nhân viên
      kit.block(torso, 0, 0.72, 0, 0.48, 0.52, 0.32, cfg.uniform, 0.065);
      kit.block(torso, 0, 0.94, 0, 0.5, 0.09, 0.33, cfg.accent, 0.03);
      kit.block(torso, 0, 0.98, 0, 0.22, 0.12, 0.22, cfg.skin, 0.025);
      kit.block(torso, 0.09, 0.76, 0.17, 0.11, 0.13, 0.02, PALETTE.pureWhite, 0.012);
      kit.block(torso, -0.11, 0.82, 0.168, 0.1, 0.1, 0.02, PALETTE.cyan, 0.015);

      head = kit.group(body, 0, 1.29, 0);
      kit.block(head, 0, 0, 0, 0.64, 0.59, 0.57, cfg.skin, 0.1);
      for (const s of [-1, 1]) {
        kit.block(head, s * 0.32, -0.03, 0, 0.08, 0.14, 0.13, cfg.skin, 0.03);
        kit.block(head, s * 0.22, -0.09, 0.282, 0.09, 0.038, 0.015, 0xf28482, 0.01);
      }
      kit.block(head, 0, -0.145, 0.288, 0.11, 0.028, 0.02, 0xa84a55, 0.01);

      if (cfg.glasses) {
        for (const s of [-1, 1]) {
          kit.block(head, s * 0.135, -0.005, 0.302, 0.16, 0.115, 0.022, PALETTE.navy, 0.018);
        }
        kit.block(head, 0, 0.01, 0.305, 0.08, 0.02, 0.02, PALETTE.navy);
      }

      const hCol = cfg.hairColor;
      kit.block(head, 0, 0.255, -0.02, 0.7, 0.18, 0.64, hCol, 0.07);
      kit.block(head, 0, 0.07, -0.23, 0.68, 0.42, 0.2, hCol, 0.05);
      if (cfg.hairStyle === "bun") kit.sphere(head, 0, 0.37, -0.22, 0.17, hCol, 10);
      else if (cfg.hairStyle === "ponytail") kit.block(head, 0, 0.08, -0.4, 0.22, 0.35, 0.2, hCol, 0.07);
      else if (cfg.hairStyle === "long") kit.block(head, 0, -0.15, -0.26, 0.64, 0.38, 0.15, hCol, 0.05);
      else if (cfg.hairStyle === "spiky") {
        for (const sx of [-0.16, 0, 0.16]) kit.block(head, sx, 0.36, 0.06, 0.15, 0.14, 0.18, hCol, 0.04);
      } else kit.block(head, -0.1, 0.2, 0.27, 0.38, 0.13, 0.1, hCol, 0.03);

      if (cfg.hat) {
        const hatCol =
          cfg.hat === "helmetWhite"
            ? PALETTE.pureWhite
            : cfg.hat === "helmetOrange"
              ? PALETTE.orange
              : cfg.hat === "cap"
                ? PALETTE.navyMid
                : 0x2563eb;
        kit.block(head, 0, 0.34, 0, 0.74, 0.17, 0.69, hatCol, 0.07);
        kit.block(head, 0, 0.27, 0.34, 0.66, 0.07, 0.28, hatCol, 0.025);
      }

      kit.batch(head);
      kit.batch(torso);

      eyes = kit.group(head, 0, -0.008, 0.295);
      for (const s of [-1, 1]) {
        kit.block(eyes, s * 0.135, 0, 0, 0.068, 0.102, 0.03, PALETTE.navy, 0.015);
        kit.block(eyes, s * 0.135 + 0.014, 0.024, 0.018, 0.024, 0.028, 0.01, PALETTE.pureWhite);
      }
      kit.batch(eyes);

      limbs = [-1, 1].map((side) => {
        const leg = kit.group(body, side * 0.135, 0.49, 0);
        const arm = kit.group(body, side * 0.315, 0.9, 0);
        kit.block(leg, 0, -0.18, 0, 0.2, 0.36, 0.23, 0x26355d, 0.03);
        kit.block(leg, 0, -0.41, 0.045, 0.21, 0.145, 0.31, PALETTE.navy, 0.04);
        kit.block(arm, 0, -0.1, 0, 0.17, 0.26, 0.22, cfg.uniform, 0.05);
        kit.block(arm, 0, -0.31, 0.01, 0.16, 0.21, 0.18, cfg.skin, 0.045);
        kit.batch(leg);
        kit.batch(arm);
        return { arm, leg, side };
      });

      const rightArm = limbs[1].arm;
      const leftArm = limbs[0].arm;

      propPhone = kit.group(rightArm, 0, -0.38, 0.08);
      kit.block(propPhone, 0, 0, 0, 0.06, 0.14, 0.025, PALETTE.navy, 0.008);
      kit.block(propPhone, 0, 0, -0.015, 0.048, 0.11, 0.008, PALETTE.cyan);
      propPhone.visible = false;

      propDoc = kit.group(leftArm, 0, -0.36, 0.14);
      kit.block(propDoc, 0, 0, 0, 0.24, 0.03, 0.3, PALETTE.white, 0.008);
      propDoc.visible = false;

      propDrink = kit.group(rightArm, 0, -0.38, 0.1);
      kit.tube(propDrink, 0, 0, 0, 0.05, 0.16, [PALETTE.violet, PALETTE.orange, PALETTE.green, PALETTE.pink][cfg.id % 4], 0.05, 10);
      propDrink.visible = false;

      propBox = kit.group(body, 0, 0.82, 0.42);
      kit.block(propBox, 0, 0, 0, 0.48, 0.36, 0.4, 0xf2b576, 0.025);
      kit.block(propBox, 0.06, 0, 0.205, 0.22, 0.12, 0.012, PALETTE.violet);
      propBox.visible = false;

      propBroom = kit.group(rightArm, 0, -0.36, 0.16);
      kit.tube(propBroom, 0, -0.22, 0, 0.025, 1.2, 0xa87449);
      kit.block(propBroom, 0, -0.82, 0, 0.34, 0.1, 0.1, PALETTE.cyan, 0.02);
      propBroom.visible = false;

      umbrella = kit.group(body, 0.26, 1.65, 0.06);
      kit.tube(umbrella, 0, -0.36, 0, 0.02, 0.88, kit.darkMetalMat);
      kit.tube(umbrella, 0, 0.18, 0, 0.08, 0.24, umbrellaColors[cfg.id % umbrellaColors.length], 0.68, 12);
      umbrella.visible = false;
    }

    const ring = new T.Mesh(
      new T.RingGeometry(0.56, 0.72, 24),
      new T.MeshBasicMaterial({ color: cfg.accent, side: T.DoubleSide }),
    );
    ring.rotation.x = -PI / 2;
    ring.position.y = 0.04;
    ring.visible = false;
    actor.add(ring);

    const hitH = useCustomGlb ? Math.max(1.65, charHeight + 0.18) : 2.05;
    // Cụm 3 hạt cảm xúc 3D nổi quanh đầu (hiện khi kích hoạt Kịch bản Cảm xúc — chung geometry nên cực nhẹ GPU!)
    const moodFxGroup = new T.Group();
    moodFxGroup.position.set(0, hitH + 0.15, 0);
    moodFxGroup.visible = false;
    const moodSparks = [0, 1, 2].map(() => {
      const sp = new T.Mesh(
        sharedSparkGeo,
        new T.MeshBasicMaterial({ color: 0xf59e0b }),
      );
      sp.userData.noAO = true;
      sp.userData.exempt = true;
      moodFxGroup.add(sp);
      return sp;
    });
    actor.add(moodFxGroup);

    let bubbleSprite = null;
    if (bubbleMats.work) {
      bubbleSprite = new T.Sprite(bubbleMats.work);
      bubbleSprite.position.set(0, hitH + 0.56, 0);
      bubbleSprite.scale.set(2.05, 0.62, 1);
      bubbleSprite.visible = false;
      bubbleSprite.userData.exempt = true;
      actor.add(bubbleSprite);
    }
    const hit = new T.Mesh(
      new T.BoxGeometry(useCustomGlb ? 1.38 : 1.18, hitH, useCustomGlb ? 1.28 : 1.08),
      new T.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(0, hitH / 2, 0);
    hit.userData = {
      pickType: "actor",
      actorId: cfg.id,
      label: useCustomGlb ? `${cfg.name} (${species}) · ${cfg.role}` : `${cfg.name} · ${cfg.role}`,
    };
    actor.add(hit);
    clickables.push(hit);

    actors.push({
      id: cfg.id,
      cfg,
      species,
      isGlbModel: useCustomGlb,
      actor,
      body,
      head,
      eyes,
      limbs,
      ring,
      moodFxGroup,
      moodSparks,
      moodKey: null,
      bubbleSprite,
      bubbleBaseY: hitH + 0.56,
      props: {
        phone: propPhone,
        doc: propDoc,
        drink: propDrink,
        box: propBox,
        broom: propBroom,
        umbrella,
      },
      blink: startBlink(),
      wpIndex: 0,
      points: [],
      target: { x: startPt.x, z: startPt.z, y: baseY },
      currentSpot: startPt,
      customTask: null,
      delay: 1.2 + (cfg.id % 6) * 0.75,
      phase: cfg.id * 0.68,
      taskProgress: 38 + ((cfg.id * 11) % 48),
      busy: false,
      kpiBonus: 0,
      stateLabel: "Đang làm việc",
      taskLabel: startPt.label,
      sitBlend: 0,
      meetingSeat: null,
      meetingSeatIdx: -1,
      meetingPhase: null,
    });
  });

  // Hiệu ứng vòng tròn mục tiêu 3D phát sáng khi Sếp Chỉ điểm trực tiếp trên sân 3D!
  const cmdPingGroup = new T.Group();
  cmdPingGroup.visible = false;
  const cmdPingOuter = new T.Mesh(
    new T.RingGeometry(1.1, 1.55, 32),
    new T.MeshBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.9, side: T.DoubleSide }),
  );
  cmdPingOuter.rotation.x = -PI / 2;
  cmdPingOuter.position.y = 0.08;
  const cmdPingInner = new T.Mesh(
    new T.RingGeometry(0.35, 0.72, 24),
    new T.MeshBasicMaterial({ color: 0x7047eb, transparent: true, opacity: 0.95, side: T.DoubleSide }),
  );
  cmdPingInner.rotation.x = -PI / 2;
  cmdPingInner.position.y = 0.1;
  const cmdPingBeam = new T.Mesh(
    new T.CylinderGeometry(0.12, 0.45, 5.2, 16, 1, true),
    new T.MeshBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false }),
  );
  cmdPingBeam.position.y = 2.65;
  cmdPingGroup.add(cmdPingOuter, cmdPingInner, cmdPingBeam);
  world.add(cmdPingGroup);
  let cmdPingUntil = 0;

  let activeBossCommand = null;

  function showCommandPing(x, z, durationMs = 6500) {
    cmdPingGroup.position.set(x, 0.24, z);
    cmdPingGroup.visible = true;
    cmdPingUntil = performance.now() + durationMs;
  }

  function planRoute(a, tx, tz, ty) {
    const targetY = ty ?? a.cfg.y ?? 0;
    const isGroundTarget = targetY <= 1.2;
    // Nếu nhân sự tầng cao (T2–T5) được lệnh xuống mặt đất -> đi xuống sảnh thang máy Tầng 1 trước!
    if (isGroundTarget && a.actor.position.y > 2.8) {
      a.actor.position.set(-28.0 + ((a.id % 5) - 2) * 0.9, 0.24, 18.4 + (a.id % 3) * 0.6);
    } else if (!isGroundTarget && a.actor.position.y <= 1.5) {
      a.actor.position.set(-28.0 + ((a.id % 3) - 1) * 0.8, targetY, 7.6);
    }
    a.target = { x: tx, z: tz, y: targetY };
    if (isGroundTarget && Math.hypot(tx - a.actor.position.x, tz - a.actor.position.z) > 4.5) {
      const p = findCampusPath(a.actor.position.x, a.actor.position.z, tx, tz, navGrid);
      a.points = p.length ? p : [[tx, tz]];
    } else {
      a.points = [[tx, tz]];
    }
  }

  function assignTask(actorId, taskKey) {
    const a = actors.find((x) => x.id === actorId);
    const task = ASSIGNABLE_TASKS[taskKey];
    if (!a || !task) return false;
    const spot = task.getSpot(a.cfg);
    a.customTask = { key: taskKey, spot, until: performance.now() + 30000, isBossCmd: true, kpiBonus: 1 };
    a.currentSpot = spot;
    planRoute(a, spot.x, spot.z, spot.y ?? a.cfg.y ?? 0);
    a.taskLabel = spot.label;
    a.taskProgress = 12;
    a.delay = 0;
    return true;
  }

  function clearActorCommands(actorIds = null) {
    const idSet = actorIds ? new Set(actorIds.map(Number)) : null;
    for (const a of actors) {
      if (idSet && !idSet.has(a.id)) continue;
      a.customTask = null;
      const home = a.cfg.waypoints[0];
      a.currentSpot = home;
      a.wpIndex = 0;
      planRoute(a, home.x, home.z, a.cfg.y ?? 0);
      a.taskLabel = home.label;
      a.taskProgress = 25;
      a.delay = 1.4 + (a.id % 4) * 0.5;
    }
    if (!idSet || (activeBossCommand && activeBossCommand.actorIds.every((id) => idSet.has(id)))) {
      activeBossCommand = null;
    }
    return true;
  }

  function commandActors(
    actorIds = [],
    {
      commandKey = "custom",
      label = "Thực thi mệnh lệnh Ban Giám đốc",
      targetLabel = "",
      getSpot = null,
      point = null,
      action = "inspect",
      durationMs = 40000,
      kpiBonus = 2,
    } = {},
  ) {
    if (commandKey === "return_work") {
      clearActorCommands(actorIds.length ? actorIds : null);
      return { count: actorIds.length || actors.length, cleared: true };
    }
    const idSet = new Set((actorIds || []).map(Number));
    const chosen = actors.filter((a) => idSet.has(a.id) && !onLeaveActorIds.has(a.id));
    if (!chosen.length) return { count: 0 };

    const nowMs = performance.now();
    const until = nowMs + Math.max(10000, Number(durationMs) || 40000);
    if (point) showCommandPing(point.x, point.z, 7500);

    chosen.forEach((a, idx) => {
      if (a.meetingSeat) {
        a.meetingSeat = null;
        a.meetingSeatIdx = -1;
        a.meetingPhase = null;
      }
      let spot;
      if (point) {
        const ringR = chosen.length === 1 ? 0 : 1.0 + Math.floor(idx / 6) * 1.3;
        const ang = (idx % 6) * ((Math.PI * 2) / Math.min(6, chosen.length));
        const sx = Math.max(-55, Math.min(55, point.x + Math.cos(ang) * ringR));
        const sz = Math.max(-40, Math.min(40, point.z + Math.sin(ang) * ringR));
        spot = { x: sx, z: sz, y: 0.24, action, label };
      } else if (typeof getSpot === "function") {
        spot = getSpot(a.cfg, idx, chosen.length);
      } else {
        spot = { ...a.cfg.waypoints[0], label };
      }

      a.customTask = {
        key: commandKey,
        spot,
        until,
        isBossCmd: true,
        kpiBonus,
        rewarded: false,
      };
      a.currentSpot = spot;
      planRoute(a, spot.x, spot.z, spot.y ?? 0.24);
      a.taskLabel = spot.label || label;
      a.taskProgress = 8;
      a.delay = 0;
    });

    if (!point && chosen[0]?.currentSpot) {
      showCommandPing(chosen[0].currentSpot.x, chosen[0].currentSpot.z, 5500);
    }

    activeBossCommand = {
      key: commandKey,
      label,
      targetLabel: targetLabel || `${chosen.length} nhân sự`,
      actorIds: chosen.map((a) => a.id),
      startedAt: nowMs,
      until,
      kpiBonus,
    };
    return { count: chosen.length, actorIds: activeBossCommand.actorIds };
  }

  function getCommandStatus() {
    if (!activeBossCommand) return { active: false };
    const nowMs = performance.now();
    if (nowMs > activeBossCommand.until) {
      activeBossCommand = null;
      return { active: false };
    }
    const members = actors.filter((a) => activeBossCommand.actorIds.includes(a.id));
    let arrived = 0;
    let avgProgress = 0;
    for (const a of members) {
      const d = Math.hypot(a.target.x - a.actor.position.x, a.target.z - a.actor.position.z);
      if (a.points.length === 0 && d <= 0.6) arrived++;
      avgProgress += a.taskProgress;
    }
    const total = members.length || 1;
    return {
      active: true,
      key: activeBossCommand.key,
      label: activeBossCommand.label,
      targetLabel: activeBossCommand.targetLabel,
      arrived,
      total: members.length,
      progress: Math.round(avgProgress / total),
      kpiBonus: activeBossCommand.kpiBonus,
      remainingSec: Math.max(0, Math.ceil((activeBossCommand.until - nowMs) / 1000)),
    };
  }

  // === QUẢN LÝ 6 KỊCH BẢN CẢM XÚC TẬP THỂ 40 NPC (GÓI 1) ===
  let activeEmotionScenario = null;

  function triggerEmotionScenario(scenarioKey) {
    const sc = EMOTION_SCENARIOS[scenarioKey];
    if (!sc) return null;
    const nowMs = performance.now();
    activeEmotionScenario = {
      key: sc.id,
      title: sc.title,
      short: sc.short,
      desc: sc.desc,
      accent: sc.accent,
      startedAt: nowMs,
      durationMs: sc.durationMs,
      until: nowMs + sc.durationMs,
    };
    const sparklePalette = {
      celebrate: [0xf59e0b, 0xff4d9d, 0x00d9ff],
      party: [0xec4899, 0x00d9ff, 0xfacc15],
      happy: [0x10b981, 0xfacc15, 0x38bdf8],
      focus: [0x00d9ff, 0x38bdf8, 0x7047eb],
      relax: [0xff4d9d, 0xf472b6, 0xfda4af],
      stressed: [0x38bdf8, 0xf97316, 0x93c5fd],
      tired: [0x94a3b8, 0xcbd5e1, 0x64748b],
      urgent: [0xef4444, 0xf97316, 0xfacc15],
      salute: [0x7047eb, 0xfacc15, 0x00d9ff],
    };
    for (const a of actors) {
      const mKey = sc.pickMood(a.cfg);
      a.moodKey = mKey;
      const cols = sparklePalette[mKey] || [0x00d9ff, 0x7047eb, 0xff4d9d];
      a.moodSparks.forEach((sp, i) => sp.material.color.setHex(cols[i % cols.length]));
    }
    return getEmotionStatus();
  }

  function clearEmotionScenario() {
    activeEmotionScenario = null;
    for (const a of actors) {
      a.moodKey = null;
      if (a.moodFxGroup) a.moodFxGroup.visible = false;
    }
    return getEmotionStatus();
  }

  function getEmotionStatus() {
    if (!activeEmotionScenario) return { active: false };
    const nowMs = performance.now();
    if (nowMs >= activeEmotionScenario.until) {
      clearEmotionScenario();
      return { active: false };
    }
    const elapsed = nowMs - activeEmotionScenario.startedAt;
    return {
      active: true,
      key: activeEmotionScenario.key,
      title: activeEmotionScenario.title,
      short: activeEmotionScenario.short,
      desc: activeEmotionScenario.desc,
      accent: activeEmotionScenario.accent,
      remainingSec: Math.max(0, Math.ceil((activeEmotionScenario.until - nowMs) / 1000)),
      progressPct: Math.min(100, Math.round((elapsed / activeEmotionScenario.durationMs) * 100)),
    };
  }

  function getActorInfo(actorId, state, activeOrder) {
    const a = actors.find((x) => x.id === actorId);
    if (!a) return null;
    const delivered = state ? done(state).length : 6;
    const kpi = Math.min(100, a.cfg.kpiBase + Math.min(4, Math.floor((delivered - 6) * 0.8)) + (a.kpiBonus || 0));
    const orderActive = activeOrder && a.cfg.stages.includes(activeOrder.stage);
    return {
      id: a.id,
      name: a.cfg.name,
      role: a.cfg.role,
      dept: a.cfg.dept,
      room: a.cfg.room,
      job: a.cfg.job,
      status: orderActive ? `Đang xử lý đơn ${activeOrder.id}` : a.stateLabel,
      task: orderActive ? `${a.taskLabel} (${activeOrder.id})` : a.taskLabel,
      progress: Math.round(a.taskProgress),
      kpi,
      busy: a.busy || !!a.customTask,
    };
  }

  let visibleAll = true;
  let qualityRank = 2; // 0 = low (22 NPC), 1 = medium (34 NPC), 2 = high/ultra (40 NPC)
  let onLeaveActorIds = new Set();

  function setOnLeaveActorIds(ids = []) {
    onLeaveActorIds = new Set((ids || []).map(Number));
  }

  // Trạng thái Cuộc Họp Toàn Công Ty / Ban Điều Hành tại Phòng Họp Tầng 2 (hỗ trợ 8 kịch bản + vòng sáng người phát biểu!)
  const meeting = {
    active: false,
    mode: "allHands",
    title: MEETING_MODES.allHands.title,
    participantIds: new Set(),
    speakerId: 7,
    applauseUntil: 0,
    elapsed: 0,
    simElapsed: 0,
  };

  function getOrderedParticipants(mode) {
    const cfg = MEETING_MODES[mode] || MEETING_MODES.allHands;
    const set = new Set(cfg.ids);
    const ordered = [];
    // Ghế 0: luôn là TGĐ Lê Hải Anh (id 7) tại Bục phát biểu
    if (set.has(7)) ordered.push(7);
    // Tạo danh sách ưu tiên để trưởng phòng báo cáo (reporterId) luôn ngồi ngay HÀNG ĐẦU giữa bàn (Ghế 3, đối diện TGĐ!)
    const rest = [];
    for (const id of EXECUTIVE_MEETING_IDS) {
      if (set.has(id) && id !== 7 && id !== cfg.reporterId) rest.push(id);
    }
    for (const id of cfg.ids) {
      if (id !== 7 && id !== cfg.reporterId && !rest.includes(id)) rest.push(id);
    }
    if (cfg.reporterId != null && cfg.reporterId !== 7 && set.has(cfg.reporterId)) {
      const insertAt = Math.min(2, rest.length); // -> seat index 3 (chính giữa hàng đầu bàn họp!)
      rest.splice(insertAt, 0, cfg.reporterId);
    }
    return [...ordered, ...rest];
  }

  function setMeetingSpeaker(actorId) {
    if (!meeting.active) return;
    meeting.speakerId = actorId == null ? 7 : Number(actorId);
  }

  function triggerMeetingApplause(durationSec = 3.8) {
    if (!meeting.active) return;
    meeting.applauseUntil = meeting.simElapsed + durationSec;
  }

  function startMeeting(mode = "allHands", { instant = false } = {}) {
    const cfg = MEETING_MODES[mode] || MEETING_MODES.allHands;
    const ordered = getOrderedParticipants(cfg.id);
    meeting.active = true;
    meeting.mode = cfg.id;
    meeting.title = cfg.title;
    meeting.participantIds = new Set(ordered);
    meeting.speakerId = 7;
    meeting.applauseUntil = 0;
    meeting.elapsed = 0;
    meeting.simElapsed = 0;

    const elevX = -28.0;
    const elevZ = 6.8;
    const f2Y = ZONES.admin.floor2Y;

    for (const a of actors) {
      const seatIdx = ordered.indexOf(a.id);
      if (seatIdx === -1) {
        // Nhân sự không thuộc thành phần cuộc họp (vd: khối xưởng khi Họp Ban Điều Hành 12 người)
        if (a.meetingSeat) {
          a.meetingSeat = null;
          a.meetingSeatIdx = -1;
          a.meetingPhase = null;
          const home = a.cfg.waypoints[0];
          const hy = a.cfg.y ?? 0;
          if (hy <= 3.0 && a.actor.position.y > 3.0) {
            a.actor.position.set(-28.0, 0.24, 18.2);
          }
          a.currentSpot = home;
          planRoute(a, home.x, home.z, hy);
          a.taskLabel = home.label;
        }
        continue;
      }

      const seat = MEETING_SEATS[seatIdx % MEETING_SEATS.length];
      const seatY = f2Y + (seat.seatType === "host" ? MEETING_STAGE_Y : 0);
      a.customTask = null;
      a.meetingSeat = seat;
      a.meetingSeatIdx = seatIdx;
      a.taskLabel =
        seat.seatType === "host"
          ? `Chủ trì: ${cfg.title}`
          : `Tham dự: ${cfg.title}`;
      a.taskProgress = instant ? 100 : 25;

      if (instant) {
        a.actor.position.set(seat.x, seatY, seat.z);
        a.actor.rotation.y = seat.yaw;
        a.target = { x: seat.x, z: seat.z, y: seatY };
        a.points = [];
        a.meetingPhase = "seated";
        a.stateLabel = seat.seatType === "host" ? "Đang chủ trì trên Sân khấu VIP" : "Đã có mặt dự họp";
      } else if (a.actor.position.y > 7.0) {
        // Nhân sự đang làm việc trên Tầng 3, 4, 5 Tháp Trụ sở -> đi ra cửa thang máy tầng cao rồi đi thang máy xuống Tầng 2!
        a.meetingPhase = "toElevator";
        a.target = { x: elevX, z: 7.4, y: a.actor.position.y };
        a.points = [[elevX, 7.4]];
      } else if (a.actor.position.y > 3.0) {
        a.meetingPhase = "toSeat";
        a.target = { x: seat.x, z: seat.z, y: seatY };
        a.points = [[seat.x, seat.z]];
      } else {
        a.meetingPhase = "toElevator";
        a.target = { x: elevX, z: elevZ, y: 0.24 };
        const p = findCampusPath(a.actor.position.x, a.actor.position.z, elevX, elevZ, navGrid);
        a.points = p.length ? p : [[elevX, elevZ]];
      }
    }
    return getMeetingStatus();
  }

  function gatherMeetingNow() {
    if (!meeting.active) return startMeeting("allHands", { instant: true });
    const f2Y = ZONES.admin.floor2Y;
    for (const a of actors) {
      if (!a.meetingSeat) continue;
      const seat = a.meetingSeat;
      const seatY = f2Y + (seat.seatType === "host" ? MEETING_STAGE_Y : 0);
      a.actor.position.set(seat.x, seatY, seat.z);
      a.actor.rotation.y = seat.yaw;
      a.target = { x: seat.x, z: seat.z, y: seatY };
      a.points = [];
      a.meetingPhase = "seated";
      a.taskProgress = 100;
      a.stateLabel = seat.seatType === "host" ? "Đang chủ trì trên Sân khấu VIP" : "Đã có mặt dự họp";
    }
    return getMeetingStatus();
  }

  function endMeeting() {
    if (!meeting.active) return getMeetingStatus();
    meeting.active = false;
    meeting.participantIds.clear();
    meeting.elapsed = 0;

    for (const a of actors) {
      if (!a.meetingSeat) continue;
      a.meetingSeat = null;
      a.meetingSeatIdx = -1;
      a.meetingPhase = null;
      const home = a.cfg.waypoints[0];
      const hy = a.cfg.y ?? 0;
      // Nhân sự tầng trệt/xưởng xuống sảnh Khu A; nhân sự Tầng 3-5 lên lại cửa thang máy tầng làm việc của mình!
      if (hy <= 3.0 && a.actor.position.y > 3.0) {
        a.actor.position.set(-28.0 + ((a.id % 5) - 2) * 0.9, 0.24, 18.2 + (a.id % 3) * 0.6);
      } else if (hy > 7.0) {
        a.actor.position.set(-28.0 + ((a.id % 3) - 1) * 0.8, hy, 7.6);
      }
      a.currentSpot = home;
      a.wpIndex = 0;
      planRoute(a, home.x, home.z, hy);
      a.taskLabel = home.label;
      a.taskProgress = 15;
      a.delay = 1.5 + (a.id % 5) * 0.6;
    }
    return getMeetingStatus();
  }

  function getMeetingStatus() {
    let arrivedCount = 0;
    let totalCount = 0;
    if (meeting.active) {
      for (const a of actors) {
        if (!a.meetingSeat) continue;
        totalCount++;
        if (a.meetingPhase === "seated") arrivedCount++;
      }
    }
    const speakerCfg = CREW_DATA.find((c) => c.id === meeting.speakerId) || CREW_DATA[7];
    return {
      active: meeting.active,
      mode: meeting.mode,
      title: meeting.title,
      speakerId: meeting.speakerId,
      speakerName: speakerCfg ? `${speakerCfg.role} ${speakerCfg.name}` : "Tổng Giám đốc Lê Hải Anh",
      applauding: meeting.active && meeting.simElapsed < meeting.applauseUntil,
      arrivedCount,
      totalCount,
      allArrived: meeting.active && totalCount > 0 && arrivedCount >= totalCount,
      elapsedSec: Math.floor(meeting.elapsed),
    };
  }

  function setEmployeesVisible(on) {
    visibleAll = !!on;
  }

  function setQuality(level) {
    qualityRank = level === "low" ? 0 : level === "high" || level === "ultra" ? 2 : 1;
  }

  function getVisibleCount() {
    return actors.filter((a) => a.actor.visible).length;
  }

  function update(
    dt,
    time,
    order,
    {
      highlightedActorId = null,
      floorFilter = "all",
      f2LiftOffset = 0,
      floorLifts = null,
      visibleFloors = null,
      showBubbles = true,
      raining = false,
      roofsHidden = false,
      rawDt = null,
    } = {},
  ) {
    const lifts = floorLifts || { f2: f2LiftOffset, f3: 0, f4: 0, f5: 0 };
    const visFloors = visibleFloors || {
      f1: floorFilter !== "f2",
      f2: floorFilter !== "f1",
      f3: !roofsHidden && floorFilter === "all",
      f4: !roofsHidden && floorFilter === "all",
      f5: !roofsHidden && floorFilter === "all",
    };
    const now = performance.now();
    if (activeEmotionScenario && now >= activeEmotionScenario.until) {
      clearEmotionScenario();
    }
    const bossActorPos = actors.find((x) => x.id === 7)?.actor.position || null;
    if (cmdPingGroup.visible) {
      if (now > cmdPingUntil) {
        cmdPingGroup.visible = false;
      } else {
        const pulse = 1 + 0.25 * Math.sin(time * 7.5);
        cmdPingOuter.scale.setScalar(pulse);
        cmdPingInner.scale.setScalar(1 + 0.14 * Math.cos(time * 9));
        cmdPingBeam.material.opacity = 0.2 + 0.14 * Math.sin(time * 6);
      }
    }
    const realDt = Math.min(0.06, Math.max(0, rawDt ?? dt));
    if (meeting.active) {
      meeting.elapsed += realDt;
      meeting.simElapsed += realDt;
    }
    const stage = order?.stage || 0;
    const activeIds = {
      1: [0, 2, 18, 26],
      2: [1, 2, 5],
      3: [3, 4, 14, 19, 20],
      4: [5, 6, 24],
      5: [6, 13],
    }[stage] || [];

    for (const a of actors) {
      const inMeeting = meeting.active && !!a.meetingSeat;
      const empFloor = a.cfg.floor || ((a.cfg.y ?? 0) > 3.0 ? 2 : 1);
      const isTowerUpper = empFloor >= 3;
      const isF2 = empFloor === 2;
      const driverInTruck = !inMeeting && a.id === 6 && stage === 5;
      const isOnLeave = !inMeeting && onLeaveActorIds.has(a.id);
      const allowedByQuality = inMeeting || !!a.customTask || (a.cfg.minQuality ?? 0) <= qualityRank;
      const allowedByFloor =
        inMeeting ||
        !!a.customTask ||
        (empFloor === 5
          ? !!visFloors.f5
          : empFloor === 4
            ? !!visFloors.f4
            : empFloor === 3
              ? !!visFloors.f3
              : empFloor === 2
                ? !!visFloors.f2
                : !!visFloors.f1);

      a.actor.visible = visibleAll && allowedByQuality && !driverInTruck && !isOnLeave && allowedByFloor;
      if (!a.actor.visible) continue;

      // === LUỒNG DI CHUYỂN & HOẠT ẢNH KHI ĐANG HỌP TẠI PHÒNG HỌP TẦNG 2 ===
      if (inMeeting) {
        const seat = a.meetingSeat;
        const mDt = realDt > 0 ? realDt : 0.016;
        const pos = a.actor.position;
        const f2TargetY = ZONES.admin.floor2Y + f2LiftOffset;
        const seatStageY = seat.seatType === "host" ? MEETING_STAGE_Y : 0;
        const seatTargetY = f2TargetY + seatStageY;

        // Dự phòng sau 7.5 giây: tự đưa nhân sự ở rất xa (như Cổng Logistics) vào cửa thang máy Tầng 2 để đạt đủ 40/40!
        if (meeting.elapsed > 7.5 && a.meetingPhase === "toElevator") {
          pos.set(-28.0, f2TargetY, 6.8);
          a.meetingPhase = "toSeat";
          a.target = { x: seat.x, z: seat.z, y: ZONES.admin.floor2Y + seatStageY };
          a.points = [[seat.x, seat.z]];
        }

        let mWalking = false;
        if (a.meetingPhase === "toElevator") {
          const curGoal = a.points.length ? a.points[0] : [-28.0, 6.8];
          const dx = curGoal[0] - pos.x;
          const dz = curGoal[1] - pos.z;
          const dist = Math.hypot(dx, dz);
          const step = Math.min(dist, 10.5 * mDt);
          if (dist > 0.001) {
            pos.x += (dx / dist) * step;
            pos.z += (dz / dist) * step;
            const targetYaw = Math.atan2(dx, dz);
            const diff = targetYaw - a.actor.rotation.y;
            a.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, mDt * 10);
          }
          const elevYGoal = a.target.y ?? 0.24;
          pos.y += (elevYGoal - pos.y) * Math.min(1, mDt * 8);
          a.phase += step * 5.8;
          mWalking = true;
          a.stateLabel = "Đang di chuyển tới Phòng Họp";
          a.taskProgress = Math.min(70, a.taskProgress + mDt * 8);
          if (dist < 0.55 || step >= dist) {
            if (a.points.length) a.points.shift();
            if (!a.points.length) {
              a.meetingPhase = "ridingUp";
              a.stateLabel = elevYGoal > 7.0 ? "Đang đi thang máy xuống Tầng 2" : "Đang đi thang máy lên Tầng 2";
            }
          }
        } else if (a.meetingPhase === "ridingUp") {
          pos.y += (f2TargetY - pos.y) * Math.min(1, mDt * 7.5);
          a.stateLabel = "Đang đi thang máy lên Tầng 2";
          a.taskProgress = Math.min(88, a.taskProgress + mDt * 18);
          if (Math.abs(f2TargetY - pos.y) < 0.16) {
            pos.y = f2TargetY;
            a.meetingPhase = "toSeat";
            a.target = { x: seat.x, z: seat.z, y: ZONES.admin.floor2Y + seatStageY };
            a.points = [[seat.x, seat.z]];
          }
        } else if (a.meetingPhase === "toSeat") {
          const dx = seat.x - pos.x;
          const dz = seat.z - pos.z;
          const dist = Math.hypot(dx, dz);
          const step = Math.min(dist, 6.2 * mDt);
          if (dist > 0.001) {
            pos.x += (dx / dist) * step;
            pos.z += (dz / dist) * step;
            const targetYaw = Math.atan2(dx, dz);
            const diff = targetYaw - a.actor.rotation.y;
            a.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, mDt * 10);
          }
          // Diễn giả bước lên 2 bậc sân khấu VIP mượt mà khi tiến gần bục phát biểu
          const walkGoalY = seat.seatType === "host" && dist < 2.1 ? seatTargetY : f2TargetY;
          pos.y += (walkGoalY - pos.y) * Math.min(1, mDt * 9);
          a.phase += step * 5.6;
          mWalking = dist > 0.18;
          a.stateLabel = seat.seatType === "host" ? "Đang bước lên Sân khấu VIP" : "Đang vào chỗ ngồi Phòng Họp";
          a.taskProgress = Math.min(96, a.taskProgress + mDt * 14);
          if (dist < 0.2 || step >= dist) {
            pos.set(seat.x, seatTargetY, seat.z);
            a.meetingPhase = "seated";
            a.taskProgress = 100;
          }
        } else {
          // Đã có mặt ổn định tại chỗ ngồi / sân khấu phát biểu nâng cao (+0.78m)
          pos.set(seat.x, seatTargetY, seat.z);
          const diff = seat.yaw - a.actor.rotation.y;
          a.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, mDt * 8);
          a.stateLabel = seat.seatType === "host" ? "Đang chủ trì trên Sân khấu VIP" : "Đang dự họp Ban Điều Hành";
          a.taskProgress = 100;
        }

        const isHost = seat.seatType === "host";
        const isCurrentSpeaker = a.id === meeting.speakerId;
        const seated = a.meetingPhase === "seated";
        const mt = meeting.simElapsed;
        const globalApplause = mt < meeting.applauseUntil;

        // Bật vòng sáng nổi bật dưới chân NGƯỜI ĐANG PHÁT BIỂU (TGĐ trên sân khấu VIP hoặc Trưởng phòng báo cáo!)
        a.ring.visible = isCurrentSpeaker || highlightedActorId === a.id;
        if (a.ring.visible) {
          a.ring.scale.setScalar(
            (isCurrentSpeaker ? 1.28 : 1.0) + 0.16 * Math.sin(mt * 6.0 + a.id),
          );
        }
        if (a.bubbleSprite) {
          a.bubbleSprite.visible = showBubbles && isCurrentSpeaker && !!bubbleMats.meeting;
          if (a.bubbleSprite.visible) {
            a.bubbleSprite.material = bubbleMats.meeting;
            // Đặt bong bóng "🎤 Phát biểu" gọn bên cạnh diễn giả để KHÔNG che màn hình KPI phía sau!
            a.bubbleSprite.position.x = isHost ? 1.25 : 0;
            a.bubbleSprite.position.y = (isHost ? a.bubbleBaseY - 0.18 : a.bubbleBaseY) + 0.12 * Math.sin(mt * 5.0);
          }
        }

        // Phụ kiện họp sạch sẽ (người phát biểu & hàng đầu cầm tập báo cáo)
        a.props.phone.visible = false;
        a.props.drink.visible = false;
        a.props.box.visible = false;
        a.props.broom.visible = false;
        a.props.umbrella.visible = false;
        a.props.doc.visible = !mWalking && (isCurrentSpeaker || isHost || (a.meetingSeatIdx >= 1 && a.meetingSeatIdx <= 5));

        if (seated) {
          a.stateLabel = isCurrentSpeaker
            ? "Đang phát biểu báo cáo trong cuộc họp"
            : isHost
              ? "Đang chủ trì & lắng nghe báo cáo"
              : "Đang dự họp Ban Điều Hành";
        }

        // Người đang phát biểu sẽ đứng thẳng nổi bật lên một chút khi báo cáo!
        const isSitting = seated && !isHost && !isCurrentSpeaker;
        a.sitBlend += ((isSitting ? 1 : 0) - a.sitBlend) * Math.min(1, mDt * 7);

        if (a.isGlbModel) {
          if (mWalking) {
            const gait = Math.sin(a.phase);
            const hop = Math.abs(gait) * 0.16;
            const sy = 1 + 0.055 * Math.cos(a.phase * 2);
            const sxz = 1 / Math.sqrt(sy);
            a.body.position.y = hop;
            a.body.rotation.set(0.08, 0, gait * 0.13);
            a.body.scale.set(sxz, sy, sxz);
          } else if (isCurrentSpeaker && seated) {
            // Người đang phát biểu (TGĐ hoặc Trưởng phòng): đứng thẳng, nhún nhấn giọng & xoay quan sát mọi người!
            const talkBob = (isHost ? 0 : 0.14) + Math.abs(Math.sin(mt * 4.8)) * 0.08;
            const scanYaw = Math.sin(mt * 1.35) * 0.36;
            const sy = 1 + 0.038 * Math.sin(mt * 4.8);
            const sxz = 1 / Math.sqrt(sy);
            a.body.position.y = talkBob;
            a.body.rotation.set(0.05 * Math.sin(mt * 3.4), scanYaw, Math.sin(mt * 2.8) * 0.06);
            a.body.scale.set(sxz, sy, sxz);
          } else {
            // Các nhân sự lắng nghe & đồng loạt vỗ tay nhún nhảy hưởng ứng khi chốt Nghị quyết!
            const cheerWave = Math.sin(mt * 1.1 - a.meetingSeatIdx * 0.18);
            const cheering = seated && (globalApplause || cheerWave > 0.72);
            const hop = cheering ? Math.abs(Math.sin(mt * 11.5 + a.id)) * 0.15 : Math.abs(Math.sin(mt * 2.4 + a.id)) * 0.025;
            const nod = cheering ? 0.09 * Math.sin(mt * 11.5 + a.id) : 0.04 * Math.sin(mt * 2.1 + a.id);
            const sy = 1 + (cheering ? 0.06 * Math.sin(mt * 11.5 + a.id) : 0.02 * Math.sin(mt * 2.5 + a.id));
            const sxz = 1 / Math.sqrt(sy);
            a.body.position.y = -0.05 * a.sitBlend + hop;
            a.body.rotation.set(nod, Math.sin(mt * 1.2 + a.id) * 0.09, cheering ? Math.sin(mt * 9.5 + a.id) * 0.1 : 0);
            a.body.scale.set(sxz, sy, sxz);
          }
        } else if (a.limbs) {
          const gait = mWalking ? Math.sin(a.phase) : 0;
          a.body.position.y = -0.18 * a.sitBlend + (mWalking ? Math.abs(gait) * 0.05 : 0.02 * Math.sin(3 * mt + a.id));
          const [left, right] = a.limbs;
          left.leg.rotation.x = mWalking ? -gait * 0.52 : -1.15 * a.sitBlend;
          right.leg.rotation.x = mWalking ? gait * 0.52 : -1.15 * a.sitBlend;
          left.arm.rotation.x = isCurrentSpeaker ? -0.75 + 0.28 * Math.sin(mt * 5.2) : -0.45;
          right.arm.rotation.x = isCurrentSpeaker ? -0.75 - 0.28 * Math.sin(mt * 5.2) : -0.45;
        }
        continue;
      }

      const orderBusy = activeIds.includes(a.id);
      if (a.customTask && now > a.customTask.until) {
        const home = a.cfg.waypoints[0];
        a.customTask = null;
        a.currentSpot = home;
        planRoute(a, home.x, home.z, a.cfg.y ?? 0);
        a.taskLabel = home.label;
      }
      if (orderBusy && !a.busy) {
        a.customTask = null;
        a.wpIndex = 0;
        const sp = a.cfg.waypoints[0];
        a.currentSpot = sp;
        planRoute(a, sp.x, sp.z, a.cfg.y ?? 0);
        a.taskLabel = sp.label;
        a.delay = 0;
      }
      a.busy = orderBusy;

      const activeMood = activeEmotionScenario ? a.moodKey : null;
      const moodDef = activeMood ? EMOTION_DEFS[activeMood] : null;
      const showRing = orderBusy || !!a.customTask || highlightedActorId === a.id || !!moodDef;
      a.ring.visible = showRing;
      if (showRing) {
        a.ring.material.color.setHex(
          moodDef
            ? moodDef.color
            : a.customTask?.isBossCmd
              ? 0x00d9ff
              : a.cfg.accent,
        );
        const ringPulse = activeMood === "urgent" ? 0.24 * Math.sin(time * 14 + a.id) : 0.15 * Math.sin(time * 6 + a.id);
        a.ring.scale.setScalar(1 + ringPulse);
      }

      // Hiệu ứng 3 hạt cảm xúc 3D lơ lửng quanh đầu nhân vật khi có kịch bản cảm xúc!
      if (a.moodFxGroup) {
        a.moodFxGroup.visible = !!moodDef;
        if (moodDef) {
          a.moodSparks.forEach((sp, i) => {
            const ang = time * (activeMood === "celebrate" || activeMood === "party" ? 4.2 : activeMood === "tired" ? 1.0 : 2.6) + i * ((PI * 2) / 3) + a.id;
            const rad = activeMood === "stressed" ? 0.52 : activeMood === "celebrate" || activeMood === "party" ? 0.62 : 0.48;
            const yFloat =
              activeMood === "stressed"
                ? 0.22 - ((time * 1.4 + i * 0.33) % 0.45)
                : activeMood === "tired"
                  ? ((time * 0.45 + i * 0.33) % 0.65)
                  : ((time * 0.95 + i * 0.33) % 0.72);
            sp.position.set(Math.cos(ang) * rad, yFloat, Math.sin(ang) * rad);
            const sc = activeMood === "urgent" ? 1.15 + 0.35 * Math.sin(time * 14 + i) : 0.75 + 0.35 * Math.sin(time * 5 + i);
            sp.scale.setScalar(sc);
            sp.rotation.set(time * 2, time * 3, i);
          });
        }
      }

      const pos = a.actor.position;
      const curGoal = a.points.length ? a.points[0] : [a.target.x, a.target.z];
      const dx = curGoal[0] - pos.x;
      const dz = curGoal[1] - pos.z;
      const dist = Math.hypot(dx, dz);
      // Nếu đang đứng nghiêm Chào Sếp (salute) hoặc Nhảy tiệc (party / celebrate) thì đứng tại chỗ biểu cảm cực rõ!
      const holdForMood = activeMood === "salute" || activeMood === "party" || activeMood === "celebrate";
      const walking = !holdForMood && (a.points.length > 0 || dist > 0.25);

      // Tính cao độ đồng bộ chế độ Tách 5 tầng (5-Floor Exploded View) cho T2, T3, T4 & T5!
      const empLift =
        empFloor === 5
          ? lifts.f5 || 0
          : empFloor === 4
            ? lifts.f4 || 0
            : empFloor === 3
              ? lifts.f3 || 0
              : empFloor === 2
                ? lifts.f2 || 0
                : 0;
      const desiredY = a.target.y + empLift;

      if (walking) {
        const moodSpdMult =
          activeMood === "focus" || activeMood === "urgent" || activeMood === "stressed"
            ? 1.45
            : activeMood === "tired"
              ? 0.62
              : 1.0;
        const spd = (orderBusy || a.customTask ? 3.5 : 2.05) * moodSpdMult * dt;
        const step = Math.min(dist, spd);
        let nx = dist > 0.001 ? pos.x + (dx / dist) * step : pos.x;
        let nz = dist > 0.001 ? pos.z + (dz / dist) * step : pos.z;

        // Lực tách nhẹ tránh đi xuyên qua đồng nghiệp cùng tầng
        for (const o of actors) {
          if (o.id === a.id || !o.actor.visible) continue;
          if (Math.abs(o.actor.position.y - pos.y) > 1.5) continue;
          const ox = pos.x - o.actor.position.x;
          const oz = pos.z - o.actor.position.z;
          const od = Math.hypot(ox, oz);
          if (od > 0.01 && od < 1.1) {
            const push = ((1.1 - od) / 1.1) * 0.9 * dt;
            nx += (ox / od) * push;
            nz += (oz / od) * push;
          }
        }
        pos.x = nx;
        pos.z = nz;
        pos.y += (desiredY - pos.y) * Math.min(1, dt * 6);

        if (dist > 0.02) {
          const targetYaw = Math.atan2(dx, dz);
          const diff = targetYaw - a.actor.rotation.y;
          a.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 8);
        }

        if (dist < 0.25 || step >= dist) {
          if (a.points.length) a.points.shift();
        }

        a.phase += step * 5.6;
        a.stateLabel = "Đang di chuyển";
        a.taskProgress = Math.min(95, a.taskProgress + dt * 3.5);
      } else {
        pos.y += (desiredY - pos.y) * Math.min(1, dt * 7);
        a.delay -= dt;
        a.taskProgress = Math.min(100, a.taskProgress + dt * (a.customTask?.isBossCmd ? 11 : 7));
        if (a.customTask?.isBossCmd && !a.customTask.rewarded && a.taskProgress >= 95) {
          a.customTask.rewarded = true;
          a.kpiBonus = Math.min(6, (a.kpiBonus || 0) + (a.customTask.kpiBonus || 1));
        }
        if (a.delay <= 0 && dt > 0 && !a.customTask) {
          a.wpIndex = (a.wpIndex + 1) % a.cfg.waypoints.length;
          const next = a.cfg.waypoints[a.wpIndex];
          a.currentSpot = next;
          planRoute(a, next.x, next.z, a.cfg.y ?? 0);
          a.taskLabel = next.label;
          a.taskProgress = 12;
          a.delay = orderBusy ? 2.4 : 4.2 + (a.id % 5) * 1.2;
        }
      }

      const act = walking ? "walk" : a.currentSpot?.action || "idle";
      if (!walking) {
        a.stateLabel =
          {
            type: "Đang làm việc trên máy tính",
            phone: "Đang gọi điện trao đổi",
            meeting: "Đang họp nhóm",
            document: "Đang xử lý hồ sơ",
            drink: "Đang nghỉ ngơi uống nước",
            operate: "Đang vận hành máy móc",
            inspect: "Đang kiểm tra giám sát",
            carry: "Đang vận chuyển hàng hóa",
            clean: "Đang vệ sinh cảnh quan",
          }[act] || "Đang làm việc";
      }

      // Hiện phụ kiện phù hợp & bung ô che mưa khi ở ngoài trời (Kịch bản Mời NovaPop -> cầm sẵn lon nước!)
      a.props.phone.visible = !walking && !moodDef && act === "phone";
      a.props.doc.visible = !walking && (!moodDef || activeMood === "focus") && (act === "document" || act === "meeting" || act === "inspect");
      a.props.drink.visible = activeMood === "relax" || (!walking && !moodDef && act === "drink");
      a.props.box.visible = !moodDef && (act === "carry" || (walking && a.currentSpot?.action === "carry"));
      a.props.broom.visible = !moodDef && act === "clean";
      a.props.umbrella.visible = raining && !!a.cfg.outdoor;

      if (moodDef) {
        a.stateLabel = `${moodDef.icon} ${moodDef.status}`;
        if (activeMood === "salute" && bossActorPos && a.id !== 7) {
          const toBossYaw = Math.atan2(bossActorPos.x - pos.x, bossActorPos.z - pos.z);
          const diff = toBossYaw - a.actor.rotation.y;
          a.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 8);
        }
      }

      // Bong bóng trạng thái gọn nhẹ trên đầu nhân sự nổi bật (khi bật Kịch bản Cảm xúc -> ưu tiên hiện biểu cảm rõ rệt!)
      if (a.bubbleSprite) {
        const wantsBubble = moodDef
          ? a.id === 7 || a.id % 2 === 0 || highlightedActorId === a.id
          : showBubbles &&
            (orderBusy ||
              !!a.customTask ||
              highlightedActorId === a.id ||
              a.id === 7 ||
              a.id === 38 ||
              a.id === 32 ||
              a.id === 35 ||
              (!walking && a.id % 4 === 0));
        a.bubbleSprite.visible = wantsBubble;
        if (wantsBubble) {
          const bKey = moodDef
            ? moodDef.bubble
            : a.customTask?.isBossCmd
            ? "command"
            : orderBusy
              ? "order"
              : act === "phone"
              ? "phone"
              : act === "drink"
                ? "drink"
                : act === "carry"
                  ? "carry"
                  : act === "operate"
                    ? "operate"
                    : act === "inspect"
                      ? "inspect"
                      : act === "meeting"
                        ? "meeting"
                        : "work";
          if (bubbleMats[bKey]) a.bubbleSprite.material = bubbleMats[bKey];
          a.bubbleSprite.position.x = 0;
          a.bubbleSprite.position.y = a.bubbleBaseY + 0.08 * Math.sin(time * 3.2 + a.id);
        }
      }

      const isSitting = !walking && !holdForMood && (act === "type" || act === "meeting");
      a.sitBlend += ((isSitting ? 1 : 0) - a.sitBlend) * Math.min(1, dt * 6);

      if (a.isGlbModel) {
        // Hoạt ảnh dễ thương kiểu Chiikawa (ưu tiên 7+ biểu cảm cảm xúc sinh động khi có Kịch bản Cảm xúc!)
        const gait = walking ? Math.sin(a.phase) : 0;
        if (activeMood === "celebrate") {
          const jump = Math.abs(Math.sin(time * 7.2 + a.id * 0.7)) * 0.36;
          const sy = 1 + 0.1 * Math.sin(time * 14.4 + a.id);
          const sxz = 1 / Math.sqrt(sy);
          a.body.position.y = jump;
          a.body.rotation.set(0.06 * Math.sin(time * 7.2), (time * 3.4 + a.id) % (PI * 2), 0.14 * Math.sin(time * 7.2 + a.id));
          a.body.scale.set(sxz, sy, sxz);
        } else if (activeMood === "party") {
          // 40 NPC nhảy đồng diễn theo làn sóng cực đáng yêu!
          const wave = Math.sin(time * 7.5 - a.id * 0.42);
          const jump = Math.max(0, wave) * 0.34;
          const sy = 1 + 0.09 * wave;
          const sxz = 1 / Math.sqrt(sy);
          a.body.position.y = jump;
          a.body.rotation.set(0.08 * Math.cos(time * 7.5 - a.id * 0.42), 0.55 * Math.sin(time * 3.75 - a.id * 0.42), 0.18 * Math.sin(time * 7.5 - a.id * 0.42));
          a.body.scale.set(sxz, sy, sxz);
        } else if (activeMood === "salute") {
          const snap = Math.abs(Math.sin(time * 3.4 + a.id)) * 0.06;
          a.body.position.y = snap;
          a.body.rotation.set(-0.04, 0, 0);
          a.body.scale.set(0.97, 1.07, 0.97);
        } else if (activeMood === "urgent" && !walking) {
          const stomp = Math.abs(Math.sin(time * 13.5 + a.id)) * 0.2;
          a.body.position.y = stomp;
          a.body.rotation.set(0.12, Math.sin(time * 18 + a.id) * 0.16, Math.sin(time * 22 + a.id) * 0.14);
          a.body.scale.set(1.05, 0.94 + stomp * 0.4, 1.05);
        } else if (activeMood === "stressed" && !walking) {
          const jitter = Math.sin(time * 24 + a.id);
          a.body.position.y = Math.abs(Math.sin(time * 10 + a.id)) * 0.07;
          a.body.rotation.set(0.1, jitter * 0.12, jitter * 0.1);
          a.body.scale.set(0.98, 1.02, 0.98);
        } else if (activeMood === "tired" && !walking) {
          const nod = 0.18 + 0.1 * Math.sin(time * 1.5 + a.id);
          a.body.position.y = -0.09;
          a.body.rotation.set(nod, Math.sin(time * 0.8 + a.id) * 0.08, Math.sin(time * 1.2 + a.id) * 0.08);
          a.body.scale.set(1.05, 0.9, 1.05);
        } else if (activeMood === "relax" && !walking) {
          const sip = Math.max(0, Math.sin(time * 2.2 + a.id));
          a.props.drink.position.y = 0.62 + sip * 0.26;
          a.body.position.y = Math.abs(Math.sin(time * 2.6 + a.id)) * 0.05;
          a.body.rotation.set(-0.08 * sip, Math.sin(time * 1.8 + a.id) * 0.18, Math.sin(time * 2.2 + a.id) * 0.1);
          a.body.scale.set(1, 1.02, 1);
        } else if (activeMood === "happy" && !walking) {
          const hop = Math.abs(Math.sin(time * 5.8 + a.id)) * 0.16;
          a.body.position.y = hop;
          a.body.rotation.set(0, Math.sin(time * 3.0 + a.id) * 0.25, Math.sin(time * 5.8 + a.id) * 0.12);
          a.body.scale.set(0.98, 1.04, 0.98);
        } else if (activeMood === "focus" && !walking) {
          const fast = Math.abs(Math.sin(time * 13.0 + a.id)) * 0.07;
          a.body.position.y = -0.05 * a.sitBlend + fast;
          a.body.rotation.set(0.14, 0, Math.sin(time * 12.0 + a.id) * 0.07);
          a.body.scale.set(0.99, 1.03, 0.99);
        } else if (walking) {
          const hop = Math.abs(gait) * (activeMood === "urgent" ? 0.22 : activeMood === "tired" ? 0.08 : 0.16);
          const sy = 1 + 0.055 * Math.cos(a.phase * 2);
          const sxz = 1 / Math.sqrt(sy);
          a.body.position.y = hop;
          a.body.rotation.set(activeMood === "tired" ? 0.16 : 0.08, 0, gait * 0.13);
          a.body.scale.set(sxz, sy, sxz);
        } else {
          const breathe = 1 + 0.022 * Math.sin(time * 2.6 + a.id);
          const bx = 1 / Math.sqrt(breathe);
          let hop = 0;
          let rx = 0;
          let ry = 0;
          let rz = 0;
          if (act === "type" || act === "operate") {
            hop = Math.abs(Math.sin(time * 8.5 + a.id)) * 0.045;
            rx = 0.06;
            rz = Math.sin(time * 6.5 + a.id) * 0.045;
          } else if (act === "phone") {
            rx = 0.05 * Math.sin(time * 4.2 + a.id);
            rz = 0.06;
          } else if (act === "drink") {
            const sip = Math.max(0, Math.sin(time * 1.8 + a.id));
            rx = -0.1 * sip;
            a.props.drink.position.y = 0.62 + sip * 0.24;
          } else if (act === "clean") {
            ry = Math.sin(time * 4.5 + a.id) * 0.28;
            rz = Math.sin(time * 4.5 + a.id) * 0.08;
            a.props.broom.rotation.z = Math.sin(time * 4.5 + a.id) * 0.28;
          } else if (act === "carry") {
            hop = Math.abs(Math.sin(time * 3.2 + a.id)) * 0.035;
          } else {
            ry = Math.sin(time * 1.5 + a.id) * 0.22;
          }
          if (orderBusy) hop += Math.abs(Math.sin(time * 6.0 + a.id)) * 0.055;
          a.body.position.y = -0.06 * a.sitBlend + hop;
          a.body.rotation.set(rx, ry, rz);
          a.body.scale.set(bx, breathe, bx);
        }
      } else {
        if (dt > 0 && a.eyes) a.eyes.scale.y = tickBlink(a.blink, dt, orderBusy) ? 0.08 : 1;
        const gait = walking ? Math.sin(a.phase) : 0;
        a.body.position.y =
          -0.18 * a.sitBlend + (walking ? Math.abs(gait) * 0.05 : 0.015 * Math.sin(2.5 * time + a.id));
        if (a.head) a.head.rotation.y = walking ? 0 : 0.25 * Math.sin(1.6 * time + a.id);

        const [left, right] = a.limbs;
        if (walking) {
          if (a.props.box.visible) {
            left.arm.rotation.x = -1.15;
            right.arm.rotation.x = -1.15;
          } else {
            left.arm.rotation.x = gait * 0.55;
            right.arm.rotation.x = a.props.umbrella.visible ? -1.05 : -gait * 0.55;
          }
          left.leg.rotation.x = -gait * 0.52;
          right.leg.rotation.x = gait * 0.52;
        } else {
          left.leg.rotation.x = -1.15 * a.sitBlend;
          right.leg.rotation.x = -1.15 * a.sitBlend;
          if (act === "type" || act === "operate") {
            left.arm.rotation.x = -1.0 + 0.14 * Math.sin(time * 11 + a.id);
            right.arm.rotation.x = -1.0 + 0.14 * Math.cos(time * 11 + a.id);
          } else if (act === "phone") {
            left.arm.rotation.x = -0.15;
            right.arm.rotation.x = -2.0;
          } else if (act === "drink") {
            const sip = Math.max(0, Math.sin(time * 1.8 + a.id));
            left.arm.rotation.x = -0.15;
            right.arm.rotation.x = -0.8 - sip * 0.9;
          } else if (act === "clean") {
            left.arm.rotation.x = -0.7 + 0.32 * Math.sin(time * 5 + a.id);
            right.arm.rotation.x = -0.7 - 0.32 * Math.sin(time * 5 + a.id);
          } else if (act === "carry") {
            left.arm.rotation.x = -1.15;
            right.arm.rotation.x = -1.15;
          } else {
            left.arm.rotation.x = -0.45 + 0.18 * Math.sin(time * 3 + a.id);
            right.arm.rotation.x = a.props.umbrella.visible ? -1.05 : -0.25;
          }
        }
      }
    }
  }

  return {
    actors,
    clickables,
    assignTask,
    commandActors,
    clearActorCommands,
    getCommandStatus,
    triggerEmotionScenario,
    clearEmotionScenario,
    getEmotionStatus,
    startMeeting,
    gatherMeetingNow,
    setMeetingSpeaker,
    triggerMeetingApplause,
    endMeeting,
    getMeetingStatus,
    getActorInfo,
    getActorPosition: (id) => actors.find((x) => x.id === id)?.actor.position.clone() || null,
    setEmployeesVisible,
    areEmployeesVisible: () => visibleAll,
    setOnLeaveActorIds,
    setQuality,
    getVisibleCount,
    update,
  };
}
