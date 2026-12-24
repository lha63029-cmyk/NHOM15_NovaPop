// Mô-đun Hội nhập phần mềm & Tự động hóa n8n (5 Workflow chuẩn + 5 Kênh tùy chọn + Chống trùng lặp + Thử lại).
// Nguyên tắc nghiêm ngặt: KHÔNG báo thành công khi chưa nhận được phản hồi thực; KHÔNG gửi người thật khi kiểm thử (safe_mode).
import { createHash } from "node:crypto";
import { writeAudit, pushNotification } from "./db.js";

export const N8N_WORKFLOWS = [
  {
    code: "order_created",
    name: "Workflow 1 · Tiếp nhận đơn hàng mới",
    path: "novapop-don-hang-moi",
    file: "n8n/01_tiep_nhan_don_hang.json",
    description: "Kích hoạt khi Kinh doanh tạo đơn hàng mới: kiểm tra tồn kho, thông báo kho/SX & ghi Google Sheets.",
  },
  {
    code: "low_stock_alert",
    name: "Workflow 2 · Cảnh báo tồn kho thấp",
    path: "novapop-canh-bao-ton-kho",
    file: "n8n/02_canh_bao_ton_kho.json",
    description: "Kích hoạt khi thành phẩm Khu D hoặc nguyên liệu BOM Khu C xuống dưới ngưỡng an toàn.",
  },
  {
    code: "order_delivered",
    name: "Workflow 3 · Thông báo giao hàng thành công",
    path: "novapop-giao-hang",
    file: "n8n/03_thong_bao_giao_hang.json",
    description: "Kế thừa & nâng cấp /api/n8n V3: xác nhận giao hàng, phân nhánh hạch toán Đã thu / Công nợ.",
  },
  {
    code: "debt_reminder",
    name: "Workflow 4 · Nhắc nhở công nợ đến hạn",
    path: "novapop-nhac-cong-no",
    file: "n8n/04_nhac_nho_cong_no.json",
    description: "Tổng hợp các hóa đơn chưa thanh toán / quá hạn gửi kế toán và kênh chăm sóc đại lý.",
  },
  {
    code: "daily_revenue_summary",
    name: "Workflow 5 · Tổng hợp báo cáo doanh thu cuối ngày",
    path: "novapop-bao-cao-ngay",
    file: "n8n/05_bao_cao_cuoi_ngay.json",
    description: "Tổng hợp doanh thu, chi phí, lợi nhuận, công nợ và sản lượng cuối ngày gửi Ban Giám đốc.",
  },
];

export function makeIdempotencyKey(workflowCode, orderId = "", payload = {}) {
  const digest = createHash("sha256")
    .update(`${workflowCode}|${orderId}|${JSON.stringify(payload)}`)
    .digest("hex")
    .slice(0, 20);
  return `${workflowCode}:${orderId || "batch"}:${digest}`;
}

export function getIntegrationConfigs(db) {
  return db
    .prepare(
      "SELECT channel, display_name, enabled, endpoint_url, has_secret, safe_mode, updated_at FROM integration_configs ORDER BY channel",
    )
    .all()
    .map((r) => ({
      ...r,
      enabled: Boolean(r.enabled),
      has_secret: Boolean(r.has_secret),
      safe_mode: Boolean(r.safe_mode),
    }));
}

