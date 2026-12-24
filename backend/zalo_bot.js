// Bot Nova AI — Bộ xử lý nghiệp vụ Zalo Bot API chính thức tích hợp trực tiếp SQLite, ERP & CRM NovaPop V4.0.
// Chức năng:
// - Trả lời tin nhắn tiếng Việt tự nhiên: tra cứu sản phẩm, báo giá (có chiết khấu CRM), tồn kho, đặt hàng, theo dõi đơn hàng, báo cáo nội bộ.
// - Phân quyền truy cập dữ liệu rõ ràng: Khách hàng (customer) vs Nhân sự nội bộ (8 vai trò RBAC SQLite hoặc danh sách ID trong .env).
// - Xác nhận 2 bước bắt buộc (XÁC NHẬN / HỦY) trước khi ghi đơn hàng thật vào SQLite.
// - Chống xử lý trùng lặp tin nhắn, che mật khẩu/token khỏi mọi nhật ký, ghi tương tác CRM và đẩy thông báo lên giao diện 3D.
import { verifyPassword } from "./auth.js";
import { createOrderInDb, buildDashboardData } from "./api.js";
import { writeAudit, pushNotification } from "./db.js";
import { normalize } from "../src/model.js";
import { parseNaturalNpcCommand } from "../src/npc_command_parser.js";
import { createZaloBotClient, extractTextMessage } from "./zalo_client.js";
import { redactSecrets } from "./env.js";

export const DEFAULT_BOT_NAME = "Bot Nova AI";

const STAGE_LABELS = [
  "Đang chờ xử lý",
  "Kinh doanh đã nhận đơn",
  "Đang kiểm tra kho & BOM",
  "Nhà máy đang sản xuất",
  "Kho đang xuất hàng",
  "Xe tải đang giao hàng",
  "Đã giao thành công",
  "Đã hủy",
];

const ROLE_LABELS = {
  customer: "Khách hàng / Đại lý",
  admin: "Quản trị viên",
  ceo: "Tổng giám đốc",
  sales: "Nhân viên kinh doanh",
  accounting: "Nhân viên kế toán",
  warehouse: "Nhân viên kho",
  production: "Nhân viên sản xuất",
  hr: "Nhân viên nhân sự",
  logistics: "Nhân viên giao hàng",
};

const INTERNAL_ROLES = new Set(["admin", "ceo", "sales", "accounting", "warehouse", "production", "hr", "logistics"]);
const INVENTORY_DETAIL_ROLES = new Set(["admin", "ceo", "sales", "warehouse", "production"]);
const ORDER_CREATE_ANY_CUSTOMER_ROLES = new Set(["admin", "ceo", "sales"]);
const ORDER_TRACK_ALL_ROLES = new Set(["admin", "ceo", "sales", "accounting", "warehouse", "production", "logistics"]);
const FINANCE_REPORT_ROLES = new Set(["admin", "ceo", "accounting"]);
const CRM_LIST_ROLES = new Set(["admin", "ceo", "sales"]);

const fmtMoney = (v) => `${Math.round(Number(v) || 0).toLocaleString("vi-VN")} ₫`;
const fmtNum = (v) => Number(v || 0).toLocaleString("vi-VN");

