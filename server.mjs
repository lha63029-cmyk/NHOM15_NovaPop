// Máy chủ NovaPop V4.0 Enterprise Ultimate (Node 26 + Native SQLite + RBAC + REST API + n8n).
// Chạy cục bộ tại http://127.0.0.1:3015 / http://localhost:3015 — không phụ thuộc API trả phí hay MySQL.
import http from "node:http";
import { readFileSync } from "node:fs";
import { createDatabase, DEFAULT_DB_PATH } from "./backend/db.js";
import { createApiHandler } from "./backend/api.js";

const host = "127.0.0.1";
const port = Number(process.env.PORT || 3015);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw Error("PORT phải từ 1024 đến 65535.");
}

export function createNovaPopServer({ dbPath = DEFAULT_DB_PATH, fetchImpl = fetch } = {}) {
  const db = createDatabase(dbPath);
  const handleApi = createApiHandler(db, { dbPath, fetchImpl });
  const root = new URL("NovaPop.html", import.meta.url);

  const app = http.createServer(async (req, res) => {
    const reqHost = req.headers.host || "";
    const isLocalHost =
      reqHost === `${host}:${port}` ||
      reqHost === `localhost:${port}` ||
      /^127\.0\.0\.1:\d+$/.test(reqHost) ||
      /^localhost:\d+$/.test(reqHost);
    if (reqHost && !isLocalHost) {
      res.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
      return res.end(JSON.stringify({ ok: false, error: "Host không hợp lệ." }));
    }

    const urlPath = (req.url || "/").split("?")[0];
    if ((urlPath === "/" || urlPath === "/NovaPop.html") && req.method === "GET") {
      try {
        const html = readFileSync(root, "utf-8").replace(
          '<html lang="vi">',
          '<html lang="vi" data-local="true" data-v4="true">',
        );
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "DENY",
        });
        return res.end(html);
      } catch {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        return res.end(JSON.stringify({ ok: false, error: "Thiếu NovaPop.html. Hãy chạy npm run build." }));
      }
    }

    if (urlPath === "/favicon.ico") {
      res.writeHead(204);
      return res.end("");
    }

    if (urlPath.startsWith("/api/")) {
      return handleApi(req, res);
    }

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "Không tìm thấy đường dẫn." }));
  });

  app.db = db;
  return app;
}

const isMain = import.meta.url === new URL(`file:///${process.argv[1]?.replace(/\\/g, "/")}`).href;
if (isMain) {
  const url = `http://${host}:${port}`;
  const app = createNovaPopServer();
  app.on("error", (e) => {
    console.error(
      e.code === "EADDRINUSE"
        ? "Cổng 3015 đang bận. Hãy dừng máy chủ cũ hoặc đổi PORT."
        : e.message,
    );
    process.exitCode = 1;
  });
  app.listen(port, host, () =>
    console.log(`NovaPop V4.0 Enterprise Ultimate đang chạy tại ${url} (SQLite: data/novapop.db). Nhấn Ctrl+C để dừng.`),
  );
}
