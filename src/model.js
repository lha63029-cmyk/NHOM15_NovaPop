// Pure domain logic — quantities are cases, monetary values are VND.
export const products = [
  {
    name: "Nova Cola",
    code: "COL",
    color: "#7957f0",
    price: 168000,
    stock: 36,
    words: ["cola", "coca", "tim"],
  },
  {
    name: "Cam Nắng",
    code: "CAM",
    color: "#ff853b",
    price: 156000,
    stock: 68,
    words: ["cam", "orange"],
  },
  {
    name: "Chanh Bạc Hà",
    code: "CHA",
    color: "#00ae87",
    price: 162000,
    stock: 42,
    words: ["chanh", "bac ha", "lemon"],
  },
  {
    name: "Dâu Hồng",
    code: "DAU",
    color: "#ef538b",
    price: 174000,
    stock: 14,
    words: ["dau", "hong", "strawberry"],
  },
];
export const stages = [
  "Chờ xử lý",
  "Nhận đơn",
  "Kiểm tra kho",
  "Sản xuất",
  "Xuất kho",
  "Giao hàng",
  "Đã giao",
  "Đã hủy",
];
export const duration = [0, 3, 4, 10, 5, 7, 0, 0];
export const lowStock = 20;

// Danh mục Nguyên vật liệu đầu vào tại Khu C & Định mức BOM cho 1 thùng (24 lon/chai)
export const rawMaterials = [
  { name: "Vỏ lon & Chai PET", code: "LON", unit: "cái", perCase: 24, stock: 4800, low: 600, color: "#00D9FF" },
  { name: "Đường & Siro nền", code: "DUO", unit: "kg", perCase: 1.5, stock: 420, low: 60, color: "#FF9F2E" },
  { name: "Hương liệu trái cây", code: "HUG", unit: "lít", perCase: 0.5, stock: 180, low: 30, color: "#FF4D9D" },
  { name: "Thùng carton & Nhãn", code: "THU", unit: "bộ", perCase: 1, stock: 650, low: 80, color: "#7047EB" },
];

export function ensureExtended(s) {
  if (!Array.isArray(s.rawStock) || s.rawStock.length !== rawMaterials.length) {
    s.rawStock = rawMaterials.map((m) => m.stock);
  }
  if (!Array.isArray(s.rawMoves)) {
    const t = Date.now() - 150000;
    s.rawMoves = rawMaterials.map((m, i) => ({
      at: t,
      ref: "Đầu kỳ",
      mat: i,
      delta: m.stock,
      after: m.stock,
      note: "Số dư đầu kỳ Khu C",
    }));
  }
  if (!Array.isArray(s.syncLogs)) {
    s.syncLogs = [];
  }
  return s;
}

export function restockRaw(s, matIndex, qty, supplier = "NCC Miền Tây") {
  ensureExtended(s);
  if (!Number.isInteger(matIndex) || !rawMaterials[matIndex]) {
    throw Error("Chọn loại nguyên vật liệu hợp lệ.");
  }
  if (!Number.isFinite(qty) || qty <= 0 || qty > 500000) {
    throw Error("Số lượng nhập nguyên liệu phải lớn hơn 0.");
  }
  const amount = Math.round(qty * 10) / 10;
  s.rawStock[matIndex] = Math.round((s.rawStock[matIndex] + amount) * 10) / 10;
  s.rawMoves.unshift({
    at: Date.now(),
    ref: "NHAP-NVL",
    mat: matIndex,
    delta: amount,
    after: s.rawStock[matIndex],
    note: String(supplier || "NCC Miền Tây").trim().slice(0, 60),
  });
  if (s.rawMoves.length > 120) s.rawMoves.length = 120;
  return s.rawStock[matIndex];
}

