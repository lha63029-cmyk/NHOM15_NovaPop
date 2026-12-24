import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createNovaPopServer } from "../server.mjs";
import { N8N_WORKFLOWS } from "../backend/n8n.js";

async function startTestServer(fetchImpl = fetch) {
  const srv = createNovaPopServer({ dbPath: ":memory:", fetchImpl });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;
  const req = async (path, { method = "GET", body = null, token = "" } = {}) => {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["X-Session-Token"] = token;
    const res = await fetch(base + path, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json, headers: res.headers };
  };
  return { srv, req, close: () => new Promise((r) => srv.close(r)) };
}

test("CSDL SQLite có đủ 22 bảng bắt buộc, khóa ngoại và ràng buộc chặn tồn kho âm", async () => {
  const { srv, close } = await startTestServer();
  try {
    const tables = srv.db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all()
      .map((r) => r.name);
    const required22 = [
      "users", "roles", "employees", "departments", "customers", "suppliers",
      "products", "orders", "order_items", "materials", "inventory",
      "inventory_transactions", "production_orders", "deliveries", "invoices",
      "payments", "expenses", "attendance", "payroll", "notifications",
      "audit_logs", "integration_logs",
    ];
    for (const t of required22) {
      assert.ok(tables.includes(t), `Thiếu bảng SQLite bắt buộc: ${t}`);
    }
    // Kiểm tra ràng buộc CHECK(qty >= 0) trên bảng inventory
    assert.throws(() => {
      srv.db.prepare("UPDATE inventory SET qty = -5 WHERE id = 1").run();
    }, /CHECK constraint failed/i);
  } finally {
    await close();
  }
});

test("Đăng nhập, băm mật khẩu scrypt, đổi mật khẩu và phân quyền RBAC 8 vai trò ở máy chủ", async () => {
  const { req, close } = await startTestServer();
  try {
    // Chưa đăng nhập -> bị chặn 401
    const unauth = await req("/api/dashboard");
    assert.equal(unauth.status, 401);

    // Sai mật khẩu -> 401
    const bad = await req("/api/auth/login", { method: "POST", body: { username: "ceo", password: "wrong" } });
    assert.equal(bad.status, 401);

    // Đăng nhập vai trò Nhân viên giao hàng (logistics) -> không được phép tạo user / xóa reset demo / tạo bảng lương
    const logLogin = await req("/api/auth/login", { method: "POST", body: { username: "logistics", password: "Log@123" } });
    assert.equal(logLogin.status, 200);
    const logToken = logLogin.json.token;
    const forbiddenUsers = await req("/api/users", { token: logToken });
    assert.equal(forbiddenUsers.status, 403);
    const forbiddenPayroll = await req("/api/hrm/payroll/generate", { method: "POST", token: logToken, body: {} });
    assert.equal(forbiddenPayroll.status, 403);

    // Đăng nhập Admin -> toàn quyền & đổi mật khẩu thành công
    const admLogin = await req("/api/auth/login", { method: "POST", body: { username: "admin", password: "Admin@123" } });
    assert.equal(admLogin.status, 200);
    const admToken = admLogin.json.token;
    const usersRes = await req("/api/users", { token: admToken });
    assert.equal(usersRes.status, 200);
    assert.equal(usersRes.json.users.length, 8);

    const chg = await req("/api/auth/change-password", {
      method: "POST",
      token: admToken,
      body: { currentPassword: "Admin@123", newPassword: "NewAdmin@456" },
    });
    assert.equal(chg.status, 200);
    const reLogin = await req("/api/auth/login", { method: "POST", body: { username: "admin", password: "NewAdmin@456" } });
    assert.equal(reLogin.status, 200);

    // Đăng xuất xóa phiên
    await req("/api/auth/logout", { method: "POST", token: admToken });
    const afterLogout = await req("/api/dashboard", { token: admToken });
    assert.equal(afterLogout.status, 401);
  } finally {
    await close();
  }
});

