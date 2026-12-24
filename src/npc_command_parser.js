// Bộ phân tích câu lệnh tiếng Việt điều khiển 40 NPC (dùng chung cho Web 3D, Micro giọng nói & Zalo Bot Nova AI).
import { normalize } from "./model.js";
import { CREW_DATA } from "./world/campus.js";

export const NPC_COMMAND_PRESETS = {
  overtime_factory: {
    key: "overtime_factory",
    short: "Tăng ca SX",
    label: "Tăng ca sản xuất Nhà máy Khu B",
    voice: "Mệnh lệnh Tổng Giám đốc: Khối sản xuất tập trung tăng ca vận hành 3 dây chuyền tại Nhà máy Khu B!",
    view: "line",
    openRoofs: true,
    turnOnFactoryLine: true,
    defaultGroup: "factory",
    action: "operate",
    durationMs: 42000,
    kpiBonus: 2,
    getSpot: (cfg, idx) => ({
      x: -14 + (idx % 7) * 4.0,
      z: -24 + Math.floor(idx / 7) * 3.8,
      y: 0.24,
      action: idx % 3 === 0 ? "inspect" : "operate",
      label: "Tăng ca vận hành 3 dây chuyền Nhà máy Khu B",
    }),
  },
  audit_warehouse: {
    key: "audit_warehouse",
    short: "Kiểm kê kho",
    label: "Tổng kiểm kê Kho Nguyên liệu C & Thành phẩm D",
    voice: "Mệnh lệnh kiểm kê toàn diện: Đội kho vận di chuyển kiểm tra số lượng từng dãy kệ tại Khu C và Khu D!",
    view: "warehouse",
    openRoofs: true,
    defaultGroup: "warehouse",
    action: "document",
    durationMs: 40000,
    kpiBonus: 2,
    getSpot: (cfg, idx) =>
      idx % 3 === 0
        ? {
            x: -44 + (idx % 4) * 3.2,
            z: -24 + Math.floor(idx / 4) * 2.8,
            y: 0.24,
            action: "inspect",
            label: "Kiểm kê nguyên vật liệu BOM tại Kho Khu C",
          }
        : {
            x: 22 + (idx % 4) * 3.5,
            z: -24 + Math.floor(idx / 4) * 2.8,
            y: 0.24,
            action: "document",
            label: "Kiểm kê tồn kho kệ A01–D02 tại Kho Khu D",
          },
  },
  dispatch_logistics: {
    key: "dispatch_logistics",
    short: "Xuất hàng E",
    label: "Tổng xuất hàng & điều phối xe tải Khu E",
    voice: "Mệnh lệnh xuất hàng khẩn: Nhân sự kho vận và giao hàng tập trung tại cửa Dock và Trung tâm Logistics Khu E!",
    view: "logistics",
    openRoofs: false,
    defaultGroup: "logistics",
    action: "carry",
    durationMs: 38000,
    kpiBonus: 2,
    getSpot: (cfg, idx) => ({
      x: 39.5 + (idx % 3) * 3.0,
      z: -25 + Math.floor(idx / 3) * 3.8,
      y: 0.24,
      action: idx % 2 === 0 ? "carry" : "document",
      label: "Bốc xếp thùng hàng lên xe tải tại Khu E Logistics",
    }),
  },
  vip_reception: {
    key: "vip_reception",
    short: "Tiếp VIP",
    label: "Đón tiếp đối tác VIP tại Sảnh chính & Quảng trường",
    voice: "Mệnh lệnh đón khách V I P: Khối Kinh doanh, Lễ tân và Chăm sóc khách hàng ra Sảnh chính và Quảng trường đón đối tác!",
    view: "gate",
    openRoofs: false,
    defaultGroup: "sales",
    action: "document",
    durationMs: 38000,
    kpiBonus: 2,
    getSpot: (cfg, idx) => ({
      x: -33 + (idx % 6) * 2.1,
      z: 21.5 + Math.floor(idx / 6) * 2.2,
      y: 0.06,
      action: idx % 2 === 0 ? "document" : "phone",
      label: "Đón tiếp khách hàng & đối tác VIP tại Sảnh NovaPop",
    }),
  },
  urgent_meeting: {
    key: "urgent_meeting",
    short: "Họp khẩn",
    label: "Triệu tập họp khẩn tại Phòng Họp Tầng 2",
    voice: "Mệnh lệnh họp khẩn: Mời các cán bộ được triệu tập di chuyển ngay về Phòng Họp Ban Điều Hành Tầng 2!",
    view: "meeting",
    openRoofs: true,
    triggerMeeting: true,
    defaultGroup: "executive",
    action: "meeting",
    durationMs: 45000,
    kpiBonus: 2,
    getSpot: (cfg) => cfg.waypoints[0],
  },
  security_patrol: {
    key: "security_patrol",
    short: "Tuần tra",
    label: "Tuần tra an ninh Cổng chính, Bãi xe EV & Khuôn viên",
    voice: "Mệnh lệnh an ninh: Đội tuần tra kiểm tra toàn bộ Cổng chính, Bãi xe điện và tuyến đường nội bộ!",
    view: "parking",
    openRoofs: false,
    defaultGroup: "security",
    action: "inspect",
    durationMs: 40000,
    kpiBonus: 1,
    getSpot: (cfg, idx) => {
      const posts = [
        [-30, 35.5], [-43, 27], [-14, 34], [10, 34], [43, 33], [46, 8], [26, 26], [-48, 8],
      ];
      const pt = posts[idx % posts.length];
      return {
        x: pt[0] + ((idx % 3) - 1) * 1.4,
        z: pt[1] + (Math.floor(idx / 8) % 2) * 1.5,
        y: 0.05,
        action: "inspect",
        label: "Tuần tra an ninh & kiểm soát ra vào toàn khuôn viên",
      };
    },
  },
  lunch_break: {
    key: "lunch_break",
    short: "Ăn trưa F",
    label: "Nghỉ trưa & thưởng thức nước ngọt tại Căn tin Khu F",
    voice: "Thông báo giờ nghỉ trưa: Toàn thể cán bộ nhân viên di chuyển sang Căn tin và Công viên Khu F nghỉ ngơi nạp năng lượng!",
    view: "amenity",
    openRoofs: true,
    defaultGroup: "all",
    action: "drink",
    durationMs: 42000,
    kpiBonus: 1,
    getSpot: (cfg, idx) => ({
      x: 3.5 + (idx % 7) * 3.1,
      z: 5.5 + Math.floor(idx / 7) * 2.4,
      y: 0.14,
      action: "drink",
      label: "Nghỉ trưa & uống nước giải khát tại Căn tin Khu F",
    }),
  },
  return_work: {
    key: "return_work",
    short: "Về vị trí",
    label: "Giải tán lệnh — Quay về đúng vị trí làm việc chuyên môn",
    voice: "Mệnh lệnh quay về vị trí: Cảm ơn anh chị em, mời toàn thể nhân sự trở về đúng phòng ban và dây chuyền tiếp tục công việc!",
    view: "all",
    openRoofs: false,
    clearCommand: true,
    defaultGroup: "all",
    action: "type",
    durationMs: 5000,
    kpiBonus: 1,
    getSpot: (cfg) => cfg.waypoints[0],
  },
};