function consumeBom(s, orderId, casesMade) {
  if (!casesMade || casesMade <= 0) return;
  ensureExtended(s);
  rawMaterials.forEach((m, i) => {
    const need = Math.round(casesMade * m.perCase * 10) / 10;
    // Nếu tồn nguyên liệu xuống thấp hơn lô cần, tự động bổ sung khẩn từ NCC để không đứt chuyền mô phỏng
    if (s.rawStock[i] < need) {
      const topUp = Math.max(need * 2, m.low * 2);
      restockRaw(s, i, topUp, "Bổ sung tự động (JIT)");
    }
    s.rawStock[i] = Math.max(0, Math.round((s.rawStock[i] - need) * 10) / 10);
    s.rawMoves.unshift({
      at: Date.now(),
      ref: orderId,
      mat: i,
      delta: -need,
      after: s.rawStock[i],
      note: `Xuất BOM sản xuất ${casesMade} thùng`,
    });
  });
  if (s.rawMoves.length > 120) s.rawMoves.length = 120;
}

export function logIntegration(s, entry) {
  ensureExtended(s);
  s.syncLogs.unshift({
    at: Date.now(),
    orderId: entry.orderId,
    mode: entry.mode || "mock",
    ok: !!entry.ok,
    summary: entry.summary || "",
    amount: entry.amount || 0,
  });
  if (s.syncLogs.length > 60) s.syncLogs.length = 60;
}
export const total = (o) => o.qty * products[o.sku].price;
export const number = (x) => x.toLocaleString("vi-VN");
export const money = (x) => number(x) + " ₫";
export const active = (s) => s.orders.find((o) => o.stage > 0 && o.stage < 6);
export const nextOrder = (s) =>
  active(s) || s.orders.find((o) => o.stage === 0);
export const done = (s) => s.orders.filter((o) => o.stage === 6);
export const revenue = (s) => done(s).reduce((a, o) => a + total(o), 0);
export const debtTotal = (s) =>
  done(s)
    .filter((o) => !o.paid)
    .reduce((a, o) => a + total(o), 0);
export const collectionRate = (s) => {
  const rev = revenue(s);
  return rev ? Math.round(((rev - debtTotal(s)) / rev) * 100) : 100;
};
export const inventoryValue = (s) =>
  products.reduce((sum, p, i) => sum + (s.stock[i] || 0) * p.price, 0);

// Phân tích MRP/BOM: tính số thùng tối đa có thể sản xuất từ nguyên vật liệu hiện có ở Khu C & vật tư giới hạn (bottleneck)
export function bomCapacity(s) {
  ensureExtended(s);
  let maxCases = Infinity;
  let bottleneck = rawMaterials[0];
  rawMaterials.forEach((m, i) => {
    const canMake = Math.floor((s.rawStock[i] || 0) / m.perCase);
    if (canMake < maxCases) {
      maxCases = canMake;
      bottleneck = m;
    }
  });
  return { maxCases: Number.isFinite(maxCases) ? maxCases : 0, bottleneck };
}

// Nhập bổ sung tự động 1 chạm cho tất cả nguyên vật liệu đang dưới mức cảnh báo tại Khu C
export function restockAllLowRaw(s, supplier = "Liên minh NCC Nguyên liệu Miền Tây") {
  ensureExtended(s);
  let count = 0;
  rawMaterials.forEach((m, i) => {
    if (s.rawStock[i] < m.low) {
      const addQty = Math.ceil(m.low * 2.5 - s.rawStock[i]);
      restockRaw(s, i, addQty, supplier);
      count++;
    }
  });
  return count;
}

// Đối soát hàng loạt các đơn đã giao chưa có trong Nhật ký hội nhập ERP ↔ n8n
export function batchSyncDelivered(s) {
  ensureExtended(s);
  const syncedIds = new Set((s.syncLogs || []).filter((l) => l.ok).map((l) => l.orderId));
  const pending = done(s).filter((o) => !syncedIds.has(o.id));
  for (const o of pending) {
    logIntegration(s, {
      orderId: o.id,
      mode: "mock",
      ok: true,
      amount: total(o),
      summary: o.paid ? "Đối soát hàng loạt · Đã thu tiền" : "Đối soát hàng loạt · Theo dõi công nợ",
    });
  }
  return pending.length;
}

