// Hệ thống Multi-AI Agent gồm 8 trợ lý chuyên môn liên kết nhân vật 3D & dữ liệu SQLite thật.
// Mặc định sử dụng cơ chế Quy tắc + Naive Bayes cục bộ (miễn phí, offline), hỗ trợ kết nối LLM API tùy chọn.
// Luôn ghi rõ chế độ suy luận và KHÔNG tự ý thay đổi dữ liệu quan trọng khi chưa có xác nhận của người dùng!
import { money, number, normalize } from "../src/model.js";
import { hasPermission } from "./auth.js";
import { writeAudit, pushNotification } from "./db.js";

export const AI_AGENTS = [
  {
    code: "ceo",
    name: "AI Tổng Giám đốc",
    person: "Lê Hải Anh",
    role: "Trợ lý Điều hành Cấp cao (BOD)",
    department: "Ban Điều hành · Tầng 2 Khu A",
    actorId: 7,
    color: "#6d4aff",
    avatar: "TGĐ",
    requiredPerm: "dashboard:read",
    capabilities: ["Tổng hợp tình hình doanh nghiệp", "Phân tích KPI toàn công ty", "Đề xuất quyết định điều hành"],
    quickPrompts: ["Tổng hợp tình hình doanh nghiệp", "Phân tích KPI & cảnh báo ưu tiên", "Đề xuất quyết định điều hành tuần này"],
  },
  {
    code: "sales",
    name: "AI Kinh doanh",
    person: "Trần Thu Thảo",
    role: "Trợ lý Kinh doanh & Báo giá",
    department: "Phòng Kinh doanh · Tầng 1 Khu A",
    actorId: 0,
    color: "#ec4899",
    avatar: "KD",
    requiredPerm: "orders:read",
    capabilities: ["Tư vấn 4 hương vị sản phẩm", "Soạn đơn hàng nháp (chờ xác nhận)", "Phân tích doanh số & đại lý"],
    quickPrompts: ["Phân tích doanh số & sản phẩm bán chạy", "Tư vấn đặt 60 thùng Cam Nắng cho Hồng Hà", "Tóm tắt khách hàng tiềm năng CRM"],
  },
  {
    code: "accounting",
    name: "AI Kế toán",
    person: "Nguyễn Ngọc Ánh",
    role: "Trợ lý Tài chính & Công nợ",
    department: "Phòng Kế toán · Tầng 2 Khu A",
    actorId: 9,
    color: "#0284c7",
    avatar: "KT",
    requiredPerm: "dashboard:read",
    capabilities: ["Kiểm tra doanh thu thực tế", "Theo dõi công nợ quá hạn", "Phân tích chi phí & lợi nhuận"],
    quickPrompts: ["Phân tích doanh thu, chi phí và lợi nhuận", "Kiểm tra công nợ chưa thu", "Kiểm tra tiến độ đối soát n8n"],
  },
  {
    code: "hr",
    name: "AI Nhân sự",
    person: "Vũ Thanh Hằng",
    role: "Trợ lý Quản trị Nhân lực (HRM)",
    department: "Phòng Nhân sự · Tầng 2 Khu A",
    actorId: 10,
    color: "#10b981",
    avatar: "NS",
    requiredPerm: "dashboard:read",
    capabilities: ["Quản lý 40 hồ sơ nhân viên", "Theo dõi chấm công & nghỉ phép", "Phân tích hiệu suất & quỹ lương"],
    quickPrompts: ["Báo cáo chấm công & đơn nghỉ phép", "Xếp hạng top nhân sự KPI cao nhất", "Tổng hợp quỹ lương tháng hiện tại"],
  },
  {
    code: "warehouse",
    name: "AI Kho hàng",
    person: "Đỗ Mỹ Linh",
    role: "Trợ lý Kho Thành phẩm & Nguyên liệu",
    department: "Kho Khu C & Khu D",
    actorId: 5,
    color: "#f59e0b",
    avatar: "KHO",
    requiredPerm: "dashboard:read",
    capabilities: ["Kiểm tra tồn kho 4 sản phẩm", "Cảnh báo thiếu nguyên liệu BOM", "Đề xuất nhập hàng từ NCC"],
    quickPrompts: ["Kiểm tra tồn kho thành phẩm Khu D", "Cảnh báo nguyên liệu sắp hết Khu C", "Đề xuất nhập bù nguyên liệu"],
  },
  {
    code: "production",
    name: "AI Sản xuất",
    person: "Lê Hoàng Nam",
    role: "Trợ lý Kế hoạch SX & Bảo trì",
    department: "Nhà máy 3 Dây chuyền · Khu B",
    actorId: 3,
    color: "#06b6d4",
    avatar: "SX",
    requiredPerm: "dashboard:read",
    capabilities: ["Lập kế hoạch sản xuất cho đơn thiếu", "Tính định mức BOM theo số thùng", "Kiểm tra năng lực & bảo trì thiết bị"],
    quickPrompts: ["Tính BOM sản xuất 500 thùng Nova Cola", "Kiểm tra năng lực sản xuất hiện tại", "Kiểm tra thiết bị cần bảo trì Khu B"],
  },
  {
    code: "logistics",
    name: "AI Logistics",
    person: "Nguyễn Văn Minh",
    role: "Trợ lý Điều phối Vận tải",
    department: "Trung tâm Logistics · Khu E",
    actorId: 6,
    color: "#3b82f6",
    avatar: "LOG",
    requiredPerm: "dashboard:read",
    capabilities: ["Điều phối đội 4 xe tải NovaPop", "Theo dõi tiến độ giao hàng", "Cảnh báo giao hàng chậm"],
    quickPrompts: ["Tình trạng đội xe & đơn đang giao", "Kiểm tra chuyến giao hàng chậm", "Tối ưu tuyến giao 4 đại lý Cần Thơ"],
  },
  {
    code: "cskh",
    name: "AI Chăm sóc khách hàng",
    person: "Lê Thị Kim Ngân",
    role: "Trợ lý CSKH & Giữ chân Đại lý",
    department: "Phòng CSKH · Tầng 1 Khu A",
    actorId: 18,
    color: "#8b5cf6",
    avatar: "CSKH",
    requiredPerm: "dashboard:read",
    capabilities: ["Tra cứu trạng thái đơn hàng", "Theo dõi phản hồi & khiếu nại", "Phát hiện khách có nguy cơ rời bỏ"],
    quickPrompts: ["Tra cứu khiếu nại & ticket đang mở", "Phân tích khách hàng có nguy cơ ngừng mua", "Lịch nhắc chăm sóc đại lý tuần này"],
  },
];