export const NPC_GROUPS = {
  all: { label: "Toàn bộ 40 nhân sự", match: () => true },
  executive: { label: "Ban Điều hành & Trưởng phòng", match: (c) => [7, 38, 16, 0, 1, 2, 5, 8, 9, 10, 11, 21].includes(c.id) },
  sales: { label: "Phòng Kinh doanh, Lễ tân & CSKH", match: (c) => /kinh doanh|lễ tân|cskh|marketing|sảnh/i.test(c.dept + " " + c.role) },
  factory: { label: "Nhà máy Sản xuất Khu B (Kỹ sư & Công nhân)", match: (c) => /khu b|sản xuất|công nhân|qc|r&d|bảo trì/i.test(c.dept + " " + c.role) },
  warehouse: { label: "Kho Nguyên liệu C & Kho Thành phẩm D", match: (c) => /khu c|khu d|kho|xe nâng/i.test(c.dept + " " + c.role) },
  logistics: { label: "Trung tâm Logistics & Tài xế Khu E", match: (c) => /khu e|khu d|logistics|tài xế|xe nâng/i.test(c.dept + " " + c.role) },
  office: { label: "Khối Văn phòng Tháp 5 Tầng Khu A", match: (c) => /khu a/i.test(c.dept) },
  security: { label: "An ninh, Bảo vệ & Khu vực Cổng G", match: (c) => /khu g|bảo vệ|vệ sinh|khu f/i.test(c.dept + " " + c.role) },
};

export function resolveGroupActorIds(groupKey) {
  if (groupKey && String(groupKey).startsWith("actor:")) {
    const id = Number(String(groupKey).slice(6));
    const found = CREW_DATA.find((c) => c.id === id);
    return found ? [found.id] : [];
  }
  const grp = NPC_GROUPS[groupKey] || NPC_GROUPS.all;
  return CREW_DATA.filter(grp.match).map((c) => c.id);
}