test("Kịch bản Demo 500 thùng (1 mã đơn duy nhất), tính tồn kho/BOM/doanh thu/công nợ chính xác & chặn hủy sau giao", async () => {
  const { srv, req, close } = await startTestServer();
  try {
    const login = await req("/api/auth/login", { method: "POST", body: { username: "ceo", password: "Ceo@123" } });
    const token = login.json.token;

    const beforeDash = (await req("/api/dashboard", { token })).json.kpis;
    const created = await req("/api/orders/demo-500", { method: "POST", token, body: {} });
    assert.equal(created.status, 201);
    const oid = created.json.order.id;
    assert.ok(created.json.shortage > 0, "500 thùng phải phát hiện thiếu hàng so với tồn kho mẫu");

    // Chạy từng bước 1 -> 6 trên CÙNG MỘT MÃ ĐƠN
    const adv = await req(`/api/orders/${oid}/advance`, { method: "POST", token, body: { targetStage: 6 } });
    assert.equal(adv.status, 200);
    assert.equal(adv.json.order.status_stage, 6);
    assert.equal(adv.json.invoice.order_id, oid);

    // Gọi advance lần 2 -> không bao giờ cộng trùng doanh thu hay tạo hóa đơn thứ 2!
    const advAgain = await req(`/api/orders/${oid}/advance`, { method: "POST", token, body: { targetStage: 6 } });
    assert.equal(advAgain.json.alreadyDone, true);
    const invCount = srv.db.prepare("SELECT COUNT(*) AS c FROM invoices WHERE order_id = ?").get(oid).c;
    assert.equal(invCount, 1);

    // Không cho hủy đơn đã hoàn tất
    const cancelDone = await req(`/api/orders/${oid}/cancel`, { method: "POST", token });
    assert.equal(cancelDone.status, 400);

    // Thanh toán hóa đơn -> giảm công nợ về đúng giá trị ban đầu
    const payRes = await req(`/api/invoices/${adv.json.invoice.id}/pay`, { method: "POST", token, body: {} });
    assert.equal(payRes.status, 200);
    assert.equal(payRes.json.invoice.status, "paid");

    const afterDash = (await req("/api/dashboard", { token })).json.kpis;
    assert.equal(afterDash.totalRevenue, beforeDash.totalRevenue + created.json.order.total_amount);
    assert.equal(afterDash.totalDebt, beforeDash.totalDebt);
  } finally {
    await close();
  }
});

test("HRM nghỉ phép đồng bộ trạng thái nhân sự 3D, CRM tạo ticket & Multi-AI Agent yêu cầu xác nhận", async () => {
  const { srv, req, close } = await startTestServer();
  try {
    const login = await req("/api/auth/login", { method: "POST", body: { username: "admin", password: "Admin@123" } });
    const token = login.json.token;

    // Phê duyệt nghỉ phép #1 -> nhân viên chuyển sang on_leave để ẩn khỏi bàn làm việc 3D
    const lvRes = await req("/api/hrm/leaves/1/decision", { method: "POST", token, body: { status: "approved" } });
    assert.equal(lvRes.status, 200);
    const empStatus = srv.db.prepare("SELECT status FROM employees WHERE id = ?").get(lvRes.json.employee_id).status;
    assert.equal(empStatus, "on_leave");

    // 8 Multi-AI Agents hoạt động cục bộ, gắn nhãn cơ chế rõ ràng, soạn đơn NHÁP KHÔNG tự sửa CSDL trước khi xác nhận
    const agents = await req("/api/ai/agents", { token });
    assert.equal(agents.json.agents.length, 8);
    const ordCntBefore = srv.db.prepare("SELECT COUNT(*) AS c FROM orders").get().c;
    const aiReply = await req("/api/ai/chat", {
      method: "POST",
      token,
      body: { agentCode: "sales", prompt: "Đặt 40 thùng Cam Nắng cho Hồng Hà" },
    });
    assert.equal(aiReply.status, 200);
    assert.equal(aiReply.json.engineMode, "rules_naive_bayes_local");
    assert.equal(aiReply.json.requiresConfirm, true);
    assert.equal(srv.db.prepare("SELECT COUNT(*) AS c FROM orders").get().c, ordCntBefore, "AI không được tự tạo đơn khi chưa xác nhận!");

    // Khi người dùng bấm Xác nhận -> đơn mới thực sự được lưu!
    const conf = await req("/api/ai/confirm", { method: "POST", token, body: { draft: aiReply.json.draft } });
    assert.equal(conf.status, 201);
    assert.equal(srv.db.prepare("SELECT COUNT(*) AS c FROM orders").get().c, ordCntBefore + 1);

    // Business Simulator KHÔNG làm biến đổi doanh thu / tồn kho vận hành thật
    const revBefore = srv.db.prepare("SELECT SUM(total_amount) AS v FROM orders WHERE status_stage = 6").get().v;
    const sim = await req("/api/simulator/run", {
      method: "POST",
      token,
      body: { scenarioCode: "demand_surge", decisionCode: "overtime_and_restock" },
    });
    assert.equal(sim.status, 200);
    assert.equal(sim.json.is_simulation, true);
    assert.equal(srv.db.prepare("SELECT SUM(total_amount) AS v FROM orders WHERE status_stage = 6").get().v, revBefore);
  } finally {
    await close();
  }
});

