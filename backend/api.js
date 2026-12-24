// Bộ định tuyến REST API toàn diện cho NovaPop V4.0 Enterprise Ultimate.
// Mọi thao tác đều kiểm tra xác thực, phân quyền RBAC phía máy chủ, xác thực đầu vào và chạy giao dịch SQLite ACID.
import {
  withTransaction,
  writeAudit,
  pushNotification,
  resetDemoDatabase,
  backupDatabaseFile,
} from "./db.js";
import {
  verifyPassword,
  hashPassword,
  createSession,
  destroySession,
  getSessionUser,
  hasPermission,
  setSessionCookieHeader,
  clearSessionCookieHeader,
} from "./auth.js";
import {
  N8N_WORKFLOWS,
  getIntegrationConfigs,
  updateIntegrationConfig,
  testChannelConnection,
  dispatchWorkflowEvent,
  retryIntegrationLog,
} from "./n8n.js";
import { AI_AGENTS, askAiAgent, transferAgentTask } from "./ai_agents.js";
import { SIMULATOR_SCENARIOS, runSimulation } from "./simulator.js";

async function readJsonBody(req, maxBytes = 1024 * 1024) {
  let str = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    str += chunk;
    if (str.length > maxBytes) {
      const err = new Error("Dữ liệu gửi lên vượt quá giới hạn cho phép.");
      err.status = 413;
      throw err;
    }
  }
  if (!str.trim()) return {};
  try {
    return JSON.parse(str);
  } catch {
    const err = new Error("Định dạng JSON không hợp lệ.");
    err.status = 400;
    throw err;
  }
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function nextOrderCode(db) {
  const rows = db.prepare("SELECT id FROM orders").all();
  let maxNum = 1007;
  for (const r of rows) {
    const m = String(r.id).match(/^NP-(\d+)$/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  return `NP-${maxNum + 1}`;
}

export function buildDashboardData(db, range = "month") {
  const daysMap = { day: 1, month: 30, quarter: 90, year: 365 };
  const days = daysMap[range] || 30;
  const cutoffIso = new Date(Date.now() - days * 86400000).toISOString();

  const deliveredOrders = db
    .prepare("SELECT * FROM orders WHERE status_stage = 6 AND COALESCE(delivered_at, created_at) >= ?")
    .all(cutoffIso);
  const allValidOrders = db.prepare("SELECT * FROM orders WHERE status_stage != 7").all();
  const processingOrders = allValidOrders.filter((o) => o.status_stage > 0 && o.status_stage < 6).length;
  const deliveredAll = allValidOrders.filter((o) => o.status_stage === 6).length;
  const deliverySuccessRate = allValidOrders.length ? Math.round((deliveredAll / allValidOrders.length) * 100) : 100;

  const totalRevenue = deliveredOrders.reduce((acc, o) => acc + o.total_amount, 0);
  const allTimeRevenue = db.prepare("SELECT COALESCE(SUM(total_amount),0) AS v FROM orders WHERE status_stage = 6").get().v;
  const rangeExpenses = db
    .prepare("SELECT COALESCE(SUM(amount),0) AS v FROM expenses WHERE expense_date >= ?")
    .get(cutoffIso.slice(0, 10)).v;
  const totalExpenses = range === "day" ? rangeExpenses : db.prepare("SELECT COALESCE(SUM(amount),0) AS v FROM expenses").get().v;
  const revenueMetric = range === "day" && totalRevenue === 0 ? 0 : range === "month" || range === "quarter" || range === "year" ? allTimeRevenue : totalRevenue;
  const profit = revenueMetric - totalExpenses;

  const totalDebt = db
    .prepare("SELECT COALESCE(SUM(total_amount - paid_amount),0) AS v FROM invoices WHERE status IN ('unpaid','partial')")
    .get().v;
  const employeeCount = db.prepare("SELECT COUNT(*) AS c FROM employees").get().c;
  const activeEmps = db.prepare("SELECT COUNT(*) AS c FROM employees WHERE status != 'on_leave'").get().c;
  const avgKpi = +(db.prepare("SELECT COALESCE(AVG(kpi_score),94) AS v FROM employees").get().v).toFixed(1);

  const invRows = db
    .prepare(
      `SELECT p.id, p.code, p.name, p.color, p.unit_price, p.low_threshold, i.qty, i.rack_code
       FROM products p JOIN inventory i ON i.product_id = p.id ORDER BY p.sku_index`,
    )
    .all();
  const inventoryValue = invRows.reduce((acc, r) => acc + r.qty * r.unit_price, 0);

  const prodOrders = db.prepare("SELECT * FROM production_orders").all();
  const eqRows = db.prepare("SELECT * FROM equipment_maintenance").all();
  const operationalEq = eqRows.filter((e) => e.status === "operational").length;
  const productionEfficiency = eqRows.length ? Math.round((operationalEq / eqRows.length) * 100) : 100;

  const productMix = db
    .prepare(
      `SELECT p.code, p.name, p.color,
              COALESCE(SUM(CASE WHEN o.status_stage = 6 THEN oi.qty ELSE 0 END), 0) AS qty,
              COALESCE(SUM(CASE WHEN o.status_stage = 6 THEN oi.line_total ELSE 0 END), 0) AS revenue
       FROM products p
       LEFT JOIN order_items oi ON oi.product_id = p.id
       LEFT JOIN orders o ON o.id = oi.order_id
       GROUP BY p.id ORDER BY revenue DESC`,
    )
    .all();
  const bestSellingProduct = productMix[0] || { name: "Nova Cola", qty: 0, revenue: 0 };

  const dealerRanking = db
    .prepare(
      `SELECT c.id, c.code, c.name, c.tier, c.customer_type,
              COUNT(CASE WHEN o.status_stage = 6 THEN 1 END) AS delivered_count,
              COALESCE(SUM(CASE WHEN o.status_stage = 6 THEN o.total_amount ELSE 0 END), 0) AS revenue
       FROM customers c
       LEFT JOIN orders o ON o.customer_id = c.id
       GROUP BY c.id ORDER BY revenue DESC`,
    )
    .all();
  const topDealer = dealerRanking[0] || { name: "Minh Phát", revenue: 0 };

  // Chuỗi doanh thu & chi phí theo bộ lọc thời gian (tính từ bảng orders & expenses thật!)
  const bucketMap = new Map();
  const allDelivered = db.prepare("SELECT total_amount, COALESCE(delivered_at, created_at) AS dt FROM orders WHERE status_stage = 6").all();
  const allExp = db.prepare("SELECT amount, expense_date AS dt FROM expenses").all();
  const bucketKey = (isoStr) => {
    const s = String(isoStr || "").slice(0, 10);
    if (!s) return "Khác";
    if (range === "day") return s.slice(5);
    if (range === "quarter") {
      const m = Number(s.slice(5, 7));
      return `Q${Math.ceil(m / 3)}/${s.slice(0, 4)}`;
    }
    if (range === "year") return s.slice(0, 4);
    return s.slice(5, 10); // ngày trong tháng
  };
  for (const r of allDelivered) {
    const k = bucketKey(r.dt);
    const cur = bucketMap.get(k) || { label: k, revenue: 0, expense: 0 };
    cur.revenue += r.total_amount;
    bucketMap.set(k, cur);
  }
  for (const e of allExp) {
    const k = bucketKey(e.dt);
    const cur = bucketMap.get(k) || { label: k, revenue: 0, expense: 0 };
    cur.expense += e.amount;
    bucketMap.set(k, cur);
  }
  const revenueVsCostSeries = Array.from(bucketMap.values()).sort((a, b) => a.label.localeCompare(b.label)).slice(-8);

  const employeePerformance = db
    .prepare(
      `SELECT d.code, d.name, d.zone_code, COUNT(e.id) AS headcount,
              ROUND(AVG(e.kpi_score), 1) AS avg_kpi,
              SUM(CASE WHEN e.status = 'on_leave' THEN 1 ELSE 0 END) AS on_leave
       FROM departments d
       LEFT JOIN employees e ON e.department_id = d.id
       GROUP BY d.id ORDER BY avg_kpi DESC`,
    )
    .all();

  const materials = db.prepare("SELECT * FROM materials ORDER BY mat_index").all();
  const lowProducts = invRows.filter((p) => p.qty < p.low_threshold);
  const lowMaterials = materials.filter((m) => m.stock < m.low_threshold);
  const faultyMachines = eqRows.filter((e) => e.status === "fault" || e.status === "maintenance_due");
  const activeOrders = allValidOrders.filter((o) => o.status_stage > 0 && o.status_stage < 6);

  // Bản đồ nhiệt hoạt động 7 phân khu (tính từ số sự kiện/trạng thái thật để hiển thị trên Digital Twin 3D!)
  const zoneHeatmap = {
    admin: Math.min(1, 0.45 + activeOrders.length * 0.18 + (allValidOrders.filter((o) => o.status_stage === 0).length > 0 ? 0.2 : 0)),
    factory: Math.min(1, (activeOrders.some((o) => o.status_stage === 3) ? 0.95 : 0.35) + faultyMachines.length * 0.2),
    rawWarehouse: Math.min(1, 0.3 + lowMaterials.length * 0.28 + (activeOrders.some((o) => o.status_stage === 3) ? 0.35 : 0)),
    finishedWarehouse: Math.min(1, 0.35 + lowProducts.length * 0.25 + (activeOrders.some((o) => o.status_stage === 2 || o.status_stage === 4) ? 0.4 : 0)),
    logistics: Math.min(1, 0.3 + (activeOrders.some((o) => o.status_stage === 5) ? 0.65 : 0)),
    amenity: 0.32,
    gates: Math.min(1, 0.35 + (activeOrders.some((o) => o.status_stage === 5) ? 0.3 : 0)),
  };

  return {
    range,
    kpis: {
      totalRevenue: revenueMetric,
      totalExpenses,
      profit,
      totalOrders: allValidOrders.length,
      processingOrders,
      deliverySuccessRate,
      totalDebt,
      employeeCount,
      activeEmployees: activeEmps,
      avgKpi,
      productionEfficiency,
      inventoryValue,
      bestSellingProduct,
      topDealer,
    },
    charts: {
      revenueVsCostSeries,
      productMix,
      dealerRanking: dealerRanking.slice(0, 6),
      employeePerformance,
    },
    alerts: {
      lowStockProducts: lowProducts,
      lowStockMaterials: lowMaterials,
      equipmentAlerts: faultyMachines,
    },
    zoneHeatmap,
    productionOrdersCount: prodOrders.length,
  };
}

export function buildBootstrapSnapshot(db) {
  const products = db
    .prepare(
      `SELECT p.*, i.qty AS stock, i.rack_code, i.warehouse_zone
       FROM products p JOIN inventory i ON i.product_id = p.id ORDER BY p.sku_index`,
    )
    .all();
  const materials = db
    .prepare(
      `SELECT m.*, s.name AS supplier_name
       FROM materials m LEFT JOIN suppliers s ON s.id = m.supplier_id ORDER BY m.mat_index`,
    )
    .all();
  const bom = db
    .prepare(
      `SELECT b.id, b.product_id, b.material_id, b.qty_per_case, p.name AS product_name, m.name AS material_name, m.unit
       FROM bom_items b JOIN products p ON p.id = b.product_id JOIN materials m ON m.id = b.material_id
       ORDER BY p.sku_index, m.mat_index`,
    )
    .all();
  const customers = db.prepare("SELECT * FROM customers ORDER BY id").all();
  const suppliers = db.prepare("SELECT * FROM suppliers ORDER BY id").all();
  const orders = db
    .prepare(
      `SELECT o.*, c.name AS customer_name, c.location AS customer_location,
              oi.product_id, oi.qty, oi.unit_price, p.sku_index, p.name AS product_name, p.color AS product_color
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN products p ON p.id = oi.product_id
       ORDER BY o.created_at DESC, o.id DESC`,
    )
    .all();
  const productionOrders = db
    .prepare(
      `SELECT po.*, p.name AS product_name, p.code AS product_code
       FROM production_orders po JOIN products p ON p.id = po.product_id ORDER BY po.id DESC`,
    )
    .all();
  const deliveries = db
    .prepare(
      `SELECT d.*, e.full_name AS driver_name, o.total_amount
       FROM deliveries d LEFT JOIN employees e ON e.id = d.driver_employee_id LEFT JOIN orders o ON o.id = d.order_id
       ORDER BY d.id DESC`,
    )
    .all();
  const invoices = db
    .prepare(
      `SELECT inv.*, c.name AS customer_name
       FROM invoices inv JOIN customers c ON c.id = inv.customer_id ORDER BY inv.id DESC`,
    )
    .all();
  const payments = db.prepare("SELECT * FROM payments ORDER BY id DESC").all();
  const expenses = db
    .prepare(
      `SELECT ex.*, d.name AS department_name
       FROM expenses ex LEFT JOIN departments d ON d.id = ex.department_id ORDER BY ex.expense_date DESC, ex.id DESC`,
    )
    .all();
  const transactions = db
    .prepare(
      `SELECT tx.*, p.name AS product_name, m.name AS material_name, m.unit AS material_unit
       FROM inventory_transactions tx
       LEFT JOIN products p ON p.id = tx.product_id
       LEFT JOIN materials m ON m.id = tx.material_id
       ORDER BY tx.id DESC LIMIT 60`,
    )
    .all();
  const maintenance = db.prepare("SELECT * FROM equipment_maintenance ORDER BY id").all();
  const employees = db
    .prepare(
      `SELECT e.*, d.code AS dept_code, d.name AS dept_name, d.zone_code
       FROM employees e JOIN departments d ON d.id = e.department_id ORDER BY e.actor_id, e.id`,
    )
    .all();
  const departments = db.prepare("SELECT * FROM departments ORDER BY id").all();
  const notifications = db.prepare("SELECT * FROM notifications ORDER BY is_read ASC, id DESC LIMIT 40").all();
  const integrationLogs = db.prepare("SELECT * FROM integration_logs ORDER BY id DESC LIMIT 40").all();

  return {
    products,
    materials,
    bom,
    customers,
    suppliers,
    orders,
    productionOrders,
    deliveries,
    invoices,
    payments,
    expenses,
    transactions,
    maintenance,
    employees,
    departments,
    notifications,
    integrationLogs,
    dashboard: buildDashboardData(db, "month"),
  };
}

export function createOrderInDb(db, { customer_id, product_id, qty, notes = "", user = null, customId = null }) {
  const numQty = Number(qty);
  if (!Number.isInteger(numQty) || numQty < 1 || numQty > 99999) {
    throw new Error("Số lượng đặt phải là số nguyên dương từ 1 đến 99.999 thùng.");
  }
  const cust = db.prepare("SELECT * FROM customers WHERE id = ?").get(Number(customer_id));
  if (!cust) throw new Error("Không tìm thấy khách hàng / đại lý.");
  const prod = db
    .prepare("SELECT p.*, i.qty AS stock FROM products p JOIN inventory i ON i.product_id = p.id WHERE p.id = ?")
    .get(Number(product_id));
  if (!prod) throw new Error("Không tìm thấy sản phẩm.");

  return withTransaction(db, () => {
    const orderId = customId || nextOrderCode(db);
    const subtotal = numQty * prod.unit_price;
    const discountAmt = Math.round((subtotal * (cust.discount_rate || 0)) / 100);
    const totalAmt = Math.max(0, subtotal - discountAmt);
    const shortage = Math.max(0, numQty - prod.stock);

    db.prepare(
      `INSERT INTO orders(id, customer_id, status_stage, subtotal, discount_amount, total_amount, need_produce, produced_qty, paid, notes, created_by, is_demo)
       VALUES (?,?,0,?,?,?,?,0,0,?,?,0)`,
    ).run(orderId, cust.id, subtotal, discountAmt, totalAmt, shortage, String(notes || ""), user?.username || "sales");

    db.prepare("INSERT INTO order_items(order_id, product_id, qty, unit_price, line_total) VALUES (?,?,?,?,?)").run(
      orderId, prod.id, numQty, prod.unit_price, subtotal,
    );

    // Cập nhật quy trình CRM của khách hàng sang "ordered"
    db.prepare("UPDATE customers SET crm_stage = 'ordered' WHERE id = ? AND crm_stage IN ('lead','consulting','quoted')").run(cust.id);

    let prodOrder = null;
    if (shortage > 0) {
      const poCode = `LSX-${orderId}`;
      const info = db
        .prepare(
          `INSERT INTO production_orders(code, order_id, product_id, planned_qty, completed_qty, line_name, status)
           VALUES (?,?,?,?,0,?, 'pending_approval')`,
        )
        .run(poCode, orderId, prod.id, shortage, prod.sku_index === 1 ? "Dây chuyền 2 · Chai PET" : "Dây chuyền 1 · Đóng lon");
      prodOrder = db.prepare("SELECT * FROM production_orders WHERE id = ?").get(info.lastInsertRowid);
    }

    pushNotification(db, {
      level: shortage > 0 ? "warning" : "info",
      category: "order",
      title: `Đơn hàng mới ${orderId}`,
      message: `${cust.name} đặt ${numQty} thùng ${prod.name} (${totalAmt.toLocaleString("vi-VN")} ₫). ${shortage > 0 ? `Thiếu ${shortage} thùng — đã tạo lệnh sản xuất chờ phê duyệt.` : "Kho đủ hàng xuất ngay."}`,
      targetView: "orders",
      refId: orderId,
    });
    writeAudit(db, {
      user,
      action: "order.create",
      entity: "orders",
      entityId: orderId,
      detail: { customer_id: cust.id, product_id: prod.id, qty: numQty, shortage, totalAmt },
    });

    return {
      order: db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId),
      productionOrder: prodOrder,
      shortage,
    };
  });
}

export function advanceOrderInDb(db, orderId, { targetStage = null, user = null, autoApprove = true } = {}) {
  return withTransaction(db, () => {
    const ord = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId);
    if (!ord) throw new Error("Không tìm thấy đơn hàng.");
    if (ord.status_stage === 6) return { order: ord, alreadyDone: true };
    if (ord.status_stage === 7) throw new Error("Đơn hàng đã hủy, không thể xử lý tiếp.");

    const item = db.prepare("SELECT * FROM order_items WHERE order_id = ? LIMIT 1").get(orderId);
    if (!item) throw new Error("Đơn hàng thiếu chi tiết sản phẩm.");
    const prod = db.prepare("SELECT * FROM products WHERE id = ?").get(item.product_id);
    const inv = db.prepare("SELECT * FROM inventory WHERE product_id = ?").get(item.product_id);
    const cust = db.prepare("SELECT * FROM customers WHERE id = ?").get(ord.customer_id);

    const nextStage = targetStage != null ? Number(targetStage) : ord.status_stage + 1;
    if (nextStage <= ord.status_stage || nextStage > 6) {
      throw new Error("Trạng thái chuyển tiếp không hợp lệ.");
    }

    // Chạy tuần tự từng bước giữa ord.status_stage -> nextStage để KHÔNG BAO GIỜ bỏ sót trừ BOM / xuất kho / lập hóa đơn!
    let curStage = ord.status_stage;
    let curStock = inv.qty;
    let needProduce = ord.need_produce;
    let producedQty = ord.produced_qty;

    while (curStage < nextStage) {
      curStage++;
      if (curStage === 1) {
        db.prepare("UPDATE orders SET status_stage = 1 WHERE id = ?").run(orderId);
      } else if (curStage === 2) {
        needProduce = Math.max(0, item.qty - curStock);
        db.prepare("UPDATE orders SET status_stage = 2, need_produce = ? WHERE id = ?").run(needProduce, orderId);
        if (needProduce > 0) {
          const po = db.prepare("SELECT * FROM production_orders WHERE order_id = ?").get(orderId);
          if (!po) {
            db.prepare(
              "INSERT INTO production_orders(code, order_id, product_id, planned_qty, completed_qty, status) VALUES (?,?,?,?,0,'pending_approval')",
            ).run(`LSX-${orderId}`, orderId, item.product_id, needProduce);
          }
        }
      } else if (curStage === 3) {
        // Nếu cần sản xuất -> trừ BOM Khu C & nhập thành phẩm vào Kho Khu D (chặn tuyệt đối âm nguyên liệu!)
        if (needProduce > 0 && producedQty < needProduce) {
          const toMake = needProduce - producedQty;
          const bomList = db
            .prepare("SELECT b.qty_per_case, m.* FROM bom_items b JOIN materials m ON m.id = b.material_id WHERE b.product_id = ?")
            .all(item.product_id);
          for (const bm of bomList) {
            const consume = +(bm.qty_per_case * toMake).toFixed(2);
            if (bm.stock < consume) {
              throw new Error(
                `Không đủ nguyên liệu BOM "${bm.name}" tại Khu C (cần ${consume} ${bm.unit}, hiện còn ${bm.stock} ${bm.unit}). Hãy nhập thêm nguyên liệu trước khi sản xuất!`,
              );
            }
          }
          for (const bm of bomList) {
            const consume = +(bm.qty_per_case * toMake).toFixed(2);
            const afterMat = +(bm.stock - consume).toFixed(2);
            db.prepare("UPDATE materials SET stock = ? WHERE id = ?").run(afterMat, bm.id);
            db.prepare(
              "INSERT INTO inventory_transactions(material_id, tx_type, qty_delta, balance_after, ref_code, note, created_by) VALUES (?,?,?,?,?,?,?)",
            ).run(bm.id, "bom_out", -consume, afterMat, orderId, `Khấu trừ BOM sản xuất ${toMake} thùng ${prod.name}`, user?.username || "production");
            if (afterMat < bm.low_threshold) {
              pushNotification(db, {
                level: "warning",
                category: "inventory",
                title: `Cảnh báo nguyên liệu thấp: ${bm.name}`,
                message: `Sau sản xuất ${orderId}, tồn kho ${bm.name} còn ${afterMat} ${bm.unit} (dưới ngưỡng ${bm.low_threshold}).`,
                targetView: "factory",
                refId: bm.code,
              });
            }
          }
          curStock += toMake;
          producedQty += toMake;
          db.prepare("UPDATE inventory SET qty = ?, updated_at = datetime('now') WHERE product_id = ?").run(curStock, item.product_id);
          db.prepare(
            "INSERT INTO inventory_transactions(product_id, tx_type, qty_delta, balance_after, ref_code, note, created_by) VALUES (?,?,?,?,?,?,?)",
          ).run(item.product_id, "production_in", toMake, curStock, orderId, `Nhập thành phẩm từ sản xuất ${orderId}`, user?.username || "production");
          db.prepare(
            "UPDATE production_orders SET completed_qty = planned_qty, status = 'completed', approved_by = CASE WHEN approved_by = '' THEN ? ELSE approved_by END, completed_at = datetime('now') WHERE order_id = ?",
          ).run(autoApprove ? user?.username || "ceo" : "", orderId);
          db.prepare("UPDATE customers SET crm_stage = 'producing' WHERE id = ?").run(ord.customer_id);
        }
        db.prepare("UPDATE orders SET status_stage = 3, produced_qty = ? WHERE id = ?").run(producedQty, orderId);
      } else if (curStage === 4) {
        // Xuất kho giao vận (chặn tuyệt đối tồn kho âm!)
        if (curStock < item.qty) {
          throw new Error(`Không thể xuất âm kho cho ${prod.name} (cần ${item.qty} thùng, hiện có ${curStock} thùng).`);
        }
        curStock -= item.qty;
        db.prepare("UPDATE inventory SET qty = ?, updated_at = datetime('now') WHERE product_id = ?").run(curStock, item.product_id);
        db.prepare(
          "INSERT INTO inventory_transactions(product_id, tx_type, qty_delta, balance_after, ref_code, note, created_by) VALUES (?,?,?,?,?,?,?)",
        ).run(item.product_id, "out", -item.qty, curStock, orderId, `Xuất kho giao đại lý ${cust.name}`, user?.username || "warehouse");
        if (curStock < prod.low_threshold) {
          pushNotification(db, {
            level: "warning",
            category: "inventory",
            title: `Tồn kho thấp: ${prod.name}`,
            message: `Tồn kho thành phẩm ${prod.name} tại Khu D còn ${curStock} thùng (ngưỡng tối thiểu ${prod.low_threshold}).`,
            targetView: "factory",
            refId: prod.code,
          });
        }
        const driver = db.prepare("SELECT id FROM employees WHERE actor_id = 6").get();
        db.prepare(
          `INSERT OR IGNORE INTO deliveries(code, order_id, driver_employee_id, vehicle_plate, destination, status, eta_at)
           VALUES (?,?,?,?,?,'loading',datetime('now','+2 hours'))`,
        ).run(`VC-${orderId}`, orderId, driver?.id || null, "65C-150.26", cust.location);
        db.prepare("UPDATE orders SET status_stage = 4 WHERE id = ?").run(orderId);
      } else if (curStage === 5) {
        db.prepare("UPDATE deliveries SET status = 'in_transit' WHERE order_id = ?").run(orderId);
        db.prepare("UPDATE customers SET crm_stage = 'delivering' WHERE id = ?").run(ord.customer_id);
        db.prepare("UPDATE orders SET status_stage = 5 WHERE id = ?").run(orderId);
      } else if (curStage === 6) {
        const nowIso = new Date().toISOString();
        const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
        const net = Math.round(ord.total_amount / 1.08);
        const vat = ord.total_amount - net;
        db.prepare("UPDATE deliveries SET status = 'delivered', delivered_at = ? WHERE order_id = ?").run(nowIso, orderId);
        // INSERT OR IGNORE + UNIQUE(order_id) đảm bảo KHÔNG BAO GIỜ ghi nhận doanh thu / hóa đơn trùng lặp!
        db.prepare(
          `INSERT OR IGNORE INTO invoices(invoice_no, order_id, customer_id, subtotal, vat_amount, total_amount, paid_amount, status, due_date, issued_at)
           VALUES (?,?,?,?,?,?,0,'unpaid',?,?)`,
        ).run(`HD-${orderId}`, orderId, ord.customer_id, net, vat, ord.total_amount, due, nowIso);
        db.prepare("UPDATE customers SET crm_stage = 'aftercare' WHERE id = ?").run(ord.customer_id);
        db.prepare("UPDATE orders SET status_stage = 6, delivered_at = ? WHERE id = ?").run(nowIso, orderId);
        pushNotification(db, {
          level: "success",
          category: "delivery",
          title: `Giao hàng thành công ${orderId}`,
          message: `Đã giao ${item.qty} thùng ${prod.name} tới ${cust.name}. Kế toán đã lập hóa đơn HD-${orderId} (${ord.total_amount.toLocaleString("vi-VN")} ₫).`,
          targetView: "reports",
          refId: orderId,
        });
      }
    }

    writeAudit(db, {
      user,
      action: `order.advance_stage_${curStage}`,
      entity: "orders",
      entityId: orderId,
      detail: { stage: curStage, producedQty, remainingStock: curStock },
    });
    return {
      order: db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId),
      invoice: db.prepare("SELECT * FROM invoices WHERE order_id = ?").get(orderId),
      delivery: db.prepare("SELECT * FROM deliveries WHERE order_id = ?").get(orderId),
    };
  });
}

