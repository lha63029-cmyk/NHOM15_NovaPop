// Giao diện Quản trị Doanh nghiệp NovaPop V4.0 Enterprise Ultimate:
// Kết nối SQLite REST API (khi chạy localhost:3015), Đăng nhập & RBAC 8 vai trò, Executive Dashboard,
// 15 phân hệ ERP, CRM 8 bước, HRM đồng bộ 3D, 8 Multi-AI Agent, Trung tâm Hội nhập n8n (5 Workflow),
// Business Simulator (8 tình huống tách biệt), Trung tâm Thông báo, Tìm kiếm toàn cục & Demo 500 thùng.
import { money, number, products as MODEL_PRODUCTS } from "./model.js";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m],
  );

const tag = (text, kind = "") => `<span class="tag ${kind}"><b></b>${esc(text)}</span>`;
const card = (lbl, val, sub = "", tone = "") =>
  `<div class="v4Kpi ${tone}"><label>${esc(lbl)}</label><strong>${val}</strong>${sub ? `<small>${sub}</small>` : ""}</div>`;

const CRM_STAGES = [
  ["lead", "1. Tiềm năng"],
  ["consulting", "2. Tư vấn"],
  ["quoted", "3. Báo giá"],
  ["ordered", "4. Xác nhận đơn"],
  ["producing", "5. Sản xuất"],
  ["delivering", "6. Giao hàng"],
  ["paid", "7. Thanh toán"],
  ["aftercare", "8. Sau bán"],
];