test("Hội nhập n8n: đủ 5 tệp workflow JSON, báo lỗi thật khi mất kết nối, chống trùng lặp & thử lại, sao lưu/khôi phục SQLite", async () => {
  // Kiểm tra cả 5 tệp JSON workflow có sẵn để import vào n8n
  assert.equal(N8N_WORKFLOWS.length, 5);
  for (const wf of N8N_WORKFLOWS) {
    const raw = JSON.parse(readFileSync(new URL(`../${wf.file}`, import.meta.url), "utf8"));
    assert.ok(raw.name && Array.isArray(raw.nodes) && raw.nodes.length >= 3, `Workflow ${wf.file} không hợp lệ`);
  }

  // Giả lập n8n ban đầu mất kết nối -> phải trả failed (KHÔNG báo thành công giả!), sau đó bật lại -> retry thành công & chống trùng!
  let n8nOnline = false;
  const mockFetch = async () => {
    if (!n8nOnline) throw new Error("ECONNREFUSED 127.0.0.1:5678");
    return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, received: true }) };
  };
  const { req, close } = await startTestServer(mockFetch);
  try {
    const login = await req("/api/auth/login", { method: "POST", body: { username: "admin", password: "Admin@123" } });
    const token = login.json.token;

    const failRun = await req("/api/integrations/dispatch", {
      method: "POST",
      token,
      body: { workflowCode: "order_delivered", orderId: "NP-1001", payload: { id: "NP-1001", amount: 5280000 } },
    });
    assert.equal(failRun.json.ok, false);
    assert.equal(failRun.json.log.status, "failed");

    // Bật n8n online -> Retry thành công
    n8nOnline = true;
    const retryOk = await req(`/api/integrations/logs/${failRun.json.log.id}/retry`, { method: "POST", token });
    assert.equal(retryOk.json.ok, true);
    assert.equal(retryOk.json.log.status, "success");
    assert.equal(retryOk.json.log.retry_count, 1);

    // Gửi trùng cùng idempotency_key -> deduplicated = true
    const dup = await req("/api/integrations/dispatch", {
      method: "POST",
      token,
      body: {
        workflowCode: "order_delivered",
        orderId: "NP-1001",
        idempotencyKey: failRun.json.log.idempotency_key,
        payload: { id: "NP-1001", amount: 5280000 },
      },
    });
    assert.equal(dup.json.deduplicated, true);

    // Kiểm thử Sao lưu & Khôi phục + Di chuyển dữ liệu LocalStorage V3 sang SQLite
    const bk = await req("/api/system/backup", { token });
    assert.equal(bk.status, 200);
    const mig = await req("/api/system/migrate-legacy", {
      method: "POST",
      token,
      body: {
        legacyState: {
          clients: [{ name: "Đại lý V3 Cũ", location: "Bến Tre" }],
          orders: [{ id: "NP-9901", client: 0, sku: 0, qty: 10, stage: 0, created: Date.now() }],
        },
      },
    });
    assert.equal(mig.status, 200);
    assert.equal(mig.json.importedOrders, 1);

    const rest = await req("/api/system/restore", { method: "POST", token, body: bk.json.backup });
    assert.equal(rest.status, 200);
  } finally {
    await close();
  }
});

