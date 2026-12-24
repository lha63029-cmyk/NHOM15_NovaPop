import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createDatabase } from "../backend/db.js";
import { parseEnvContent, redactSecrets } from "../backend/env.js";
import { createZaloBotClient, extractTextMessage, splitZaloMessage } from "../backend/zalo_client.js";
import { handleZaloMessage, startZaloBotPolling } from "../backend/zalo_bot.js";
import { parseNaturalNpcCommand, NPC_COMMAND_PRESETS } from "../src/npc_command_parser.js";
import { createNovaPopServer } from "../server.mjs";

test("Cấu hình .env, .gitignore, CHAY_BOT_ZALO.cmd an toàn & tuyệt đối ẩn Bot Token", () => {
  const root = resolve(process.cwd());
  assert.ok(existsSync(resolve(root, ".env")), "Thiếu tệp .env");
  assert.ok(existsSync(resolve(root, ".env.example")), "Thiếu tệp .env.example");
  assert.ok(existsSync(resolve(root, "CHAY_BOT_ZALO.cmd")), "Thiếu tệp CHAY_BOT_ZALO.cmd");
  assert.ok(existsSync(resolve(root, "zalo_bot.mjs")), "Thiếu tệp zalo_bot.mjs");

  const gitignore = readFileSync(resolve(root, ".gitignore"), "utf8");
  assert.match(gitignore, /^\.env$/m, ".gitignore phải chặn tệp .env để không đẩy Token lên GitHub");

  const cmdText = readFileSync(resolve(root, "CHAY_BOT_ZALO.cmd"), "utf8");
  assert.ok(cmdText.includes("D:\\T3\\node.exe"), "CHAY_BOT_ZALO.cmd phải tự kiểm tra Node.js tại D:\\T3");

  const parsed = parseEnvContent('ZALO_BOT_NAME=Bot Nova AI\n# comment\nZALO_BOT_TOKEN="secret_tok_987654"\n');
  assert.equal(parsed.ZALO_BOT_NAME, "Bot Nova AI");
  assert.equal(parsed.ZALO_BOT_TOKEN, "secret_tok_987654");

  const safeErr = redactSecrets("Request failed https://bot-api.zaloplatforms.com/bot123456:ABCDEF_SECRET/getUpdates with 123456:ABCDEF_SECRET", ["123456:ABCDEF_SECRET"]);
  assert.ok(!safeErr.includes("123456:ABCDEF_SECRET"), "Không được để lộ Bot Token trong log lỗi!");
  assert.ok(safeErr.includes("***REDACTED***"));
});