function parseIdSet(raw) {
  return new Set(
    String(raw || "")
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

function getOrSyncZaloUser(db, { chatId, userId, displayName, adminIds, staffIds }) {
  let row = db.prepare("SELECT * FROM zalo_bot_users WHERE chat_id = ?").get(chatId);
  const isEnvAdmin = adminIds.has(chatId) || (userId && adminIds.has(userId));
  const isEnvStaff = staffIds.has(chatId) || (userId && staffIds.has(userId));
  const envRole = isEnvAdmin ? "admin" : isEnvStaff ? "sales" : null;

  if (!row) {
    const roleCode = envRole || "customer";
    db.prepare(
      `INSERT INTO zalo_bot_users(chat_id, zalo_user_id, display_name, role_code, linked_username)
       VALUES (?,?,?,?,?)`,
    ).run(chatId, userId || chatId, displayName || "Khách Zalo", roleCode, envRole ? `zalo_${roleCode}` : "");
    row = db.prepare("SELECT * FROM zalo_bot_users WHERE chat_id = ?").get(chatId);
  } else {
    const nextName = displayName || row.display_name;
    const nextRole = envRole && row.role_code === "customer" ? envRole : row.role_code;
    if (nextName !== row.display_name || nextRole !== row.role_code) {
      db.prepare("UPDATE zalo_bot_users SET display_name = ?, role_code = ?, updated_at = datetime('now') WHERE chat_id = ?").run(
        nextName,
        nextRole,
        chatId,
      );
      row = db.prepare("SELECT * FROM zalo_bot_users WHERE chat_id = ?").get(chatId);
    }
  }
  return row;
}

function findProductInText(db, text) {
  const norm = normalize(text);
  const products = db
    .prepare("SELECT p.*, i.qty AS stock, i.rack_code FROM products p JOIN inventory i ON i.product_id = p.id WHERE p.is_active = 1 ORDER BY p.sku_index")
    .all();

  const aliases = [
    ["nova cola", 0],
    ["cola", 0],
    ["cam nang", 1],
    ["cam", 1],
    ["chanh bac ha", 2],
    ["chanh", 2],
    ["bac ha", 2],
    ["dau hong", 3],
    ["dau", 3],
  ];

  // Khớp theo tên đầy đủ hoặc mã sản phẩm nguyên từ (tránh "xin chào" dính mã "CHA"!)
  for (const p of products) {
    const pName = normalize(p.name);
    const pCode = normalize(p.code).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const codeWordRe = new RegExp(`(?:^|\\s)${pCode}(?:$|\\s)`, "i");
    if ((pName && norm.includes(pName)) || (pCode && codeWordRe.test(norm))) {
      return p;
    }
  }
  // Khớp theo từ khóa viết tắt tự nhiên tiếng Việt (nguyên từ để tránh khớp nhầm)
  for (const [kw, skuIdx] of aliases) {
    const kwRe = new RegExp(`(?:^|\\s)${kw}(?:$|\\s)`, "i");
    if (kwRe.test(norm)) {
      const hit = products.find((p) => p.sku_index === skuIdx) || products.find((p) => normalize(p.name).includes(kw));
      if (hit) return hit;
    }
  }
  return null;
}

function findCustomerInText(db, text) {
  const norm = normalize(text);
  const customers = db.prepare("SELECT * FROM customers ORDER BY id").all();
  for (const c of customers) {
    const cleanName = normalize(c.name).replace(/^dai ly\s+/, "");
    if (norm.includes(normalize(c.code)) || norm.includes(normalize(c.name)) || (cleanName.length >= 4 && norm.includes(cleanName))) {
      return c;
    }
  }
  return null;
}

function extractQuantity(text) {
  const m1 = text.match(/(\d+)\s*(?:thùng|thung|th\b|case|lốc|loc|kiện|kien)/i);
  if (m1) return Number(m1[1]);
  const m2 = text.match(/(?:đặt|dat|mua|báo giá|bao gia|tạo đơn|tao don|lay|lấy)\s+(\d+)/i);
  if (m2) return Number(m2[1]);
  return null;
}

function ensureCustomerForZaloUser(db, zaloUser, addressHint = "") {
  if (zaloUser.customer_id) {
    const existing = db.prepare("SELECT * FROM customers WHERE id = ?").get(zaloUser.customer_id);
    if (existing) return existing;
  }
  const code = `ZL-${String(zaloUser.chat_id).replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase() || Date.now().toString().slice(-5)}`;
  let cust = db.prepare("SELECT * FROM customers WHERE code = ?").get(code);
  if (!cust) {
    const info = db
      .prepare(
        `INSERT INTO customers(code, name, customer_type, crm_stage, tier, discount_rate, credit_limit, location, contact_name, notes, is_demo)
         VALUES (?,?,?,?,?,?,?,?,?,?,0)`,
      )
      .run(
        code,
        `Khách Zalo ${zaloUser.display_name}`,
        "customer",
        "consulting",
        "Khách Zalo mới",
        0,
        20000000,
        addressHint || "Cần Thơ (Liên hệ qua Zalo)",
        zaloUser.display_name,
        `Tạo tự động từ kênh Bot Nova AI (chat_id: ${zaloUser.chat_id})`,
      );
    cust = db.prepare("SELECT * FROM customers WHERE id = ?").get(info.lastInsertRowid);
  }
  db.prepare("UPDATE zalo_bot_users SET customer_id = ?, updated_at = datetime('now') WHERE chat_id = ?").run(cust.id, zaloUser.chat_id);
  return cust;
}

function buildMenuReply(botName, zaloUser) {
  const roleLabel = ROLE_LABELS[zaloUser.role_code] || zaloUser.role_code;
  const isInternal = INTERNAL_ROLES.has(zaloUser.role_code);
  const lines = [
    `Xin chào ${zaloUser.display_name}! Tôi là ${botName} — Trợ lý ảo chính thức của Công ty Cổ phần Nước giải khát NovaPop.`,
    `• Quyền hiện tại: ${roleLabel}`,
    "",
    "Các tính năng bạn có thể nhắn trực tiếp bằng tiếng Việt:",
    "1) Tra cứu sản phẩm & bảng giá: nhắn 'sản phẩm' hoặc 'bảng giá'",
    "2) Báo giá nhanh: nhắn 'báo giá 50 thùng Cam Nắng'",
    "3) Kiểm tra tồn kho: nhắn 'tồn kho' hoặc 'còn Nova Cola không'",
    "4) Đặt hàng (có xác nhận): nhắn 'đặt 30 thùng Nova Cola' hoặc 'đặt 50 thùng Cam Nắng cho Minh Phát'",
    "5) Theo dõi đơn hàng: nhắn 'đơn hàng' hoặc 'theo dõi NP-1007'",
    "6) Liên kết đại lý CRM: nhắn '/lienket Minh Phát'",
    "7) Xem quyền & ID Zalo: nhắn '/quyen'",
  ];
  if (isInternal) {
    lines.push(
      "",
      "Quyền nội bộ đang kích hoạt:",
      "• Xem tồn kho chi tiết Khu D & BOM Khu C ('tồn kho', 'nguyên liệu BOM')",
      "• Xem báo cáo doanh thu & công nợ ('doanh thu', 'công nợ')",
      "• Xem danh sách đại lý CRM ('khách hàng')",
      "• Ra lệnh điều khiển 40 NPC 3D từ xa ('/lenh tăng ca nhà máy', '/lenh nghỉ trưa', '/lenh kiểm kê kho', '/lenh quay về')",
      "• Đăng xuất về chế độ khách: '/dangxuat'",
    );
  } else {
    lines.push("", "Nhân viên nội bộ NovaPop có thể đăng nhập phân quyền bằng: /dangnhap <tài_khoản> <mật_khẩu>");
  }
  return lines.join("\n");
}

function buildProductsQuoteReply(db, zaloUser, text) {
  const products = db
    .prepare("SELECT p.*, i.qty AS stock, i.rack_code FROM products p JOIN inventory i ON i.product_id = p.id WHERE p.is_active = 1 ORDER BY p.sku_index")
    .all();

  const linkedCust =
    findCustomerInText(db, text) ||
    (zaloUser.customer_id ? db.prepare("SELECT * FROM customers WHERE id = ?").get(zaloUser.customer_id) : null);
  const discountRate = linkedCust?.discount_rate || 0;
  const targetProd = findProductInText(db, text);
  const qty = extractQuantity(text);

  if (targetProd && qty && qty > 0) {
    const subtotal = qty * targetProd.unit_price;
    const discountAmt = Math.round((subtotal * discountRate) / 100);
    const total = Math.max(0, subtotal - discountAmt);
    const net = Math.round(total / 1.08);
    const vat = total - net;
    const stockNote =
      targetProd.stock >= qty
        ? "Đủ hàng xuất giao ngay."
        : `Hiện cần sản xuất bổ sung ${fmtNum(qty - targetProd.stock)} thùng tại nhà máy Khu B.`;

    const lines = [
      `BÁO GIÁ NHANH NOVAPOP — ${targetProd.name} (${targetProd.code})`,
      `• Số lượng: ${fmtNum(qty)} ${targetProd.unit}`,
      `• Đơn giá niêm yết: ${fmtMoney(targetProd.unit_price)} / thùng (đã gồm VAT 8%)`,
      `• Tạm tính: ${fmtMoney(subtotal)}`,
    ];
    if (linkedCust && discountRate > 0) {
      lines.push(`• Chiết khấu CRM (${linkedCust.name} - ${discountRate}%): -${fmtMoney(discountAmt)}`);
    }
    lines.push(
      `• Trong đó tiền hàng trước thuế: ${fmtMoney(net)} · VAT 8%: ${fmtMoney(vat)}`,
      `• TỔNG CỘNG: ${fmtMoney(total)}`,
      `• Tình trạng cung ứng: ${stockNote}`,
      "",
      `Để đặt ngay đơn này, bạn nhắn: đặt ${qty} thùng ${targetProd.name}${linkedCust ? ` cho ${linkedCust.name}` : ""}`,
    );
    return lines.join("\n");
  }

  const showExact = INVENTORY_DETAIL_ROLES.has(zaloUser.role_code);
  const lines = ["DANH MỤC SẢN PHẨM & BẢNG GIÁ NOVAPOP (đã gồm VAT 8%):"];
  for (const p of products) {
    const avail = showExact
      ? `Tồn Khu D: ${fmtNum(p.stock)} th (Kệ ${p.rack_code})`
      : p.stock >= p.low_threshold
        ? "Sẵn hàng giao ngay"
        : p.stock > 0
          ? "Sắp hết (nhận đặt SX nhanh)"
          : "Đặt sản xuất theo lệnh";
    lines.push(`• ${p.name} (${p.code}): ${fmtMoney(p.unit_price)} / ${p.unit} — ${avail}`);
  }
  if (linkedCust && discountRate > 0) {
    lines.push(`\nƯu đãi đại lý ${linkedCust.name}: chiết khấu ${discountRate}% trên mọi đơn hàng.`);
  }
  lines.push("\nNhắn ví dụ: 'báo giá 50 thùng Cam Nắng' hoặc 'đặt 30 thùng Nova Cola'.");
  return lines.join("\n");
}

function buildInventoryReply(db, zaloUser, text) {
  const products = db
    .prepare("SELECT p.*, i.qty AS stock, i.rack_code FROM products p JOIN inventory i ON i.product_id = p.id WHERE p.is_active = 1 ORDER BY p.sku_index")
    .all();
  const targetProd = findProductInText(db, text);
  const showDetail = INVENTORY_DETAIL_ROLES.has(zaloUser.role_code);

  if (!showDetail) {
    const list = targetProd ? [targetProd] : products;
    const lines = ["TRẠNG THÁI CUNG ỨNG HÀNG HÓA NOVAPOP:"];
    for (const p of list) {
      const st = p.stock >= p.low_threshold ? "Sẵn hàng giao ngay" : p.stock > 0 ? "Số lượng có hạn (nhận sản xuất bổ sung)" : "Đang sản xuất bổ sung";
      lines.push(`• ${p.name} (${p.code}): ${st}`);
    }
    lines.push(
      "",
      "Lưu ý phân quyền: Số lượng tồn kho chi tiết & nguyên liệu BOM chỉ hiển thị cho nhân sự nội bộ NovaPop.",
      "Nếu bạn là nhân viên, nhắn: /dangnhap <tài_khoản> <mật_khẩu>",
    );
    return lines.join("\n");
  }

  const list = targetProd ? [targetProd] : products;
  const totalCases = products.reduce((a, p) => a + p.stock, 0);
  const lines = [`TỒN KHO THÀNH PHẨM CHI TIẾT (KHU D · Tổng ${fmtNum(totalCases)} thùng):`];
  for (const p of list) {
    const flag = p.stock < p.low_threshold ? " [SẮP HẾT]" : " [Ổn định]";
    lines.push(`• ${p.name} (${p.code}, kệ ${p.rack_code}): ${fmtNum(p.stock)} thùng${flag}`);
  }

  if (normalize(text).includes("bom") || normalize(text).includes("nguyen lieu") || !targetProd) {
    const mats = db.prepare("SELECT * FROM materials ORDER BY mat_index").all();
    lines.push("", "NGUYÊN VẬT LIỆU BOM (KHU C):");
    for (const m of mats) {
      const flag = m.stock < m.low_threshold ? " [CẦN NHẬP]" : "";
      lines.push(`• ${m.name} (${m.code}): ${fmtNum(m.stock)} ${m.unit}${flag}`);
    }
  }
  return lines.join("\n");
}

function buildOrderTrackingReply(db, zaloUser, text) {
  const codeMatch = text.match(/NP-\d{3,10}/i);
  const canTrackAll = ORDER_TRACK_ALL_ROLES.has(zaloUser.role_code);

  if (codeMatch) {
    const orderId = codeMatch[0].toUpperCase();
    const ord = db
      .prepare(
        `SELECT o.*, c.name AS customer_name, c.location AS customer_location,
                oi.qty, p.name AS product_name, p.code AS product_code,
                d.vehicle_plate, d.status AS delivery_status,
                inv.invoice_no, inv.status AS invoice_status, inv.paid_amount
         FROM orders o
         JOIN customers c ON c.id = o.customer_id
         LEFT JOIN order_items oi ON oi.order_id = o.id
         LEFT JOIN products p ON p.id = oi.product_id
         LEFT JOIN deliveries d ON d.order_id = o.id
         LEFT JOIN invoices inv ON inv.order_id = o.id
         WHERE o.id = ?`,
      )
      .get(orderId);

    if (!ord) {
      return `Không tìm thấy đơn hàng mã ${orderId} trong hệ thống SQLite NovaPop.`;
    }
    if (!canTrackAll && ord.customer_id !== zaloUser.customer_id) {
      return `Bạn không có quyền xem đơn hàng ${orderId} (đơn thuộc khách hàng khác). Bạn chỉ xem được đơn hàng của tài khoản/đại lý đã liên kết, hoặc đăng nhập nhân viên nội bộ bằng /dangnhap.`;
    }

    const stageName = STAGE_LABELS[ord.status_stage] || `Bước ${ord.status_stage}`;
    const lines = [
      `THÔNG TIN ĐƠN HÀNG ${ord.id}`,
      `• Khách hàng: ${ord.customer_name}`,
      `• Sản phẩm: ${ord.product_name} (${ord.product_code}) × ${fmtNum(ord.qty)} thùng`,
      `• Tổng tiền: ${fmtMoney(ord.total_amount)}${ord.discount_amount > 0 ? ` (đã giảm ${fmtMoney(ord.discount_amount)})` : ""}`,
      `• Trạng thái: ${stageName} (${ord.status_stage}/6)`,
    ];
    if (ord.need_produce > 0) {
      lines.push(`• Sản xuất bổ sung: ${fmtNum(ord.produced_qty)} / ${fmtNum(ord.need_produce)} thùng`);
    }
    if (ord.vehicle_plate) {
      lines.push(`• Vận chuyển: Xe ${ord.vehicle_plate} (${ord.delivery_status}) · Giao tới: ${ord.customer_location}`);
    }
    if (ord.invoice_no) {
      const rem = Math.max(0, ord.total_amount - (ord.paid_amount || 0));
      lines.push(`• Hóa đơn: ${ord.invoice_no} — ${ord.invoice_status === "paid" ? "Đã thanh toán đủ" : `Còn phải thu ${fmtMoney(rem)}`}`);
    }
    return lines.join("\n");
  }

  // Liệt kê danh sách đơn gần nhất đúng theo phân quyền
  if (!canTrackAll && !zaloUser.customer_id) {
    return "Bạn chưa có đơn hàng nào được liên kết. Hãy đặt đơn mới (VD: 'đặt 20 thùng Nova Cola') hoặc liên kết đại lý của bạn bằng '/lienket <tên đại lý>'.";
  }

  const rows = canTrackAll
    ? db
        .prepare(
          `SELECT o.id, o.status_stage, o.total_amount, c.name AS customer_name, oi.qty, p.name AS product_name
           FROM orders o JOIN customers c ON c.id = o.customer_id
           LEFT JOIN order_items oi ON oi.order_id = o.id LEFT JOIN products p ON p.id = oi.product_id
           ORDER BY o.created_at DESC, o.id DESC LIMIT 8`,
        )
        .all()
    : db
        .prepare(
          `SELECT o.id, o.status_stage, o.total_amount, c.name AS customer_name, oi.qty, p.name AS product_name
           FROM orders o JOIN customers c ON c.id = o.customer_id
           LEFT JOIN order_items oi ON oi.order_id = o.id LEFT JOIN products p ON p.id = oi.product_id
           WHERE o.customer_id = ?
           ORDER BY o.created_at DESC, o.id DESC LIMIT 8`,
        )
        .all(zaloUser.customer_id);

  if (!rows.length) {
    return "Hiện chưa có đơn hàng nào trong danh sách của bạn.";
  }

  const lines = [canTrackAll ? "8 ĐƠN HÀNG GẦN NHẤT TRONG HỆ THỐNG ERP:" : "ĐƠN HÀNG CỦA BẠN:"];
  for (const r of rows) {
    lines.push(`• ${r.id} | ${r.customer_name} | ${r.product_name} × ${fmtNum(r.qty)} th | ${fmtMoney(r.total_amount)} | ${STAGE_LABELS[r.status_stage] || r.status_stage}`);
  }
  lines.push("\nNhắn mã đơn cụ thể (VD: 'theo dõi " + rows[0].id + "') để xem chi tiết giao vận & hóa đơn.");
  return lines.join("\n");
}

function handleDraftOrder(db, zaloUser, text) {
  const prod = findProductInText(db, text);
  const qty = extractQuantity(text);

  if (!prod || !qty || !Number.isInteger(qty) || qty < 1 || qty > 99999) {
    const prods = db.prepare("SELECT name, code, unit_price FROM products WHERE is_active = 1 ORDER BY sku_index").all();
    return [
      "Để đặt hàng, bạn vui lòng ghi rõ SỐ THÙNG và TÊN SẢN PHẨM nhé!",
      "Ví dụ: đặt 30 thùng Nova Cola",
      "Hoặc: đặt 50 thùng Cam Nắng cho Minh Phát",
      "",
      "Sản phẩm hiện có: " + prods.map((p) => `${p.name} (${fmtMoney(p.unit_price)})`).join(", "),
    ].join("\n");
  }

  const canChooseAnyCustomer = ORDER_CREATE_ANY_CUSTOMER_ROLES.has(zaloUser.role_code);
  const mentionedCust = findCustomerInText(db, text);
  let targetCustomer = null;
  let newCustomerName = null;
  let newAddress = "";

  const addrMatch = text.match(/(?:giao|địa chỉ|dia chi|tại|tai)\s+(.{4,90})$/i);
  if (addrMatch) newAddress = addrMatch[1].trim();

  if (mentionedCust && (canChooseAnyCustomer || mentionedCust.id === zaloUser.customer_id)) {
    targetCustomer = mentionedCust;
  } else if (mentionedCust && !canChooseAnyCustomer && mentionedCust.id !== zaloUser.customer_id) {
    return `Bạn đang ở quyền ${ROLE_LABELS[zaloUser.role_code]} nên không thể đặt đơn thay cho đại lý "${mentionedCust.name}". Hãy liên kết đúng đại lý bằng '/lienket ${mentionedCust.name}' hoặc đăng nhập tài khoản Kinh doanh (/dangnhap).`;
  } else if (zaloUser.customer_id) {
    targetCustomer = db.prepare("SELECT * FROM customers WHERE id = ?").get(zaloUser.customer_id);
  }

  if (!targetCustomer) {
    newCustomerName = `Khách Zalo ${zaloUser.display_name}`;
  }

  const discountRate = targetCustomer?.discount_rate || 0;
  const subtotal = qty * prod.unit_price;
  const discountAmt = Math.round((subtotal * discountRate) / 100);
  const totalAmt = Math.max(0, subtotal - discountAmt);
  const shortage = Math.max(0, qty - prod.stock);

  const draft = {
    customer_id: targetCustomer?.id || null,
    customer_name: targetCustomer?.name || newCustomerName,
    address_hint: newAddress || targetCustomer?.location || "Cần Thơ (Liên hệ qua Zalo)",
    product_id: prod.id,
    product_code: prod.code,
    product_name: prod.name,
    qty,
    unit_price: prod.unit_price,
    discount_rate: discountRate,
    discount_amount: discountAmt,
    total_amount: totalAmt,
    shortage,
  };

  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO zalo_bot_pending_orders(chat_id, draft_json, expires_at)
     VALUES (?,?,?)
     ON CONFLICT(chat_id) DO UPDATE SET draft_json = excluded.draft_json, expires_at = excluded.expires_at, created_at = datetime('now')`,
  ).run(zaloUser.chat_id, JSON.stringify(draft), expiresAt);

  return [
    "ĐƠN HÀNG NHÁP CHỜ XÁC NHẬN (Chưa ghi vào hệ thống)",
    `• Khách hàng: ${draft.customer_name}`,
    `• Sản phẩm: ${draft.product_name} (${draft.product_code})`,
    `• Số lượng: ${fmtNum(draft.qty)} thùng × ${fmtMoney(draft.unit_price)}`,
    discountAmt > 0 ? `• Chiết khấu CRM (${discountRate}%): -${fmtMoney(discountAmt)}` : null,
    `• TỔNG THANH TOÁN: ${fmtMoney(totalAmt)}`,
    `• Giao tới: ${draft.address_hint}`,
    shortage > 0
      ? `• Kho & Sản xuất: Thiếu ${fmtNum(shortage)} thùng — hệ thống sẽ tự tạo Lệnh Sản xuất sau khi bạn xác nhận.`
      : "• Kho & Sản xuất: Kho Khu D đủ hàng xuất ngay.",
    "",
    "Vui lòng trả lời 'XÁC NHẬN' để tạo đơn chính thức (hiệu lực 15 phút), hoặc trả lời 'HỦY' để bỏ qua.",
  ]
    .filter(Boolean)
    .join("\n");
}

function handleConfirmPendingOrder(db, zaloUser) {
  const pending = db.prepare("SELECT * FROM zalo_bot_pending_orders WHERE chat_id = ?").get(zaloUser.chat_id);
  if (!pending) {
    return "Hiện không có đơn hàng nháp nào đang chờ xác nhận. Bạn có thể nhắn ví dụ: 'đặt 30 thùng Nova Cola'.";
  }
  if (new Date(pending.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM zalo_bot_pending_orders WHERE chat_id = ?").run(zaloUser.chat_id);
    return "Đơn hàng nháp trước đó đã quá hạn 15 phút. Vui lòng tạo lại yêu cầu đặt hàng mới nhé.";
  }

  const draft = JSON.parse(pending.draft_json);
  let customerId = draft.customer_id;
  if (!customerId) {
    const cust = ensureCustomerForZaloUser(db, zaloUser, draft.address_hint);
    customerId = cust.id;
  }

  const created = createOrderInDb(db, {
    customer_id: customerId,
    product_id: draft.product_id,
    qty: draft.qty,
    notes: `Đặt hàng qua Bot Nova AI (Zalo · ${zaloUser.display_name})`,
    user: {
      id: null,
      username: zaloUser.linked_username || `zalo:${zaloUser.chat_id}`,
      role_code: zaloUser.role_code,
    },
  });

  db.prepare("DELETE FROM zalo_bot_pending_orders WHERE chat_id = ?").run(zaloUser.chat_id);
  db.prepare(
    "INSERT INTO crm_activities(customer_id, activity_type, summary, owner_name) VALUES (?,?,?,?)",
  ).run(
    customerId,
    "quote",
    `Đặt đơn ${created.order.id} (${draft.qty} thùng ${draft.product_name} - ${fmtMoney(created.order.total_amount)}) qua kênh Zalo Bot Nova AI`,
    DEFAULT_BOT_NAME,
  );

  return [
    `ĐÃ TẠO ĐƠN HÀNG THÀNH CÔNG: ${created.order.id}`,
    `• Khách hàng: ${draft.customer_name}`,
    `• Sản phẩm: ${draft.product_name} × ${fmtNum(draft.qty)} thùng`,
    `• Tổng tiền: ${fmtMoney(created.order.total_amount)}`,
    created.productionOrder
      ? `• Lệnh sản xuất tự động: ${created.productionOrder.code} (${fmtNum(created.shortage)} thùng, đang chờ phê duyệt)`
      : "• Tồn kho: Đủ hàng sẵn sàng xuất tại Khu D",
    "",
    `Đơn hàng đã đồng bộ lên hệ thống ERP & Văn phòng 3D NovaPop. Nhắn 'theo dõi ${created.order.id}' bất cứ lúc nào để kiểm tra tiến độ!`,
  ].join("\n");
}

function handleFinanceReport(db, zaloUser) {
  if (!FINANCE_REPORT_ROLES.has(zaloUser.role_code)) {
    return "Từ chối truy cập: Báo cáo doanh thu & công nợ chỉ dành cho Tổng Giám đốc, Kế toán hoặc Quản trị viên. Nhân viên nội bộ hãy dùng '/dangnhap <tài_khoản> <mật_khẩu>'.";
  }
  const dash = buildDashboardData(db, "month");
  const k = dash.kpis;
  return [
    "BÁO CÁO NHANH TÀI CHÍNH & VẬN HÀNH NOVAPOP (SQLite):",
    `• Tổng doanh thu: ${fmtMoney(k.totalRevenue)}`,
    `• Tổng chi phí: ${fmtMoney(k.totalExpenses)}`,
    `• Lợi nhuận vận hành: ${fmtMoney(k.profit)}`,
    `• Tổng công nợ phải thu: ${fmtMoney(k.totalDebt)}`,
    `• Tổng đơn hàng: ${fmtNum(k.totalOrders)} đơn (đang xử lý: ${k.processingOrders})`,
    `• Tỷ lệ giao thành công: ${k.deliverySuccessRate}%`,
    `• Giá trị tồn kho Khu D: ${fmtMoney(k.inventoryValue)}`,
    `• Bán chạy nhất: ${k.bestSellingProduct.name} (${fmtNum(k.bestSellingProduct.qty)} th)`,
  ].join("\n");
}

function handleCrmList(db, zaloUser) {
  if (!CRM_LIST_ROLES.has(zaloUser.role_code)) {
    return "Từ chối truy cập: Danh sách khách hàng & đại lý CRM chỉ dành cho Quản trị viên, Tổng Giám đốc hoặc Nhân viên Kinh doanh.";
  }
  const rows = db
    .prepare("SELECT code, name, tier, crm_stage, discount_rate, churn_risk FROM customers ORDER BY id LIMIT 10")
    .all();
  const lines = ["DANH SÁCH KHÁCH HÀNG / ĐẠI LÝ CRM NOVAPOP:"];
  for (const c of rows) {
    lines.push(`• ${c.code} | ${c.name} (${c.tier}) | Bước: ${c.crm_stage} | CK: ${c.discount_rate}% | Rủi ro: ${c.churn_risk}`);
  }
  return lines.join("\n");
}

export function handleZaloMessage(
  db,
  incoming,
  { botName = DEFAULT_BOT_NAME, adminIds = new Set(), staffIds = new Set() } = {},
) {
  const chatId = String(incoming.chatId || "").trim();
  const userId = String(incoming.userId || chatId).trim();
  const displayName = String(incoming.displayName || "Khách Zalo").trim();
  const rawText = String(incoming.text || "").trim();
  const messageId = incoming.messageId ? String(incoming.messageId) : null;

  // Chống xử lý trùng lặp tin nhắn nếu Zalo gửi lại cùng message_id
  if (messageId) {
    const dup = db.prepare("SELECT id, reply_text FROM zalo_bot_logs WHERE message_id = ?").get(messageId);
    if (dup) {
      return { deduplicated: true, intent: "duplicate", reply: dup.reply_text };
    }
  }

  const zaloUser = getOrSyncZaloUser(db, { chatId, userId, displayName, adminIds, staffIds });
  const norm = normalize(rawText);

  let intent = "help";
  let reply = "";
  let safeLogIncoming = rawText;

  try {
    // 1. Lệnh đăng nhập phân quyền RBAC nội bộ (/dangnhap <user> <pass>)
    if (/^\/?(?:dangnhap|login)\s+/i.test(rawText)) {
      intent = "auth_login";
      const parts = rawText.trim().split(/\s+/);
      const username = parts[1] || "";
      const password = parts[2] || "";
      safeLogIncoming = `/dangnhap ${username} ***REDACTED***`;

      if (!username || !password) {
        reply = "Cú pháp đăng nhập nội bộ: /dangnhap <tài_khoản> <mật_khẩu>\nVí dụ: /dangnhap sales Sales@123";
      } else {
        const u = db
          .prepare(
            `SELECT u.*, r.code AS role_code, r.name AS role_name
             FROM users u JOIN roles r ON r.id = u.role_id WHERE u.username = ? AND u.is_active = 1`,
          )
          .get(username);
        if (!u || !verifyPassword(password, u.password_hash)) {
          reply = "Sai tài khoản hoặc mật khẩu. Vui lòng kiểm tra lại (bảo mật RBAC phía máy chủ).";
        } else {
          db.prepare(
            "UPDATE zalo_bot_users SET role_code = ?, linked_username = ?, updated_at = datetime('now') WHERE chat_id = ?",
          ).run(u.role_code, u.username, chatId);
          writeAudit(db, {
            user: { id: u.id, username: u.username, role_code: u.role_code },
            action: "zalo_bot.login",
            entity: "zalo_bot_users",
            entityId: chatId,
            detail: { displayName },
          });
          reply = [
            `Đăng nhập thành công trên ${botName}!`,
            `• Họ tên: ${u.full_name}`,
            `• Vai trò RBAC: ${u.role_name}`,
            "Lưu ý bảo mật: Bạn nên thu hồi/xóa tin nhắn vừa chứa mật khẩu trong cuộc trò chuyện Zalo.",
            "Nhắn 'menu' để xem các lệnh nội bộ đã mở khóa.",
          ].join("\n");
        }
      }
    }
    // 2. Đăng xuất phân quyền
    else if (/^\/?(?:dangxuat|logout)$/i.test(rawText)) {
      intent = "auth_logout";
      db.prepare("UPDATE zalo_bot_users SET role_code = 'customer', linked_username = '', updated_at = datetime('now') WHERE chat_id = ?").run(chatId);
      db.prepare("DELETE FROM zalo_bot_pending_orders WHERE chat_id = ?").run(chatId);
      reply = "Đã đăng xuất khỏi tài khoản nội bộ. Quyền hiện tại đã trở về: Khách hàng / Đại lý.";
    }
    // 3. Xem quyền & Chat ID
    else if (/^\/?(?:quyen|taikhoan|whoami|id)$/i.test(rawText) || norm.includes("quyen cua toi")) {
      intent = "role_info";
      const cust = zaloUser.customer_id ? db.prepare("SELECT name, code, discount_rate FROM customers WHERE id = ?").get(zaloUser.customer_id) : null;
      reply = [
        `THÔNG TIN PHIÊN ZALO — ${botName}`,
        `• Tên hiển thị: ${zaloUser.display_name}`,
        `• Zalo Chat ID: ${zaloUser.chat_id}`,
        `• Quyền RBAC: ${ROLE_LABELS[zaloUser.role_code] || zaloUser.role_code}${zaloUser.linked_username ? ` (${zaloUser.linked_username})` : ""}`,
        `• Khách hàng / Đại lý CRM: ${cust ? `${cust.name} (${cust.code}, CK ${cust.discount_rate}%)` : "Chưa liên kết (nhắn '/lienket Minh Phát')"}`,
      ].join("\n");
    }
    // 4. Liên kết tài khoản Zalo với Đại lý / Khách hàng CRM
    else if (/^\/?lienket\s+/i.test(rawText)) {
      intent = "crm_link";
      const kw = rawText.replace(/^\/?lienket\s+/i, "").trim();
      const cust = findCustomerInText(db, kw);
      if (!cust) {
        const list = db.prepare("SELECT code, name FROM customers ORDER BY id LIMIT 6").all();
        reply = `Không tìm thấy khách hàng/đại lý "${kw}". Gợi ý: ${list.map((c) => `${c.name} (${c.code})`).join(", ")}`;
      } else {
        db.prepare("UPDATE zalo_bot_users SET customer_id = ?, updated_at = datetime('now') WHERE chat_id = ?").run(cust.id, chatId);
        reply = `Đã liên kết tài khoản Zalo của bạn với ${cust.name} (${cust.code} · Chiết khấu CRM ${cust.discount_rate}%). Bây giờ bạn có thể đặt hàng hưởng chiết khấu và theo dõi đơn của ${cust.name}!`;
      }
    }
    // 5. Xác nhận / Hủy đơn nháp đang chờ (BẮT BUỘC xác nhận trước khi ghi SQLite)
    else if (/^\/?(?:xac\s*nhan|dong\s*y|confirm|ok\s*dat)$/i.test(norm)) {
      intent = "order_confirm";
      reply = handleConfirmPendingOrder(db, zaloUser);
    } else if (/^\/?(?:huy|huy\s*don|cancel|khong\s*dat)$/i.test(norm)) {
      intent = "order_cancel_draft";
      const existed = db.prepare("SELECT chat_id FROM zalo_bot_pending_orders WHERE chat_id = ?").get(chatId);
      db.prepare("DELETE FROM zalo_bot_pending_orders WHERE chat_id = ?").run(chatId);
      reply = existed
        ? "Đã hủy đơn hàng nháp. Không có đơn hàng nào được tạo trong hệ thống."
        : "Hiện không có đơn nháp nào để hủy.";
    }
    // 5b. Ra lệnh điều khiển 40 NPC 3D từ xa qua Zalo (chỉ dành cho nhân sự nội bộ RBAC!)
    else if (/^\/?lenh\b/i.test(rawText) || norm.startsWith("ra lenh ") || norm.startsWith("dieu dong ")) {
      intent = "npc_command";
      if (!INTERNAL_ROLES.has(zaloUser.role_code)) {
        reply =
          "Từ chối truy cập: Chức năng ra lệnh điều khiển nhân sự 3D từ xa chỉ dành cho Ban Giám đốc & nhân sự nội bộ NovaPop. Hãy đăng nhập bằng '/dangnhap <tài_khoản> <mật_khẩu>'.";
      } else {
        const cmdBody = rawText.replace(/^\/?lenh\b\s*/i, "").trim();
        if (!cmdBody) {
          reply = [
            "HƯỚNG DẪN RA LỆNH 40 NPC 3D TỪ XA QUA ZALO:",
            "• /lenh tăng ca nhà máy",
            "• /lenh kiểm kê kho",
            "• /lenh xuất hàng logistics",
            "• /lenh tiếp khách VIP",
            "• /lenh họp khẩn",
            "• /lenh tuần tra an ninh",
            "• /lenh cho toàn bộ nhân viên đi ăn trưa",
            "• /lenh bảo Đỗ Mỹ Linh sang kiểm kê kho",
            "• /lenh tất cả quay về vị trí",
          ].join("\n");
        } else {
          const parsedCmd = parseNaturalNpcCommand(cmdBody, "auto");
          const issuer = `${ROLE_LABELS[zaloUser.role_code] || "Quản lý"} ${zaloUser.display_name} (Zalo)`;
          const info = db
            .prepare(
              `INSERT INTO npc_commands(source, issued_by, command_key, command_text, target_label, actor_ids_json, status)
               VALUES ('zalo',?,?,?,?,?,'dispatched')`,
            )
            .run(
              issuer,
              parsedCmd.commandKey,
              parsedCmd.preset.label,
              parsedCmd.targetLabel,
              JSON.stringify(parsedCmd.actorIds),
            );
          pushNotification(db, {
            level: "info",
            category: "npc_command",
            title: `Lệnh NPC từ Zalo (#CMD-${info.lastInsertRowid})`,
            message: `${issuer} phát lệnh: ${parsedCmd.summary}`,
            targetView: "home",
            refId: `CMD-${info.lastInsertRowid}`,
          });
          writeAudit(db, {
            user: { id: null, username: zaloUser.linked_username || zaloUser.chat_id, role_code: zaloUser.role_code },
            action: "zalo_bot.npc_command",
            entity: "npc_commands",
            entityId: info.lastInsertRowid,
            detail: { commandKey: parsedCmd.commandKey, targetLabel: parsedCmd.targetLabel, count: parsedCmd.actorIds.length },
          });
          reply = [
            `ĐÃ PHÁT LỆNH TỚI VĂN PHÒNG 3D NOVAPOP (#CMD-${info.lastInsertRowid})`,
            `• Mệnh lệnh: ${parsedCmd.preset.label}`,
            `• Đối tượng: ${parsedCmd.targetLabel} (${parsedCmd.actorIds.length} nhân sự 3D)`,
            `• Người phát lệnh: ${issuer}`,
            "Màn hình Văn phòng AI 3D sẽ tự động đồng bộ và cho các nhân vật chạy ngay trong 2 giây!",
          ].join("\n");
        }
      }
    }
    // 6. Đặt hàng mới (luôn tạo NHÁP + yêu cầu xác nhận)
    else if (/(?:^|\s)(?:dat|mua|tao don|len don)(?:\s|$)/i.test(norm) && !norm.includes("bao gia") && !norm.includes("theo doi")) {
      intent = "order_draft";
      reply = handleDraftOrder(db, zaloUser, rawText);
    }
    // 7. Theo dõi đơn hàng (có mã NP-xxxx hoặc hỏi danh sách đơn)
    else if (/NP-\d{3,10}/i.test(rawText) || norm.includes("theo doi") || norm.includes("don hang") || norm.includes("don cua toi") || norm.includes("kiem tra don")) {
      intent = "order_track";
      reply = buildOrderTrackingReply(db, zaloUser, rawText);
    }
    // 8. Báo cáo tài chính / doanh thu / công nợ (nội bộ RBAC)
    else if (norm.includes("doanh thu") || norm.includes("cong no") || norm.includes("bao cao") || norm.includes("loi nhuan")) {
      intent = "finance_report";
      reply = handleFinanceReport(db, zaloUser);
    }
    // 9. Danh sách khách hàng CRM (nội bộ RBAC)
    else if (norm.includes("khach hang") || norm.includes("dai ly") || norm.includes("crm")) {
      intent = "crm_list";
      reply = handleCrmList(db, zaloUser);
    }
    // 10. Tra cứu tồn kho & nguyên liệu BOM (theo phân quyền)
    else if (norm.includes("ton kho") || norm.includes("kiem kho") || norm.includes("con hang") || norm.includes("nguyen lieu") || norm.includes("bom") || norm === "kho") {
      intent = "inventory";
      reply = buildInventoryReply(db, zaloUser, rawText);
    }
    // 11. Lời chào / Menu / Trợ giúp rõ ràng
    else if (/^(?:\/?(?:start|menu|help)|xin chao|chao|hi|hello|tro giup|huong dan)\b/i.test(norm)) {
      intent = "menu";
      reply = buildMenuReply(botName, zaloUser);
    }
    // 12. Tra cứu sản phẩm & báo giá
    else if (norm.includes("san pham") || norm.includes("bang gia") || norm.includes("bao gia") || norm.includes("gia ") || norm === "gia" || findProductInText(db, rawText)) {
      intent = "products_quote";
      reply = buildProductsQuoteReply(db, zaloUser, rawText);
    }
    // 13. Mặc định hiển thị Menu hướng dẫn
    else {
      intent = "menu";
      reply = buildMenuReply(botName, zaloUser);
    }
  } catch (err) {
    intent = "error";
    reply = `Xin lỗi, ${botName} gặp sự cố khi xử lý yêu cầu: ${err.message}`;
  }

  db.prepare(
    `INSERT OR IGNORE INTO zalo_bot_logs(message_id, chat_id, sender_name, role_code, intent, incoming_text, reply_text, status)
     VALUES (?,?,?,?,?,?,?,'ok')`,
  ).run(messageId || `sim-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, chatId, displayName, zaloUser.role_code, intent, safeLogIncoming, reply);

  return {
    deduplicated: false,
    intent,
    role: zaloUser.role_code,
    chatId,
    reply,
  };
}

export function startZaloBotPolling({
  db,
  token,
  botName = DEFAULT_BOT_NAME,
  apiBase,
  pollTimeoutSec = 30,
  adminIdsRaw = "",
  staffIdsRaw = "",
  fetchImpl = fetch,
  logger = console,
} = {}) {
  const client = createZaloBotClient({ token, apiBase, fetchImpl, pollTimeoutSec });
  const adminIds = parseIdSet(adminIdsRaw);
  const staffIds = parseIdSet(staffIdsRaw);

  let stopped = false;
  let offset = null;
  let consecutiveErrors = 0;

  async function processSingleUpdate(update) {
    const parsed = extractTextMessage(update);
    if (!parsed) return false;
    const result = handleZaloMessage(db, parsed, { botName, adminIds, staffIds });
    if (result.deduplicated) return false;
    await client.sendMessage(parsed.chatId, result.reply);
    logger.log(`[${botName}] ${parsed.displayName} (${result.role}) -> intent=${result.intent}`);
    return true;
  }

  async function start() {
    if (!client.hasToken()) {
      throw new Error("Thiếu ZALO_BOT_TOKEN trong tệp .env. Vui lòng mở tệp .env và dán Bot Token của bạn vào dòng ZALO_BOT_TOKEN=...");
    }

    // Xác thực token qua getMe trước khi bắt đầu long-polling
    try {
      const me = await client.getMe();
      const accountName = me.result?.display_name || me.result?.account_name || botName;
      logger.log(`[${botName}] Kết nối Zalo Bot API thành công! Tài khoản Bot: ${accountName}`);
    } catch (err) {
      logger.warn(`[${botName}] Cảnh báo getMe: ${redactSecrets(err.message, [token])}`);
    }

    logger.log(`[${botName}] Bắt đầu lắng nghe tin nhắn qua getUpdates (timeout ${pollTimeoutSec}s)... Nhấn Ctrl+C để dừng.`);

    while (!stopped) {
      try {
        const res = await client.getUpdates({ offset, timeout: pollTimeoutSec });
        consecutiveErrors = 0;
        if (res.nextOffset != null) offset = res.nextOffset;
        for (const upd of res.updates) {
          if (stopped) break;
          await processSingleUpdate(upd);
        }
      } catch (err) {
        if (stopped) break;
        consecutiveErrors++;
        const waitMs = Math.min(15000, 2000 * consecutiveErrors);
        const safeMsg = redactSecrets(err?.message || String(err), [token]);
        logger.error(`[${botName}] Lỗi polling: ${safeMsg}`);
        if (/webhook/i.test(safeMsg) || err?.httpStatus === 409) {
          logger.warn(`[${botName}] Gợi ý: Zalo Bot không cho dùng đồng thời Webhook và getUpdates. Hãy tắt Webhook trên Zalo Bot Creator.`);
        }
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }
  }

  function stop() {
    stopped = true;
  }

  return {
    client,
    processSingleUpdate,
    start,
    stop,
  };
}
