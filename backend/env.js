// Bộ đọc tệp .env nhẹ, không phụ thuộc thư viện ngoài và KHÔNG bao giờ in lộ Token ra log.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export function parseEnvContent(text) {
  const result = {};
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
      (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

export function loadEnvFile(filePath = resolve(process.cwd(), ".env"), { override = false } = {}) {
  if (!existsSync(filePath)) return {};
  const parsed = parseEnvContent(readFileSync(filePath, "utf8"));
  for (const [k, v] of Object.entries(parsed)) {
    if (override || process.env[k] === undefined || process.env[k] === "") {
      process.env[k] = v;
    }
  }
  return parsed;
}

// Che toàn bộ Bot Token trong chuỗi log / thông báo lỗi để tuyệt đối không làm rò rỉ token
export function redactSecrets(input, secrets = []) {
  let text = String(input ?? "");
  text = text.replace(/\/bot[^/\s?#]+/gi, "/bot***REDACTED***");
  for (const sec of secrets) {
    if (sec && sec.length >= 6) {
      text = text.split(sec).join("***REDACTED***");
    }
  }
  return text;
}