export function parseNaturalNpcCommand(rawText, explicitTarget = "auto") {
  const text = String(rawText || "").trim();
  const norm = normalize(text);

  // 1. Nhận diện mệnh lệnh hành động
  let commandKey = null;
  if (norm.includes("quay ve") || norm.includes("ve vi tri") || norm.includes("giai tan") || norm.includes("ve ban") || norm.includes("lam viec binh thuong")) {
    commandKey = "return_work";
  } else if (norm.includes("an trua") || norm.includes("nghi trua") || norm.includes("can tin") || norm.includes("ca phe") || norm.includes("uong nuoc") || norm.includes("nghi ngoi")) {
    commandKey = "lunch_break";
  } else if (norm.includes("tang ca") || norm.includes("san xuat") || norm.includes("nha may") || norm.includes("day chuyen")) {
    commandKey = "overtime_factory";
  } else if (norm.includes("kiem ke") || norm.includes("kiem kho") || norm.includes("nguyen lieu") || norm.includes("bom") || norm.includes("kho")) {
    commandKey = "audit_warehouse";
  } else if (norm.includes("xuat hang") || norm.includes("giao hang") || norm.includes("xe tai") || norm.includes("logistics") || norm.includes("boc xep")) {
    commandKey = "dispatch_logistics";
  } else if (norm.includes("tiep khach") || norm.includes("vip") || norm.includes("sanh") || norm.includes("quang truong") || norm.includes("le tan")) {
    commandKey = "vip_reception";
  } else if (norm.includes("hop") || norm.includes("giao ban")) {
    commandKey = "urgent_meeting";
  } else if (norm.includes("tuan tra") || norm.includes("an ninh") || norm.includes("bao ve") || norm.includes("cong") || norm.includes("bai xe")) {
    commandKey = "security_patrol";
  }

  if (!commandKey) {
    commandKey = "overtime_factory";
  }
  const preset = NPC_COMMAND_PRESETS[commandKey];

  // 2. Nhận diện đối tượng nhân sự
  let targetKey = explicitTarget && explicitTarget !== "auto" ? explicitTarget : null;
  let targetLabel = "";

  if (!targetKey) {
    // Kiểm tra có nêu đích danh tên 1 nhân sự trong 40 người không
    const named = CREW_DATA.find((c) => {
      const full = normalize(c.name);
      const parts = full.split(" ");
      const lastTwo = parts.slice(-2).join(" ");
      return norm.includes(full) || (lastTwo.length >= 5 && norm.includes(lastTwo));
    });
    if (named) {
      targetKey = `actor:${named.id}`;
      targetLabel = `${named.name} (${named.role})`;
    } else if (norm.includes("toan bo") || norm.includes("tat ca") || norm.includes("ca cong ty") || norm.includes("40") || norm.includes("moi nguoi")) {
      targetKey = "all";
    } else if (norm.includes("kinh doanh") || norm.includes("sales") || norm.includes("le tan") || norm.includes("cskh")) {
      targetKey = "sales";
    } else if (norm.includes("nha may") || norm.includes("cong nhan") || norm.includes("ky su")) {
      targetKey = "factory";
    } else if (norm.includes("thu kho") || norm.includes("nhan vien kho")) {
      targetKey = "warehouse";
    } else if (norm.includes("tai xe") || norm.includes("giao hang") || norm.includes("logistics")) {
      targetKey = "logistics";
    } else if (norm.includes("van phong") || norm.includes("thap") || norm.includes("khu a")) {
      targetKey = "office";
    } else if (norm.includes("bao ve") || norm.includes("an ninh")) {
      targetKey = "security";
    } else if (norm.includes("giam doc") || norm.includes("truong phong") || norm.includes("ban dieu hanh")) {
      targetKey = "executive";
    } else {
      targetKey = preset.defaultGroup || "all";
    }
  }

  const actorIds = resolveGroupActorIds(targetKey);
  if (!targetLabel) {
    if (targetKey.startsWith("actor:")) {
      const p = CREW_DATA.find((c) => c.id === actorIds[0]);
      targetLabel = p ? `${p.name} (${p.role})` : "1 nhân sự";
    } else {
      targetLabel = NPC_GROUPS[targetKey]?.label || `${actorIds.length} nhân sự`;
    }
  }

  return {
    commandKey,
    preset,
    targetKey,
    targetLabel,
    actorIds,
    rawText: text || preset.label,
    summary: `${preset.label} → ${targetLabel} (${actorIds.length} NPC)`,
  };
}