export function updateIntegrationConfig(db, channel, body, user) {
  const existing = db.prepare("SELECT * FROM integration_configs WHERE channel = ?").get(channel);
  if (!existing) throw new Error("Kênh hội nhập không hợp lệ.");
  const enabled = body.enabled ? 1 : 0;
  const safeMode = body.safe_mode === false ? 0 : 1;
  const endpointUrl = String(body.endpoint_url ?? existing.endpoint_url ?? "").trim();
  if (endpointUrl && !/^https?:\/\/.+/.test(endpointUrl)) {
    throw new Error("URL Webhook phải bắt đầu bằng http:// hoặc https://");
  }
  const hasNewSecret = typeof body.secret_value === "string" && body.secret_value.trim().length > 0;
  db.prepare(
    `UPDATE integration_configs
     SET enabled = ?, endpoint_url = ?, safe_mode = ?,
         has_secret = CASE WHEN ? = 1 THEN 1 ELSE has_secret END,
         secret_value = CASE WHEN ? = 1 THEN ? ELSE secret_value END,
         updated_at = datetime('now')
     WHERE channel = ?`,
  ).run(enabled, endpointUrl, safeMode, hasNewSecret ? 1 : 0, hasNewSecret ? 1 : 0, hasNewSecret ? body.secret_value.trim() : "", channel);

  writeAudit(db, {
    user,
    action: "integration.config_update",
    entity: "integration_configs",
    entityId: channel,
    detail: { enabled: Boolean(enabled), endpointUrl, safe_mode: Boolean(safeMode), secretUpdated: hasNewSecret },
  });
  return getIntegrationConfigs(db);
}

export async function testChannelConnection(db, channel, user, fetchImpl = fetch) {
  const cfg = db.prepare("SELECT * FROM integration_configs WHERE channel = ?").get(channel);
  if (!cfg) throw new Error("Không tìm thấy kênh hội nhập.");
  if (!cfg.endpoint_url) {
    return {
      ok: false,
      channel,
      http_status: 0,
      message: "Chưa cấu hình URL Webhook cho kênh này.",
      tested_at: new Date().toISOString(),
    };
  }
  const payload = {
    event: "novapop.connection_test",
    channel,
    safe_mode: Boolean(cfg.safe_mode),
    dry_run: true,
    note: "Kiểm tra kết nối kỹ thuật từ NovaPop V4.0 — KHÔNG gửi tới người nhận thực.",
    testedAt: new Date().toISOString(),
  };
  try {
    const headers = { "Content-Type": "application/json", "X-NovaPop-Safe-Mode": cfg.safe_mode ? "1" : "0" };
    if (cfg.secret_value) headers["X-NovaPop-Secret"] = cfg.secret_value;
    const res = await fetchImpl(cfg.endpoint_url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      headers,
      body: JSON.stringify(payload),
    });
    const text = (await res.text()).slice(0, 280);
    const ok = res.ok;
    writeAudit(db, {
      user,
      action: "integration.test_connection",
      entity: "integration_configs",
      entityId: channel,
      detail: { ok, http_status: res.status },
    });
    return {
      ok,
      channel,
      http_status: res.status,
      message: ok ? `Kết nối thành công (HTTP ${res.status}).` : `Đầu nhận phản hồi lỗi HTTP ${res.status}.`,
      response_preview: text,
      tested_at: new Date().toISOString(),
    };
  } catch (err) {
    const msg = `Không kết nối được tới ${cfg.endpoint_url} (${err?.cause?.code || err?.name || "ECONNREFUSED"}). Kiểm tra n8n cổng 5678.`;
    writeAudit(db, {
      user,
      action: "integration.test_connection",
      entity: "integration_configs",
      entityId: channel,
      detail: { ok: false, error: msg },
    });
    return {
      ok: false,
      channel,
      http_status: 0,
      message: msg,
      tested_at: new Date().toISOString(),
    };
  }
}