// Kiểm chuẩn tệp sao lưu JSON trước khi khôi phục dữ liệu ERP
export function validateBackup(raw) {
  if (!raw || typeof raw !== "object") throw Error("Tệp sao lưu JSON không hợp lệ.");
  if (raw.version !== 1 || !Array.isArray(raw.orders) || !Array.isArray(raw.clients) || !Array.isArray(raw.stock)) {
    throw Error("Cấu trúc dữ liệu không tương thích với hệ thống NovaPop ERP.");
  }
  if (raw.stock.length !== products.length || raw.clients.length === 0) {
    throw Error("Dữ liệu tồn kho hoặc danh sách đại lý bị thiếu.");
  }
  ensureExtended(raw);
  return raw;
}
export const shortage = (s, o) => Math.max(0, o.qty - s.stock[o.sku]);
export const day = (t) => new Date(t).toLocaleDateString("vi-VN");
export const clock = (t) =>
  new Date(t).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
export function seed() {
  const s = {
    version: 1,
    seq: 1000,
    stock: products.map((p) => p.stock),
    clients: [
      ["Minh Phát", "Ninh Kiều, Cần Thơ"],
      ["Hồng Hà", "Cái Răng, Cần Thơ"],
      ["An Nhiên", "Bình Thủy, Cần Thơ"],
      ["Tây Đô", "Ô Môn, Cần Thơ"],
    ].map(([name, location]) => ({ name, location })),
    orders: [],
    moves: [],
    paused: false,
  };
  const now = Date.now();
  for (const [index, [client, sku, qty, made]] of [
    [2, 0, 18, 8],
    [3, 2, 32, 0],
    [1, 1, 28, 10],
    [2, 3, 20, 16],
    [0, 1, 14, 0],
    [3, 0, 25, 18],
  ].entries()) {
    let o = addOrder(s, client, sku, qty, now - (6 - index) * 86400000);
    Object.assign(o, {
      stage: 6,
      made,
      need: made,
      delivered: o.created + 600000,
      paid: index !== 4,
    });
  }
  products.forEach((p, i) =>
    s.moves.push({
      at: now - 150000,
      id: "Đầu kỳ",
      sku: i,
      delta: p.stock,
      after: p.stock,
    }),
  );
  addOrder(s, 0, 0, 60, now);
  ensureExtended(s);
  return s;
}
export function addOrder(s, client, sku, qty, created = Date.now()) {
  if (
    !Number.isInteger(client) ||
    !s.clients[client] ||
    !Number.isInteger(sku) ||
    !products[sku] ||
    !Number.isSafeInteger(qty) ||
    qty < 1 ||
    qty > 9999
  )
    throw Error("Chọn đại lý, sản phẩm và nhập từ 1 đến 9.999 thùng.");
  const o = {
    id: "NP-" + ++s.seq,
    client,
    sku,
    qty,
    created,
    stage: 0,
    elapsed: 0,
    need: null,
    made: 0,
    paid: false,
  };
  s.orders.push(o);
  return o;
}
export function addClient(s, name, location) {
  name = name.trim().replace(/\s+/g, " ");
  location = location.trim();
  if (!name || !location || name.length > 56 || location.length > 100)
    throw Error("Nhập đủ tên và địa chỉ đại lý.");
  if (s.clients.some((c) => normalize(c.name) === normalize(name)))
    throw Error("Đại lý này đã có trong danh sách.");
  s.clients.push({ name, location });
  return s.clients.length - 1;
}
export function cancel(s, o) {
  if (!o || o.stage !== 0) throw Error("Chỉ hủy được đơn đang chờ.");
  o.stage = 7;
}
export function start(s, o) {
  if (active(s) || !o || o.stage !== 0 || !s.orders.includes(o))
    throw Error("Chỉ điều phối một đơn tại một thời điểm.");
  o.stage = 1;
  o.elapsed = 0;
  s.paused = false;
}
function move(s, o, delta) {
  if (s.stock[o.sku] + delta < 0) throw Error("Không thể xuất âm kho.");
  s.stock[o.sku] += delta;
  s.moves.unshift({
    at: Date.now(),
    id: o.id,
    sku: o.sku,
    delta,
    after: s.stock[o.sku],
  });
}
export function advance(s, dt) {
  const o = active(s);
  if (!o || s.paused || !Number.isFinite(dt) || dt <= 0) return false;
  let change = false;
  o.elapsed += dt;
  while (o.stage < 6 && o.elapsed >= duration[o.stage]) {
    o.elapsed -= duration[o.stage];
    change = true;
    if (o.stage === 1) o.stage = 2;
    else if (o.stage === 2) {
      o.need = shortage(s, o);
      o.stage = o.need ? 3 : 4;
    } else if (o.stage === 3) {
      consumeBom(s, o.id, o.need);
      move(s, o, o.need);
      o.made = o.need;
      o.stage = 4;
    } else if (o.stage === 4) {
      move(s, o, -o.qty);
      o.stage = 5;
    } else if (o.stage === 5) {
      o.stage = 6;
      o.elapsed = 0;
      o.delivered = Date.now();
    }
  }
  return change;
}
export const normalize = (s) =>
  String(s)
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
// Multinomial naïve Bayes. Rules retrieve exact quantities and totals from the local ledger.
const example = {
  order: [
    "tạo đơn đặt hàng mới",
    "đặt thùng cho đại lý",
    "mua thêm nước",
    "bán cho đại lý",
    "lên đơn đặt thùng",
    "tạo đơn giao thùng",
  ],
  stock: [
    "kho còn bao nhiêu thùng",
    "tồn kho hiện có",
    "hết hàng cảnh báo sắp hết",
    "kho thiếu sản phẩm nào",
    "kiểm tra số lượng tồn",
    "tồn kho",
  ],
  plan: [
    "cần sản xuất thêm bao nhiêu",
    "kế hoạch sản xuất",
    "phải làm thêm bao nhiêu thùng",
    "nên sản xuất gì",
    "đề xuất bổ sung",
  ],
  sales: [
    "doanh thu đã giao",
    "bán được bao nhiêu tiền",
    "doanh số hiện tại",
    "tổng doanh thu",
    "báo cáo bán hàng",
  ],
  debt: [
    "nợ bao nhiêu",
    "công nợ",
    "đại lý chưa thanh toán",
    "chưa thu tiền công nợ",
  ],
  status: [
    "đơn đang xử lý tới đâu",
    "tiến độ giao hàng",
    "trạng thái đơn",
    "đơn nào đang chờ",
    "tiến độ đơn hàng",
  ],
  raw: [
    "nguyên vật liệu còn bao nhiêu",
    "kiểm tra vỏ lon đường siro",
    "tồn kho nguyên liệu khu c",
    "định mức bom hương liệu thùng carton",
  ],
  staff: [
    "ai đang phụ trách đơn hàng",
    "nhân sự phòng ban kpi",
    "nhân viên nào đang làm việc",
  ],
  season: [
    "mùa hạ mùa đông nên sản xuất gì",
    "gợi ý kinh doanh theo thời tiết mùa",
    "mùa xuân mùa thu bán chạy vị nào",
  ],
  summary: [
    "báo cáo tổng quan tình hình công ty",
    "tóm tắt điều hành ceo tổng kết hôm nay",
    "tình hình hoạt động toàn doanh nghiệp",
  ],
};
const vocab = new Set(),
  models = Object.entries(example).map(([k, arr]) => {
    const dict = new Map();
    let length = 0;
    for (const word of normalize(arr.join(" ")).split(" ")) {
      vocab.add(word);
      dict.set(word, (dict.get(word) || 0) + 1);
      length++;
    }
    return { k, dict, length };
  });