test("Zalo Bot API client xử lý đúng getMe, getUpdates (object đơn, array & 408 timeout) và sendMessage chia đoạn", async () => {
  const calls = [];
  let pollStep = 0;
  const mockFetch = async (url, opts) => {
    const body = JSON.parse(opts.body || "{}");
    calls.push({ url, method: opts.method, body });
    if (url.endsWith("/getMe")) {
      return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, result: { display_name: "Bot Nova AI" } }) };
    }
    if (url.endsWith("/getUpdates")) {
      pollStep++;
      if (pollStep === 1) {
        // Zalo Bot API chính thức trả 408 khi không có tin mới trong khoảng timeout
        return { ok: false, status: 408, text: async () => JSON.stringify({ ok: false, error_code: 408, description: "Request Timeout" }) };
      }
      // Zalo Bot API chính thức trả result là 1 object đơn
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            ok: true,
            result: {
              update_id: 501,
              event_name: "message.text.received",
              message: {
                message_id: "zalo-msg-01",
                date: Date.now(),
                chat: { id: "chat-001", chat_type: "PRIVATE" },
                from: { id: "user-001", is_bot: false, display_name: "Nguyễn An" },
                text: "bảng giá",
              },
            },
          }),
      };
    }
    if (url.endsWith("/sendMessage")) {
      return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, result: { message_id: "sent-1" } }) };
    }
    return { ok: false, status: 404, text: async () => "{}" };
  };

  const client = createZaloBotClient({ token: "test_token_secret_999", fetchImpl: mockFetch });
  const me = await client.getMe();
  assert.equal(me.result.display_name, "Bot Nova AI");

  const t408 = await client.getUpdates({ timeout: 5 });
  assert.equal(t408.ok, true);
  assert.equal(t408.timedOut, true);
  assert.equal(t408.updates.length, 0);

  const got = await client.getUpdates({ timeout: 5 });
  assert.equal(got.updates.length, 1);
  assert.equal(got.nextOffset, 502);
  const msg = extractTextMessage(got.updates[0]);
  assert.equal(msg.chatId, "chat-001");
  assert.equal(msg.text, "bảng giá");

  // Kiểm tra tự chia đoạn tin dài > 1900 ký tự
  const longText = Array.from({ length: 80 }, (_, i) => `Dòng báo cáo số ${i + 1}: Sản phẩm NovaPop chất lượng cao.`).join("\n");
  const chunks = splitZaloMessage(longText);
  assert.ok(chunks.length >= 2);
  assert.ok(chunks.every((c) => c.length <= 1900));

  const sent = await client.sendMessage("chat-001", longText);
  assert.equal(sent.sentCount, chunks.length);
  assert.ok(calls.some((c) => c.url.includes("/sendMessage") && c.body.chat_id === "chat-001"));
});