export async function dispatchWorkflowEvent(
  db,
  { workflowCode, channel = "webhook", orderId = "", payload = {}, idempotencyKey = "", user = null },
  fetchImpl = fetch,
) {
  const wf = N8N_WORKFLOWS.find((w) => w.code === workflowCode);
  if (!wf) throw new Error("Workflow n8n không hợp lệ.");

  const cfg = db.prepare("SELECT * FROM integration_configs WHERE channel = ?").get(channel);
  const targetUrl =
    cfg?.endpoint_url && channel !== "webhook"
      ? cfg.endpoint_url
      : `http://127.0.0.1:5678/webhook/${wf.path}`;
  const safeMode = cfg ? Boolean(cfg.safe_mode) : true;

  const key = idempotencyKey || makeIdempotencyKey(workflowCode, orderId, payload);
  const existing = db.prepare("SELECT * FROM integration_logs WHERE idempotency_key = ?").get(key);
  if (existing && existing.status === "success") {
    return {
      ok: true,
      deduplicated: true,
      log: existing,
      message: "Sự kiện này đã được xử lý thành công trước đó (chống trùng lặp Idempotency).",
    };
  }

  const enrichedPayload = {
    ...payload,
    workflow: wf.code,
    safe_mode: safeMode,
    dry_run: safeMode,
    idempotency_key: key,
    sentAt: new Date().toISOString(),
  };

  let logId;
  if (existing) {
    logId = existing.id;
    db.prepare(
      "UPDATE integration_logs SET status = 'pending', retry_count = retry_count + 1, updated_at = datetime('now') WHERE id = ?",
    ).run(logId);
  } else {
    const info = db
      .prepare(
        `INSERT INTO integration_logs(idempotency_key, workflow_code, channel, order_id, payload_json, status, http_status, response_text, retry_count)
         VALUES (?,?,?,?,?,'pending',0,'Đang gửi sang n8n...',0)`,
      )
      .run(key, wf.code, channel, String(orderId || ""), JSON.stringify(enrichedPayload));
    logId = Number(info.lastInsertRowid);
  }

  try {
    const headers = {
      "Content-Type": "application/json",
      "X-Idempotency-Key": key,
      "X-NovaPop-Safe-Mode": safeMode ? "1" : "0",
    };
    if (cfg?.secret_value) headers["X-NovaPop-Secret"] = cfg.secret_value;

    const upstream = await fetchImpl(targetUrl, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(5500),
      headers,
      body: JSON.stringify(enrichedPayload),
    });
    const text = (await upstream.text()).slice(0, 500);
    if (!upstream.ok) {
      throw new Error(`HTTP ${upstream.status}: ${text || "Webhook trả về lỗi"}`);
    }
    db.prepare(
      "UPDATE integration_logs SET status = 'success', http_status = ?, response_text = ?, updated_at = datetime('now') WHERE id = ?",
    ).run(upstream.status, text || "OK", logId);

    const updated = db.prepare("SELECT * FROM integration_logs WHERE id = ?").get(logId);
    writeAudit(db, {
      user,
      action: "n8n.dispatch_success",
      entity: "integration_logs",
      entityId: logId,
      detail: { workflow: wf.code, channel, orderId, http_status: upstream.status },
    });
    return { ok: true, deduplicated: false, log: updated, message: `n8n đã xác nhận thành công (HTTP ${upstream.status}).` };
  } catch (err) {
    const errMsg = `Gửi thất bại tới ${targetUrl}: ${err.message || "Mất kết nối n8n"}`;
    db.prepare(
      "UPDATE integration_logs SET status = 'failed', http_status = 502, response_text = ?, updated_at = datetime('now') WHERE id = ?",
    ).run(errMsg, logId);
    const updated = db.prepare("SELECT * FROM integration_logs WHERE id = ?").get(logId);
    pushNotification(db, {
      level: "warning",
      category: "n8n",
      title: `Lỗi đồng bộ ${wf.name}`,
      message: `${errMsg}. Có thể bấm Thử lại trong Nhật ký Hội nhập sau khi bật n8n (:5678).`,
      targetView: "integrations",
      refId: String(logId),
    });
    writeAudit(db, {
      user,
      action: "n8n.dispatch_failed",
      entity: "integration_logs",
      entityId: logId,
      detail: { workflow: wf.code, channel, orderId, error: errMsg },
    });
    return { ok: false, deduplicated: false, log: updated, message: errMsg };
  }
}

export async function retryIntegrationLog(db, logId, user, fetchImpl = fetch) {
  const row = db.prepare("SELECT * FROM integration_logs WHERE id = ?").get(logId);
  if (!row) throw new Error("Không tìm thấy bản ghi nhật ký hội nhập.");
  let payload = {};
  try {
    payload = JSON.parse(row.payload_json || "{}");
  } catch {}
  return dispatchWorkflowEvent(
    db,
    {
      workflowCode: row.workflow_code,
      channel: row.channel,
      orderId: row.order_id,
      payload,
      idempotencyKey: row.idempotency_key,
      user,
    },
    fetchImpl,
  );
}
