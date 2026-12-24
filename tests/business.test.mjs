import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addClient,
  addOrder,
  ask,
  active,
  advance,
  cancel,
  done,
  revenue,
  seed,
  start,
  total,
} from "../src/model.js";
test("Thiếu hàng, chỉ sản xuất đúng phần thiếu, ghi nhận doanh thu khi giao hàng", () => {
  const db = seed(),
    o = db.orders.at(-1),
    before = revenue(db);
  start(db, o);
  advance(db, 7);
  assert.equal(o.stage, 3);
  assert.equal(o.need, 24);
  assert.equal(db.stock[0], 36);
  advance(db, 10);
  assert.equal(o.made, 24);
  assert.equal(db.stock[0], 60);
  assert.equal(revenue(db), before);
  advance(db, 5);
  assert.equal(db.stock[0], 0);
  assert.equal(revenue(db), before);
  advance(db, 7);
  assert.equal(revenue(db) - before, 10080000);
  assert.equal(o.stage, 6);
  advance(db, 99);
  assert.equal(revenue(db) - before, 10080000);
  assert.equal(db.moves.length, 6);
});
test("Đủ hàng, không sinh lệnh sản xuất", () => {
  const db = seed(),
    o = addOrder(db, 3, 1, 50);
  start(db, o);
  advance(db, 7);
  assert.equal(o.stage, 4);
  advance(db, 12);
  assert.equal(o.stage, 6);
  assert.equal(o.made, 0);
  assert.equal(db.stock[1], 18);
});
test("Tạm dừng, lưu và đọc lại, tiếp tục không trừ kho hai lần", () => {
  const db = seed(),
    o = db.orders.at(-1);
  start(db, o);
  advance(db, 22);
  db.paused = true;
  const restored = JSON.parse(JSON.stringify(db));
  advance(restored, 55);
  assert.equal(active(restored).stage, 5);
  restored.paused = false;
  advance(restored, 8);
  assert.equal(done(restored).length, 7);
  assert.equal(restored.stock[0], 0);
  assert.equal(restored.moves.length, 6);
});
test("Đơn đồng thời và thao tác hủy sai trạng thái đều bị chặn", () => {
  const db = seed(),
    o = db.orders.at(-1),
    other = addOrder(db, 0, 0, 12);
  start(db, o);
  assert.throws(() => start(db, other));
  assert.throws(() => cancel(db, o));
  cancel(db, other);
  assert.equal(other.stage, 7);
  advance(db, 100);
  assert.throws(() => start(db, o));
  assert.throws(() => start(db, other));
});
test("Kiểm tra số lượng, đại lý và mã sản phẩm", () => {
  const db = seed();
  for (const qty of [NaN, -1, 0, 0.02, 10000, Infinity])
    assert.throws(() => addOrder(db, 0, 2, qty));
  assert.throws(() => addOrder(db, 1000, 2, 5));
  assert.throws(() => addOrder(db, 0, 7, 5));
  assert.throws(() => addClient(db, "minh PHAT", "CT"));
  assert.throws(() => addClient(db, " ", "HCM"));
  assert.equal(addClient(db, "Nova 15", "Cần Thơ"), 4);
});
test("Trợ lý tiếng Việt tra cứu và soạn nháp có xác nhận", () => {
  const db = seed(),
    before = db.orders.length;
  assert.match(ask(db, "Cần sản xuất thêm bao nhiêu?").text, /24 thùng/);
  assert.match(ask(db, "Kiểm tra tồn kho").text, /36 thùng/);
  assert.match(ask(db, "Doanh thu").text, /22.440.000/);
  assert.match(ask(db, "Công nợ").text, /2.184.000/);
  assert.deepEqual(ask(db, "Đặt 50 thùng cam cho Tây Đô").draft, {
    sku: 1,
    qty: 50,
    client: 3,
  });
  assert.equal(ask(db, "Đặt 50 thùng cam và 25 thùng cola").draft, undefined);
  assert.equal(db.orders.length, before);
});
test("300 đơn liên tiếp khớp sổ nhập xuất với tồn kho và doanh thu", () => {
  const db = seed(),
    before = revenue(db),
    initial = db.stock.slice();
  cancel(db, db.orders.at(-1));
  let sales = 0;
  for (let i = 1; i <= 300; i++) {
    const o = addOrder(db, i % 4, i % 4, ((i * 17) % 133) + 1);
    start(db, o);
    advance(db, 30);
    sales += total(o);
    assert.equal(o.stage, 6);
    assert.ok(db.stock[o.sku] >= 0);
  }
  for (let sku = 0; sku < 4; sku++) {
    const delta = db.moves
      .filter((m) => m.id !== "Đầu kỳ" && m.sku === sku)
      .reduce((v, m) => v + m.delta, 0);
    assert.equal(initial[sku] + delta, db.stock[sku]);
  }
  assert.equal(revenue(db), before + sales);
});
