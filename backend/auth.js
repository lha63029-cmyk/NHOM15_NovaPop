// Bảo mật, băm mật khẩu (scrypt + salt), quản lý phiên & kiểm tra phân quyền RBAC phía máy chủ.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SESSION_HOURS = 24;

export function hashPassword(plain) {
  if (typeof plain !== "string" || plain.length < 4) {
    throw new Error("Mật khẩu phải có ít nhất 4 ký tự.");
  }
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plain, stored) {
  if (typeof plain !== "string" || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  const derived = scryptSync(plain, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function parseCookies(cookieHeader = "") {
  const out = {};
  for (const part of String(cookieHeader || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function createSession(db, userId) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600 * 1000).toISOString();
  db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();
  db.prepare("INSERT INTO sessions(token, user_id, expires_at) VALUES (?,?,?)").run(token, userId, expiresAt);
  return { token, expiresAt };
}

export function destroySession(db, token) {
  if (!token) return;
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function getSessionUser(db, req) {
  const cookies = parseCookies(req.headers?.cookie || "");
  const headerToken = req.headers?.["x-session-token"] || "";
  const authHeader = req.headers?.authorization || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const token = bearer || headerToken || cookies.novapop_session || "";
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT u.id, u.username, u.full_name, u.email, u.is_active, u.employee_id,
              r.code AS role_code, r.name AS role_name, r.permissions_json,
              s.token, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE s.token = ?`,
    )
    .get(token);

  if (!row || !row.is_active) return null;
  if (Date.parse(row.expires_at) < Date.now()) {
    destroySession(db, token);
    return null;
  }
  let permissions = [];
  try {
    permissions = JSON.parse(row.permissions_json || "[]");
  } catch {}
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    email: row.email,
    employee_id: row.employee_id,
    role_code: row.role_code,
    role_name: row.role_name,
    permissions,
    token: row.token,
    expires_at: row.expires_at,
  };
}

export function hasPermission(user, perm) {
  if (!user) return false;
  if (user.role_code === "admin" || user.permissions.includes("*")) return true;
  if (user.permissions.includes(perm)) return true;
  const [scope] = String(perm).split(":");
  if (user.permissions.includes(`${scope}:*`)) return true;
  return false;
}

export function setSessionCookieHeader(token, maxAgeSec = SESSION_HOURS * 3600) {
  return `novapop_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

export function clearSessionCookieHeader() {
  return "novapop_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0";
}