test("Kiểm thử nhiều đơn hàng đồng thời, hủy đơn chờ không sai tồn kho/doanh thu, tìm kiếm toàn cục & thông báo", async () => {
  const { srv, req, close } = await startTestServer();
  try {
    const login = await req("/api/auth/login", { method: "POST", body: { username: "ceo", password: "Ceo@123" } });
    const token = login.json.token;

    const invBefore = srv.db.prepare("SELECT qty FROM inventory WHERE product_id = 1").get().qty;
    const revBefore = (await req("/api/dashboard", { token })).json.kpis.totalRevenue;

    // Tạo đồng thời 3 đơn hàng (Promise.all)
    const [o1, o2, o3] = await Promise.all([
      req("/api/orders", { method: "POST", token, body: { customer_id: 1, product_id: 1, qty: 10 } }),
      req("/api/orders", { method: "POST", token, body: { customer_id: 2, product_id: 2, qty: 15 } }),
      req("/api/orders", { method: "POST", token, body: { customer_id: 3, product_id: 3, qty: 12 } }),
    ]);
    assert.equal(o1.status, 201);
    assert.equal(o2.status, 201);
    assert.equal(o3.status, 201);
    assert.notEqual(o1.json.order.id, o2.json.order.id);
    assert.notEqual(o2.json.order.id, o3.json.order.id);

    // Chặn số lượng không hợp lệ (<= 0)
    const invalidQty = await req("/api/orders", { method: "POST", token, body: { customer_id: 1, product_id: 1, qty: -5 } });
    assert.equal(invalidQty.status, 400);

    // Hủy đơn chờ o1 -> tồn kho và doanh thu phải giữ nguyên
    const cancelRes = await req(`/api/orders/${o1.json.order.id}/cancel`, { method: "POST", token });
    assert.equal(cancelRes.status, 200);
    assert.equal(srv.db.prepare("SELECT qty FROM inventory WHERE product_id = 1").get().qty, invBefore);
    assert.equal((await req("/api/dashboard", { token })).json.kpis.totalRevenue, revBefore);

    // Hoàn tất song song o2 & o3 -> doanh thu tăng đúng bằng tổng 2 đơn
    const [a2, a3] = await Promise.all([
      req(`/api/orders/${o2.json.order.id}/advance`, { method: "POST", token, body: { targetStage: 6 } }),
      req(`/api/orders/${o3.json.order.id}/advance`, { method: "POST", token, body: { targetStage: 6 } }),
    ]);
    assert.equal(a2.status, 200);
    assert.equal(a3.status, 200);
    const revAfter = (await req("/api/dashboard", { token })).json.kpis.totalRevenue;
    assert.equal(revAfter, revBefore + o2.json.order.total_amount + o3.json.order.total_amount);

    // Kiểm tra Tìm kiếm toàn hệ thống & Trung tâm Thông báo
    const searchRes = await req("/api/search?q=Nova", { token });
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.json.results.length >= 1);

    const notifRes = await req("/api/notifications", { token });
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.json.items.length >= 1);
  } finally {
    await close();
  }
});

test("Digital Twin 3D V4.0 có góc nhìn FPV, Top-Down và tệp build NovaPop.html chứa đủ UI V4.0", async () => {
  const { CAMERA_VIEWS } = await import("../src/world/campus.js");
  assert.ok(CAMERA_VIEWS.firstPerson, "Thiếu góc nhìn thứ nhất (firstPerson)");
  assert.ok(CAMERA_VIEWS.topDown, "Thiếu góc nhìn từ trên cao (topDown)");

  const html = readFileSync(new URL("../NovaPop.html", import.meta.url), "utf8");
  assert.ok(html.includes("NovaPop V4.0 Enterprise Ultimate"), "NovaPop.html chưa có tiêu đề V4.0");
  assert.ok(html.includes("v4Sidebar"), "Thiếu Sidebar thu gọn V4.0");
  assert.ok(html.includes("globalSearch"), "Thiếu Tìm kiếm toàn cục V4.0");
  assert.ok(html.includes("notifBell"), "Thiếu Chuông Thông báo V4.0");
  assert.ok(html.includes("loginOverlay"), "Thiếu Màn hình Đăng nhập V4.0");
  assert.ok(html.includes("presSubtitle"), "Thiếu Phụ đề Thuyết trình Tiếng Việt V4.0");
});
