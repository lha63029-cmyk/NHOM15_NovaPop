// Trình khởi chạy độc lập cho Bot Nova AI (Zalo Bot API chính thức: getUpdates + sendMessage)
// Dùng chung CSDL SQLite (data/novapop.db, chế độ WAL) với máy chủ Văn phòng AI 3D NovaPop (server.mjs).
import { resolve } from "node:path";
import { loadEnvFile, redactSecrets } from "./backend/env.js";
import { createDatabase, DEFAULT_DB_PATH } from "./backend/db.js";
import { startZaloBotPolling, DEFAULT_BOT_NAME } from "./backend/zalo_bot.js";

const envPath = resolve(process.cwd(), ".env");
loadEnvFile(envPath);

const botName = process.env.ZALO_BOT_NAME || DEFAULT_BOT_NAME;
const token = (process.env.ZALO_BOT_TOKEN || "").trim();
const apiBase = (process.env.ZALO_BOT_API_BASE || "https://bot-api.zaloplatforms.com").trim();
const pollTimeoutSec = Number(process.env.ZALO_POLL_TIMEOUT_SEC || 30);
const dbPath = (process.env.NOVAPOP_DB_PATH || "").trim() || DEFAULT_DB_PATH;

console.log("===================================================================");
console.log(`  ${botName.toUpperCase()} — ZALO BOT API CHÍNH THỨC (NOVAPOP V4.0)`);
console.log("  Tích hợp trực tiếp SQLite ERP · CRM · Phân quyền · Xác nhận đơn");
console.log("===================================================================");

if (!token) {
  console.error("");
  console.error("[!] CHƯA NHẬP BOT TOKEN TRONG TỆP .env!");
  console.error(`    Đường dẫn tệp: ${envPath}`);
  console.error("    Cách xử lý:");
  console.error("    1. Mở tệp .env trong thư mục NovaPop-AI bằng Notepad.");
  console.error("    2. Dán Bot Token của bạn vào dòng: ZALO_BOT_TOKEN=<dán_token_ở_đây>");
  console.error("    3. Lưu lại tệp .env rồi chạy lại CHAY_BOT_ZALO.cmd.");
  console.error("");
  process.exit(1);
}

const db = createDatabase(dbPath);
console.log(`[${botName}] Đã kết nối CSDL SQLite: ${dbPath}`);
console.log(`[${botName}] Máy chủ Zalo Bot API: ${apiBase} (Token đã được nạp an toàn từ .env)`);

const runner = startZaloBotPolling({
  db,
  token,
  botName,
  apiBase,
  pollTimeoutSec,
  adminIdsRaw: process.env.ZALO_ADMIN_IDS || "",
  staffIdsRaw: process.env.ZALO_STAFF_IDS || "",
});

const shutdown = (sig) => {
  console.log(`\n[${botName}] Nhận tín hiệu ${sig}, đang dừng Bot an toàn...`);
  runner.stop();
  try {
    db.close();
  } catch {}
  process.exit(0);
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

runner.start().catch((err) => {
  console.error(`[${botName}] Dừng do lỗi: ${redactSecrets(err?.message || String(err), [token])}`);
  try {
    db.close();
  } catch {}
  process.exit(1);
});