// Bộ phân loại Naive Bayes rút gọn (tiếp nối cơ chế cục bộ của NovaPop V3) để xác định chủ đề câu hỏi tiếng Việt
const NB_CORPUS = {
  ceo: ["tong quan", "bao cao", "kpi", "quyet dinh", "dieu hanh", "tinh hinh", "doanh nghiep", "canh bao"],
  sales: ["dat", "don hang", "doanh so", "ban chay", "tu van", "bao gia", "khach tiem nang", "cam", "cola", "chanh", "dau"],
  accounting: ["doanh thu", "chi phi", "loi nhuan", "cong no", "hoa don", "thanh toan", "thu tien", "n8n", "tai chinh"],
  hr: ["nhan su", "nhan vien", "cham cong", "nghi phep", "luong", "thuong", "kpi", "xep hang", "ca lam"],
  warehouse: ["ton kho", "kho", "nguyen lieu", "thieu hang", "nhap hang", "nha cung cap", "vo lon", "duong"],
  production: ["san xuat", "bom", "dinh muc", "day chuyen", "may moc", "bao tri", "nang luc", "ke hoach", "500 thung"],
  logistics: ["xe tai", "giao hang", "van chuyen", "cham", "tien do", "tuyen duong", "dock", "tai xe"],
  cskh: ["khieu nai", "phan hoi", "ticket", "cham soc", "ngung mua", "roi bo", "tra cuu", "lich su khach"],
};