export function createEnterpriseV4({
  onNote,
  onSync3D,
  onLocateActor,
  onNavigate,
  onDownload,
  onSpeak,
  getLegacyState,
}) {
  const isServer = Boolean(document.documentElement.dataset.local);
  const state = {
    isServer,
    user: null,
    demoAccounts: [],
    bootstrap: null,
    dashboardRange: "month",
    erpSubTab: "products",
    crmData: null,
    hrmData: null,
    aiData: null,
    activeAgent: "ceo",
    intData: null,
    simData: null,
    lastSimResult: null,
    auditItems: [],
    notifications: [],
    unreadNotifs: 0,
    demo500OrderId: null,
    demo500Step: 0,
    erpSearch: "",
    erpPage: 1,
    llmConfig: { enabled: false, endpoint: "", apiKey: "", model: "gpt-4o-mini" },
  };

  async function api(path, { method = "GET", body = null } = {}) {
    if (!isServer) {
      throw new Error("Đang mở bản HTML độc lập (không chạy máy chủ Node.js). Mở CHAY_NOVAPOP.bat để dùng SQLite & REST API.");
    }
    const res = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: body != null ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (!res.ok || data.ok === false) {
      if (res.status === 401) {
        state.user = null;
        renderAuthBadge();
      }
      throw new Error(data.error || `Lỗi máy chủ (HTTP ${res.status})`);
    }
    return data;
  }

  function exportExcelHtml(filename, title, cols, rows) {
    const html = `<html><head><meta charset="utf-8"><style>table{border-collapse:collapse;font-family:Arial}th,td{border:1px solid #cbd5e1;padding:6px 10px}th{background:#0f172a;color:#fff}</style></head><body><h2>${esc(title)}</h2><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></body></html>`;
    onDownload(filename, "\uFEFF" + html, "application/vnd.ms-excel;charset=utf-8");
  }

  function sync3DFromBootstrap() {
    if (!state.bootstrap || typeof onSync3D !== "function") return;
    const b = state.bootstrap;
    const onLeaveActorIds = (b.employees || [])
      .filter((e) => e.status === "on_leave" && e.actor_id != null)
      .map((e) => e.actor_id);
    const alerts = b.dashboard?.alerts || {};
    onSync3D({
      onLeaveActorIds,
      zoneHeatmap: b.dashboard?.zoneHeatmap || {},
      alerts: {
        factoryFault: (alerts.equipmentAlerts || []).length > 0,
        lowRaw: (alerts.lowStockMaterials || []).length > 0,
        lowStock: (alerts.lowStockProducts || []).length > 0,
      },
      bootstrap: b,
    });
  }

  async function refreshBootstrap() {
    if (!isServer || !state.user) return null;
    const res = await api("/api/erp/bootstrap");
    state.bootstrap = res.data;
    state.notifications = res.data.notifications || [];
    state.unreadNotifs = state.notifications.filter((n) => !n.is_read).length;
    renderNotificationBadge();
    sync3DFromBootstrap();
    return state.bootstrap;
  }

  function renderNotificationBadge() {
    const badge = document.querySelector("#notifBadge");
    if (badge) {
      badge.textContent = String(state.unreadNotifs);
      badge.hidden = state.unreadNotifs <= 0;
    }
  }

  function renderAuthBadge() {
    const pill = document.querySelector("#userPill");
    const offlineBanner = document.querySelector("#offlineLimitBanner");
    if (offlineBanner) offlineBanner.hidden = isServer;
    if (!pill) return;
    if (!isServer) {
      pill.innerHTML = `<span class="uDot offline"></span><span>Demo Offline</span>`;
      pill.title = "Đang mở tệp HTML độc lập (không chạy máy chủ SQLite)";
    } else if (state.user) {
      pill.innerHTML = `<span class="uDot online"></span><span><b>${esc(state.user.full_name)}</b> · ${esc(state.user.role_name)}</span>`;
      pill.title = `Đã đăng nhập (${state.user.username}) · Nhấn để xem tài khoản / đổi mật khẩu / đăng xuất`;
    } else {
      pill.innerHTML = `<span class="uDot warn"></span><span>Đăng nhập V4</span>`;
      pill.title = "Nhấn để đăng nhập hệ thống NovaPop V4.0 (SQLite + RBAC)";
    }
  }

  function renderLoginModal(forceShow = false) {
    const overlay = document.querySelector("#loginOverlay");
    if (!overlay) return;
    if (!isServer || state.user) {
      overlay.hidden = true;
      return;
    }
    if (!forceShow && sessionStorage.getItem("novapop_skip_login") === "1") {
      overlay.hidden = true;
      return;
    }
    const demos = state.demoAccounts.length
      ? state.demoAccounts
      : [
          { username: "admin", role: "Quản trị viên", hint: "Admin@123" },
          { username: "ceo", role: "Tổng giám đốc (Lê Hải Anh)", hint: "Ceo@123" },
          { username: "sales", role: "Kinh doanh", hint: "Sales@123" },
          { username: "accounting", role: "Kế toán", hint: "Acc@123" },
          { username: "warehouse", role: "Kho hàng", hint: "Kho@123" },
          { username: "production", role: "Sản xuất", hint: "Prod@123" },
          { username: "hr", role: "Nhân sự", hint: "Hr@123" },
          { username: "logistics", role: "Giao hàng", hint: "Log@123" },
        ];
    overlay.innerHTML = `
      <div class="loginCard">
        <div class="loginBrand">
          <div class="loginLogo">NP</div>
          <div>
            <h2>NovaPop V4.0 Enterprise Ultimate</h2>
            <p>Đăng nhập Hệ thống ERP · CRM · HRM · AI Agent · Digital Twin 3D (SQLite + RBAC)</p>
          </div>
        </div>
        <form id="v4LoginForm" class="form">
          <label>Tên đăng nhập<input name="username" id="loginUser" required value="ceo" autocomplete="username"></label>
          <label>Mật khẩu<input name="password" id="loginPass" type="password" required value="Ceo@123" autocomplete="current-password"></label>
          <div id="loginErr" class="alert"></div>
          <div class="row">
            <button type="submit" class="primary">Đăng nhập hệ thống</button>
            <button type="button" class="secondary" id="btnSkipLogin">Xem 3D nhanh (Chế độ Khách)</button>
          </div>
        </form>
        <div class="demoAcctBox">
          <small><b>Tài khoản mẫu thuyết trình (nhấn để điền nhanh · 8 vai trò RBAC phía máy chủ):</b></small>
          <div class="demoAcctGrid">
            ${demos
              .map(
                (a) =>
                  `<button type="button" class="demoAcctBtn" data-u="${esc(a.username)}" data-p="${esc(a.hint)}"><b>${esc(a.username)}</b><span>${esc(a.role)}</span></button>`,
              )
              .join("")}
          </div>
        </div>
      </div>`;
    overlay.hidden = false;

    overlay.querySelectorAll(".demoAcctBtn").forEach((b) => {
      b.onclick = () => {
        overlay.querySelector("#loginUser").value = b.dataset.u;
        overlay.querySelector("#loginPass").value = b.dataset.p;
      };
    });
    overlay.querySelector("#btnSkipLogin").onclick = () => {
      sessionStorage.setItem("novapop_skip_login", "1");
      overlay.hidden = true;
    };
    overlay.querySelector("#v4LoginForm").onsubmit = async (e) => {
      e.preventDefault();
      const errEl = overlay.querySelector("#loginErr");
      errEl.textContent = "";
      try {
        const fd = new FormData(e.target);
        const res = await api("/api/auth/login", {
          method: "POST",
          body: { username: fd.get("username"), password: fd.get("password") },
        });
        state.user = res.user;
        sessionStorage.removeItem("novapop_skip_login");
        overlay.hidden = true;
        renderAuthBadge();
        await refreshBootstrap();
        onNote(`Chào mừng ${state.user.full_name} (${state.user.role_name}) đã đăng nhập!`);
        onNavigate("dashboard", false);
      } catch (err) {
        errEl.textContent = err.message;
      }
    };
  }

  async function initAuth() {
    renderAuthBadge();
    if (!isServer) return;
    try {
      const me = await api("/api/auth/me");
      state.user = me.user;
      state.demoAccounts = me.demoAccounts || [];
      renderAuthBadge();
      if (state.user) {
        await refreshBootstrap();
      } else {
        renderLoginModal(false);
      }
    } catch {}
  }

  function requireLoginHtml(featureName) {
    if (!isServer) {
      return `<div class="v4EmptyState">
        <h2>${esc(featureName)} — Yêu cầu Máy chủ Cục bộ SQLite</h2>
        <p>Bạn đang mở trực tiếp tệp <code>NovaPop.html</code> (chế độ Demo 3D Offline). Để sử dụng CSDL SQLite 22 bảng, đăng nhập RBAC 8 vai trò, HRM/CRM/ERP, 8 AI Agent và Webhook n8n thật, hãy nhấp đúp <b>CHAY_NOVAPOP.bat</b> và mở <code>http://localhost:3015</code>.</p>
      </div>`;
    }
    return `<div class="v4EmptyState">
      <h2>Vui lòng đăng nhập để sử dụng ${esc(featureName)}</h2>
      <p>Tất cả phân hệ V4.0 đều kiểm tra phiên đăng nhập & phân quyền RBAC phía máy chủ SQLite.</p>
      <button type="button" class="primary" data-v4="openLogin">Mở màn hình Đăng nhập (8 tài khoản mẫu)</button>
    </div>`;
  }

  // === 1. EXECUTIVE DASHBOARD V4.0 (12 KPI + 4 BIỂU ĐỒ + LỌC THỜI GIAN + XUẤT EXCEL/CSV/PDF) ===
  async function renderDashboard(container) {
    if (!state.user) {
      container.innerHTML = requireLoginHtml("Executive Dashboard V4.0");
      return;
    }
    container.innerHTML = `<div class="v4Loading">Đang tải Executive Dashboard từ CSDL SQLite…</div>`;
    const dash = await api(`/api/dashboard?range=${encodeURIComponent(state.dashboardRange)}`);
    const k = dash.kpis;
    const ch = dash.charts;
    const maxBar = Math.max(1000000, ...ch.revenueVsCostSeries.map((x) => Math.max(x.revenue, x.expense)));
    const totalProdRev = ch.productMix.reduce((a, x) => a + x.revenue, 0) || 1;

    container.innerHTML = `
      <div class="pageHead">
        <div>
          <h1>Trung tâm Điều hành (Executive Dashboard V4.0)</h1>
          <p>Toàn bộ 12 chỉ số KPI & biểu đồ tính trực tiếp từ CSDL SQLite · Vai trò: <b>${esc(state.user.role_name)}</b></p>
        </div>
        <div class="row" style="flex-wrap:wrap">
          <div class="v4Seg">
            ${[["day", "Ngày"], ["month", "Tháng"], ["quarter", "Quý"], ["year", "Năm"]]
              .map(([r, lbl]) => `<button type="button" class="${state.dashboardRange === r ? "sel" : ""}" data-v4="dashRange:${r}">${lbl}</button>`)
              .join("")}
          </div>
          <button type="button" class="primary" data-v4="runDemo500">⚡ Demo 500 thùng (1 mã đơn)</button>
          <button type="button" class="secondary" data-v4="exportDashExcel">Xuất Excel</button>
          <button type="button" class="secondary" data-v4="exportDashCsv">Xuất CSV</button>
          <button type="button" class="secondary" data-do="printReport">In PDF</button>
        </div>
      </div>

      <div class="v4KpiGrid">
        ${card("Tổng doanh thu", money(k.totalRevenue), `Lọc kỳ: ${state.dashboardRange}`, "tViolet")}
        ${card("Tổng chi phí", money(k.totalExpenses), "NVL · Điện · Logistics · Bảo trì", "tAmber")}
        ${card("Lợi nhuận vận hành", money(k.profit), k.profit >= 0 ? "Biên dương ổn định" : "Cần tối ưu chi phí", k.profit >= 0 ? "tGreen" : "tRed")}
        ${card("Tổng đơn hàng", number(k.totalOrders) + " đơn", `Đang xử lý: ${k.processingOrders} đơn`)}
        ${card("Tỷ lệ giao thành công", k.deliverySuccessRate + "%", "Đội 4 xe tải Khu E", "tCyan")}
        ${card("Tổng công nợ phải thu", money(k.totalDebt), "Khớp sổ hóa đơn SQLite", k.totalDebt > 0 ? "tAmber" : "tGreen")}
        ${card("Nhân sự hoạt động", `${k.activeEmployees} / ${k.employeeCount}`, `KPI TB: ${k.avgKpi}%`)}
        ${card("Hiệu suất sản xuất", k.productionEfficiency + "%", `${dash.alerts.equipmentAlerts.length} máy cần bảo trì`, "tCyan")}
        ${card("Giá trị tồn kho Khu D", money(k.inventoryValue), `${dash.alerts.lowStockProducts.length} SP dưới ngưỡng`)}
        ${card("Sản phẩm bán chạy nhất", esc(k.bestSellingProduct.name), `${number(k.bestSellingProduct.qty)} thùng · ${money(k.bestSellingProduct.revenue)}`, "tViolet")}
        ${card("Đại lý doanh số cao nhất", esc(k.topDealer.name), money(k.topDealer.revenue), "tGreen")}
        ${card("Cảnh báo vận hành", `${dash.alerts.lowStockMaterials.length + dash.alerts.equipmentAlerts.length} mục`, "Đồng bộ đèn 3D & Thông báo", dash.alerts.equipmentAlerts.length ? "tRed" : "tGreen")}
      </div>

      <div class="v4ChartGrid">
        <section class="sheet inset">
          <h2>Biểu đồ Doanh thu & Chi phí (${state.dashboardRange === "day" ? "Theo ngày" : state.dashboardRange === "quarter" ? "Theo quý" : state.dashboardRange === "year" ? "Theo năm" : "Theo tháng"})</h2>
          <div class="v4Legend"><i style="background:#6d4aff"></i>Doanh thu <i style="background:#f59e0b;margin-left:14px"></i>Chi phí</div>
          <div class="v4GroupedBars">
            ${ch.revenueVsCostSeries
              .map(
                (pt) => `<div class="v4BarCol">
                  <div class="v4BarPair">
                    <span title="Doanh thu: ${money(pt.revenue)}" style="height:${Math.max(4, Math.round((pt.revenue / maxBar) * 140))}px;background:#6d4aff"></span>
                    <span title="Chi phí: ${money(pt.expense)}" style="height:${Math.max(4, Math.round((pt.expense / maxBar) * 140))}px;background:#f59e0b"></span>
                  </div>
                  <small>${esc(pt.label)}</small>
                </div>`,
              )
              .join("") || '<p class="sub">Chưa có phát sinh trong khoảng thời gian này.</p>'}
          </div>
        </section>

        <section class="sheet inset">
          <h2>Cơ cấu Sản phẩm (4 Hương vị NovaPop)</h2>
          <div style="margin-top:12px">
            ${ch.productMix
              .map(
                (p) => `<div class="line"><span><span class="dot" style="--dot:${p.color}"></span><b>${esc(p.name)}</b></span><span>${number(p.qty)} thùng · <b>${money(p.revenue)}</b> (${Math.round((p.revenue / totalProdRev) * 100)}%)</span></div>
                <div class="bar"><div style="width:${Math.round((p.revenue / totalProdRev) * 100)}%;background:${p.color}"></div></div>`,
              )
              .join("")}
          </div>
        </section>

        <section class="sheet inset">
          <h2>Hiệu suất Nhân viên theo Phòng ban (40 Nhân sự)</h2>
          <div style="margin-top:10px">
            ${ch.employeePerformance
              .map(
                (d) => `<div class="line" style="margin:6px 0"><span><b>${esc(d.name)}</b> <small>(${d.headcount} NV${d.on_leave ? ` · ${d.on_leave} nghỉ phép` : ""})</small></span><b>${d.avg_kpi}%</b></div>
                <div class="bar" style="height:7px;margin:3px 0 9px"><div style="width:${d.avg_kpi}%;background:${d.avg_kpi >= 95 ? "#10b981" : "#06b6d4"}"></div></div>`,
              )
              .join("")}
          </div>
        </section>

        <section class="sheet inset">
          <h2>Xếp hạng Đại lý & Khách hàng Doanh số cao</h2>
          <div class="scroll" style="margin-top:10px">
            <table><thead><tr><th>Đại lý / Khách</th><th>Hạng</th><th>Đơn giao</th><th>Doanh thu</th></tr></thead><tbody>
              ${ch.dealerRanking
                .map((d) => `<tr><td><b>${esc(d.name)}</b></td><td>${tag(d.tier, "violet")}</td><td>${d.delivered_count}</td><td><b>${money(d.revenue)}</b></td></tr>`)
                .join("")}
            </tbody></table>
          </div>
        </section>
      </div>`;
  }

  // === 2. ERP 15 PHÂN HỆ (CHUYÊN SÂU SQLITE) ===
  async function renderErp(container) {
    if (!state.user) {
      container.innerHTML = requireLoginHtml("Quản trị ERP 15 Phân hệ");
      return;
    }
    const b = await refreshBootstrap();
    const tabs = [
      ["products", "Sản phẩm & BOM"],
      ["suppliers", "Nhà cung cấp & NVL"],
      ["production", "Kế hoạch SX"],
      ["deliveries", "Vận chuyển"],
      ["invoices", "Hóa đơn & Thu tiền"],
      ["expenses", "Chi phí & Lãi lỗ"],
      ["maintenance", "Bảo trì Thiết bị"],
      ["transactions", "Nhập / Xuất kho"],
      ["audit", "Nhật ký Thao tác"],
    ];
    let bodyHtml = "";
    const q = state.erpSearch.toLowerCase();

    if (state.erpSubTab === "products") {
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>1. Danh mục Sản phẩm & Tồn kho Khu D</h2><button class="primary" data-v4="modalAddProduct">+ Thêm sản phẩm</button></div>
          <div class="scroll"><table><thead><tr><th>Mã</th><th>Tên sản phẩm</th><th>Giá bán</th><th>Giá vốn</th><th>Tồn kho Khu D</th><th>Kệ</th><th>Trạng thái</th></tr></thead><tbody>
            ${b.products
              .filter((p) => !q || (p.name + p.code).toLowerCase().includes(q))
              .map(
                (p) => `<tr><td><b>${esc(p.code)}</b></td><td><span class="dot" style="--dot:${p.color}"></span><b>${esc(p.name)}</b></td><td>${money(p.unit_price)}</td><td>${money(p.unit_cost)}</td><td><b>${number(p.stock)}</b> thùng</td><td>${esc(p.rack_code)}</td><td>${p.stock < p.low_threshold ? tag("Tồn thấp", "amber") : tag("An toàn", "green")}</td></tr>`,
              )
              .join("")}
          </tbody></table></div>
        </section>
        <section class="sheet">
          <div class="sheetHead"><h2>9. Quản lý Định mức Nguyên vật liệu (BOM / thùng 24 lon)</h2><small>Chỉnh sửa định mức trực tiếp trong SQLite</small></div>
          <div class="scroll"><table><thead><tr><th>Sản phẩm</th><th>Nguyên vật liệu</th><th>Định mức / thùng</th><th>Thao tác</th></tr></thead><tbody>
            ${b.bom
              .slice(0, 12)
              .map(
                (bm) => `<tr><td><b>${esc(bm.product_name)}</b></td><td>${esc(bm.material_name)}</td><td><b>${bm.qty_per_case}</b> ${esc(bm.unit)}</td><td><button class="link" data-v4="editBom:${bm.id}:${bm.qty_per_case}">Chỉnh sửa</button></td></tr>`,
              )
              .join("")}
          </tbody></table></div>
        </section>`;
    } else if (state.erpSubTab === "suppliers") {
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>5. Quản lý Nhà cung cấp (Khu C)</h2><button class="primary" data-v4="modalAddSupplier">+ Thêm Nhà cung cấp</button></div>
          <div class="scroll"><table><thead><tr><th>Mã</th><th>Nhà cung cấp</th><th>Nhóm hàng</th><th>Liên hệ</th><th>Giao hàng</th><th>Đánh giá</th></tr></thead><tbody>
            ${b.suppliers
              .filter((s) => !q || (s.name + s.category).toLowerCase().includes(q))
              .map((s) => `<tr><td><b>${esc(s.code)}</b></td><td><b>${esc(s.name)}</b><br><small>${esc(s.address)}</small></td><td>${esc(s.category)}</td><td>${esc(s.contact_name)} · ${esc(s.phone)}</td><td>${s.lead_time_days} ngày</td><td>${tag(`${s.rating} ★`, "green")}</td></tr>`)
              .join("")}
          </tbody></table></div>
        </section>
        <section class="sheet">
          <div class="sheetHead"><h2>6. Nguyên vật liệu Khu C (MRP)</h2><small>Nhập kho tự động ghi sổ giao dịch & chi phí</small></div>
          <div class="scroll"><table><thead><tr><th>Mã</th><th>Nguyên liệu</th><th>Nhà cung cấp</th><th>Tồn kho</th><th>Ngưỡng thấp</th><th>Thao tác</th></tr></thead><tbody>
            ${b.materials
              .map((m) => `<tr><td><b>${esc(m.code)}</b></td><td><b>${esc(m.name)}</b></td><td>${esc(m.supplier_name || "—")}</td><td><b>${number(m.stock)}</b> ${esc(m.unit)}</td><td>${number(m.low_threshold)}</td><td><button class="link" data-v4="restockMat:${m.id}:${esc(m.name)}">+ Nhập kho</button></td></tr>`)
              .join("")}
          </tbody></table></div>
        </section>`;
    } else if (state.erpSubTab === "production") {
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>8. Kế hoạch & Phê duyệt Lệnh Sản xuất (Khu B)</h2><button class="primary" data-v4="runDemo500">⚡ Tạo lệnh Demo 500 thùng</button></div>
          <div class="scroll"><table><thead><tr><th>Mã LSX</th><th>Mã đơn</th><th>Sản phẩm</th><th>Kế hoạch</th><th>Hoàn thành</th><th>Dây chuyền</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
            ${b.productionOrders
              .map(
                (po) => `<tr><td><b>${esc(po.code)}</b></td><td>${esc(po.order_id || "—")}</td><td>${esc(po.product_name)}</td><td><b>${number(po.planned_qty)}</b> th</td><td>${number(po.completed_qty)} th</td><td>${esc(po.line_name)}</td><td>${tag(po.status, po.status === "completed" ? "green" : po.status === "approved" ? "blue" : "amber")}</td><td>${po.status === "pending_approval" ? `<button class="link" data-v4="approvePo:${po.id}">Phê duyệt SX</button>` : po.order_id && po.status !== "completed" ? `<button class="link" data-v4="advanceOrder:${po.order_id}">Chạy bước tiếp</button>` : "—"}</td></tr>`,
              )
              .join("") || '<tr><td colspan="8" class="empty">Chưa có lệnh sản xuất nào.</td></tr>'}
          </tbody></table></div>
        </section>`;
    } else if (state.erpSubTab === "deliveries") {
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>11. Quản lý Vận chuyển & Đội xe tải (Khu E)</h2><button class="secondary" data-do="followTruck">Xem xe tải 3D</button></div>
          <div class="scroll"><table><thead><tr><th>Mã VC</th><th>Đơn hàng</th><th>Biển số</th><th>Tài xế</th><th>Điểm giao</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
            ${b.deliveries
              .map(
                (d) => `<tr><td><b>${esc(d.code)}</b></td><td>${esc(d.order_id)}</td><td>${esc(d.vehicle_plate)}</td><td>${esc(d.driver_name || "Nguyễn Văn Minh")}</td><td>${esc(d.destination)}</td><td>${tag(d.status, d.status === "delivered" ? "green" : d.status === "delayed" ? "amber" : "blue")}</td><td>${d.status !== "delivered" ? `<button class="link" data-v4="markDelayed:${d.id}">Báo giao chậm</button>` : "Hoàn tất"}</td></tr>`,
              )
              .join("")}
          </tbody></table></div>
        </section>`;
    } else if (state.erpSubTab === "invoices") {
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>12 & 14. Quản lý Hóa đơn, Thanh toán & Công nợ</h2><small>Khóa UNIQUE theo đơn hàng · Không ghi nhận doanh thu trùng</small></div>
          <div class="scroll"><table><thead><tr><th>Số HĐ</th><th>Đơn hàng</th><th>Khách hàng</th><th>Tổng tiền</th><th>Đã thu</th><th>Còn nợ</th><th>Hạn TT</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
            ${b.invoices
              .map((inv) => {
                const rem = inv.total_amount - inv.paid_amount;
                return `<tr><td><b>${esc(inv.invoice_no)}</b></td><td>${esc(inv.order_id)}</td><td><b>${esc(inv.customer_name)}</b></td><td>${money(inv.total_amount)}</td><td>${money(inv.paid_amount)}</td><td><b>${money(rem)}</b></td><td>${esc(inv.due_date)}</td><td>${tag(inv.status === "paid" ? "Đã thu đủ" : "Còn công nợ", inv.status === "paid" ? "green" : "amber")}</td><td>${rem > 0 ? `<button class="link" data-v4="payInvoice:${inv.id}:${rem}">Ghi nhận thu tiền</button>` : "—"}</td></tr>`;
              })
              .join("")}
          </tbody></table></div>
        </section>`;
    } else if (state.erpSubTab === "expenses") {
      const totalExp = b.expenses.reduce((acc, e) => acc + e.amount, 0);
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>13. Quản lý Chi phí Vận hành (Tổng: ${money(totalExp)})</h2><button class="primary" data-v4="modalAddExpense">+ Ghi nhận Chi phí</button></div>
          <div class="scroll"><table><thead><tr><th>Ngày</th><th>Nhóm chi phí</th><th>Mô tả</th><th>Phòng ban</th><th>Số tiền</th><th>Loại</th></tr></thead><tbody>
            ${b.expenses
              .map((ex) => `<tr><td>${esc(ex.expense_date)}</td><td>${tag(ex.category, "blue")}</td><td>${esc(ex.description)}</td><td>${esc(ex.department_name || "—")}</td><td><b>${money(ex.amount)}</b></td><td>${ex.is_demo ? tag("Dữ liệu mẫu", "amber") : tag("Thực tế", "green")}</td></tr>`)
              .join("")}
          </tbody></table></div>
        </section>`;
    } else if (state.erpSubTab === "maintenance") {
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>15. Quản lý Bảo trì Thiết bị (Đồng bộ đèn cảnh báo 3D)</h2><small>Thiết bị trạng thái fault / maintenance_due tự bật đèn cảnh báo 3D trên Nhà máy Khu B</small></div>
          <div class="scroll"><table><thead><tr><th>Mã TB</th><th>Tên thiết bị</th><th>Khu vực</th><th>Bảo trì gần nhất</th><th>Kỳ kế tiếp</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
            ${b.maintenance
              .map(
                (m) => `<tr><td><b>${esc(m.code)}</b></td><td><b>${esc(m.machine_name)}</b><br><small>${esc(m.notes)}</small></td><td>${esc(m.zone_code)}</td><td>${esc(m.last_service_date)}</td><td>${esc(m.next_service_date)}</td><td>${tag(m.status, m.status === "operational" ? "green" : m.status === "fault" ? "pink" : "amber")}</td><td><div class="row">${m.status !== "operational" ? `<button class="link" data-v4="setMaint:${m.id}:operational">Hoàn tất bảo trì</button>` : `<button class="link" data-v4="setMaint:${m.id}:fault">Báo sự cố</button>`}</div></td></tr>`,
              )
              .join("")}
          </tbody></table></div>
        </section>`;
    } else if (state.erpSubTab === "transactions") {
      const pageSize = 12;
      const filtered = b.transactions.filter((t) => !q || (t.ref_code + (t.product_name || "") + (t.material_name || "") + t.note).toLowerCase().includes(q));
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      const curPage = Math.min(state.erpPage, totalPages);
      const slice = filtered.slice((curPage - 1) * pageSize, curPage * pageSize);
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>10. Nhật ký Nhập kho & Xuất kho (Trang ${curPage}/${totalPages})</h2><div class="row"><button class="secondary" ${curPage <= 1 ? "disabled" : ""} data-v4="erpPage:${curPage - 1}">← Trước</button><button class="secondary" ${curPage >= totalPages ? "disabled" : ""} data-v4="erpPage:${curPage + 1}">Tiếp →</button></div></div>
          <div class="scroll"><table><thead><tr><th>Thời gian</th><th>Loại</th><th>Mã chứng từ</th><th>Hàng hóa / NVL</th><th>Biến động</th><th>Tồn sau</th><th>Ghi chú</th></tr></thead><tbody>
            ${slice
              .map((tx) => `<tr><td>${esc(tx.created_at)}</td><td>${tag(tx.tx_type, tx.qty_delta >= 0 ? "green" : "blue")}</td><td><b>${esc(tx.ref_code)}</b></td><td>${esc(tx.product_name || tx.material_name || "—")}</td><td><b>${tx.qty_delta > 0 ? "+" : ""}${number(tx.qty_delta)}</b></td><td>${number(tx.balance_after)}</td><td>${esc(tx.note)}</td></tr>`)
              .join("")}
          </tbody></table></div>
        </section>`;
    } else if (state.erpSubTab === "audit") {
      const au = await api("/api/audit").catch(() => ({ items: [] }));
      state.auditItems = au.items || [];
      bodyHtml = `
        <section class="sheet">
          <div class="sheetHead"><h2>Nhật ký Kiểm toán & Lịch sử Thao tác Hệ thống (Audit Logs)</h2><small>Ghi nhận tự động mọi thao tác tạo/sửa/duyệt/đăng nhập</small></div>
          <div class="scroll"><table><thead><tr><th>Thời điểm</th><th>Người dùng</th><th>Vai trò</th><th>Hành động</th><th>Đối tượng</th><th>Chi tiết</th></tr></thead><tbody>
            ${state.auditItems
              .slice(0, 40)
              .map((a) => `<tr><td>${esc(a.created_at)}</td><td><b>${esc(a.username)}</b></td><td>${tag(a.role_code, "violet")}</td><td><code>${esc(a.action)}</code></td><td>${esc(a.entity)} #${esc(a.entity_id)}</td><td><small>${esc(a.detail_json).slice(0, 90)}</small></td></tr>`)
              .join("")}
          </tbody></table></div>
        </section>`;
    }

    container.innerHTML = `
      <div class="pageHead">
        <div>
          <h1>Quản trị Doanh nghiệp ERP (15 Phân hệ SQLite)</h1>
          <p>Dữ liệu giao dịch ACID, chặn tồn kho âm, không trùng lặp doanh thu, có tìm kiếm, phân trang & lịch sử thao tác.</p>
        </div>
        <div class="filters">
          <input type="search" id="erpSearchInp" placeholder="Tìm nhanh trong phân hệ ERP…" value="${esc(state.erpSearch)}">
        </div>
      </div>
      <div class="v4SubTabs">
        ${tabs.map(([k, lbl]) => `<button type="button" class="${state.erpSubTab === k ? "sel" : ""}" data-v4="erpTab:${k}">${lbl}</button>`).join("")}
      </div>
      ${bodyHtml}`;

    container.querySelector("#erpSearchInp")?.addEventListener("input", (e) => {
      state.erpSearch = e.target.value;
      state.erpPage = 1;
      renderErp(container);
    });
  }

  // === 3. CRM — QUY TRÌNH 8 BƯỚC, CHIẾT KHẤU, HẠN MỨC, CHURN RISK, TICKETS ===
  async function renderCrm(container) {
    if (!state.user) {
      container.innerHTML = requireLoginHtml("Quản lý Khách hàng CRM");
      return;
    }
    const data = await api("/api/crm/overview");
    state.crmData = data;
    const riskCount = data.customers.filter((c) => c.churn_risk === "high" || c.churn_risk === "medium").length;
    const openTickets = data.tickets.filter((t) => t.status !== "resolved").length;

    container.innerHTML = `
      <div class="pageHead">
        <div>
          <h1>CRM · Quản lý Khách hàng, Đại lý & Phản hồi</h1>
          <p>Quy trình khép kín: Tiềm năng → Tư vấn → Báo giá → Xác nhận đơn → Sản xuất → Giao hàng → Thanh toán → Chăm sóc sau bán.</p>
        </div>
        <div class="row">
          <button class="primary" data-v4="modalAddCustomer">+ Thêm Khách hàng / Lead</button>
          <button class="secondary" data-v4="modalAddTicket">+ Tạo phiếu Khiếu nại / CSKH</button>
        </div>
      </div>

      <div class="v4Pipeline">
        ${CRM_STAGES.map(([code, lbl]) => {
          const cnt = data.customers.filter((c) => c.crm_stage === code).length;
          return `<div class="v4PipeStep"><b>${cnt}</b><span>${lbl}</span></div>`;
        }).join("")}
      </div>

      <div class="v4KpiGrid" style="margin-bottom:14px">
        ${card("Tổng hồ sơ Khách & Đại lý", number(data.customers.length), "Bao gồm Đại lý, B2B & Lead")}
        ${card("Khách cần chăm sóc / Rủi ro rời bỏ", number(riskCount), "Đề xuất CSKH liên hệ tuần này", riskCount ? "tAmber" : "tGreen")}
        ${card("Phiếu phản hồi / Khiếu nại mở", number(openTickets), "Theo dõi SLA xử lý", openTickets ? "tRed" : "tGreen")}
        ${card("Lịch sử tư vấn & chăm sóc", number(data.activities.length) + " lượt", "Ghi nhận tự động theo NV")}
      </div>

      <section class="sheet">
        <div class="sheetHead"><h2>Hồ sơ Khách hàng, Đại lý & Khách tiềm năng</h2><small>Chuyển bước CRM trực tiếp · Kiểm tra hạn mức công nợ & chiết khấu</small></div>
        <div class="scroll"><table><thead><tr><th>Mã</th><th>Tên & Phân loại</th><th>Bước CRM</th><th>Chiết khấu</th><th>Hạn mức / Nợ</th><th>Nguy cơ rời bỏ</th><th>Lịch chăm sóc</th><th>Thao tác</th></tr></thead><tbody>
          ${data.customers
            .map(
              (c) => `<tr>
                <td><b>${esc(c.code)}</b></td>
                <td><b>${esc(c.name)}</b> ${tag(c.customer_type, c.customer_type === "dealer" ? "violet" : c.customer_type === "lead" ? "amber" : "blue")}<br><small>${esc(c.location)} · ${esc(c.phone)}</small></td>
                <td><select class="inlineSel" data-v4-stage="${c.id}">${CRM_STAGES.map(([code, lbl]) => `<option value="${code}" ${c.crm_stage === code ? "selected" : ""}>${lbl}</option>`).join("")}</select></td>
                <td><b>${c.discount_rate}%</b></td>
                <td>${money(c.credit_limit)}<br><small>Nợ: <b>${money(c.debt_amount)}</b></small></td>
                <td>${tag(c.churn_risk === "high" ? "Nguy cơ cao" : c.churn_risk === "medium" ? "Trung bình" : "Ổn định", c.churn_risk === "high" ? "pink" : c.churn_risk === "medium" ? "amber" : "green")}</td>
                <td>${esc(c.next_care_date || "—")}</td>
                <td><button class="link" data-v4="addCrmLog:${c.id}:${esc(c.name)}">+ Ghi tư vấn</button></td>
              </tr>`,
            )
            .join("")}
        </tbody></table></div>
      </section>

      <div class="biGrid">
        <section class="sheet">
          <div class="sheetHead"><h2>Phản hồi & Khiếu nại Khách hàng</h2></div>
          <div class="scroll"><table><thead><tr><th>Mã</th><th>Khách hàng</th><th>Nội dung</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
            ${data.tickets
              .map(
                (t) => `<tr><td><b>${esc(t.ticket_code)}</b></td><td>${esc(t.customer_name)}</td><td>${esc(t.subject)}</td><td>${tag(t.status, t.status === "resolved" ? "green" : "amber")}</td><td>${t.status !== "resolved" ? `<button class="link" data-v4="resolveTicket:${t.id}">Đánh dấu đã xử lý</button>` : "Xong"}</td></tr>`,
              )
              .join("")}
          </tbody></table></div>
        </section>
        <section class="sheet">
          <div class="sheetHead"><h2>Lịch sử Tư vấn & Chăm sóc gần đây</h2></div>
          <div class="scroll"><table><thead><tr><th>Loại</th><th>Khách hàng</th><th>Nội dung</th><th>Phụ trách</th></tr></thead><tbody>
            ${data.activities
              .slice(0, 12)
              .map((a) => `<tr><td>${tag(a.activity_type, "blue")}</td><td><b>${esc(a.customer_name)}</b></td><td>${esc(a.summary)}</td><td>${esc(a.owner_name)}</td></tr>`)
              .join("")}
          </tbody></table></div>
        </section>
      </div>`;

    container.querySelectorAll("[data-v4-stage]").forEach((sel) => {
      sel.onchange = async () => {
        try {
          await api(`/api/customers/${sel.dataset.v4Stage}`, { method: "PUT", body: { crm_stage: sel.value } });
          onNote("Đã cập nhật giai đoạn quy trình CRM!");
          renderCrm(container);
        } catch (err) {
          onNote(err.message);
        }
      };
    });
  }

  // === 4. HRM — 40 NHÂN SỰ, CHẤM CÔNG, NGHỈ PHÉP ĐỒNG BỘ 3D, BẢNG LƯƠNG & KPI ===
  async function renderHrm(container) {
    if (!state.user) {
      container.innerHTML = requireLoginHtml("Quản trị Nhân sự HRM");
      return;
    }
    const data = await api("/api/hrm/overview");
    state.hrmData = data;
    const onLeave = data.employees.filter((e) => e.status === "on_leave").length;
    const totalPayroll = data.payroll.reduce((a, p) => a + p.net_salary, 0);

    container.innerHTML = `
      <div class="pageHead">
        <div>
          <h1>HRM · Quản trị Nhân sự, Chấm công, Nghỉ phép & Bảng lương</h1>
          <p>Đồng bộ trực tiếp với 40 nhân vật 3D: nhân viên được duyệt <b>Nghỉ phép</b> sẽ tự động ẩn khỏi bàn làm việc 3D!</p>
        </div>
        <div class="row">
          <button class="secondary" data-v4="modalLeaveRequest">+ Đăng ký Nghỉ phép</button>
          <button class="primary" data-v4="generatePayroll">Tính lại Bảng lương tháng</button>
          <button class="secondary" data-v4="exportPayrollExcel">Xuất Bảng lương Excel</button>
        </div>
      </div>

      <div class="v4KpiGrid" style="margin-bottom:14px">
        ${card("Tổng nhân sự SQLite & 3D", `${data.employees.length} người`, `${data.departments.length} phòng ban`)}
        ${card("Đang nghỉ phép (ẩn trên 3D)", number(onLeave), `${data.leaves.filter((l) => l.status === "pending").length} đơn chờ duyệt`, onLeave ? "tAmber" : "tGreen")}
        ${card("Quỹ lương thực lĩnh", money(totalPayroll), "Lương CB + Phụ cấp + Thưởng KPI", "tViolet")}
        ${card("Top 1 Hiệu suất KPI", esc(data.employees[0]?.full_name || "—"), `${data.employees[0]?.kpi_score || 99}% · ${esc(data.employees[0]?.role_title || "")}`, "tGreen")}
      </div>

      <section class="sheet">
        <div class="sheetHead"><h2>Phê duyệt Đơn xin Nghỉ phép (Đồng bộ trực tiếp vị trí 3D)</h2></div>
        <div class="scroll"><table><thead><tr><th>Nhân viên</th><th>Loại nghỉ</th><th>Từ ngày – Đến ngày</th><th>Lý do</th><th>Trạng thái</th><th>Phê duyệt</th></tr></thead><tbody>
          ${data.leaves
            .map(
              (l) => `<tr><td><b>${esc(l.full_name)}</b> (${esc(l.emp_code)})</td><td>${esc(l.leave_type)}</td><td>${esc(l.start_date)} → ${esc(l.end_date)}</td><td>${esc(l.reason)}</td><td>${tag(l.status, l.status === "approved" ? "green" : l.status === "rejected" ? "pink" : "amber")}</td><td><div class="row">${l.status !== "approved" ? `<button class="link" data-v4="decideLeave:${l.id}:approved">Duyệt nghỉ (Ẩn 3D)</button>` : ""}${l.status !== "rejected" ? `<button class="link" data-v4="decideLeave:${l.id}:rejected">Hủy / Đi làm lại</button>` : ""}</div></td></tr>`,
            )
            .join("") || '<tr><td colspan="6" class="empty">Chưa có đơn nghỉ phép.</td></tr>'}
        </tbody></table></div>
      </section>

      <section class="sheet">
        <div class="sheetHead"><h2>Bảng Xếp hạng Hiệu suất KPI, Ca làm việc & Bảng lương (40 Nhân sự)</h2></div>
        <div class="scroll"><table><thead><tr><th>#</th><th>Mã & Họ tên</th><th>Phòng ban & Chức vụ</th><th>Ca làm việc</th><th>Trạng thái 3D</th><th>KPI</th><th>Thực lĩnh</th><th>Thao tác</th></tr></thead><tbody>
          ${data.employees
            .map((e, idx) => {
              const pay = data.payroll.find((p) => p.employee_id === e.id);
              return `<tr>
                <td><b>${idx + 1}</b></td>
                <td><b>${esc(e.full_name)}</b><br><small>${esc(e.emp_code)} · ${esc(e.phone)}</small></td>
                <td>${esc(e.role_title)}<br><small>${esc(e.dept_name)}</small></td>
                <td><small>${esc(e.shift)}</small></td>
                <td>${tag(e.status === "on_leave" ? "Đang nghỉ phép" : "Đang làm việc", e.status === "on_leave" ? "amber" : "green")}</td>
                <td><b>${e.kpi_score}%</b></td>
                <td><b>${money(pay?.net_salary || e.base_salary + e.allowance)}</b></td>
                <td><div class="row">${e.actor_id != null && e.status !== "on_leave" ? `<button class="link" data-v4="locate3d:${e.actor_id}">Xem 3D</button>` : ""}<button class="link" data-v4="toggleEmpLeave:${e.id}:${e.status === "on_leave" ? "working" : "on_leave"}">${e.status === "on_leave" ? "Đi làm lại" : "Cho nghỉ phép"}</button></div></td>
              </tr>`;
            })
            .join("")}
        </tbody></table></div>
      </section>`;
  }

  // === 5. MULTI-AI AGENT (8 TRỢ LÝ CHUYÊN MÔN + CHUYỂN NHIỆM VỤ + XÁC NHẬN DỮ LIỆU) ===
  async function renderAgents(container) {
    if (!state.user) {
      container.innerHTML = requireLoginHtml("Đội ngũ 8 Multi-AI Agent");
      return;
    }
    const data = await api("/api/ai/agents");
    state.aiData = data;
    const ag = data.agents.find((a) => a.code === state.activeAgent) || data.agents[0];
    const agHistory = data.history.filter((h) => h.agent_code === ag.code).slice(0, 8).reverse();
    const agTasks = data.tasks.filter((t) => t.agent_code === ag.code);

    container.innerHTML = `
      <div class="pageHead">
        <div>
          <h1>Đội ngũ 8 Multi-AI Agent Chuyên môn</h1>
          <p>Mỗi AI Agent liên kết trực tiếp 1 nhân vật 3D, truy cập đúng quyền dữ liệu RBAC và <b>yêu cầu xác nhận</b> trước mọi thay đổi quan trọng.</p>
        </div>
        <div class="row">
          ${tag(state.llmConfig.enabled ? "Chế độ: LLM API ngoài (tùy chọn)" : "Chế độ: Quy tắc ERP + Naive Bayes cục bộ (Miễn phí)", "violet")}
          <button class="secondary" data-v4="modalLlmConfig">Cấu hình LLM tùy chọn</button>
        </div>
      </div>

      <div class="v4AgentLayout">
        <div class="v4AgentList">
          ${data.agents
            .map(
              (a) => `<button type="button" class="v4AgentItem ${a.code === ag.code ? "sel" : ""}" data-v4="selectAgent:${a.code}">
                <span class="v4AgentAva" style="background:${a.color}">${esc(a.avatar)}</span>
                <div><b>${esc(a.name)}</b><small>${esc(a.person)} · ${esc(a.department)}</small></div>
              </button>`,
            )
            .join("")}
        </div>

        <div class="v4AgentMain">
          <section class="sheet inset" style="margin:0">
            <div class="line" style="margin-bottom:12px">
              <div class="row">
                <span class="v4AgentAva lg" style="background:${ag.color}">${esc(ag.avatar)}</span>
                <div>
                  <h2>${esc(ag.name)} — ${esc(ag.person)}</h2>
                  <small>${esc(ag.role)} · ${esc(ag.department)}</small>
                </div>
              </div>
              <div class="row">
                <button class="secondary" data-v4="locate3d:${ag.actorId}">Định vị nhân vật 3D</button>
                <button class="secondary" data-v4="modalTransferTask:${ag.code}">Chuyển việc sang phòng khác</button>
              </div>
            </div>
            <div class="chips">${ag.quickPrompts.map((p) => `<button type="button" class="chip" data-v4-prompt="${esc(p)}">${esc(p)}</button>`).join("")}</div>
            <div class="v4AgentChat">
              ${agHistory
                .map((h) => {
                  let draftObj = null;
                  try {
                    draftObj = h.draft_json ? JSON.parse(h.draft_json) : null;
                  } catch {}
                  return `<div class="bubble me">${esc(h.prompt)}</div>
                  <div class="bubble">
                    <div style="margin-bottom:4px">${tag(h.engine_mode === "external_llm_api" ? "LLM API thực" : "Quy tắc + Naive Bayes cục bộ", "blue")}</div>
                    ${esc(h.reply)}
                    ${h.requires_confirm && draftObj ? `<div style="margin-top:8px"><button type="button" class="primary" data-v4-confirm='${esc(JSON.stringify(draftObj))}'>✓ Xác nhận thực thi đề xuất này</button></div>` : ""}
                  </div>`;
                })
                .join("") || `<div class="bubble">Xin chào! Tôi là <b>${esc(ag.name)}</b>. Chọn gợi ý phía trên hoặc nhập câu hỏi để tôi phân tích trực tiếp dữ liệu SQLite.</div>`}
            </div>
            <form id="v4AgentForm" class="row" style="margin-top:10px">
              <input id="v4AgentInp" required maxlength="250" placeholder="Hỏi ${esc(ag.name)} (VD: ${esc(ag.quickPrompts[0])})…">
              <button type="submit" class="primary">Gửi câu hỏi</button>
            </form>
          </section>

          <section class="sheet" style="margin:0">
            <div class="sheetHead"><h3>Danh sách Nhiệm vụ của ${esc(ag.name)} (${agTasks.length})</h3></div>
            <div class="scroll"><table><thead><tr><th>Nhiệm vụ</th><th>Từ phòng</th><th>Ưu tiên</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
              ${agTasks
                .map(
                  (t) => `<tr><td><b>${esc(t.title)}</b><br><small>${esc(t.detail)}</small></td><td>${esc(t.from_agent)}</td><td>${tag(t.priority, t.priority === "high" ? "pink" : "blue")}</td><td>${tag(t.status, t.status === "done" ? "green" : "amber")}</td><td>${t.status !== "done" ? `<button class="link" data-v4="doneAiTask:${t.id}">Hoàn thành</button>` : "✓"}</td></tr>`,
                )
                .join("") || '<tr><td colspan="5" class="empty">Chưa có nhiệm vụ được giao.</td></tr>'}
            </tbody></table></div>
          </section>
        </div>
      </div>`;

    const askNow = async (text) => {
      if (!text.trim()) return;
      try {
        const res = await api("/api/ai/chat", {
          method: "POST",
          body: { agentCode: ag.code, prompt: text, externalApi: state.llmConfig.enabled ? state.llmConfig : null },
        });
        onSpeak?.(res.reply.slice(0, 260));
        renderAgents(container);
      } catch (err) {
        onNote(err.message);
      }
    };
    container.querySelectorAll("[data-v4-prompt]").forEach((b) => (b.onclick = () => askNow(b.dataset.v4Prompt)));
    container.querySelector("#v4AgentForm").onsubmit = (e) => {
      e.preventDefault();
      askNow(container.querySelector("#v4AgentInp").value);
    };
    container.querySelectorAll("[data-v4-confirm]").forEach((b) => {
      b.onclick = async () => {
        try {
          const draft = JSON.parse(b.dataset.v4Confirm);
          await api("/api/ai/confirm", { method: "POST", body: { draft } });
          await refreshBootstrap();
          onNote("Đã xác nhận và thực thi đề xuất của AI vào CSDL SQLite!");
          renderAgents(container);
        } catch (err) {
          onNote(err.message);
        }
      };
    });
  }

  // === 6. TRUNG TÂM HỘI NHẬP PHẦN MỀM & N8N (5 WORKFLOW + 5 KÊNH + TEST KẾT NỐI + RETRY) ===
  async function renderIntegrations(container) {
    if (!state.user) {
      container.innerHTML = requireLoginHtml("Trung tâm Hội nhập & Tự động hóa n8n");
      return;
    }
    const [data, zb] = await Promise.all([
      api("/api/integrations"),
      api("/api/zalo-bot/status").catch(() => ({ botName: "Bot Nova AI", hasToken: false, apiBase: "https://bot-api.zaloplatforms.com", pendingCount: 0, users: [], logs: [] })),
    ]);
    state.intData = data;
    const lastLog = data.logs[0];

    container.innerHTML = `
      <div class="pageHead">
        <div>
          <h1>Hội nhập Phần mềm & Tự động hóa n8n (Trọng tâm môn học)</h1>
          <p>REST API chuẩn hóa, 5 tệp Workflow n8n sẵn sàng Import, chống xử lý trùng lặp (Idempotency), thử lại khi lỗi & chế độ an toàn Safe Mode.</p>
        </div>
        <div class="row">
          ${tag("API Key lưu phía máy chủ · Không lộ trên Frontend", "green")}
          <button class="secondary" data-do="architecture">Mở Sơ đồ Hội nhập Full</button>
        </div>
      </div>

      <section class="sheet inset">
        <h2>Sơ đồ Hội nhập Tương tác Thời gian thực</h2>
        <div class="v4ArchStrip">
          <div class="v4Node ok"><b>CRM</b><small>Lead · Đại lý</small></div><span class="v4Arr">→</span>
          <div class="v4Node ok"><b>ERP</b><small>Đơn hàng · SQLite</small></div><span class="v4Arr">→</span>
          <div class="v4Node ok"><b>MRP / BOM</b><small>Khu C · Khu B</small></div><span class="v4Arr">→</span>
          <div class="v4Node ok"><b>Kho D</b><small>Tồn thực tế</small></div><span class="v4Arr">→</span>
          <div class="v4Node ok"><b>Logistics E</b><small>4 Xe tải 3D</small></div><span class="v4Arr">→</span>
          <div class="v4Node ok"><b>Kế toán</b><small>HĐ · Công nợ</small></div>
        </div>
        <div class="v4ArchSubRow">
          <div class="v4Node accent"><b>↕ 8 Multi-AI Agents</b><small>Naive Bayes / LLM tùy chọn</small></div>
          <div class="v4Node ${lastLog?.status === "success" ? "ok" : lastLog?.status === "failed" ? "err" : "accent"}"><b>↕ n8n Engine (:5678)</b><small>${lastLog ? `Gần nhất: ${lastLog.workflow_code} (${lastLog.status})` : "5 Workflow JSON sẵn sàng"}</small></div>
          <div class="v4Node"><b>↕ Dịch vụ bên ngoài (Tùy chọn)</b><small>Gmail · Telegram · Sheets · Zalo OA · Webhook</small></div>
        </div>
      </section>

      <section class="sheet">
        <div class="sheetHead"><h2>5 Workflow n8n Chuẩn Import (nằm trong thư mục <code>n8n/</code>)</h2><small>Không báo thành công giả khi n8n chưa chạy!</small></div>
        <div class="scroll"><table><thead><tr><th>Workflow</th><th>Webhook Path</th><th>Tệp JSON</th><th>Mô tả nghiệp vụ</th><th>Thao tác</th></tr></thead><tbody>
          ${data.workflows
            .map(
              (w) => `<tr><td><b>${esc(w.name)}</b></td><td><code>/webhook/${esc(w.path)}</code></td><td><code>${esc(w.file)}</code></td><td><small>${esc(w.description)}</small></td><td><button class="link" data-v4="dispatchWf:${w.code}">Chạy thử thật tới n8n</button></td></tr>`,
            )
            .join("")}
        </tbody></table></div>
      </section>

      <section class="sheet">
        <div class="sheetHead"><h2>Cấu hình 5 Kênh Hội nhập Tùy chọn (Safe Mode bảo vệ khi kiểm thử)</h2></div>
        <div class="scroll"><table><thead><tr><th>Kênh</th><th>URL Webhook</th><th>Bật</th><th>Safe Mode</th><th>Thao tác</th></tr></thead><tbody>
          ${data.configs
            .map(
              (c) => `<tr>
                <td><b>${esc(c.display_name)}</b><br><small>${c.has_secret ? "Đã lưu mã bí mật ở server" : "Chưa đặt secret"}</small></td>
                <td><input class="cfgUrl" data-ch="${esc(c.channel)}" value="${esc(c.endpoint_url)}" style="min-width:260px"></td>
                <td><input type="checkbox" class="cfgEn" data-ch="${esc(c.channel)}" ${c.enabled ? "checked" : ""} style="width:18px;height:18px"></td>
                <td><input type="checkbox" class="cfgSafe" data-ch="${esc(c.channel)}" ${c.safe_mode ? "checked" : ""} style="width:18px;height:18px" title="Bật Safe Mode để không gửi thông báo tới người thật khi kiểm thử"></td>
                <td><div class="row"><button class="secondary" data-v4="saveCfg:${esc(c.channel)}">Lưu</button><button class="primary" data-v4="testCfg:${esc(c.channel)}">Kiểm tra kết nối</button></div></td>
              </tr>`,
            )
            .join("")}
        </tbody></table></div>
      </section>

      <section class="sheet inset">
        <div class="line" style="margin-bottom:10px">
          <div>
            <h2>Bot Nova AI · Zalo Bot API Chính thức (<code>getUpdates</code> &amp; <code>sendMessage</code>)</h2>
            <small>Kết nối chung CSDL SQLite ERP/CRM · Khởi chạy bằng tệp <code>CHAY_BOT_ZALO.cmd</code> · Bot Token lưu riêng trong <code>.env</code> (không lộ trên Web/GitHub)</small>
          </div>
          ${tag(zb.hasToken ? "Đã nạp Token trong .env" : "Chưa nhập Token trong .env", zb.hasToken ? "green" : "amber")}
        </div>
        <div class="v4KpiGrid" style="margin-bottom:10px">
          ${card("Tên Bot chính thức", esc(zb.botName || "Bot Nova AI"), esc(zb.apiBase || "https://bot-api.zaloplatforms.com"), "tCyan")}
          ${card("Người dùng Zalo đã tương tác", number((zb.users || []).length), "Phân quyền Khách / Nhân sự RBAC")}
          ${card("Đơn nháp chờ xác nhận", number(zb.pendingCount || 0), "Bắt buộc xác nhận trước khi tạo đơn", "tAmber")}
          ${card("Tổng tin nhắn đã xử lý", number((zb.logs || []).length), "Đồng bộ trực tiếp SQLite & 3D", "tGreen")}
        </div>
        <div class="chips">
          ${["xin chào", "bảng giá", "báo giá 50 thùng Cam Nắng", "tồn kho", "đặt 30 thùng Nova Cola", "XÁC NHẬN", "theo dõi NP-1007"]
            .map((cmd) => `<button type="button" class="chip" data-zb-test="${esc(cmd)}">${esc(cmd)}</button>`)
            .join("")}
        </div>
        <form id="v4ZaloSimForm" class="row" style="margin:8px 0 12px">
          <input id="v4ZaloSimInp" placeholder="Nhập tin nhắn tiếng Việt để thử trực tiếp Bot Nova AI (VD: đặt 25 thùng Dâu Hồng)…" required maxlength="220">
          <button type="submit" class="primary">Gửi thử Bot Nova AI</button>
        </form>
        <div class="scroll"><table><thead><tr><th>Thời gian</th><th>Người nhắn</th><th>Quyền</th><th>Ý định</th><th>Tin nhắn đến</th><th>Phản hồi của Bot Nova AI</th></tr></thead><tbody>
          ${(zb.logs || [])
            .slice(0, 10)
            .map((l) => `<tr><td>${esc(l.created_at)}</td><td><b>${esc(l.sender_name)}</b></td><td>${tag(l.role_code, l.role_code === "customer" ? "blue" : "violet")}</td><td><code>${esc(l.intent)}</code></td><td>${esc(l.incoming_text)}</td><td><small style="white-space:pre-line">${esc(l.reply_text).slice(0, 180)}</small></td></tr>`)
            .join("") || '<tr><td colspan="6" class="empty">Chưa có tin nhắn Zalo nào. Nhấn gợi ý phía trên để thử Bot Nova AI hoặc chạy CHAY_BOT_ZALO.cmd!</td></tr>'}
        </tbody></table></div>
      </section>

      <section class="sheet">
        <div class="sheetHead"><h2>Nhật ký Gửi / Nhận Hội nhập (Chống trùng lặp & Thử lại)</h2></div>
        <div class="scroll"><table><thead><tr><th>Thời gian</th><th>Workflow</th><th>Kênh</th><th>Mã đơn</th><th>Trạng thái</th><th>Lần thử</th><th>Phản hồi thực tế</th><th>Thao tác</th></tr></thead><tbody>
          ${data.logs
            .map(
              (l) => `<tr><td>${esc(l.updated_at)}</td><td><code>${esc(l.workflow_code)}</code></td><td>${esc(l.channel)}</td><td>${esc(l.order_id || "—")}</td><td>${tag(l.status === "success" ? "Thành công" : l.status === "pending" ? "Chờ xử lý" : "Thất bại", l.status === "success" ? "green" : l.status === "pending" ? "blue" : "pink")}</td><td>${l.retry_count}</td><td><small>${esc(l.response_text).slice(0, 95)}</small></td><td>${l.status !== "success" ? `<button class="link" data-v4="retryLog:${l.id}">Thử lại</button>` : "✓"}</td></tr>`,
            )
            .join("") || '<tr><td colspan="8" class="empty">Chưa có sự kiện hội nhập nào. Bấm "Chạy thử thật tới n8n" phía trên để kiểm tra.</td></tr>'}
        </tbody></table></div>
      </section>`;

    const sendZbTest = async (txt) => {
      if (!txt.trim()) return;
      try {
        const res = await api("/api/zalo-bot/simulate", { method: "POST", body: { text: txt } });
        onNote(`Bot Nova AI (${res.intent}): đã trả lời!`);
        await refreshBootstrap();
        renderIntegrations(container);
      } catch (err) {
        onNote(err.message);
      }
    };
    container.querySelectorAll("[data-zb-test]").forEach((b) => (b.onclick = () => sendZbTest(b.dataset.zbTest)));
    container.querySelector("#v4ZaloSimForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      sendZbTest(container.querySelector("#v4ZaloSimInp").value);
    });
  }

  // === 7. BUSINESS SIMULATOR (8 TÌNH HUỐNG TÁCH BIỆT DỮ LIỆU VẬN HÀNH) ===
  async function renderSimulator(container) {
    if (!state.user) {
      container.innerHTML = requireLoginHtml("Business Simulator — Mô phỏng Kinh doanh");
      return;
    }
    const data = await api("/api/simulator");
    state.simData = data;
    const res = state.lastSimResult;

    container.innerHTML = `
      <div class="pageHead">
        <div>
          <h1>Business Simulator · Mô phỏng 8 Tình huống Kinh doanh</h1>
          <p>${tag("Dữ liệu mô phỏng tách biệt 100% — KHÔNG làm thay đổi sổ kho, đơn hàng hay doanh thu thật", "amber")}</p>
        </div>
      </div>

      ${res ? `<section class="sheet inset" style="border-left:4px solid var(--p)">
        <div class="line"><h2>Kết quả Mô phỏng · ${esc(res.scenario.title)}</h2>${tag("MÔ PHỎNG TÁCH BIỆT", "violet")}</div>
        <p style="margin:8px 0 12px">${esc(res.summary)}</p>
        <div class="scroll"><table><thead><tr><th>Chỉ số KPI</th><th>Trước xử lý (Nền SQLite)</th><th>Sau quyết định quản lý</th><th>Chênh lệch</th></tr></thead><tbody>
          <tr><td><b>Doanh thu</b></td><td>${money(res.before.revenue)}</td><td><b>${money(res.after.revenue)}</b></td><td>${money(res.after.revenue - res.before.revenue)}</td></tr>
          <tr><td><b>Chi phí</b></td><td>${money(res.before.expenses)}</td><td><b>${money(res.after.expenses)}</b></td><td>${money(res.after.expenses - res.before.expenses)}</td></tr>
          <tr><td><b>Lợi nhuận</b></td><td>${money(res.before.profit)}</td><td><b>${money(res.after.profit)}</b></td><td><b>${money(res.after.profit - res.before.profit)}</b></td></tr>
          <tr><td><b>KPI Nhân sự TB</b></td><td>${res.before.avgKpi}%</td><td><b>${res.after.avgKpi}%</b></td><td>${(res.after.avgKpi - res.before.avgKpi).toFixed(1)}%</td></tr>
          <tr><td><b>Tỷ lệ giao đúng hạn</b></td><td>${res.before.onTimeRate}%</td><td><b>${res.after.onTimeRate}%</b></td><td>${res.after.onTimeRate - res.before.onTimeRate}%</td></tr>
        </tbody></table></div>
      </section>` : ""}

      <div class="v4SimGrid">
        ${data.scenarios
          .map(
            (sc) => `<div class="sheet inset v4SimCard">
              <div class="line"><h3>${esc(sc.title)}</h3>${tag(sc.severity, sc.severity === "Khẩn cấp" ? "pink" : sc.severity === "Cao" ? "amber" : "blue")}</div>
              <p class="sub" style="margin:6px 0"><b>Nguyên nhân:</b> ${esc(sc.cause)}</p>
              <p class="sub"><b>Ảnh hưởng:</b> ${esc(sc.affectedDept)}</p>
              <div class="soft" style="margin:8px 0"><b>Đề xuất AI:</b> ${esc(sc.aiRecommendation)}</div>
              <div class="form" style="gap:7px">
                ${sc.decisions
                  .map((d) => `<button type="button" class="secondary" style="justify-content:flex-start;text-align:left;height:auto;padding:8px 11px;white-space:normal" data-v4="runSim:${sc.code}:${d.code}">▶ ${esc(d.label)}</button>`)
                  .join("")}
              </div>
            </div>`,
          )
          .join("")}
      </div>`;
  }

  // === TRUNG TÂM THÔNG BÁO THÔNG MINH & TÌM KIẾM TOÀN CỤC ===
  async function toggleNotificationsPanel() {
    const panel = document.querySelector("#notifPanel");
    if (!panel) return;
    if (!panel.hidden) {
      panel.hidden = true;
      return;
    }
    if (isServer && state.user) {
      const res = await api("/api/notifications").catch(() => null);
      if (res) {
        state.notifications = res.items || [];
        state.unreadNotifs = res.unread || 0;
        renderNotificationBadge();
      }
    }
    panel.innerHTML = `
      <div class="popHead"><span>Trung tâm Thông báo (${state.unreadNotifs} mới)</span><button type="button" class="link" data-v4="readAllNotifs">Đọc tất cả</button></div>
      <div class="notifList">
        ${state.notifications
          .slice(0, 14)
          .map(
            (n) => `<button type="button" class="notifItem ${n.is_read ? "read" : ""}" data-v4="openNotif:${n.id}:${esc(n.target_view)}">
              <div class="line"><b>${esc(n.title)}</b>${tag(n.level, n.level === "urgent" ? "pink" : n.level === "warning" ? "amber" : n.level === "success" ? "green" : "blue")}</div>
              <small>${esc(n.message)}</small>
            </button>`,
          )
          .join("") || '<div class="empty">Chưa có thông báo nào.</div>'}
      </div>`;
    panel.hidden = false;
  }

  async function runGlobalSearch(q) {
    const box = document.querySelector("#globalSearchResults");
    if (!box) return;
    const text = String(q || "").trim();
    if (!text || !isServer || !state.user) {
      box.hidden = true;
      return;
    }
    try {
      const res = await api(`/api/search?q=${encodeURIComponent(text)}`);
      box.innerHTML =
        (res.results || [])
          .map(
            (r) => `<button type="button" class="searchResItem" data-v4="jumpView:${esc(r.view)}"><b>${esc(r.title)}</b><small>${esc(r.sub || r.view)}</small></button>`,
          )
          .join("") || '<div class="searchEmpty">Không tìm thấy kết quả phù hợp.</div>';
      box.hidden = false;
    } catch {
      box.hidden = true;
    }
  }

  // === KỊCH BẢN DEMO XUYÊN SUỐT 500 THÙNG (1 MÃ ĐƠN DUY NHẤT!) ===
  async function runDemo500Flow(openModal) {
    if (!state.user) {
      renderLoginModal(true);
      return;
    }
    try {
      const created = await api("/api/orders/demo-500", { method: "POST", body: {} });
      const oid = created.order.id;
      state.demo500OrderId = oid;
      await refreshBootstrap();

      const steps = [
        { stage: 1, title: "1. Tiếp nhận đơn 500 thùng", desc: `Mã đơn duy nhất ${oid} · Đại lý Minh Phát đặt 500 thùng Nova Cola.` },
        { stage: 2, title: "2. AI & ERP Kiểm kho + MRP/BOM", desc: `Kho thiếu ${created.shortage} thùng → MRP đã kiểm định mức nguyên liệu Khu C.` },
        { stage: 3, title: "3. Phê duyệt & Nhà máy 3D Sản xuất", desc: `Quản lý phê duyệt LSX-${oid} → Dây chuyền Khu B chạy & tự trừ BOM Khu C, nhập thành phẩm Khu D.` },
        { stage: 4, title: "4. Kho Thành phẩm Xuất hàng", desc: `Xe nâng Khu D xuất đủ 500 thùng cho đơn ${oid} (tồn kho không âm).` },
        { stage: 5, title: "5. Xe tải Khu E Giao hàng", desc: `Xe tải 65C-150.26 giao đơn ${oid} tới Đại lý Minh Phát.` },
        { stage: 6, title: "6. Kế toán + n8n + Dashboard + AI TGĐ", desc: `Lập hóa đơn HD-${oid}, ghi doanh thu/công nợ, gửi sự kiện n8n & AI TGĐ tổng hợp báo cáo.` },
      ];

      const renderWizard = (doneStage = 0, aiReport = "", n8nMsg = "") => {
        openModal(
          `Kịch bản Demo Xuyên suốt 500 Thùng · Mã đơn ${oid}`,
          `<div class="form">
            <div class="line">${tag(`1 Mã đơn duy nhất: ${oid}`, "violet")}${tag(doneStage >= 6 ? "Hoàn tất 100%" : `Đang ở bước ${doneStage}/6`, doneStage >= 6 ? "green" : "blue")}</div>
            <div class="v4DemoSteps">
              ${steps
                .map(
                  (st) => `<div class="v4DemoStep ${doneStage >= st.stage ? "done" : doneStage + 1 === st.stage ? "cur" : ""}">
                    <b>${esc(st.title)}</b><small>${esc(st.desc)}</small>
                  </div>`,
                )
                .join("")}
            </div>
            ${n8nMsg ? `<div class="soft"><b>Kết quả gửi sự kiện n8n:</b> ${esc(n8nMsg)}</div>` : ""}
            ${aiReport ? `<div class="soft" style="white-space:pre-line"><b>AI Tổng Giám đốc tổng hợp báo cáo:</b>\n${esc(aiReport)}</div>` : ""}
            <div class="row">
              ${doneStage < 6 ? `<button type="button" class="primary" id="btnNextDemo500">▶ Chạy bước tiếp theo (${doneStage + 1}/6)</button><button type="button" class="secondary" id="btnAllDemo500">⚡ Chạy trọn 6 bước tự động</button>` : `<button type="button" class="primary" data-v4="jumpView:dashboard">Mở Executive Dashboard xem kết quả</button>`}
              <button type="button" class="secondary" data-do="close">Đóng</button>
            </div>
          </div>`,
          { wide: true },
        );

        const advanceTo = async (target) => {
          const out = await api(`/api/orders/${oid}/advance`, { method: "POST", body: { targetStage: target } });
          await refreshBootstrap();
          let n8nNote = "";
          let ceoText = "";
          if (target >= 6) {
            const wfRes = await api("/api/integrations/dispatch", {
              method: "POST",
              body: { workflowCode: "order_delivered", orderId: oid, payload: { id: oid, qty: 500, amount: out.order.total_amount, paid: false } },
            }).catch((e) => ({ message: e.message }));
            n8nNote = wfRes.message || "Đã ghi nhận sự kiện trong Nhật ký n8n.";
            const ceoRes = await api("/api/ai/chat", {
              method: "POST",
              body: { agentCode: "ceo", prompt: `Tổng hợp báo cáo sau khi hoàn thành đơn 500 thùng ${oid}` },
            }).catch(() => ({ reply: "" }));
            ceoText = ceoRes.reply || "";
            onSpeak?.(`Đã hoàn tất toàn bộ quy trình đơn hàng 500 thùng mã ${oid}. Doanh thu và công nợ đã cập nhật trên Dashboard.`);
          }
          renderWizard(target, ceoText, n8nNote);
        };

        document.querySelector("#btnNextDemo500")?.addEventListener("click", () => advanceTo(doneStage + 1));
        document.querySelector("#btnAllDemo500")?.addEventListener("click", () => advanceTo(6));
      };

      renderWizard(0);
    } catch (err) {
      onNote(err.message);
    }
  }

  // === HỘP THOẠI TÀI KHOẢN, ĐỔI MẬT KHẨU, SAO LƯU & CHUYỂN DỮ LIỆU CŨ SANG SQLITE ===
  function openAccountModal(openModal) {
    if (!isServer) {
      onNote("Đang ở chế độ HTML độc lập — chạy CHAY_NOVAPOP.bat để dùng tài khoản & SQLite.");
      return;
    }
    if (!state.user) {
      renderLoginModal(true);
      return;
    }
    openModal(
      `Tài khoản · ${state.user.full_name}`,
      `<div class="form">
        <div class="soft">
          <b>Tài khoản:</b> ${esc(state.user.username)} · <b>Vai trò RBAC:</b> ${esc(state.user.role_name)}<br>
          <b>Email:</b> ${esc(state.user.email || "—")} · <b>CSDL:</b> SQLite thật (<code>data/novapop.db</code>)
        </div>
        <form id="v4ChgPwForm" class="form">
          <h3>Đổi mật khẩu tài khoản</h3>
          <label>Mật khẩu hiện tại<input type="password" name="cur" required></label>
          <label>Mật khẩu mới<input type="password" name="next" required minlength="4"></label>
          <button type="submit" class="secondary">Cập nhật mật khẩu</button>
        </form>
        <div class="row">
          <button type="button" class="secondary" data-v4="backupSqlite">Sao lưu SQLite (.json)</button>
          <button type="button" class="secondary" data-v4="migrateLegacy">Chuyển dữ liệu V3 → SQLite</button>
        </div>
        <div class="row">
          ${state.user.role_code === "admin" ? `<button type="button" class="danger" data-v4="resetDemoDb">Đặt lại dữ liệu Demo V4</button>` : ""}
          <button type="button" class="primary" data-v4="logout">Đăng xuất</button>
        </div>
      </div>`,
    );
    document.querySelector("#v4ChgPwForm").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api("/api/auth/change-password", {
          method: "POST",
          body: { currentPassword: fd.get("cur"), newPassword: fd.get("next") },
        });
        onNote("Đổi mật khẩu thành công!");
        e.target.reset();
      } catch (err) {
        onNote(err.message);
      }
    };
  }

  // === XỬ LÝ TẤT CẢ SỰ KIỆN data-v4 ===
  async function handleAction(code, currentPage, container, openModal) {
    const [act, a1, a2] = code.split(":");
    try {
      if (act === "openLogin") {
        renderLoginModal(true);
      } else if (act === "openAccount") {
        openAccountModal(openModal);
      } else if (act === "logout") {
        await api("/api/auth/logout", { method: "POST" });
        state.user = null;
        document.querySelector("#dlg")?.close();
        renderAuthBadge();
        renderLoginModal(true);
        onNote("Đã đăng xuất an toàn.");
      } else if (act === "dashRange") {
        state.dashboardRange = a1;
        await renderDashboard(container);
      } else if (act === "exportDashExcel") {
        const dash = await api(`/api/dashboard?range=${state.dashboardRange}`);
        exportExcelHtml(
          "NovaPop_Dashboard_V4.xls",
          "Báo cáo Điều hành NovaPop V4.0",
          ["Chỉ số", "Giá trị"],
          [
            ["Tổng doanh thu", money(dash.kpis.totalRevenue)],
            ["Tổng chi phí", money(dash.kpis.totalExpenses)],
            ["Lợi nhuận", money(dash.kpis.profit)],
            ["Tổng đơn hàng", dash.kpis.totalOrders],
            ["Tỷ lệ giao thành công", dash.kpis.deliverySuccessRate + "%"],
            ["Tổng công nợ", money(dash.kpis.totalDebt)],
            ["Giá trị tồn kho", money(dash.kpis.inventoryValue)],
          ],
        );
      } else if (act === "exportDashCsv") {
        const dash = await api(`/api/dashboard?range=${state.dashboardRange}`);
        const csv = "\uFEFFChi so;Gia tri\r\n" + Object.entries(dash.kpis).filter(([, v]) => typeof v !== "object").map(([k, v]) => `${k};${v}`).join("\r\n");
        onDownload("NovaPop_Dashboard_V4.csv", csv, "text/csv;charset=utf-8");
      } else if (act === "erpTab") {
        state.erpSubTab = a1;
        state.erpPage = 1;
        await renderErp(container);
      } else if (act === "erpPage") {
        state.erpPage = Math.max(1, Number(a1));
        await renderErp(container);
      } else if (act === "editBom") {
        const val = prompt("Nhập định mức BOM mới trên 1 thùng:", a2);
        if (val != null && Number(val) > 0) {
          await api("/api/bom", { method: "PUT", body: { id: Number(a1), qty_per_case: Number(val) } });
          onNote("Đã cập nhật định mức BOM!");
          await renderErp(container);
        }
      } else if (act === "restockMat") {
        const qty = prompt(`Nhập số lượng cần nhập thêm cho ${a2}:`, "1500");
        if (qty != null && Number(qty) > 0) {
          await api(`/api/materials/${a1}/restock`, { method: "POST", body: { qty: Number(qty) } });
          onNote(`Đã nhập kho ${qty} cho ${a2}!`);
          await renderErp(container);
        }
      } else if (act === "approvePo") {
        await api(`/api/production/${a1}/approve`, { method: "POST" });
        onNote("Đã phê duyệt lệnh sản xuất!");
        await renderErp(container);
      } else if (act === "advanceOrder") {
        await api(`/api/orders/${a1}/advance`, { method: "POST", body: {} });
        onNote(`Đã chuyển tiếp bước xử lý đơn ${a1}!`);
        await renderErp(container);
      } else if (act === "payInvoice") {
        if (!confirm(`Xác nhận ghi nhận thu tiền ${money(Number(a2))} cho hóa đơn #${a1}?`)) return;
        await api(`/api/invoices/${a1}/pay`, { method: "POST", body: { amount: Number(a2) } });
        onNote("Đã ghi nhận thanh toán hóa đơn vào SQLite!");
        await renderErp(container);
      } else if (act === "setMaint") {
        await api(`/api/maintenance/${a1}`, { method: "PUT", body: { status: a2 } });
        onNote("Đã cập nhật trạng thái thiết bị & đồng bộ đèn cảnh báo 3D!");
        await renderErp(container);
      } else if (act === "markDelayed") {
        const reason = prompt("Nhập lý do giao chậm:", "Ùn tắc giao thông đại lộ");
        if (reason != null) {
          await api(`/api/deliveries/${a1}`, { method: "PUT", body: { status: "delayed", delay_reason: reason } });
          onNote("Đã cập nhật trạng thái giao chậm & phát thông báo!");
          await renderErp(container);
        }
      } else if (act === "modalAddProduct") {
        openModal(
          "Thêm Sản phẩm mới",
          `<form id="fAddProd" class="form">
            <label>Mã sản phẩm<input name="code" required placeholder="VD: TR-24"></label>
            <label>Tên sản phẩm<input name="name" required placeholder="VD: Trà Đào NovaPop"></label>
            <label>Giá bán / thùng (đ)<input name="unit_price" type="number" required value="220000"></label>
            <label>Giá vốn / thùng (đ)<input name="unit_cost" type="number" required value="128000"></label>
            <label>Tồn kho ban đầu<input name="initial_stock" type="number" value="40"></label>
            <button type="submit" class="primary">Lưu sản phẩm</button>
          </form>`,
        );
        document.querySelector("#fAddProd").onsubmit = async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target));
          await api("/api/products", { method: "POST", body: fd });
          document.querySelector("#dlg").close();
          onNote("Đã thêm sản phẩm mới vào SQLite!");
          await renderErp(container);
        };
      } else if (act === "modalAddSupplier") {
        openModal(
          "Thêm Nhà cung cấp mới",
          `<form id="fAddSup" class="form">
            <label>Tên nhà cung cấp<input name="name" required></label>
            <label>Nhóm nguyên liệu<input name="category" required placeholder="Vỏ lon / Đường / Hương liệu"></label>
            <label>Người liên hệ<input name="contact_name"></label>
            <label>Số điện thoại<input name="phone"></label>
            <label>Địa chỉ<input name="address"></label>
            <button type="submit" class="primary">Lưu nhà cung cấp</button>
          </form>`,
        );
        document.querySelector("#fAddSup").onsubmit = async (e) => {
          e.preventDefault();
          await api("/api/suppliers", { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
          document.querySelector("#dlg").close();
          onNote("Đã thêm nhà cung cấp!");
          await renderErp(container);
        };
      } else if (act === "modalAddExpense") {
        openModal(
          "Ghi nhận Chi phí Vận hành",
          `<form id="fAddExp" class="form">
            <label>Nhóm chi phí<select name="category"><option value="raw_material">Nguyên vật liệu</option><option value="utilities">Điện / Nước</option><option value="logistics">Vận chuyển</option><option value="maintenance">Bảo trì</option><option value="marketing">Marketing</option><option value="payroll">Nhân sự</option></select></label>
            <label>Mô tả chi phí<input name="description" required></label>
            <label>Số tiền (đ)<input name="amount" type="number" min="1000" required value="500000"></label>
            <button type="submit" class="primary">Lưu chi phí</button>
          </form>`,
        );
        document.querySelector("#fAddExp").onsubmit = async (e) => {
          e.preventDefault();
          await api("/api/expenses", { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
          document.querySelector("#dlg").close();
          onNote("Đã ghi nhận chi phí vào sổ kế toán!");
          await renderErp(container);
        };
      } else if (act === "modalAddCustomer") {
        openModal(
          "Thêm Khách hàng / Đại lý / Lead CRM",
          `<form id="fAddCust" class="form">
            <label>Tên khách hàng / đại lý<input name="name" required></label>
            <label>Phân loại<select name="customer_type"><option value="dealer">Đại lý phân phối</option><option value="customer">Khách hàng doanh nghiệp</option><option value="lead">Khách hàng tiềm năng</option></select></label>
            <label>Địa chỉ<input name="location" required></label>
            <label>Số điện thoại<input name="phone"></label>
            <label>Chiết khấu (%)<input name="discount_rate" type="number" min="0" max="50" value="3"></label>
            <label>Hạn mức công nợ (đ)<input name="credit_limit" type="number" value="40000000"></label>
            <button type="submit" class="primary">Lưu hồ sơ CRM</button>
          </form>`,
        );
        document.querySelector("#fAddCust").onsubmit = async (e) => {
          e.preventDefault();
          await api("/api/customers", { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
          document.querySelector("#dlg").close();
          onNote("Đã thêm hồ sơ CRM mới!");
          await renderCrm(container);
        };
      } else if (act === "modalAddTicket") {
        const custs = state.crmData?.customers || [];
        openModal(
          "Tạo Phiếu Phản hồi / Khiếu nại CSKH",
          `<form id="fAddTic" class="form">
            <label>Khách hàng<select name="customer_id">${custs.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
            <label>Nội dung phản hồi / khiếu nại<input name="subject" required></label>
            <label>Mức ưu tiên<select name="priority"><option value="low">Thấp</option><option value="medium" selected>Trung bình</option><option value="high">Cao</option></select></label>
            <button type="submit" class="primary">Tạo phiếu CSKH</button>
          </form>`,
        );
        document.querySelector("#fAddTic").onsubmit = async (e) => {
          e.preventDefault();
          await api("/api/crm/tickets", { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
          document.querySelector("#dlg").close();
          onNote("Đã tạo phiếu CSKH & phát thông báo!");
          await renderCrm(container);
        };
      } else if (act === "addCrmLog") {
        const summary = prompt(`Ghi nhật ký tư vấn / chăm sóc cho ${a2}:`);
        if (summary) {
          await api("/api/crm/activities", { method: "POST", body: { customer_id: Number(a1), activity_type: "call", summary } });
          onNote("Đã lưu lịch sử tư vấn CRM!");
          await renderCrm(container);
        }
      } else if (act === "resolveTicket") {
        await api(`/api/crm/tickets/${a1}`, { method: "PUT", body: { status: "resolved" } });
        onNote("Đã đóng phiếu CSKH!");
        await renderCrm(container);
      } else if (act === "modalLeaveRequest") {
        const emps = state.hrmData?.employees || [];
        openModal(
          "Đăng ký Nghỉ phép HRM",
          `<form id="fLeave" class="form">
            <label>Nhân viên<select name="employee_id">${emps.map((e) => `<option value="${e.id}">${esc(e.full_name)} (${esc(e.role_title)})</option>`).join("")}</select></label>
            <label>Loại nghỉ<select name="leave_type"><option>Nghỉ phép năm</option><option>Nghỉ ốm</option><option>Công tác ngoài</option></select></label>
            <label>Lý do<input name="reason" required></label>
            <button type="submit" class="primary">Gửi đơn nghỉ phép</button>
          </form>`,
        );
        document.querySelector("#fLeave").onsubmit = async (e) => {
          e.preventDefault();
          await api("/api/hrm/leaves", { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
          document.querySelector("#dlg").close();
          onNote("Đã gửi yêu cầu nghỉ phép!");
          await renderHrm(container);
        };
      } else if (act === "decideLeave") {
        await api(`/api/hrm/leaves/${a1}/decision`, { method: "POST", body: { status: a2 } });
        await refreshBootstrap();
        onNote(a2 === "approved" ? "Đã duyệt nghỉ phép — nhân viên đã ẩn khỏi bàn làm việc 3D!" : "Đã cập nhật nhân viên trở lại làm việc 3D!");
        await renderHrm(container);
      } else if (act === "toggleEmpLeave") {
        await api(`/api/employees/${a1}`, { method: "PUT", body: { status: a2 } });
        await refreshBootstrap();
        onNote(a2 === "on_leave" ? "Đã chuyển trạng thái Nghỉ phép (ẩn trên 3D)!" : "Nhân viên đã quay lại vị trí làm việc 3D!");
        await renderHrm(container);
      } else if (act === "generatePayroll") {
        await api("/api/hrm/payroll/generate", { method: "POST", body: {} });
        onNote("Đã tính lại bảng lương toàn bộ 40 nhân sự theo KPI!");
        await renderHrm(container);
      } else if (act === "exportPayrollExcel") {
        const rows = (state.hrmData?.payroll || []).map((p) => [p.emp_code, p.full_name, p.dept_name, p.period, p.base_salary, p.allowance, p.bonus, p.deduction, p.net_salary]);
        exportExcelHtml("NovaPop_Bang_Luong_V4.xls", "Bảng lương Nhân sự NovaPop V4.0", ["Mã NV", "Họ tên", "Phòng ban", "Kỳ", "Lương CB", "Phụ cấp", "Thưởng KPI", "Khấu trừ", "Thực lĩnh"], rows);
      } else if (act === "selectAgent") {
        state.activeAgent = a1;
        await renderAgents(container);
      } else if (act === "doneAiTask") {
        await api(`/api/ai/tasks/${a1}`, { method: "PUT", body: { status: "done" } });
        await renderAgents(container);
      } else if (act === "modalTransferTask") {
        const agents = state.aiData?.agents || [];
        openModal(
          "Chuyển Nhiệm vụ giữa các Phòng ban AI",
          `<form id="fTrans" class="form">
            <label>Phòng ban nhận<select name="toAgent">${agents.map((a) => `<option value="${a.code}">${esc(a.name)} (${esc(a.person)})</option>`).join("")}</select></label>
            <label>Tiêu đề nhiệm vụ<input name="title" required placeholder="VD: Kiểm tra tồn vỏ lon cho đơn gấp"></label>
            <label>Chi tiết<input name="detail"></label>
            <label>Ưu tiên<select name="priority"><option value="medium">Trung bình</option><option value="high">Cao</option><option value="low">Thấp</option></select></label>
            <button type="submit" class="primary">Chuyển nhiệm vụ</button>
          </form>`,
        );
        document.querySelector("#fTrans").onsubmit = async (e) => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target));
          await api("/api/ai/tasks/transfer", { method: "POST", body: { ...fd, fromAgent: a1 } });
          document.querySelector("#dlg").close();
          onNote("Đã chuyển nhiệm vụ sang phòng ban tiếp nhận!");
          await renderAgents(container);
        };
      } else if (act === "modalLlmConfig") {
        openModal(
          "Cấu hình Mô hình Ngôn ngữ (API Tùy chọn)",
          `<form id="fLlm" class="form">
            <div class="soft">Mặc định hệ thống chạy <b>Quy tắc ERP + Naive Bayes cục bộ (0 đ, offline)</b>. Bạn chỉ bật tùy chọn này nếu muốn dùng API tương thích OpenAI.</div>
            <label class="voiceCheck"><input type="checkbox" name="enabled" ${state.llmConfig.enabled ? "checked" : ""}> Bật gọi API mô hình ngôn ngữ thực</label>
            <label>API Endpoint<input name="endpoint" value="${esc(state.llmConfig.endpoint)}" placeholder="https://api.openai.com/v1/chat/completions"></label>
            <label>Model<input name="model" value="${esc(state.llmConfig.model)}"></label>
            <label>API Key (chỉ lưu trong bộ nhớ phiên hiện tại)<input type="password" name="apiKey" value="${esc(state.llmConfig.apiKey)}"></label>
            <button type="submit" class="primary">Lưu tùy chọn</button>
          </form>`,
        );
        document.querySelector("#fLlm").onsubmit = (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          state.llmConfig = {
            enabled: fd.get("enabled") === "on",
            endpoint: String(fd.get("endpoint") || ""),
            model: String(fd.get("model") || "gpt-4o-mini"),
            apiKey: String(fd.get("apiKey") || ""),
          };
          document.querySelector("#dlg").close();
          onNote(state.llmConfig.enabled ? "Đã bật chế độ LLM API ngoài tùy chọn" : "Đang dùng chế độ Quy tắc + Naive Bayes cục bộ");
          renderAgents(container);
        };
      } else if (act === "saveCfg") {
        const url = container.querySelector(`.cfgUrl[data-ch="${a1}"]`)?.value || "";
        const enabled = container.querySelector(`.cfgEn[data-ch="${a1}"]`)?.checked || false;
        const safe_mode = container.querySelector(`.cfgSafe[data-ch="${a1}"]`)?.checked ?? true;
        await api(`/api/integrations/config/${a1}`, { method: "PUT", body: { endpoint_url: url, enabled, safe_mode } });
        onNote(`Đã lưu cấu hình kênh ${a1}!`);
        await renderIntegrations(container);
      } else if (act === "testCfg") {
        const res = await api(`/api/integrations/test/${a1}`, { method: "POST" });
        onNote(res.message);
      } else if (act === "dispatchWf") {
        const res = await api("/api/integrations/dispatch", { method: "POST", body: { workflowCode: a1, channel: "webhook" } });
        onNote(res.message);
        await renderIntegrations(container);
      } else if (act === "retryLog") {
        const res = await api(`/api/integrations/logs/${a1}/retry`, { method: "POST" });
        onNote(res.message);
        await renderIntegrations(container);
      } else if (act === "runSim") {
        const res = await api("/api/simulator/run", { method: "POST", body: { scenarioCode: a1, decisionCode: a2 } });
        state.lastSimResult = res;
        onNote("Đã chạy mô phỏng tách biệt thành công!");
        await renderSimulator(container);
      } else if (act === "readAllNotifs") {
        await api("/api/notifications/read-all", { method: "POST" });
        state.unreadNotifs = 0;
        renderNotificationBadge();
        document.querySelector("#notifPanel").hidden = true;
      } else if (act === "openNotif") {
        await api(`/api/notifications/${a1}/read`, { method: "POST" }).catch(() => {});
        state.unreadNotifs = Math.max(0, state.unreadNotifs - 1);
        renderNotificationBadge();
        document.querySelector("#notifPanel").hidden = true;
        onNavigate(a2 || "dashboard", false);
      } else if (act === "locate3d") {
        onLocateActor?.(Number(a1));
      } else if (act === "jumpView") {
        document.querySelector("#globalSearchResults").hidden = true;
        document.querySelector("#dlg")?.close();
        onNavigate(a1 || "dashboard", false);
      } else if (act === "runDemo500") {
        await runDemo500Flow(openModal);
      } else if (act === "backupSqlite") {
        const res = await api("/api/system/backup");
        onDownload(`NovaPop_SQLite_Backup_V4_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(res.backup, null, 2), "application/json");
        onNote("Đã xuất sao lưu SQLite V4.0 (.json)!");
      } else if (act === "migrateLegacy") {
        const legacy = getLegacyState?.();
        const res = await api("/api/system/migrate-legacy", { method: "POST", body: { legacyState: legacy } });
        await refreshBootstrap();
        onNote(res.message);
      } else if (act === "resetDemoDb") {
        if (!confirm("Đặt lại toàn bộ CSDL SQLite về dữ liệu Demo thuyết trình V4.0?")) return;
        await api("/api/system/reset-demo", { method: "POST" });
        await refreshBootstrap();
        document.querySelector("#dlg").close();
        onNote("Đã đặt lại dữ liệu Demo V4.0 chuẩn!");
        onNavigate(currentPage, false);
      }
    } catch (err) {
      onNote(err.message);
    }
  }

  return {
    state,
    initAuth,
    refreshBootstrap,
    renderDashboard,
    renderErp,
    renderCrm,
    renderHrm,
    renderAgents,
    renderIntegrations,
    renderSimulator,
    toggleNotificationsPanel,
    runGlobalSearch,
    runDemo500Flow,
    openAccountModal,
    renderLoginModal,
    handleAction,
  };
}