test("Bot Nova AI tích hợp SQLite ERP/CRM: báo giá, đặt hàng bắt buộc xác nhận, phân quyền & đăng nhập RBAC", async () => {
  const db = createDatabase(":memory:");
  try {
    const custChat = { chatId: "z-khach-01", userId: "z-khach-01", displayName: "Anh Hùng" };

    // 1. Chào & hỏi bảng giá + báo giá nhanh
    const hello = handleZaloMessage(db, { ...custChat, text: "xin chào" });
    assert.match(hello.reply, /Bot Nova AI/);

    const quote = handleZaloMessage(db, { ...custChat, text: "báo giá 50 thùng Cam Nắng" });
    assert.equal(quote.intent, "products_quote");
    assert.match(quote.reply, /Cam Nắng/);
    assert.match(quote.reply, /50/);

    // 2. Phân quyền khách hàng: KHÔNG xem được tồn kho chi tiết, doanh thu hay đơn khách khác
    const invCust = handleZaloMessage(db, { ...custChat, text: "tồn kho" });
    assert.match(invCust.reply, /Lưu ý phân quyền/);
    const finCust = handleZaloMessage(db, { ...custChat, text: "doanh thu công ty" });
    assert.match(finCust.reply, /Từ chối truy cập/);
    const otherOrd = handleZaloMessage(db, { ...custChat, text: "theo dõi NP-1001" });
    assert.match(otherOrd.reply, /không có quyền/i);

    // 3. Đặt hàng phải qua bước NHÁP -> chưa tăng số lượng đơn trong SQLite
    const countBefore = db.prepare("SELECT COUNT(*) AS c FROM orders").get().c;
    const draft = handleZaloMessage(db, { ...custChat, text: "đặt 60 thùng Nova Cola giao Quận Ninh Kiều" });
    assert.equal(draft.intent, "order_draft");
    assert.match(draft.reply, /XÁC NHẬN/);
    assert.equal(db.prepare("SELECT COUNT(*) AS c FROM orders").get().c, countBefore, "Không được tạo đơn khi chưa xác nhận!");

    // 4. Hủy nháp -> vẫn không tạo đơn
    const cancelDraft = handleZaloMessage(db, { ...custChat, text: "HỦY" });
    assert.equal(cancelDraft.intent, "order_cancel_draft");
    assert.equal(db.prepare("SELECT COUNT(*) AS c FROM orders").get().c, countBefore);

    // 5. Tạo nháp lại và xác nhận -> ghi đơn thật vào SQLite + sinh LSX nếu thiếu + ghi CRM + cho khách tự theo dõi đơn của mình
    handleZaloMessage(db, { ...custChat, text: "đặt 60 thùng Nova Cola" });
    const confirmed = handleZaloMessage(db, { ...custChat, text: "XÁC NHẬN" });
    assert.equal(confirmed.intent, "order_confirm");
    assert.match(confirmed.reply, /ĐÃ TẠO ĐƠN HÀNG THÀNH CÔNG: NP-/);
    assert.equal(db.prepare("SELECT COUNT(*) AS c FROM orders").get().c, countBefore + 1);

    const newOrderCode = confirmed.reply.match(/NP-\d+/)[0];
    const trackOwn = handleZaloMessage(db, { ...custChat, text: `theo dõi ${newOrderCode}` });
    assert.equal(trackOwn.intent, "order_track");
    assert.match(trackOwn.reply, /Nova Cola/);

    const crmCnt = db.prepare("SELECT COUNT(*) AS c FROM crm_activities WHERE summary LIKE ?").get(`%${newOrderCode}%`).c;
    assert.equal(crmCnt, 1, "Phải ghi lịch sử tương tác CRM khi khách đặt qua Bot Nova AI");

    // 6. Đăng nhập RBAC nội bộ (/dangnhap ceo Ceo@123) -> mở khóa tồn kho chi tiết, BOM, doanh thu & che mật khẩu trong log
    const loginStaff = handleZaloMessage(db, { chatId: "z-ceo-01", userId: "z-ceo-01", displayName: "Lê Hải Anh", text: "/dangnhap ceo Ceo@123" });
    assert.equal(loginStaff.intent, "auth_login");
    assert.match(loginStaff.reply, /Đăng nhập thành công/);
    const leakedPw = db.prepare("SELECT COUNT(*) AS c FROM zalo_bot_logs WHERE incoming_text LIKE '%Ceo@123%'").get().c;
    assert.equal(leakedPw, 0, "Tuyệt đối không lưu mật khẩu chữ rõ vào bảng zalo_bot_logs!");

    const invCeo = handleZaloMessage(db, { chatId: "z-ceo-01", userId: "z-ceo-01", displayName: "Lê Hải Anh", text: "tồn kho" });
    assert.match(invCeo.reply, /TỒN KHO THÀNH PHẨM CHI TIẾT/);
    assert.match(invCeo.reply, /NGUYÊN VẬT LIỆU BOM/);

    const finCeo = handleZaloMessage(db, { chatId: "z-ceo-01", userId: "z-ceo-01", displayName: "Lê Hải Anh", text: "doanh thu" });
    assert.match(finCeo.reply, /BÁO CÁO NHANH TÀI CHÍNH/);

    // 7. Kiểm tra processSingleUpdate chống trùng lặp message_id & gọi sendMessage
    const sentMsgs = [];
    const runner = startZaloBotPolling({
      db,
      token: "mock_token_123456",
      fetchImpl: async (url, opts) => {
        if (url.endsWith("/sendMessage")) {
          sentMsgs.push(JSON.parse(opts.body));
          return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, result: { message_id: "ok" } }) };
        }
        return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, result: {} }) };
      },
      logger: { log() {}, warn() {}, error() {} },
    });

    const sampleUpdate = {
      update_id: 901,
      event_name: "message.text.received",
      message: {
        message_id: "dup-check-901",
        chat: { id: "z-khach-02", chat_type: "PRIVATE" },
        from: { id: "z-khach-02", is_bot: false, display_name: "Chị Lan" },
        text: "sản phẩm",
      },
    };
    assert.equal(await runner.processSingleUpdate(sampleUpdate), true);
    assert.equal(await runner.processSingleUpdate(sampleUpdate), false, "Không được xử lý trùng cùng message_id!");
    assert.equal(sentMsgs.length, 1);
    assert.equal(sentMsgs[0].chat_id, "z-khach-02");
  } finally {
    db.close();
  }
});

