// Trình kết nối Zalo Bot API chính thức (https://bot-api.zaloplatforms.com)
// Hỗ trợ đầy đủ: getMe, getUpdates (long-polling, xử lý 408 timeout chuẩn & hỗ trợ cả result object/array) và sendMessage (tự chia đoạn <= 1900 ký tự).
// Tuyệt đối không ghi hoặc làm lộ BOT_TOKEN trong bất kỳ thông báo lỗi hay log nào.
import { redactSecrets } from "./env.js";

export const DEFAULT_ZALO_API_BASE = "https://bot-api.zaloplatforms.com";
const MAX_ZALO_TEXT_LEN = 1900;

export function splitZaloMessage(text, maxLen = MAX_ZALO_TEXT_LEN) {
  const clean = String(text || "").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const lines = clean.split("\n");
  const chunks = [];
  let buf = "";
  for (const line of lines) {
    if (line.length > maxLen) {
      if (buf) {
        chunks.push(buf.trim());
        buf = "";
      }
      for (let i = 0; i < line.length; i += maxLen) {
        chunks.push(line.slice(i, i + maxLen));
      }
      continue;
    }
    const next = buf ? `${buf}\n${line}` : line;
    if (next.length <= maxLen) {
      buf = next;
    } else {
      if (buf) chunks.push(buf.trim());
      buf = line;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks;
}

export function extractTextMessage(update) {
  if (!update || typeof update !== "object") return null;
  const eventName = String(update.event_name || "");
  const msg = update.message || update.data?.message || null;
  if (!msg || typeof msg !== "object") return null;
  if (msg.from?.is_bot) return null;

  const chatId = String(msg.chat?.id || msg.from?.id || "").trim();
  const userId = String(msg.from?.id || chatId).trim();
  const displayName = String(msg.from?.display_name || msg.from?.name || "Khách Zalo").trim();
  const text = typeof msg.text === "string" ? msg.text.trim() : "";
  if (!chatId || !text) return null;

  const updateId = update.update_id != null ? update.update_id : null;
  const messageId = String(
    msg.message_id || (updateId != null ? `upd-${updateId}` : `${chatId}-${msg.date || Date.now()}`),
  );

  return {
    updateId,
    messageId,
    eventName: eventName || "message.text.received",
    chatId,
    userId,
    chatType: String(msg.chat?.chat_type || "PRIVATE"),
    displayName,
    text,
    date: Number(msg.date || Date.now()),
  };
}

export function createZaloBotClient({
  token = "",
  apiBase = DEFAULT_ZALO_API_BASE,
  fetchImpl = fetch,
  pollTimeoutSec = 30,
} = {}) {
  const cleanToken = String(token || "").trim();
  const cleanBase = String(apiBase || DEFAULT_ZALO_API_BASE).replace(/\/+$/, "");
  const defaultPollSec = Math.max(5, Math.min(50, Number(pollTimeoutSec) || 30));

  function buildEndpoint(methodName) {
    if (!cleanToken) {
      throw new Error("Chưa cấu hình ZALO_BOT_TOKEN trong tệp .env.");
    }
    return `${cleanBase}/bot${cleanToken}/${methodName}`;
  }

  async function callApi(methodName, payload = {}, { timeoutMs = 15000, allow408 = false } = {}) {
    const url = buildEndpoint(methodName);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const rawText = await res.text();
      let data = null;
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { ok: false, description: rawText.slice(0, 240) };
      }

      if (allow408 && (res.status === 408 || data?.error_code === 408)) {
        return { ok: true, timedOut: true, httpStatus: 408, result: null };
      }

      if (!res.ok || data?.ok === false) {
        const errCode = data?.error_code || res.status;
        const desc = redactSecrets(data?.description || data?.message || `HTTP ${res.status}`, [cleanToken]);
        const err = new Error(`Zalo Bot API [${methodName}] lỗi (${errCode}): ${desc}`);
        err.code = errCode;
        err.httpStatus = res.status;
        throw err;
      }

      return { ok: true, timedOut: false, httpStatus: res.status, result: data?.result ?? null };
    } catch (err) {
      if (allow408 && (err?.name === "AbortError" || String(err?.message || "").includes("408"))) {
        return { ok: true, timedOut: true, httpStatus: 408, result: null };
      }
      const safeErr = new Error(redactSecrets(err?.message || String(err), [cleanToken]));
      safeErr.code = err?.code || 0;
      safeErr.httpStatus = err?.httpStatus || 0;
      throw safeErr;
    } finally {
      clearTimeout(timer);
    }
  }

  async function getMe() {
    return callApi("getMe", {}, { timeoutMs: 12000 });
  }

  async function getUpdates({ offset = null, timeout = defaultPollSec } = {}) {
    const waitSec = Math.max(1, Math.min(50, Number(timeout) || defaultPollSec));
    const body = { timeout: waitSec };
    if (offset != null) body.offset = offset;

    // Client timeout luôn lớn hơn server timeout + 12s để không tự cắt kết nối long-polling sớm!
    const res = await callApi("getUpdates", body, {
      timeoutMs: (waitSec + 12) * 1000,
      allow408: true,
    });

    if (res.timedOut || !res.result) {
      return { ok: true, timedOut: !!res.timedOut, updates: [], nextOffset: offset };
    }

    // Zalo Bot API chính thức trả result là 1 object đơn (hoặc mảng trên một số phiên bản/proxy) -> chuẩn hóa cả hai!
    const rawList = Array.isArray(res.result) ? res.result : [res.result];
    const updates = rawList.filter((item) => item && typeof item === "object");

    let nextOffset = offset;
    for (const u of updates) {
      if (typeof u.update_id === "number" && Number.isFinite(u.update_id)) {
        nextOffset = Math.max(nextOffset ?? 0, u.update_id + 1);
      }
    }

    return { ok: true, timedOut: false, updates, nextOffset };
  }

  async function sendMessage(chatId, text, { parseMode = "" } = {}) {
    const targetChat = String(chatId || "").trim();
    if (!targetChat) throw new Error("Thiếu chat_id người nhận.");
    const chunks = splitZaloMessage(text);
    if (!chunks.length) return { ok: true, sentCount: 0, results: [] };

    const results = [];
    for (const chunk of chunks) {
      const payload = { chat_id: targetChat, text: chunk };
      if (parseMode) payload.parse_mode = parseMode;
      const out = await callApi("sendMessage", payload, { timeoutMs: 15000 });
      results.push(out.result);
    }
    return { ok: true, sentCount: results.length, results };
  }

  return {
    getMe,
    getUpdates,
    sendMessage,
    hasToken: () => Boolean(cleanToken),
    getApiBase: () => cleanBase,
  };
}