export function intent(q) {
  const words = normalize(q)
    .split(" ")
    .filter((w) => vocab.has(w));
  if (!words.length) return null;
  return models
    .map(({ k, dict, length }) => [
      k,
      words.reduce(
        (tot, w) =>
          tot + Math.log(((dict.get(w) || 0) + 1) / (length + vocab.size)),
        0,
      ),
    ])
    .sort((a, b) => b[1] - a[1])[0][0];
}
export function ask(s, q) {
  const t = " " + normalize(q) + " ",
    has = (x) => t.includes(" " + x + " "),
    match = products
      .map((p, i) => (p.words.some(has) ? i : -1))
      .filter((i) => i >= 0);
  const qty = q.match(/\d+/g) || [],
    sku = match[0],
    client = s.clients.findIndex((c) => has(normalize(c.name)));
  let key = intent(q);
  if (/\b(dat|tao|len|mua)\b/.test(t) && qty.length && has("thung"))
    key = "order";
  if (has("cong no") || has("chua thanh toan")) key = "debt";
  if (has("san xuat") && !has("mua ha") && !has("mua dong") && !has("mua xuan") && !has("mua thu"))
    key = "plan";
  if (has("nguyen lieu") || has("vo lon") || has("siro") || has("duong") || has("bom") || has("huong lieu"))
    key = "raw";
  if (has("nhan vien") || has("nhan su") || has("ai dang") || has("kpi"))
    key = "staff";
  if (has("mua xuan") || has("mua ha") || has("mua thu") || has("mua dong") || has("thoi tiet"))
    key = "season";
  if (has("tong quan") || has("tom tat") || has("ceo") || has("tinh hinh cong ty"))
    key = "summary";
  const o = nextOrder(s);
  if (key === "summary") {
    const rev = revenue(s);
    const debt = debtTotal(s);
    const rate = collectionRate(s);
    const totalCases = s.stock.reduce((a, b) => a + b, 0);
    const cap = bomCapacity(s);
    const lowRaw = rawMaterials.filter((m, i) => (s.rawStock?.[i] ?? 0) < m.low);
    return {
      text:
        `Báo cáo nhanh Điều hành NovaPop:\n` +
        `• Doanh thu lũy kế: ${money(rev)} (${done(s).length} đơn đã giao · tỷ lệ thu ${rate}%).\n` +
        `• Công nợ phải thu: ${money(debt)}.\n` +
        `• Tồn kho Thành phẩm Khu D: ${number(totalCases)} thùng (giá trị ${money(inventoryValue(s))}).\n` +
        `• Năng lực BOM Khu C: đủ sản xuất tối đa ${number(cap.maxCases)} thùng${lowRaw.length ? ` · Cảnh báo thiếu: ${lowRaw.map((m) => m.name).join(", ")}` : " · Nguyên liệu ổn định"}.\n` +
        `• Điều phối hiện tại: ${o ? `${o.id} (${stages[o.stage]})` : "Tất cả đơn đã hoàn tất"}.`,
      action: { label: "Mở Báo cáo BI", act: "page:reports" },
    };
  }
  if (key === "order") {
    if (qty.length !== 1 || match.length !== 1 || +qty[0] < 1 || +qty[0] > 9999)
      return {
        text: "Cho mình một vị và số thùng nguyên. Ví dụ “Đặt 60 thùng Cola cho Minh Phát”.",
      };
    const n = +qty[0],
      diff = Math.max(0, n - s.stock[sku]);
    return {
      text: `${n} thùng ${products[sku].name}${client >= 0 ? " cho " + s.clients[client].name : ""}, trị giá ${money(n * products[sku].price)}. ${diff ? "Cần sản xuất thêm " + number(diff) + " thùng theo tồn kho hiện tại." : "Hiện kho đủ hàng."} Kiểm tra lại trước khi lưu.`,
      draft: { sku, qty: n, client },
    };
  }
  if (key === "stock" || (!key && match.length))
    return {
      text: products
        .map((p, i) =>
          !match.length || match.includes(i)
            ? `${p.name} còn ${number(s.stock[i])} thùng${s.stock[i] < lowStock ? " (sắp hết)" : ""}.`
            : "",
        )
        .filter(Boolean)
        .join("\n"),
      action: { label: "Mở Kho & Sản xuất", act: "page:factory" },
    };
  if (key === "sales")
    return {
      text: `${done(s).length} đơn đã giao, tổng doanh thu ${money(revenue(s))}. Tiền đã thu ${money(
        done(s)
          .filter((o) => o.paid)
          .reduce((v, o) => v + total(o), 0),
      )}.`,
      action: { label: "Xem Báo cáo BI", act: "page:reports" },
    };
  if (key === "debt")
    return {
      text:
        done(s)
          .filter((o) => !o.paid)
          .map(
            (o) =>
              s.clients[o.client].name + " · " + o.id + " · " + money(total(o)),
          )
          .join("\n") || "Các đơn đã giao đều đã thanh toán.",
      action: { label: "Quản lý Công nợ Đại lý", act: "page:clients" },
    };
  if (key === "status")
    return {
      text: o
        ? o.id +
          " · " +
          stages[o.stage] +
          ". " +
          o.qty +
          " thùng " +
          products[o.sku].name +
          " cho " +
          s.clients[o.client].name +
          "."
        : "Tất cả đơn đã được xử lý.",
      action: o ? { label: "Xem chi tiết " + o.id, act: "detail:" + o.id } : null,
    };
  if (key === "raw") {
    ensureExtended(s);
    const cap = bomCapacity(s);
    return {
      text:
        rawMaterials
          .map(
            (m, i) =>
              `${m.name}: ${number(s.rawStock[i])} ${m.unit}${s.rawStock[i] < m.low ? " (sắp hết)" : ""} · định mức ${m.perCase} ${m.unit}/thùng.`,
          )
          .join("\n") +
        `\n→ Đủ nguyên liệu sản xuất tối đa ${number(cap.maxCases)} thùng (giới hạn bởi ${cap.bottleneck.name}).`,
      action: { label: "Nhập nguyên liệu Khu C", act: "restockRaw" },
    };
  }
  if (key === "staff") {
    const stepStaff = {
      0: "Phòng Kinh doanh (Trần Thu Thảo) đang chờ lệnh bắt đầu đơn kế tiếp.",
      1: "Trần Thu Thảo (Kinh doanh) & Ngô Khánh Vy (Điều phối AI) đang tiếp nhận đơn.",
      2: "Hoàng Gia Huy (Kế hoạch SX) & Đỗ Mỹ Linh (Thủ kho) đang kiểm tra tồn kho.",
      3: "Trần Quốc An, Võ Minh Đức, Lê Anh Khoa (3 Dây chuyền & Robot) cùng Bùi Trung Khang (QC) đang sản xuất.",
      4: "Đỗ Mỹ Linh, Huỳnh Tấn Tài (Kho D) & Nguyễn Văn Minh (Tài xế) đang xuất hàng lên xe.",
      5: "Nguyễn Văn Minh đang lái xe tải 65C-150.26 giao hàng qua Cổng Logistics tới đại lý.",
    };
    return {
      text:
        `Toàn khu NovaPop hiện có 40 nhân sự tại 7 khu vực (A–G) và 5 tầng Tháp Trụ sở.\n` +
        (o
          ? `Đơn ${o.id}: ${stepStaff[o.stage] || "Phạm Ngọc Mai (Kế toán) đã ghi nhận doanh thu."}`
          : "Tất cả nhân sự đang trực ổn định tại các phòng ban và nhà máy."),
      action: { label: "Mở bảng 40 Nhân sự & KPI", act: "page:staff" },
    };
  }
  if (key === "season") {
    const advice = has("mua dong")
      ? "Mùa Đông: nhu cầu nước có ga tiệc cuối năm tăng, nên ưu tiên dự trữ Nova Cola & Dâu Hồng."
      : has("mua xuan")
        ? "Mùa Xuân (mùa lễ Tết): nhu cầu biếu tặng thùng 24 lon tăng mạnh, nên chuẩn bị đủ cả 4 vị (nhất là Nova Cola & Cam Nắng)."
        : has("mua thu")
          ? "Mùa Thu: thời tiết mát dịu, nhu cầu ổn định — nên giữ tồn tối thiểu 40 thùng/vị và tối ưu tồn nguyên liệu Khu C."
          : "Mùa Hạ: nắng nóng cao điểm, nên tăng sản xuất Cam Nắng & Chanh Bạc Hà mát lạnh thêm 30–40%.";
    return { text: advice };
  }
  if (key === "plan") {
    const backlog = s.orders.filter((v) => v.stage < 5);
    return {
      text:
        products
          .map((p, i) => {
            const needed = backlog
              .filter((v) => v.sku === i)
              .reduce((v, o) => v + o.qty, 0);
            return needed > s.stock[i]
              ? `${p.name} cần ${needed} thùng, kho có ${s.stock[i]}. Sản xuất thêm ${needed - s.stock[i]} thùng.`
              : "";
          })
          .filter(Boolean)
          .join("\n") || "Tồn kho đáp ứng đủ các đơn chưa xuất.",
    };
  }
  return {
    text: "Mình có thể kiểm tra tồn kho, doanh thu, công nợ, tiến độ, đề xuất sản xuất hoặc soạn đơn hàng. Hãy chọn một gợi ý bên dưới.",
  };
}