test("Trung tâm Ra lệnh NPC 3D (Gói 3): phân tích tiếng Việt, lưu SQLite /api/npc-commands & ra lệnh từ xa qua Zalo đúng RBAC", async () => {
  // 1. Phân tích câu lệnh tiếng Việt cho 1 NPC đích danh, 1 phòng ban và toàn bộ 40 NPC
  assert.equal(Object.keys(NPC_COMMAND_PRESETS).length, 8);
  const pSingle = parseNaturalNpcCommand("Bảo Đỗ Mỹ Linh sang kiểm kê kho");
  assert.equal(pSingle.commandKey, "audit_warehouse");
  assert.deepEqual(pSingle.actorIds, [5]);

  const pAll = parseNaturalNpcCommand("Cho toàn bộ nhân viên đi ăn trưa ở căn tin");
  assert.equal(pAll.commandKey, "lunch_break");
  assert.equal(pAll.actorIds.length, 40);

  const pDept = parseNaturalNpcCommand("Điều phòng kinh doanh ra sảnh tiếp khách VIP");
  assert.equal(pDept.commandKey, "vip_reception");
  assert.ok(pDept.actorIds.includes(0));

  // 2. Kiểm thử toàn bộ REST API /api/npc-commands & phân quyền /lenh qua Zalo Bot
  const srv = createNovaPopServer({ dbPath: ":memory:" });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    // Khách thường trên Zalo nhắn /lenh -> phải bị TỪ CHỐI PHÂN QUYỀN
    const custDenied = handleZaloMessage(srv.db, {
      chatId: "z-guest-cmd",
      userId: "z-guest-cmd",
      displayName: "Khách Lạ",
      text: "/lenh tăng ca nhà máy",
    });
    assert.equal(custDenied.intent, "npc_command");
    assert.match(custDenied.reply, /Từ chối truy cập/);

    // Đăng nhập TGĐ trên Zalo -> nhắn /lenh tăng ca nhà máy -> ghi vào bảng npc_commands
    handleZaloMessage(srv.db, { chatId: "z-boss-cmd", userId: "z-boss-cmd", displayName: "Lê Hải Anh", text: "/dangnhap ceo Ceo@123" });
    const zaloOk = handleZaloMessage(srv.db, {
      chatId: "z-boss-cmd",
      userId: "z-boss-cmd",
      displayName: "Lê Hải Anh",
      text: "/lenh tăng ca nhà máy",
    });
    assert.equal(zaloOk.intent, "npc_command");
    assert.match(zaloOk.reply, /ĐÃ PHÁT LỆNH TỚI VĂN PHÒNG 3D/);

    // Màn hình 3D gọi GET /api/npc-commands?sinceId=0 -> nhận đúng lệnh từ Zalo để tự chạy trên 3D!
    const polled = await (await fetch(`${base}/api/npc-commands?sinceId=0`)).json();
    assert.equal(polled.ok, true);
    assert.equal(polled.items.length, 1);
    assert.equal(polled.items[0].source, "zalo");
    assert.equal(polled.items[0].command_key, "overtime_factory");
    assert.ok(polled.items[0].actorIds.length >= 4);

    // Phát lệnh Chỉ điểm 3D từ Web (POST /api/npc-commands)
    const postRes = await (
      await fetch(`${base}/api/npc-commands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "point3d",
          commandKey: "point3d",
          commandText: "Điều động tới Quảng trường (-20m, 25m)",
          targetLabel: "Phòng Kinh doanh",
          actorIds: [0, 18],
          targetX: -20,
          targetZ: 25,
        }),
      })
    ).json();
    assert.equal(postRes.ok, true);
    assert.equal(postRes.command.target_x, -20);
    assert.equal(postRes.command.target_z, 25);
  } finally {
    await new Promise((r) => srv.close(r));
  }
});