export function classifyIntentNaiveBayes(text) {
  const words = normalize(text).split(/\s+/).filter(Boolean);
  let best = "ceo";
  let bestScore = -1;
  for (const [intent, vocab] of Object.entries(NB_CORPUS)) {
    let score = 0;
    for (const kw of vocab) {
      if (normalize(text).includes(kw)) score += 2.2;
      else if (words.some((w) => kw.includes(w) && w.length >= 3)) score += 0.6;
    }
    if (score > bestScore) {
      bestScore = score;
      best = intent;
    }
  }
  return { intent: best, confidence: Math.min(0.98, +(0.45 + bestScore * 0.08).toFixed(2)) };
}

function getLiveSnapshot(db) {
  const revenue = db.prepare("SELECT COALESCE(SUM(total_amount),0) AS v FROM orders WHERE status_stage = 6").get().v;
  const expenses = db.prepare("SELECT COALESCE(SUM(amount),0) AS v FROM expenses").get().v;
  const debt = db.prepare("SELECT COALESCE(SUM(total_amount - paid_amount),0) AS v FROM invoices WHERE status IN ('unpaid','partial')").get().v;
  const totalOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status_stage != 7").get().c;
  const deliveredOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status_stage = 6").get().c;
  const activeOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status_stage > 0 AND status_stage < 6").get().c;
  const products = db
    .prepare(
      `SELECT p.id, p.sku_index, p.code, p.name, p.unit_price, p.unit_cost, p.low_threshold, i.qty AS stock
       FROM products p JOIN inventory i ON i.product_id = p.id ORDER BY p.sku_index`,
    )
    .all();
  const materials = db.prepare("SELECT * FROM materials ORDER BY mat_index").all();
  const maxCases = Math.min(...materials.map((m) => Math.floor(m.stock / m.per_case)));
  const bottleneck = [...materials].sort((a, b) => a.stock / a.per_case - b.stock / b.per_case)[0];
  const lowProducts = products.filter((p) => p.stock < p.low_threshold);
  const lowMaterials = materials.filter((m) => m.stock < m.low_threshold);
  const openTickets = db.prepare("SELECT COUNT(*) AS c FROM crm_tickets WHERE status != 'resolved'").get().c;
  const pendingLeaves = db.prepare("SELECT COUNT(*) AS c FROM leave_requests WHERE status = 'pending'").get().c;
  const maintDue = db.prepare("SELECT * FROM equipment_maintenance WHERE status IN ('maintenance_due','fault')").all();
  const delayedDeliveries = db.prepare("SELECT * FROM deliveries WHERE status = 'delayed'").all();
  const avgKpi = db.prepare("SELECT ROUND(AVG(kpi_score),1) AS v FROM employees").get().v || 94;
  return {
    revenue,
    expenses,
    profit: revenue - expenses,
    debt,
    totalOrders,
    deliveredOrders,
    activeOrders,
    products,
    materials,
    maxCases,
    bottleneck,
    lowProducts,
    lowMaterials,
    openTickets,
    pendingLeaves,
    maintDue,
    delayedDeliveries,
    avgKpi,
  };
}