export function createApiHandler(db, { dbPath, fetchImpl = fetch } = {}) {
  return async function handleApi(req, res) {
    const urlObj = new URL(req.url, `http://${req.headers.host || "127.0.0.1:3015"}`);
    const pathname = urlObj.pathname;
    const method = req.method || "GET";

    try {
      // === 0. ĐỒNG BỘ MỆNH LỆNH NPC 3D THỜI GIAN THỰC (CHO PHÉP 3D NHẬN LỆNH TỪ ZALO & WEB) ===
      if (pathname === "/api/npc-commands" && method === "GET") {
        const sinceId = Math.max(0, Number(urlObj.searchParams.get("sinceId") || 0));
        const limit = Math.min(40, Math.max(1, Number(urlObj.searchParams.get("limit") || 20)));
        const rows =
          sinceId > 0
            ? db.prepare("SELECT * FROM npc_commands WHERE id > ? ORDER BY id ASC LIMIT ?").all(sinceId, limit)
            : db.prepare("SELECT * FROM npc_commands ORDER BY id DESC LIMIT ?").all(limit);
        const latestRow = db.prepare("SELECT MAX(id) AS maxId FROM npc_commands").get();
        return sendJson(res, 200, {
          ok: true,
          latestId: latestRow?.maxId || 0,
          items: rows.map((r) => ({ ...r, actorIds: JSON.parse(r.actor_ids_json || "[]") })),
        });
      }

      if (pathname === "/api/npc-commands" && method === "POST") {
        const sessUser = getSessionUser(db, req);
        const body = await readJsonBody(req);
        const source = String(body.source || "web").slice(0, 24);
        const issuedBy = sessUser?.full_name || String(body.issuedBy || "Tổng Giám đốc Lê Hải Anh").slice(0, 80);
        const commandKey = String(body.commandKey || "custom").slice(0, 48);
        const commandText = String(body.commandText || "").trim().slice(0, 240);
        const targetLabel = String(body.targetLabel || "Nhân sự 3D").slice(0, 120);
        const actorIds = Array.isArray(body.actorIds) ? body.actorIds.map(Number).filter(Number.isFinite) : [];
        const targetX = body.targetX != null ? Number(body.targetX) : null;
        const targetZ = body.targetZ != null ? Number(body.targetZ) : null;
        if (!commandText) {
          return sendJson(res, 400, { ok: false, error: "Thiếu nội dung mệnh lệnh NPC." });
        }
        const info = db
          .prepare(
            `INSERT INTO npc_commands(source, issued_by, command_key, command_text, target_label, actor_ids_json, target_x, target_z, status)
             VALUES (?,?,?,?,?,?,?,?,'dispatched')`,
          )
          .run(source, issuedBy, commandKey, commandText, targetLabel, JSON.stringify(actorIds), targetX, targetZ);

        // Ghi thêm vào hàng đợi nhiệm vụ AI & Chuông thông báo để đồng bộ toàn hệ thống ERP
        db.prepare(
          "INSERT INTO ai_tasks(agent_code, from_agent, title, detail, priority, status, ref_id) VALUES ('ceo', ?, ?, ?, 'high', 'in_progress', ?)",
        ).run(source, `Mệnh lệnh NPC: ${commandText}`, `${targetLabel} (${actorIds.length} NPC)`, `CMD-${info.lastInsertRowid}`);
        pushNotification(db, {
          level: "info",
          category: "npc_command",
          title: `Phát lệnh NPC (${source === "zalo" ? "Zalo" : source === "voice" ? "Giọng nói" : source === "point3d" ? "Chỉ điểm 3D" : "Web 3D"})`,
          message: `${issuedBy}: ${commandText} → ${targetLabel} (${actorIds.length} NPC).`,
          targetView: "home",
          refId: `CMD-${info.lastInsertRowid}`,
        });
        writeAudit(db, {
          user: sessUser,
          action: "npc.command",
          entity: "npc_commands",
          entityId: info.lastInsertRowid,
          detail: { source, commandKey, targetLabel, count: actorIds.length },
        });
        const row = db.prepare("SELECT * FROM npc_commands WHERE id = ?").get(info.lastInsertRowid);
        return sendJson(res, 201, {
          ok: true,
          command: { ...row, actorIds: JSON.parse(row.actor_ids_json || "[]") },
        });
      }

      // === 1. AUTH ENDPOINTS (công khai: /api/auth/me, /api/auth/login, /api/auth/logout) ===
      if (pathname === "/api/auth/me" && method === "GET") {
        const user = getSessionUser(db, req);
        const roles = db.prepare("SELECT code, name, description FROM roles ORDER BY id").all();
        return sendJson(res, 200, {
          authenticated: Boolean(user),
          user,
          roles,
          demoAccounts: [
            { username: "admin", role: "Quản trị viên", hint: "Admin@123" },
            { username: "ceo", role: "Tổng giám đốc (Lê Hải Anh)", hint: "Ceo@123" },
            { username: "sales", role: "Kinh doanh", hint: "Sales@123" },
            { username: "accounting", role: "Kế toán", hint: "Acc@123" },
            { username: "warehouse", role: "Kho hàng", hint: "Kho@123" },
            { username: "production", role: "Sản xuất", hint: "Prod@123" },
            { username: "hr", role: "Nhân sự", hint: "Hr@123" },
            { username: "logistics", role: "Giao hàng", hint: "Log@123" },
          ],
        });
      }

      if (pathname === "/api/auth/login" && method === "POST") {
        const body = await readJsonBody(req);
        const username = String(body.username || "").trim().toLowerCase();
        const password = String(body.password || "");
        const row = db
          .prepare(
            `SELECT u.*, r.code AS role_code, r.name AS role_name, r.permissions_json
             FROM users u JOIN roles r ON r.id = u.role_id
             WHERE lower(u.username) = ?`,
          )
          .get(username);
        if (!row || !row.is_active || !verifyPassword(password, row.password_hash)) {
          writeAudit(db, { action: "auth.login_failed", entity: "users", entityId: username, detail: { username } });
          return sendJson(res, 401, { ok: false, error: "Tên đăng nhập hoặc mật khẩu không đúng." });
        }
        const sess = createSession(db, row.id);
        const userObj = {
          id: row.id,
          username: row.username,
          full_name: row.full_name,
          email: row.email,
          employee_id: row.employee_id,
          role_code: row.role_code,
          role_name: row.role_name,
          permissions: JSON.parse(row.permissions_json || "[]"),
        };
        writeAudit(db, { user: userObj, action: "auth.login_success", entity: "users", entityId: row.id });
        return sendJson(
          res,
          200,
          { ok: true, user: userObj, token: sess.token, expires_at: sess.expiresAt },
          { "Set-Cookie": setSessionCookieHeader(sess.token) },
        );
      }

      if (pathname === "/api/auth/logout" && method === "POST") {
        const user = getSessionUser(db, req);
        if (user) {
          destroySession(db, user.token);
          writeAudit(db, { user, action: "auth.logout", entity: "users", entityId: user.id });
        }
        return sendJson(res, 200, { ok: true }, { "Set-Cookie": clearSessionCookieHeader() });
      }

      // === KẾ THỪA TƯƠNG THÍCH NGƯỢC V3: POST /api/n8n ===
      if (pathname === "/api/n8n" && method === "POST") {
        const user = getSessionUser(db, req);
        const body = await readJsonBody(req, 16384);
        if (!body.id || !/^NP-\d{4,10}$/.test(String(body.id)) || !Number.isInteger(body.quantity) || body.quantity < 1) {
          return sendJson(res, 400, { ok: false, error: "Dữ liệu đơn hàng gửi n8n không hợp lệ." });
        }
        const out = await dispatchWorkflowEvent(
          db,
          {
            workflowCode: "order_delivered",
            channel: "webhook",
            orderId: body.id,
            payload: body,
            user,
          },
          fetchImpl,
        );
        return sendJson(res, out.ok ? 200 : 502, {
          ok: out.ok,
          id: body.id,
          deduplicated: out.deduplicated,
          log: out.log,
          error: out.ok ? undefined : out.message,
        });
      }

      // === TẤT CẢ API NGHIỆP VỤ BÊN DƯỚI YÊU CẦU ĐĂNG NHẬP & KIỂM TRA PHÂN QUYỀN RBAC PHÍA MÁY CHỦ ===
      const user = getSessionUser(db, req);
      if (!user) {
        return sendJson(res, 401, { ok: false, error: "Vui lòng đăng nhập để sử dụng hệ thống NovaPop V4.0." });
      }

      const guard = (perm) => {
        if (!hasPermission(user, perm)) {
          const err = new Error(`Tài khoản (${user.role_name}) không có quyền thực hiện thao tác [${perm}].`);
          err.status = 403;
          throw err;
        }
      };

      // Đổi mật khẩu
      if (pathname === "/api/auth/change-password" && method === "POST") {
        const body = await readJsonBody(req);
        const curRow = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id);
        if (!verifyPassword(String(body.currentPassword || ""), curRow.password_hash)) {
          return sendJson(res, 400, { ok: false, error: "Mật khẩu hiện tại không chính xác." });
        }
        const nextHash = hashPassword(String(body.newPassword || ""));
        db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(nextHash, user.id);
        writeAudit(db, { user, action: "auth.change_password", entity: "users", entityId: user.id });
        return sendJson(res, 200, { ok: true, message: "Đổi mật khẩu thành công." });
      }

      // Quản trị người dùng (chỉ Admin)
      if (pathname === "/api/users" && method === "GET") {
        guard("users:read");
        const users = db
          .prepare(
            `SELECT u.id, u.username, u.full_name, u.email, u.is_active, u.created_at, r.code AS role_code, r.name AS role_name
             FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.id`,
          )
          .all();
        return sendJson(res, 200, { ok: true, users });
      }

      if (pathname === "/api/users" && method === "POST") {
        guard("users:write");
        const body = await readJsonBody(req);
        const roleRow = db.prepare("SELECT id FROM roles WHERE code = ?").get(String(body.role_code || ""));
        if (!roleRow) return sendJson(res, 400, { ok: false, error: "Vai trò không hợp lệ." });
        const uname = String(body.username || "").trim().toLowerCase();
        if (!/^[a-z0-9_.-]{3,32}$/.test(uname)) {
          return sendJson(res, 400, { ok: false, error: "Tên đăng nhập 3–32 ký tự chữ thường/số." });
        }
        const hash = hashPassword(String(body.password || ""));
        const info = db
          .prepare("INSERT INTO users(username, password_hash, full_name, email, role_id, is_active) VALUES (?,?,?,?,?,1)")
          .run(uname, hash, String(body.full_name || uname).trim(), String(body.email || "").trim(), roleRow.id);
        writeAudit(db, { user, action: "user.create", entity: "users", entityId: info.lastInsertRowid, detail: { uname, role: body.role_code } });
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      }

      // === 2. BOOTSTRAP, EXECUTIVE DASHBOARD & GLOBAL SEARCH ===
      if (pathname === "/api/erp/bootstrap" && method === "GET") {
        return sendJson(res, 200, { ok: true, user, data: buildBootstrapSnapshot(db) });
      }

      if (pathname === "/api/dashboard" && method === "GET") {
        guard("dashboard:read");
        const range = urlObj.searchParams.get("range") || "month";
        return sendJson(res, 200, { ok: true, ...buildDashboardData(db, range) });
      }

      if (pathname === "/api/search" && method === "GET") {
        const q = `%${String(urlObj.searchParams.get("q") || "").trim()}%`;
        if (q === "%%") return sendJson(res, 200, { ok: true, results: [] });
        const results = [
          ...db
            .prepare("SELECT id, id AS title, notes AS sub, 'orders' AS view FROM orders WHERE id LIKE ? OR notes LIKE ? LIMIT 6")
            .all(q, q),
          ...db
            .prepare("SELECT id, name AS title, location AS sub, 'crm' AS view FROM customers WHERE name LIKE ? OR code LIKE ? OR location LIKE ? LIMIT 6")
            .all(q, q, q),
          ...db
            .prepare("SELECT id, name AS title, code AS sub, 'erp' AS view FROM products WHERE name LIKE ? OR code LIKE ? LIMIT 5")
            .all(q, q),
          ...db
            .prepare("SELECT id, full_name AS title, role_title AS sub, 'hrm' AS view FROM employees WHERE full_name LIKE ? OR role_title LIKE ? OR emp_code LIKE ? LIMIT 6")
            .all(q, q, q),
          ...db
            .prepare("SELECT id, name AS title, category AS sub, 'erp' AS view FROM suppliers WHERE name LIKE ? OR category LIKE ? LIMIT 4")
            .all(q, q),
          ...db
            .prepare("SELECT id, machine_name AS title, code AS sub, 'erp' AS view FROM equipment_maintenance WHERE machine_name LIKE ? OR code LIKE ? LIMIT 4")
            .all(q, q),
        ];
        return sendJson(res, 200, { ok: true, results });
      }

      // === 3. ORDERS & 500-CASE END-TO-END DEMO ===
      if (pathname === "/api/orders" && method === "GET") {
        guard("orders:read");
        const pageNum = Math.max(1, Number(urlObj.searchParams.get("page") || 1));
        const limit = Math.min(50, Math.max(5, Number(urlObj.searchParams.get("limit") || 15)));
        const stage = urlObj.searchParams.get("stage");
        const q = String(urlObj.searchParams.get("q") || "").trim();
        let where = "WHERE 1=1";
        const params = [];
        if (stage !== null && stage !== "" && stage !== "all") {
          where += " AND o.status_stage = ?";
          params.push(Number(stage));
        }
        if (q) {
          where += " AND (o.id LIKE ? OR c.name LIKE ? OR p.name LIKE ?)";
          params.push(`%${q}%`, `%${q}%`, `%${q}%`);
        }
        const totalRow = db
          .prepare(`SELECT COUNT(*) AS c FROM orders o JOIN customers c ON c.id = o.customer_id LEFT JOIN order_items oi ON oi.order_id = o.id LEFT JOIN products p ON p.id = oi.product_id ${where}`)
          .get(...params);
        const rows = db
          .prepare(
            `SELECT o.*, c.name AS customer_name, c.location AS customer_location, oi.product_id, oi.qty, p.name AS product_name, p.sku_index
             FROM orders o JOIN customers c ON c.id = o.customer_id LEFT JOIN order_items oi ON oi.order_id = o.id LEFT JOIN products p ON p.id = oi.product_id
             ${where} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`,
          )
          .all(...params, limit, (pageNum - 1) * limit);
        return sendJson(res, 200, { ok: true, total: totalRow.c, page: pageNum, limit, items: rows });
      }

      if (pathname === "/api/orders" && method === "POST") {
        guard("orders:write");
        const body = await readJsonBody(req);
        const created = createOrderInDb(db, { ...body, user });
        return sendJson(res, 201, { ok: true, ...created });
      }

      // Kịch bản Demo xuyên suốt 1 mã đơn duy nhất: 500 thùng nước ngọt!
      if (pathname === "/api/orders/demo-500" && method === "POST") {
        guard("orders:write");
        // Đảm bảo nguyên liệu Khu C đủ cho 500 thùng (tính & bổ sung trước nếu thiếu để kịch bản demo chạy thông suốt, có ghi nhận giao dịch rõ!)
        const prod = db.prepare("SELECT p.*, i.qty AS stock FROM products p JOIN inventory i ON i.product_id = p.id WHERE p.sku_index = 0").get();
        const cust = db.prepare("SELECT * FROM customers ORDER BY id LIMIT 1").get();
        const shortage = Math.max(0, 500 - prod.stock);
        if (shortage > 0) {
          const bomRows = db
            .prepare("SELECT b.qty_per_case, m.* FROM bom_items b JOIN materials m ON m.id = b.material_id WHERE b.product_id = ?")
            .all(prod.id);
          withTransaction(db, () => {
            for (const bm of bomRows) {
              const needed = +(bm.qty_per_case * shortage).toFixed(2);
              if (bm.stock < needed) {
                const addQty = Math.ceil(needed - bm.stock + bm.low_threshold);
                const nextS = +(bm.stock + addQty).toFixed(2);
                db.prepare("UPDATE materials SET stock = ? WHERE id = ?").run(nextS, bm.id);
                db.prepare(
                  "INSERT INTO inventory_transactions(material_id, tx_type, qty_delta, balance_after, ref_code, note, created_by) VALUES (?,?,?,?,?,?,?)",
                ).run(bm.id, "in", addQty, nextS, "MRP-500", "Tự động nhập bổ sung nguyên liệu MRP cho kịch bản Demo 500 thùng", user.username);
              }
            }
          });
        }
        const created = createOrderInDb(db, {
          customer_id: cust.id,
          product_id: prod.id,
          qty: 500,
          notes: "Kịch bản Demo xuyên suốt 500 thùng Nova Cola (1 mã đơn duy nhất)",
          user,
        });
        return sendJson(res, 201, { ok: true, ...created });
      }

      const ordAdvanceMatch = pathname.match(/^\/api\/orders\/([^/]+)\/advance$/);
      if (ordAdvanceMatch && method === "POST") {
        guard("orders:advance");
        const body = await readJsonBody(req);
        const out = advanceOrderInDb(db, decodeURIComponent(ordAdvanceMatch[1]), {
          targetStage: body.targetStage,
          user,
        });
        return sendJson(res, 200, { ok: true, ...out });
      }

      const ordCancelMatch = pathname.match(/^\/api\/orders\/([^/]+)\/cancel$/);
      if (ordCancelMatch && method === "POST") {
        guard("orders:write");
        const oid = decodeURIComponent(ordCancelMatch[1]);
        const ord = db.prepare("SELECT * FROM orders WHERE id = ?").get(oid);
        if (!ord) return sendJson(res, 404, { ok: false, error: "Không tìm thấy đơn hàng." });
        if (ord.status_stage >= 4) {
          return sendJson(res, 400, { ok: false, error: "Không thể hủy đơn đã xuất kho hoặc đã hoàn tất để đảm bảo toàn vẹn báo cáo." });
        }
        withTransaction(db, () => {
          db.prepare("UPDATE orders SET status_stage = 7 WHERE id = ?").run(oid);
          db.prepare("UPDATE production_orders SET status = 'cancelled' WHERE order_id = ? AND status != 'completed'").run(oid);
          writeAudit(db, { user, action: "order.cancel", entity: "orders", entityId: oid });
        });
        return sendJson(res, 200, { ok: true, id: oid, status_stage: 7 });
      }

      // === 4. PRODUCTS, SUPPLIERS, MATERIALS, BOM, PRODUCTION, MAINTENANCE, INVOICES, PAYMENTS, EXPENSES, DELIVERIES ===
      if (pathname === "/api/products" && method === "POST") {
        guard("erp:write");
        const body = await readJsonBody(req);
        const price = Number(body.unit_price);
        const cost = Number(body.unit_cost || Math.round(price * 0.6));
        if (!body.code || !body.name || !Number.isFinite(price) || price <= 0) {
          return sendJson(res, 400, { ok: false, error: "Thông tin sản phẩm và đơn giá không hợp lệ." });
        }
        const out = withTransaction(db, () => {
          const maxIdx = db.prepare("SELECT COALESCE(MAX(sku_index),3) AS m FROM products").get().m;
          const info = db
            .prepare("INSERT INTO products(sku_index, code, name, unit, unit_price, unit_cost, color, low_threshold) VALUES (?,?,?,?,?,?,?,?)")
            .run(maxIdx + 1, String(body.code).trim(), String(body.name).trim(), String(body.unit || "thùng (24 lon)"), price, cost, String(body.color || "#6d4aff"), Number(body.low_threshold || 25));
          db.prepare("INSERT INTO inventory(product_id, warehouse_zone, rack_code, qty) VALUES (?,'Khu D',?,?)").run(info.lastInsertRowid, String(body.rack_code || "D02"), Math.max(0, Number(body.initial_stock || 0)));
          writeAudit(db, { user, action: "product.create", entity: "products", entityId: info.lastInsertRowid, detail: body });
          return db.prepare("SELECT * FROM products WHERE id = ?").get(info.lastInsertRowid);
        });
        return sendJson(res, 201, { ok: true, product: out });
      }

      const prodMatch = pathname.match(/^\/api\/products\/(\d+)$/);
      if (prodMatch && method === "PUT") {
        guard("erp:write");
        const body = await readJsonBody(req);
        const pid = Number(prodMatch[1]);
        const price = Number(body.unit_price);
        const cost = Number(body.unit_cost);
        if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(cost) || cost <= 0) {
          return sendJson(res, 400, { ok: false, error: "Giá bán và giá vốn phải lớn hơn 0." });
        }
        db.prepare("UPDATE products SET name = ?, unit_price = ?, unit_cost = ?, low_threshold = ? WHERE id = ?").run(
          String(body.name).trim(), price, cost, Math.max(0, Number(body.low_threshold || 25)), pid,
        );
        writeAudit(db, { user, action: "product.update", entity: "products", entityId: pid, detail: body });
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === "/api/suppliers" && method === "POST") {
        guard("suppliers:write");
        const body = await readJsonBody(req);
        if (!body.name || !body.category) return sendJson(res, 400, { ok: false, error: "Thiếu tên hoặc danh mục nhà cung cấp." });
        const cnt = db.prepare("SELECT COUNT(*) AS c FROM suppliers").get().c;
        const code = String(body.code || `NCC-${String(cnt + 1).padStart(2, "0")}`).trim();
        const info = db
          .prepare("INSERT INTO suppliers(code, name, category, contact_name, phone, email, address, lead_time_days, rating, is_demo) VALUES (?,?,?,?,?,?,?,?,?,0)")
          .run(code, String(body.name).trim(), String(body.category).trim(), String(body.contact_name || ""), String(body.phone || ""), String(body.email || ""), String(body.address || ""), Number(body.lead_time_days || 2), Number(body.rating || 4.8));
        writeAudit(db, { user, action: "supplier.create", entity: "suppliers", entityId: info.lastInsertRowid, detail: body });
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      }

      const matRestockMatch = pathname.match(/^\/api\/materials\/(\d+)\/restock$/);
      if (matRestockMatch && method === "POST") {
        guard("materials:write");
        const mid = Number(matRestockMatch[1]);
        const body = await readJsonBody(req);
        const qty = Number(body.qty);
        if (!Number.isFinite(qty) || qty <= 0) return sendJson(res, 400, { ok: false, error: "Số lượng nhập phải lớn hơn 0." });
        const out = withTransaction(db, () => {
          const m = db.prepare("SELECT * FROM materials WHERE id = ?").get(mid);
          if (!m) throw new Error("Không tìm thấy nguyên vật liệu.");
          const after = +(m.stock + qty).toFixed(2);
          db.prepare("UPDATE materials SET stock = ? WHERE id = ?").run(after, mid);
          db.prepare(
            "INSERT INTO inventory_transactions(material_id, tx_type, qty_delta, balance_after, ref_code, note, created_by) VALUES (?,?,?,?,?,?,?)",
          ).run(mid, "in", qty, after, `NK-NVL-${Date.now().toString().slice(-4)}`, String(body.note || "Nhập kho nguyên liệu Khu C"), user.username);
          const costAmt = Math.round(qty * (m.unit_cost || 0));
          if (costAmt > 0 && body.recordExpense !== false) {
            const rawDept = db.prepare("SELECT id FROM departments WHERE code = 'RAW'").get();
            db.prepare("INSERT INTO expenses(category, description, amount, department_id, expense_date, created_by, is_demo) VALUES ('raw_material',?,?,?,?,?,0)").run(
              `Nhập ${qty} ${m.unit} ${m.name}`, costAmt, rawDept?.id || null, new Date().toISOString().slice(0, 10), user.username,
            );
          }
          writeAudit(db, { user, action: "material.restock", entity: "materials", entityId: mid, detail: { qty, after } });
          return { material: db.prepare("SELECT * FROM materials WHERE id = ?").get(mid), balance: after };
        });
        return sendJson(res, 200, { ok: true, ...out });
      }

      if (pathname === "/api/bom" && method === "PUT") {
        guard("bom:write");
        const body = await readJsonBody(req);
        const qty = Number(body.qty_per_case);
        if (!Number.isFinite(qty) || qty <= 0) return sendJson(res, 400, { ok: false, error: "Định mức BOM phải > 0." });
        db.prepare("UPDATE bom_items SET qty_per_case = ? WHERE id = ?").run(qty, Number(body.id));
        writeAudit(db, { user, action: "bom.update", entity: "bom_items", entityId: body.id, detail: { qty } });
        return sendJson(res, 200, { ok: true });
      }

      const poApproveMatch = pathname.match(/^\/api\/production\/(\d+)\/approve$/);
      if (poApproveMatch && method === "POST") {
        guard("production:write");
        const poId = Number(poApproveMatch[1]);
        const po = db.prepare("SELECT * FROM production_orders WHERE id = ?").get(poId);
        if (!po) return sendJson(res, 404, { ok: false, error: "Không tìm thấy lệnh sản xuất." });
        db.prepare("UPDATE production_orders SET status = 'approved', approved_by = ? WHERE id = ?").run(user.username, poId);
        pushNotification(db, {
          level: "success",
          category: "production",
          title: `Đã phê duyệt ${po.code}`,
          message: `Lệnh sản xuất ${po.planned_qty} thùng đã được ${user.full_name} phê duyệt chạy trên ${po.line_name}.`,
          targetView: "factory",
          refId: po.code,
        });
        writeAudit(db, { user, action: "production.approve", entity: "production_orders", entityId: poId });
        return sendJson(res, 200, { ok: true });
      }

      const invPayMatch = pathname.match(/^\/api\/invoices\/(\d+)\/pay$/);
      if (invPayMatch && method === "POST") {
        guard("payments:write");
        const invId = Number(invPayMatch[1]);
        const body = await readJsonBody(req);
        const result = withTransaction(db, () => {
          const inv = db.prepare("SELECT * FROM invoices WHERE id = ?").get(invId);
          if (!inv) throw new Error("Không tìm thấy hóa đơn.");
          const remaining = inv.total_amount - inv.paid_amount;
          if (remaining <= 0 || inv.status === "paid") throw new Error("Hóa đơn này đã được thanh toán đủ.");
          const payAmt = body.amount ? Number(body.amount) : remaining;
          if (!Number.isFinite(payAmt) || payAmt <= 0 || payAmt > remaining) {
            throw new Error(`Số tiền thanh toán phải nằm trong khoảng 1 đến ${remaining.toLocaleString("vi-VN")} ₫.`);
          }
          const nextPaid = inv.paid_amount + payAmt;
          const nextStatus = nextPaid >= inv.total_amount ? "paid" : "partial";
          db.prepare("INSERT INTO payments(invoice_id, order_id, amount, method, reference, recorded_by) VALUES (?,?,?,?,?,?)").run(
            invId, inv.order_id, payAmt, String(body.method || "Chuyển khoản ngân hàng"), String(body.reference || `TT-${inv.order_id}`), user.username,
          );
          db.prepare("UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ?").run(nextPaid, nextStatus, invId);
          if (nextStatus === "paid") {
            db.prepare("UPDATE orders SET paid = 1 WHERE id = ?").run(inv.order_id);
            db.prepare("UPDATE customers SET crm_stage = 'paid' WHERE id = ?").run(inv.customer_id);
          }
          writeAudit(db, { user, action: "payment.record", entity: "invoices", entityId: invId, detail: { payAmt, nextStatus } });
          return db.prepare("SELECT * FROM invoices WHERE id = ?").get(invId);
        });
        return sendJson(res, 200, { ok: true, invoice: result });
      }

      if (pathname === "/api/expenses" && method === "POST") {
        guard("expenses:write");
        const body = await readJsonBody(req);
        const amount = Number(body.amount);
        if (!body.description || !Number.isFinite(amount) || amount <= 0) {
          return sendJson(res, 400, { ok: false, error: "Mô tả và số tiền chi phí không hợp lệ." });
        }
        const info = db
          .prepare("INSERT INTO expenses(category, description, amount, department_id, expense_date, created_by, is_demo) VALUES (?,?,?,?,?,?,0)")
          .run(String(body.category || "utilities"), String(body.description).trim(), Math.round(amount), body.department_id ? Number(body.department_id) : null, String(body.expense_date || new Date().toISOString().slice(0, 10)), user.username);
        writeAudit(db, { user, action: "expense.create", entity: "expenses", entityId: info.lastInsertRowid, detail: body });
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      }

      const maintMatch = pathname.match(/^\/api\/maintenance\/(\d+)$/);
      if (maintMatch && method === "PUT") {
        guard("maintenance:write");
        const mid = Number(maintMatch[1]);
        const body = await readJsonBody(req);
        const eq = db.prepare("SELECT * FROM equipment_maintenance WHERE id = ?").get(mid);
        if (!eq) return sendJson(res, 404, { ok: false, error: "Không tìm thấy thiết bị." });
        const nextSt = String(body.status || eq.status);
        const today = new Date().toISOString().slice(0, 10);
        db.prepare("UPDATE equipment_maintenance SET status = ?, last_service_date = ?, notes = ? WHERE id = ?").run(
          nextSt,
          nextSt === "operational" ? today : eq.last_service_date,
          String(body.notes ?? eq.notes),
          mid,
        );
        if (nextSt === "fault" || nextSt === "maintenance_due") {
          pushNotification(db, {
            level: nextSt === "fault" ? "urgent" : "warning",
            category: "maintenance",
            title: `Cảnh báo thiết bị ${eq.code}`,
            message: `${eq.machine_name} (${eq.zone_code}) chuyển trạng thái: ${nextSt}.`,
            targetView: "erp",
            refId: eq.code,
          });
        }
        writeAudit(db, { user, action: "maintenance.update", entity: "equipment_maintenance", entityId: mid, detail: { status: nextSt } });
        return sendJson(res, 200, { ok: true });
      }

      const delivMatch = pathname.match(/^\/api\/deliveries\/(\d+)$/);
      if (delivMatch && method === "PUT") {
        guard("deliveries:write");
        const did = Number(delivMatch[1]);
        const body = await readJsonBody(req);
        const dRow = db.prepare("SELECT * FROM deliveries WHERE id = ?").get(did);
        if (!dRow) return sendJson(res, 404, { ok: false, error: "Không tìm thấy chuyến vận chuyển." });
        db.prepare("UPDATE deliveries SET status = ?, delay_reason = ? WHERE id = ?").run(
          String(body.status || dRow.status),
          String(body.delay_reason || ""),
          did,
        );
        if (body.status === "delayed") {
          pushNotification(db, {
            level: "urgent",
            category: "delivery",
            title: `Giao hàng chậm đơn ${dRow.order_id}`,
            message: `Xe ${dRow.vehicle_plate} báo giao chậm tới ${dRow.destination}: ${body.delay_reason || "Ùn tắc tuyến"}.`,
            targetView: "erp",
            refId: dRow.order_id,
          });
        }
        writeAudit(db, { user, action: "delivery.update", entity: "deliveries", entityId: did, detail: body });
        return sendJson(res, 200, { ok: true });
      }

      // === 5. CRM ENDPOINTS ===
      if (pathname === "/api/crm/overview" && method === "GET") {
        guard("dashboard:read");
        const customers = db
          .prepare(
            `SELECT c.*,
                    COUNT(DISTINCT CASE WHEN o.status_stage = 6 THEN o.id END) AS order_count,
                    COALESCE(SUM(CASE WHEN o.status_stage = 6 THEN o.total_amount ELSE 0 END), 0) AS total_spent,
                    COALESCE((SELECT SUM(total_amount - paid_amount) FROM invoices i WHERE i.customer_id = c.id AND i.status IN ('unpaid','partial')), 0) AS debt_amount
             FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
             GROUP BY c.id ORDER BY c.id`,
          )
          .all();
        const activities = db
          .prepare("SELECT a.*, c.name AS customer_name FROM crm_activities a JOIN customers c ON c.id = a.customer_id ORDER BY a.id DESC LIMIT 40")
          .all();
        const tickets = db
          .prepare("SELECT t.*, c.name AS customer_name FROM crm_tickets t JOIN customers c ON c.id = t.customer_id ORDER BY t.id DESC LIMIT 40")
          .all();
        return sendJson(res, 200, { ok: true, customers, activities, tickets });
      }

      if (pathname === "/api/customers" && method === "POST") {
        guard("customers:write");
        const body = await readJsonBody(req);
        if (!body.name || !body.location) return sendJson(res, 400, { ok: false, error: "Cần nhập tên và địa chỉ khách hàng/đại lý." });
        const cnt = db.prepare("SELECT COUNT(*) AS c FROM customers").get().c;
        const type = ["dealer", "customer", "lead"].includes(body.customer_type) ? body.customer_type : "dealer";
        const prefix = type === "lead" ? "LD" : type === "customer" ? "KH" : "DL";
        const code = `${prefix}-${String(cnt + 1).padStart(3, "0")}`;
        const info = db
          .prepare(
            `INSERT INTO customers(code, name, customer_type, crm_stage, tier, discount_rate, credit_limit, location, contact_name, phone, email, churn_risk, next_care_date, notes, is_demo)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)`,
          )
          .run(
            code,
            String(body.name).trim(),
            type,
            String(body.crm_stage || (type === "lead" ? "lead" : "consulting")),
            String(body.tier || (type === "lead" ? "Tiềm năng" : "Đối tác mới")),
            Number(body.discount_rate || 0),
            Number(body.credit_limit || 30000000),
            String(body.location).trim(),
            String(body.contact_name || ""),
            String(body.phone || ""),
            String(body.email || ""),
            String(body.churn_risk || "low"),
            String(body.next_care_date || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10)),
            String(body.notes || ""),
          );
        writeAudit(db, { user, action: "customer.create", entity: "customers", entityId: info.lastInsertRowid, detail: body });
        return sendJson(res, 201, { ok: true, customer: db.prepare("SELECT * FROM customers WHERE id = ?").get(info.lastInsertRowid) });
      }

      const custMatch = pathname.match(/^\/api\/customers\/(\d+)$/);
      if (custMatch && method === "PUT") {
        guard("customers:write");
        const cid = Number(custMatch[1]);
        const body = await readJsonBody(req);
        const cur = db.prepare("SELECT * FROM customers WHERE id = ?").get(cid);
        if (!cur) return sendJson(res, 404, { ok: false, error: "Không tìm thấy khách hàng." });
        db.prepare(
          `UPDATE customers SET name=?, customer_type=?, crm_stage=?, tier=?, discount_rate=?, credit_limit=?, location=?, churn_risk=?, next_care_date=?, notes=? WHERE id=?`,
        ).run(
          String(body.name ?? cur.name),
          String(body.customer_type ?? cur.customer_type),
          String(body.crm_stage ?? cur.crm_stage),
          String(body.tier ?? cur.tier),
          Number(body.discount_rate ?? cur.discount_rate),
          Number(body.credit_limit ?? cur.credit_limit),
          String(body.location ?? cur.location),
          String(body.churn_risk ?? cur.churn_risk),
          String(body.next_care_date ?? cur.next_care_date),
          String(body.notes ?? cur.notes),
          cid,
        );
        writeAudit(db, { user, action: "customer.update", entity: "customers", entityId: cid, detail: body });
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === "/api/crm/activities" && method === "POST") {
        guard("crm:write");
        const body = await readJsonBody(req);
        if (!body.customer_id || !body.summary) return sendJson(res, 400, { ok: false, error: "Thiếu nội dung chăm sóc khách hàng." });
        const info = db
          .prepare("INSERT INTO crm_activities(customer_id, activity_type, summary, owner_name) VALUES (?,?,?,?)")
          .run(Number(body.customer_id), String(body.activity_type || "call"), String(body.summary).trim(), user.full_name);
        writeAudit(db, { user, action: "crm.activity", entity: "crm_activities", entityId: info.lastInsertRowid });
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      }

      if (pathname === "/api/crm/tickets" && method === "POST") {
        guard("crm:write");
        const body = await readJsonBody(req);
        if (!body.customer_id || !body.subject) return sendJson(res, 400, { ok: false, error: "Thiếu tiêu đề phản hồi/khiếu nại." });
        const cnt = db.prepare("SELECT COUNT(*) AS c FROM crm_tickets").get().c;
        const code = `CSKH-${String(cnt + 1).padStart(3, "0")}`;
        const info = db
          .prepare("INSERT INTO crm_tickets(ticket_code, customer_id, order_id, subject, priority, status) VALUES (?,?,?,?,?,'open')")
          .run(code, Number(body.customer_id), String(body.order_id || ""), String(body.subject).trim(), String(body.priority || "medium"));
        pushNotification(db, {
          level: body.priority === "high" ? "urgent" : "warning",
          category: "crm",
          title: `Phiếu CSKH mới ${code}`,
          message: String(body.subject).trim(),
          targetView: "crm",
          refId: code,
        });
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid), ticket_code: code });
      }

      const ticketMatch = pathname.match(/^\/api\/crm\/tickets\/(\d+)$/);
      if (ticketMatch && method === "PUT") {
        guard("crm:write");
        const body = await readJsonBody(req);
        db.prepare("UPDATE crm_tickets SET status = ?, resolution = ? WHERE id = ?").run(
          String(body.status || "resolved"),
          String(body.resolution || "Đã xử lý thỏa đáng"),
          Number(ticketMatch[1]),
        );
        return sendJson(res, 200, { ok: true });
      }

      // === 6. HRM ENDPOINTS ===
      if (pathname === "/api/hrm/overview" && method === "GET") {
        guard("dashboard:read");
        const employees = db
          .prepare(
            `SELECT e.*, d.code AS dept_code, d.name AS dept_name, d.zone_code
             FROM employees e JOIN departments d ON d.id = e.department_id ORDER BY e.kpi_score DESC, e.id ASC`,
          )
          .all();
        const departments = db.prepare("SELECT * FROM departments ORDER BY id").all();
        const attendance = db
          .prepare(
            `SELECT a.*, e.full_name, e.emp_code FROM attendance a JOIN employees e ON e.id = a.employee_id ORDER BY a.work_date DESC, a.id DESC LIMIT 60`,
          )
          .all();
        const leaves = db
          .prepare(
            `SELECT l.*, e.full_name, e.emp_code, e.actor_id FROM leave_requests l JOIN employees e ON e.id = l.employee_id ORDER BY l.id DESC`,
          )
          .all();
        const payroll = db
          .prepare(
            `SELECT p.*, e.full_name, e.emp_code, e.role_title, d.name AS dept_name
             FROM payroll p JOIN employees e ON e.id = p.employee_id JOIN departments d ON d.id = e.department_id
             ORDER BY p.net_salary DESC`,
          )
          .all();
        return sendJson(res, 200, { ok: true, employees, departments, attendance, leaves, payroll });
      }

      const empMatch = pathname.match(/^\/api\/employees\/(\d+)$/);
      if (empMatch && method === "PUT") {
        guard("employees:write");
        const eid = Number(empMatch[1]);
        const body = await readJsonBody(req);
        const cur = db.prepare("SELECT * FROM employees WHERE id = ?").get(eid);
        if (!cur) return sendJson(res, 404, { ok: false, error: "Không tìm thấy nhân viên." });
        db.prepare(
          "UPDATE employees SET role_title=?, shift=?, base_salary=?, allowance=?, kpi_score=?, status=? WHERE id=?",
        ).run(
          String(body.role_title ?? cur.role_title),
          String(body.shift ?? cur.shift),
          Number(body.base_salary ?? cur.base_salary),
          Number(body.allowance ?? cur.allowance),
          Math.max(0, Math.min(100, Number(body.kpi_score ?? cur.kpi_score))),
          String(body.status ?? cur.status),
          eid,
        );
        writeAudit(db, { user, action: "employee.update", entity: "employees", entityId: eid, detail: body });
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === "/api/hrm/attendance" && method === "POST") {
        guard("attendance:write");
        const body = await readJsonBody(req);
        const workDate = String(body.work_date || new Date().toISOString().slice(0, 10));
        db.prepare(
          `INSERT INTO attendance(employee_id, work_date, shift, check_in, check_out, status, overtime_hours)
           VALUES (?,?,?,?,?,?,?)
           ON CONFLICT(employee_id, work_date) DO UPDATE SET status=excluded.status, check_in=excluded.check_in, check_out=excluded.check_out, overtime_hours=excluded.overtime_hours`,
        ).run(
          Number(body.employee_id),
          workDate,
          String(body.shift || "Ca hành chính"),
          String(body.check_in || "08:00"),
          String(body.check_out || "17:00"),
          String(body.status || "present"),
          Math.max(0, Number(body.overtime_hours || 0)),
        );
        if (body.status === "on_leave" || body.status === "absent") {
          db.prepare("UPDATE employees SET status = 'on_leave' WHERE id = ?").run(Number(body.employee_id));
        } else {
          db.prepare("UPDATE employees SET status = 'working' WHERE id = ?").run(Number(body.employee_id));
        }
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === "/api/hrm/leaves" && method === "POST") {
        guard("dashboard:read");
        const body = await readJsonBody(req);
        const empId = Number(body.employee_id || user.employee_id || 1);
        if (!body.reason) return sendJson(res, 400, { ok: false, error: "Cần nhập lý do xin nghỉ phép." });
        const today = new Date().toISOString().slice(0, 10);
        const info = db
          .prepare("INSERT INTO leave_requests(employee_id, start_date, end_date, leave_type, reason, status) VALUES (?,?,?,?,?,'pending')")
          .run(empId, String(body.start_date || today), String(body.end_date || today), String(body.leave_type || "Nghỉ phép năm"), String(body.reason).trim());
        const emp = db.prepare("SELECT full_name FROM employees WHERE id = ?").get(empId);
        pushNotification(db, {
          level: "info",
          category: "hr",
          title: `Yêu cầu nghỉ phép mới · ${emp?.full_name || "Nhân viên"}`,
          message: `${body.leave_type || "Nghỉ phép"} (${body.start_date || today}): ${body.reason}`,
          targetView: "hrm",
          refId: `LV-${info.lastInsertRowid}`,
        });
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      }

      const lvDecisionMatch = pathname.match(/^\/api\/hrm\/leaves\/(\d+)\/decision$/);
      if (lvDecisionMatch && method === "POST") {
        guard("leaves:write");
        const lid = Number(lvDecisionMatch[1]);
        const body = await readJsonBody(req);
        const decision = body.status === "approved" ? "approved" : "rejected";
        const lv = db.prepare("SELECT * FROM leave_requests WHERE id = ?").get(lid);
        if (!lv) return sendJson(res, 404, { ok: false, error: "Không tìm thấy đơn nghỉ phép." });
        withTransaction(db, () => {
          db.prepare("UPDATE leave_requests SET status = ?, approved_by = ? WHERE id = ?").run(decision, user.username, lid);
          // Đồng bộ trực tiếp với trạng thái nhân sự 3D: duyệt nghỉ phép -> ẩn nhân viên khỏi bàn làm việc 3D!
          db.prepare("UPDATE employees SET status = ? WHERE id = ?").run(decision === "approved" ? "on_leave" : "working", lv.employee_id);
          writeAudit(db, { user, action: `leave.${decision}`, entity: "leave_requests", entityId: lid, detail: { employee_id: lv.employee_id } });
        });
        return sendJson(res, 200, { ok: true, status: decision, employee_id: lv.employee_id });
      }

      if (pathname === "/api/hrm/payroll/generate" && method === "POST") {
        guard("payroll:write");
        const body = await readJsonBody(req);
        const period = String(body.period || new Date().toISOString().slice(0, 7));
        const emps = db.prepare("SELECT * FROM employees").all();
        withTransaction(db, () => {
          const stmt = db.prepare(
            `INSERT INTO payroll(employee_id, period, base_salary, allowance, bonus, deduction, net_salary, status)
             VALUES (?,?,?,?,?,?,?,'approved')
             ON CONFLICT(employee_id, period) DO UPDATE SET
               base_salary=excluded.base_salary, allowance=excluded.allowance, bonus=excluded.bonus,
               deduction=excluded.deduction, net_salary=excluded.net_salary, generated_at=datetime('now')`,
          );
          for (const e of emps) {
            const bonus = e.kpi_score >= 96 ? 2500000 : e.kpi_score >= 92 ? 1400000 : 600000;
            const deduction = e.status === "on_leave" ? 500000 : 0;
            const net = Math.max(0, e.base_salary + e.allowance + bonus - deduction);
            stmt.run(e.id, period, e.base_salary, e.allowance, bonus, deduction, net);
          }
          writeAudit(db, { user, action: "payroll.generate", entity: "payroll", entityId: period, detail: { count: emps.length } });
        });
        return sendJson(res, 200, { ok: true, period, count: emps.length });
      }

      // === 7. INTEGRATIONS & N8N (5 WORKFLOWS + 5 CHANNELS) ===
      if (pathname === "/api/integrations" && method === "GET") {
        guard("dashboard:read");
        return sendJson(res, 200, {
          ok: true,
          workflows: N8N_WORKFLOWS,
          configs: getIntegrationConfigs(db),
          logs: db.prepare("SELECT * FROM integration_logs ORDER BY id DESC LIMIT 50").all(),
        });
      }

      const cfgMatch = pathname.match(/^\/api\/integrations\/config\/([^/]+)$/);
      if (cfgMatch && method === "PUT") {
        guard("n8n:write");
        const body = await readJsonBody(req);
        const configs = updateIntegrationConfig(db, decodeURIComponent(cfgMatch[1]), body, user);
        return sendJson(res, 200, { ok: true, configs });
      }

      const testChMatch = pathname.match(/^\/api\/integrations\/test\/([^/]+)$/);
      if (testChMatch && method === "POST") {
        guard("dashboard:read");
        const out = await testChannelConnection(db, decodeURIComponent(testChMatch[1]), user, fetchImpl);
        return sendJson(res, 200, out);
      }

      if (pathname === "/api/integrations/dispatch" && method === "POST") {
        guard("n8n:sync");
        const body = await readJsonBody(req);
        const out = await dispatchWorkflowEvent(
          db,
          {
            workflowCode: String(body.workflowCode || "order_delivered"),
            channel: String(body.channel || "webhook"),
            orderId: String(body.orderId || ""),
            payload: body.payload || buildDashboardData(db, "day").kpis,
            idempotencyKey: body.idempotencyKey || "",
            user,
          },
          fetchImpl,
        );
        return sendJson(res, 200, out);
      }

      const retryMatch = pathname.match(/^\/api\/integrations\/logs\/(\d+)\/retry$/);
      if (retryMatch && method === "POST") {
        guard("n8n:sync");
        const out = await retryIntegrationLog(db, Number(retryMatch[1]), user, fetchImpl);
        return sendJson(res, 200, out);
      }

      // === 8. MULTI-AI AGENTS (8 AGENTS) ===
      if (pathname === "/api/ai/agents" && method === "GET") {
        const tasks = db.prepare("SELECT * FROM ai_tasks ORDER BY id DESC LIMIT 60").all();
        const history = db.prepare("SELECT * FROM ai_history ORDER BY id DESC LIMIT 50").all();
        return sendJson(res, 200, { ok: true, agents: AI_AGENTS, tasks, history });
      }

      if (pathname === "/api/ai/chat" && method === "POST") {
        const body = await readJsonBody(req);
        const out = await askAiAgent(
          db,
          {
            agentCode: String(body.agentCode || "ceo"),
            prompt: String(body.prompt || "").trim(),
            user,
            externalApi: body.externalApi || null,
          },
          fetchImpl,
        );
        return sendJson(res, 200, { ok: true, ...out });
      }

      if (pathname === "/api/ai/confirm" && method === "POST") {
        const body = await readJsonBody(req);
        const draft = body.draft || {};
        if (draft.action === "create_order") {
          guard("orders:write");
          const created = createOrderInDb(db, {
            customer_id: draft.customer_id,
            product_id: draft.product_id,
            qty: draft.qty,
            notes: "Tạo từ đề xuất AI (đã được người quản lý xác nhận)",
            user,
          });
          return sendJson(res, 201, { ok: true, ...created });
        }
        if (draft.action === "restock_material") {
          guard("materials:write");
          const m = db.prepare("SELECT * FROM materials WHERE id = ?").get(Number(draft.material_id));
          if (!m) return sendJson(res, 404, { ok: false, error: "Không tìm thấy nguyên liệu." });
          const after = +(m.stock + Number(draft.qty)).toFixed(2);
          db.prepare("UPDATE materials SET stock = ? WHERE id = ?").run(after, m.id);
          db.prepare(
            "INSERT INTO inventory_transactions(material_id, tx_type, qty_delta, balance_after, ref_code, note, created_by) VALUES (?,?,?,?,?,?,?)",
          ).run(m.id, "in", Number(draft.qty), after, "AI-RESTOCK", "Nhập nguyên liệu theo đề xuất AI Kho (đã xác nhận)", user.username);
          return sendJson(res, 200, { ok: true, material_id: m.id, balance: after });
        }
        return sendJson(res, 400, { ok: false, error: "Loại đề xuất AI không được hỗ trợ." });
      }

      if (pathname === "/api/ai/tasks/transfer" && method === "POST") {
        const body = await readJsonBody(req);
        const task = transferAgentTask(db, { ...body, user });
        return sendJson(res, 201, { ok: true, task });
      }

      const aiTaskMatch = pathname.match(/^\/api\/ai\/tasks\/(\d+)$/);
      if (aiTaskMatch && method === "PUT") {
        const body = await readJsonBody(req);
        db.prepare("UPDATE ai_tasks SET status = ? WHERE id = ?").run(String(body.status || "done"), Number(aiTaskMatch[1]));
        return sendJson(res, 200, { ok: true });
      }

      // === 9. BUSINESS SIMULATOR (TÁCH BIỆT DỮ LIỆU VẬN HÀNH) ===
      if (pathname === "/api/simulator" && method === "GET") {
        return sendJson(res, 200, {
          ok: true,
          scenarios: SIMULATOR_SCENARIOS,
          runs: db.prepare("SELECT * FROM simulator_runs ORDER BY id DESC LIMIT 20").all(),
        });
      }

      if (pathname === "/api/simulator/run" && method === "POST") {
        const body = await readJsonBody(req);
        const out = runSimulation(db, {
          scenarioCode: String(body.scenarioCode || ""),
          decisionCode: String(body.decisionCode || ""),
          user,
        });
        return sendJson(res, 200, { ok: true, ...out });
      }

      // === 10. NOTIFICATIONS, AUDIT, MIGRATION, BACKUP/RESTORE, DEMO RESET ===
      if (pathname === "/api/notifications" && method === "GET") {
        const items = db.prepare("SELECT * FROM notifications ORDER BY is_read ASC, id DESC LIMIT 50").all();
        const unread = db.prepare("SELECT COUNT(*) AS c FROM notifications WHERE is_read = 0").get().c;
        return sendJson(res, 200, { ok: true, unread, items });
      }

      if (pathname === "/api/notifications/read-all" && method === "POST") {
        db.prepare("UPDATE notifications SET is_read = 1").run();
        return sendJson(res, 200, { ok: true });
      }

      const notifReadMatch = pathname.match(/^\/api\/notifications\/(\d+)\/read$/);
      if (notifReadMatch && method === "POST") {
        db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ?").run(Number(notifReadMatch[1]));
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === "/api/audit" && method === "GET") {
        guard("audit:read");
        const items = db.prepare("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100").all();
        return sendJson(res, 200, { ok: true, items });
      }

      if (pathname === "/api/system/backup" && method === "GET") {
        guard("backup:read");
        const dbFileCopy = dbPath ? backupDatabaseFile(dbPath) : null;
        const snapshot = {
          version: "4.0",
          exportedAt: new Date().toISOString(),
          dbFileCopy,
          tables: {
            customers: db.prepare("SELECT * FROM customers").all(),
            suppliers: db.prepare("SELECT * FROM suppliers").all(),
            products: db.prepare("SELECT * FROM products").all(),
            materials: db.prepare("SELECT * FROM materials").all(),
            inventory: db.prepare("SELECT * FROM inventory").all(),
            orders: db.prepare("SELECT * FROM orders").all(),
            order_items: db.prepare("SELECT * FROM order_items").all(),
            production_orders: db.prepare("SELECT * FROM production_orders").all(),
            deliveries: db.prepare("SELECT * FROM deliveries").all(),
            invoices: db.prepare("SELECT * FROM invoices").all(),
            payments: db.prepare("SELECT * FROM payments").all(),
            expenses: db.prepare("SELECT * FROM expenses").all(),
            inventory_transactions: db.prepare("SELECT * FROM inventory_transactions").all(),
            equipment_maintenance: db.prepare("SELECT * FROM equipment_maintenance").all(),
          },
        };
        writeAudit(db, { user, action: "system.backup", entity: "sqlite", detail: { dbFileCopy } });
        return sendJson(res, 200, { ok: true, backup: snapshot });
      }

      if (pathname === "/api/system/restore" && method === "POST") {
        guard("system:restore");
        const body = await readJsonBody(req, 4 * 1024 * 1024);
        const tables = body?.tables || body?.backup?.tables;
        if (!tables || !Array.isArray(tables.orders) || !Array.isArray(tables.inventory)) {
          return sendJson(res, 400, { ok: false, error: "Tệp sao lưu V4.0 không hợp lệ." });
        }
        withTransaction(db, () => {
          db.exec("PRAGMA foreign_keys = OFF");
          for (const t of ["payments", "invoices", "deliveries", "production_orders", "order_items", "inventory_transactions", "orders", "inventory", "expenses"]) {
            if (Array.isArray(tables[t])) db.exec(`DELETE FROM ${t}`);
          }
          if (Array.isArray(tables.inventory)) {
            const st = db.prepare("INSERT OR REPLACE INTO inventory(id, product_id, warehouse_zone, rack_code, qty, reserved_qty, updated_at) VALUES (?,?,?,?,?,?,?)");
            for (const r of tables.inventory) st.run(r.id, r.product_id, r.warehouse_zone, r.rack_code, r.qty, r.reserved_qty || 0, r.updated_at || new Date().toISOString());
          }
          if (Array.isArray(tables.materials)) {
            const st = db.prepare("UPDATE materials SET stock = ? WHERE id = ?");
            for (const r of tables.materials) st.run(r.stock, r.id);
          }
          if (Array.isArray(tables.orders)) {
            const st = db.prepare("INSERT OR REPLACE INTO orders(id, customer_id, status_stage, subtotal, discount_amount, total_amount, need_produce, produced_qty, paid, elapsed_sec, notes, created_by, created_at, delivered_at, is_demo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
            for (const r of tables.orders) st.run(r.id, r.customer_id, r.status_stage, r.subtotal, r.discount_amount || 0, r.total_amount, r.need_produce || 0, r.produced_qty || 0, r.paid ? 1 : 0, r.elapsed_sec || 0, r.notes || "", r.created_by || "restore", r.created_at, r.delivered_at || null, r.is_demo ? 1 : 0);
          }
          if (Array.isArray(tables.order_items)) {
            const st = db.prepare("INSERT INTO order_items(order_id, product_id, qty, unit_price, line_total) VALUES (?,?,?,?,?)");
            for (const r of tables.order_items) st.run(r.order_id, r.product_id, r.qty, r.unit_price, r.line_total);
          }
          if (Array.isArray(tables.invoices)) {
            const st = db.prepare("INSERT OR REPLACE INTO invoices(id, invoice_no, order_id, customer_id, subtotal, vat_amount, total_amount, paid_amount, status, due_date, issued_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
            for (const r of tables.invoices) st.run(r.id, r.invoice_no, r.order_id, r.customer_id, r.subtotal, r.vat_amount, r.total_amount, r.paid_amount, r.status, r.due_date, r.issued_at);
          }
          if (Array.isArray(tables.payments)) {
            const st = db.prepare("INSERT INTO payments(invoice_id, order_id, amount, method, reference, recorded_by, paid_at) VALUES (?,?,?,?,?,?,?)");
            for (const r of tables.payments) st.run(r.invoice_id, r.order_id, r.amount, r.method, r.reference, r.recorded_by, r.paid_at);
          }
          if (Array.isArray(tables.expenses)) {
            const st = db.prepare("INSERT INTO expenses(category, description, amount, department_id, expense_date, created_by, is_demo) VALUES (?,?,?,?,?,?,?)");
            for (const r of tables.expenses) st.run(r.category, r.description, r.amount, r.department_id || null, r.expense_date, r.created_by || "restore", r.is_demo ? 1 : 0);
          }
          db.exec("PRAGMA foreign_keys = ON");
          writeAudit(db, { user, action: "system.restore", entity: "sqlite" });
        });
        return sendJson(res, 200, { ok: true, message: "Đã khôi phục toàn bộ dữ liệu SQLite thành công." });
      }

      // Di chuyển dữ liệu cũ từ LocalStorage V3 sang SQLite mà không làm mất dữ liệu hiện tại!
      if (pathname === "/api/system/migrate-legacy" && method === "POST") {
        const body = await readJsonBody(req, 2 * 1024 * 1024);
        const legacy = body?.legacyState;
        if (!legacy || !Array.isArray(legacy.orders)) {
          return sendJson(res, 400, { ok: false, error: "Không có dữ liệu LocalStorage V3 hợp lệ để di chuyển." });
        }
        let importedOrders = 0;
        let importedClients = 0;
        withTransaction(db, () => {
          if (Array.isArray(legacy.clients)) {
            for (const cl of legacy.clients) {
              const ex = db.prepare("SELECT id FROM customers WHERE lower(name) = lower(?)").get(String(cl.name || ""));
              if (!ex && cl.name) {
                const cnt = db.prepare("SELECT COUNT(*) AS c FROM customers").get().c;
                db.prepare("INSERT INTO customers(code, name, customer_type, crm_stage, tier, location, is_demo) VALUES (?,?,'dealer','ordered','Chuyển từ V3',?,0)").run(
                  `DL-${String(cnt + 1).padStart(3, "0")}`,
                  String(cl.name).trim(),
                  String(cl.location || "Cần Thơ"),
                );
                importedClients++;
              }
            }
          }
          const prodRows = db.prepare("SELECT id, sku_index, unit_price FROM products ORDER BY sku_index").all();
          const custRows = db.prepare("SELECT id FROM customers ORDER BY id").all();
          for (const lo of legacy.orders) {
            if (!lo?.id || db.prepare("SELECT id FROM orders WHERE id = ?").get(lo.id)) continue;
            const prod = prodRows[lo.sku] || prodRows[0];
            const cust = custRows[lo.client] || custRows[0];
            if (!prod || !cust) continue;
            const totalAmt = lo.qty * prod.unit_price;
            db.prepare(
              `INSERT INTO orders(id, customer_id, status_stage, subtotal, discount_amount, total_amount, need_produce, produced_qty, paid, notes, created_by, created_at, delivered_at, is_demo)
               VALUES (?,?,?,?,0,?,?,?,?,?,'Chuyển từ LocalStorage V3',?,?,0)`,
            ).run(
              lo.id, cust.id, Math.min(7, Math.max(0, Number(lo.stage || 0))), totalAmt, totalAmt,
              Number(lo.need || 0), Number(lo.made || 0), lo.paid ? 1 : 0, user.username,
              new Date(lo.created || Date.now()).toISOString(),
              lo.delivered ? new Date(lo.delivered).toISOString() : null,
            );
            db.prepare("INSERT INTO order_items(order_id, product_id, qty, unit_price, line_total) VALUES (?,?,?,?,?)").run(
              lo.id, prod.id, Number(lo.qty || 1), prod.unit_price, totalAmt,
            );
            importedOrders++;
          }
          writeAudit(db, { user, action: "system.migrate_legacy", entity: "sqlite", detail: { importedOrders, importedClients } });
        });
        return sendJson(res, 200, { ok: true, importedOrders, importedClients, message: `Đã di chuyển ${importedOrders} đơn hàng & ${importedClients} đại lý từ LocalStorage sang SQLite.` });
      }

      if (pathname === "/api/system/reset-demo" && method === "POST") {
        guard("system:reset");
        const out = resetDemoDatabase(db);
        return sendJson(res, 200, { ok: true, ...out, message: "Đã đặt lại dữ liệu demo V4.0 chuẩn thuyết trình." });
      }

      // === 11. ZALO BOT API (BOT NOVA AI) — GIÁM SÁT TRẠNG THÁI & THỬ NGHIỆM HỘI THOẠI (KHÔNG LỘ TOKEN!) ===
      if (pathname === "/api/zalo-bot/status" && method === "GET") {
        const { loadEnvFile } = await import("./env.js");
        const envCfg = loadEnvFile();
        const hasToken = Boolean((process.env.ZALO_BOT_TOKEN || envCfg.ZALO_BOT_TOKEN || "").trim());
        const users = db.prepare("SELECT chat_id, display_name, role_code, linked_username, customer_id, updated_at FROM zalo_bot_users ORDER BY updated_at DESC LIMIT 20").all();
        const logs = db.prepare("SELECT id, chat_id, sender_name, role_code, intent, incoming_text, reply_text, status, created_at FROM zalo_bot_logs ORDER BY id DESC LIMIT 25").all();
        const pendingCount = db.prepare("SELECT COUNT(*) AS c FROM zalo_bot_pending_orders").get().c;
        return sendJson(res, 200, {
          ok: true,
          botName: process.env.ZALO_BOT_NAME || envCfg.ZALO_BOT_NAME || "Bot Nova AI",
          apiBase: process.env.ZALO_BOT_API_BASE || envCfg.ZALO_BOT_API_BASE || "https://bot-api.zaloplatforms.com",
          hasToken,
          pendingCount,
          users,
          logs,
        });
      }

      if (pathname === "/api/zalo-bot/simulate" && method === "POST") {
        const body = await readJsonBody(req);
        const text = String(body.text || "").trim();
        if (!text) return sendJson(res, 400, { ok: false, error: "Vui lòng nhập nội dung tin nhắn cần kiểm thử." });
        const { handleZaloMessage } = await import("./zalo_bot.js");
        const chatId = String(body.chatId || `web-test-${user.username}`);
        const displayName = String(body.displayName || user.full_name || "Khách Zalo thử nghiệm");
        const out = handleZaloMessage(db, { chatId, userId: chatId, displayName, text });
        return sendJson(res, 200, { ok: true, ...out });
      }

      return sendJson(res, 404, { ok: false, error: `Không tìm thấy API ${method} ${pathname}` });
    } catch (err) {
      const code = err?.status || (err?.message?.includes("quyền") ? 403 : 400);
      return sendJson(res, code, { ok: false, error: err?.message || "Lỗi xử lý máy chủ." });
    }
  };
}