function buildLocalAgentReply(db, agentCode, prompt) {
  const snap = getLiveSnapshot(db);
  const q = normalize(prompt);
  const nb = classifyIntentNaiveBayes(prompt);
  let reply = "";
  let requiresConfirm = false;
  let draft = null;

  // Kiểm tra yêu cầu tạo đơn hàng nháp ở AI Kinh doanh hoặc bất kỳ agent nào -> LUÔN yêu cầu xác nhận!
  const qtyMatch = q.match(/(\d{1,4})\s*(thung|case|lon)?/);
  if ((agentCode === "sales" || q.includes("dat") || q.includes("tao don")) && qtyMatch && (q.includes("dat") || q.includes("tao don"))) {
    const qty = Number(qtyMatch[1]);
    const custs = db.prepare("SELECT id, name, location FROM customers ORDER BY id").all();
    const matchedCust = custs.find((c) => q.includes(normalize(c.name))) || custs[0];
    const matchedProd =
      snap.products.find((p) => q.includes(normalize(p.name)) || (q.includes("cam") && p.sku_index === 1) || (q.includes("cola") && p.sku_index === 0) || (q.includes("chanh") && p.sku_index === 2) || (q.includes("dau") && p.sku_index === 3)) ||
      snap.products[0];
    const need = Math.max(0, qty - matchedProd.stock);
    requiresConfirm = true;
    draft = {
      action: "create_order",
      customer_id: matchedCust.id,
      customer_name: matchedCust.name,
      product_id: matchedProd.id,
      product_name: matchedProd.name,
      qty,
      estimated_total: qty * matchedProd.unit_price,
      shortage: need,
    };
    reply =
      `[Cơ chế: Quy tắc nghiệp vụ + Naive Bayes cục bộ · Độ tin cậy ${Math.round(nb.confidence * 100)}%]\n` +
      `Đã soạn ĐƠN HÀNG NHÁP (chưa lưu vào CSDL SQLite — chờ bạn bấm Xác nhận):\n` +
      `• Khách hàng/Đại lý: ${matchedCust.name} (${matchedCust.location})\n` +
      `• Sản phẩm: ${matchedProd.name} × ${number(qty)} thùng\n` +
      `• Thành tiền dự kiến: ${money(qty * matchedProd.unit_price)}\n` +
      `• Kiểm tra tồn kho Khu D: hiện có ${number(matchedProd.stock)} thùng → ${need > 0 ? `thiếu ${number(need)} thùng (cần lập kế hoạch sản xuất)` : "đủ hàng xuất ngay"}.`;
    return { reply, requiresConfirm, draft, engineMode: "rules_naive_bayes_local", nb };
  }

  switch (agentCode) {
    case "ceo": {
      const topProd = db
        .prepare(
          `SELECT p.name, SUM(oi.qty) AS qty, SUM(oi.line_total) AS rev
           FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
           WHERE o.status_stage = 6 GROUP BY p.id ORDER BY rev DESC LIMIT 1`,
        )
        .get();
      reply =
        `Báo cáo Điều hành Tổng hợp (dữ liệu thật SQLite):\n` +
        `• Doanh thu: ${money(snap.revenue)} · Chi phí: ${money(snap.expenses)} · Lợi nhuận gộp vận hành: ${money(snap.profit)}\n` +
        `• Đơn hàng: ${snap.deliveredOrders}/${snap.totalOrders} đã giao · Công nợ cần thu: ${money(snap.debt)}\n` +
        `• Hiệu suất nhân sự 40 NPC: KPI TB ${snap.avgKpi}% · Sản phẩm dẫn đầu: ${topProd ? `${topProd.name} (${number(topProd.qty)} thùng)` : "Chưa có"}\n` +
        `• Cảnh báo ưu tiên: ${snap.maintDue.length} thiết bị cần bảo trì, ${snap.pendingLeaves} đơn nghỉ phép chờ duyệt, năng lực BOM Khu C tối đa ${number(snap.maxCases)} thùng (điểm nghẽn: ${snap.bottleneck?.name}).\n` +
        `→ Đề xuất điều hành: Ưu tiên thu hồi công nợ quá hạn, duyệt lệnh sản xuất cho đơn chờ và bảo trì ${snap.maintDue[0]?.code || "định kỳ"}.`;
      break;
    }
    case "sales": {
      const topCust = db
        .prepare(
          `SELECT c.name, COUNT(o.id) AS cnt, SUM(o.total_amount) AS rev
           FROM orders o JOIN customers c ON c.id = o.customer_id
           WHERE o.status_stage = 6 GROUP BY c.id ORDER BY rev DESC LIMIT 1`,
        )
        .get();
      const leads = db.prepare("SELECT name, crm_stage, next_care_date FROM customers WHERE customer_type IN ('lead','customer')").all();
      reply =
        `Phân tích Kinh doanh & CRM:\n` +
        `• Tổng doanh số đã giao: ${money(snap.revenue)} (${snap.deliveredOrders} đơn)\n` +
        `• Đại lý dẫn đầu: ${topCust ? `${topCust.name} (${money(topCust.rev)} · ${topCust.cnt} đơn)` : "Chưa có"}\n` +
        `• Tồn kho sẵn bán Khu D: ${snap.products.map((p) => `${p.name}: ${p.stock} th`).join(" · ")}\n` +
        `• Cơ hội CRM đang theo đuổi: ${leads.map((l) => `${l.name} (${l.crm_stage})`).join("; ") || "Không có"}.\n` +
        `→ Gợi ý: Bạn có thể gõ "Đặt 60 thùng Cam Nắng cho Hồng Hà" để AI soạn đơn nháp có xác nhận.`;
      break;
    }
    case "accounting": {
      const unpaid = db
        .prepare(
          `SELECT i.invoice_no, i.order_id, c.name, (i.total_amount - i.paid_amount) AS remain, i.due_date
           FROM invoices i JOIN customers c ON c.id = i.customer_id WHERE i.status IN ('unpaid','partial')`,
        )
        .all();
      const n8nOk = db.prepare("SELECT COUNT(*) AS c FROM integration_logs WHERE status = 'success'").get().c;
      const n8nFail = db.prepare("SELECT COUNT(*) AS c FROM integration_logs WHERE status = 'failed'").get().c;
      reply =
        `Báo cáo Tài chính – Kế toán & Công nợ:\n` +
        `• Doanh thu ghi nhận: ${money(snap.revenue)} (không trùng lặp — khóa UNIQUE theo đơn hàng)\n` +
        `• Tổng chi phí vận hành: ${money(snap.expenses)} → Lợi nhuận ròng: ${money(snap.profit)}\n` +
        `• Tổng công nợ phải thu: ${money(snap.debt)} (${unpaid.length} hóa đơn chưa thu đủ)\n` +
        (unpaid.length ? `  - Chi tiết: ${unpaid.map((u) => `${u.invoice_no} · ${u.name}: ${money(u.remain)} (hạn ${u.due_date})`).join("; ")}\n` : "") +
        `• Nhật ký đối soát n8n: ${n8nOk} thành công · ${n8nFail} lỗi.`;
      break;
    }
    case "hr": {
      const topEmps = db.prepare("SELECT full_name, role_title, kpi_score FROM employees ORDER BY kpi_score DESC LIMIT 3").all();
      const onLeave = db.prepare("SELECT COUNT(*) AS c FROM employees WHERE status = 'on_leave'").get().c;
      const payrollSum = db.prepare("SELECT COALESCE(SUM(net_salary),0) AS v FROM payroll").get().v;
      reply =
        `Báo cáo Nhân sự (HRM — đồng bộ 40 nhân sự 3D):\n` +
        `• Tổng quân số: 40 nhân sự · Đang nghỉ phép: ${onLeave} (tự động ẩn vị trí trên 3D) · Đơn nghỉ chờ duyệt: ${snap.pendingLeaves}\n` +
        `• KPI trung bình toàn công ty: ${snap.avgKpi}%\n` +
        `• Top 3 hiệu suất cao nhất: ${topEmps.map((e) => `${e.full_name} (${e.kpi_score}%)`).join(", ")}\n` +
        `• Tổng quỹ lương kỳ hiện tại: ${money(payrollSum)}.`;
      break;
    }
    case "warehouse": {
      const stockVal = snap.products.reduce((acc, p) => acc + p.stock * p.unit_price, 0);
      reply =
        `Báo cáo Kho Thành phẩm (Khu D) & Nguyên liệu (Khu C):\n` +
        `• Giá trị tồn kho thành phẩm: ${money(stockVal)}\n` +
        `• Chi tiết 4 mặt hàng: ${snap.products.map((p) => `${p.name}: ${p.stock} thùng${p.stock < p.low_threshold ? " (THẤP)" : ""}`).join(" | ")}\n` +
        `• Nguyên liệu Khu C: sản xuất tối đa ${number(snap.maxCases)} thùng; điểm nghẽn là ${snap.bottleneck?.name} (${number(snap.bottleneck?.stock)} ${snap.bottleneck?.unit}).\n` +
        `• Cảnh báo: ${snap.lowMaterials.length ? `Thiếu ${snap.lowMaterials.map((m) => m.name).join(", ")} — đề xuất nhập bổ sung ngay.` : "Tất cả 5 nhóm nguyên liệu đang trên ngưỡng an toàn."}`;
      if (q.includes("nhap") || snap.lowMaterials.length > 0) {
        requiresConfirm = true;
        draft = {
          action: "restock_material",
          material_id: snap.bottleneck.id,
          material_name: snap.bottleneck.name,
          qty: Math.max(1000, Math.round(snap.bottleneck.per_case * 100)),
          unit: snap.bottleneck.unit,
        };
      }
      break;
    }
    case "production": {
      const targetCases = qtyMatch ? Number(qtyMatch[1]) : 500;
      const bomLines = snap.materials.map((m) => {
        const req = +(m.per_case * targetCases).toFixed(1);
        const diff = +(m.stock - req).toFixed(1);
        return `  - ${m.name}: cần ${number(req)} ${m.unit} (tồn ${number(m.stock)} → ${diff >= 0 ? "Đủ" : `Thiếu ${number(Math.abs(diff))}`})`;
      });
      reply =
        `Phân tích Kế hoạch Sản xuất & MRP/BOM cho ${number(targetCases)} thùng:\n` +
        bomLines.join("\n") +
        `\n• Năng lực BOM hiện tại Khu C: tối đa ${number(snap.maxCases)} thùng.\n` +
        `• Trạng thái máy móc Khu B: ${snap.maintDue.length ? snap.maintDue.map((e) => `${e.code} (${e.machine_name} — ${e.status})`).join("; ") : "Tất cả dây chuyền vận hành tốt"}.`;
      break;
    }
    case "logistics": {
      const dels = db
        .prepare(
          `SELECT d.code, d.order_id, d.vehicle_plate, d.destination, d.status
           FROM deliveries d ORDER BY d.id DESC LIMIT 5`,
        )
        .all();
      reply =
        `Báo cáo Điều phối Logistics (Khu E — Đội 4 xe tải):\n` +
        `• Chuyến giao gần nhất: ${dels.map((d) => `${d.order_id} (${d.status} · ${d.destination})`).join("; ") || "Chưa có chuyến"}\n` +
        `• Cảnh báo giao chậm: ${snap.delayedDeliveries.length} đơn đang trễ hẹn.\n` +
        `• Đề xuất: Luân phiên xe 65C-150.26 qua Cổng Logistics Đông tách biệt hoàn toàn với Cổng chính hành chính.`;
      break;
    }
    case "cskh": {
      const riskCusts = db.prepare("SELECT name, churn_risk, next_care_date, tier FROM customers WHERE churn_risk IN ('medium','high')").all();
      const tickets = db.prepare("SELECT ticket_code, subject, status, priority FROM crm_tickets ORDER BY id DESC LIMIT 4").all();
      reply =
        `Báo cáo Chăm sóc Khách hàng & Giữ chân Đại lý:\n` +
        `• Phiếu phản hồi/khiếu nại đang mở: ${snap.openTickets}\n` +
        (tickets.length ? `  - ${tickets.map((t) => `${t.ticket_code} [${t.status}]: ${t.subject}`).join("\n  - ")}\n` : "") +
        `• Khách có nguy cơ ngừng mua cần chăm sóc ưu tiên: ${riskCusts.map((c) => `${c.name} (rủi ro ${c.churn_risk}, lịch ${c.next_care_date})`).join("; ") || "Không có"}.`;
      break;
    }
    default:
      reply = "Trợ lý AI NovaPop sẵn sàng hỗ trợ.";
  }

  return { reply, requiresConfirm, draft, engineMode: "rules_naive_bayes_local", nb };
}

export async function askAiAgent(db, { agentCode, prompt, user, externalApi = null }, fetchImpl = fetch) {
  const agent = AI_AGENTS.find((a) => a.code === agentCode);
  if (!agent) throw new Error("Không tìm thấy AI Agent yêu cầu.");
  if (user && !hasPermission(user, agent.requiredPerm) && !hasPermission(user, `ai:${agentCode}`)) {
    throw new Error("Tài khoản của bạn không có quyền truy cập trợ lý này.");
  }

  let result = buildLocalAgentReply(db, agentCode, prompt);

  // Tùy chọn tích hợp LLM thực qua API ngoài (không bắt buộc — khi bật sẽ ghi rõ engineMode = "external_llm_api"!)
  if (externalApi?.enabled && externalApi?.endpoint && externalApi?.apiKey) {
    try {
      const res = await fetchImpl(externalApi.endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${externalApi.apiKey}`,
        },
        body: JSON.stringify({
          model: externalApi.model || "gpt-4o-mini",
          messages: [
            { role: "system", content: `Bạn là ${agent.name} (${agent.role}) của NovaPop. Trả lời ngắn gọn bằng tiếng Việt dựa trên số liệu sau:\n${result.reply}` },
            { role: "user", content: prompt },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const llmText = data?.choices?.[0]?.message?.content;
        if (llmText) {
          result = { ...result, reply: llmText, engineMode: "external_llm_api" };
        }
      }
    } catch {
      // Fallback an toàn về cục bộ nếu API ngoài lỗi và ghi chú rõ ràng
      result.reply += "\n(Lưu ý: API mô hình ngôn ngữ ngoài không phản hồi nên đã tự động chuyển về chế độ Quy tắc + Naive Bayes cục bộ.)";
    }
  }

  db.prepare(
    `INSERT INTO ai_history(agent_code, username, prompt, reply, engine_mode, requires_confirm, draft_json)
     VALUES (?,?,?,?,?,?,?)`,
  ).run(
    agentCode,
    user?.username || "guest",
    prompt,
    result.reply,
    result.engineMode,
    result.requiresConfirm ? 1 : 0,
    result.draft ? JSON.stringify(result.draft) : "",
  );

  return {
    agent,
    engineMode: result.engineMode,
    engineLabel:
      result.engineMode === "external_llm_api"
        ? "Mô hình ngôn ngữ thực (API ngoài)"
        : "Quy tắc ERP + Naive Bayes cục bộ (Miễn phí · Offline)",
    intent: result.nb?.intent,
    confidence: result.nb?.confidence,
    reply: result.reply,
    requiresConfirm: result.requiresConfirm,
    draft: result.draft,
  };
}

export function transferAgentTask(db, { fromAgent, toAgent, title, detail = "", priority = "medium", refId = "", user = null }) {
  const target = AI_AGENTS.find((a) => a.code === toAgent);
  if (!target) throw new Error("Phòng ban nhận nhiệm vụ không hợp lệ.");
  const info = db
    .prepare("INSERT INTO ai_tasks(agent_code, from_agent, title, detail, priority, status, ref_id) VALUES (?,?,?,?,?,'open',?)")
    .run(toAgent, fromAgent || "ceo", title, detail, priority, String(refId));
  pushNotification(db, {
    level: priority === "high" ? "warning" : "info",
    category: "ai_handoff",
    title: `Chuyển nhiệm vụ tới ${target.name}`,
    message: `${title}${detail ? " — " + detail : ""}`,
    targetView: "agents",
    refId: String(info.lastInsertRowid),
  });
  writeAudit(db, {
    user,
    action: "ai.transfer_task",
    entity: "ai_tasks",
    entityId: info.lastInsertRowid,
    detail: { fromAgent, toAgent, title, priority },
  });
  return db.prepare("SELECT * FROM ai_tasks WHERE id = ?").get(info.lastInsertRowid);
}
