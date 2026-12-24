import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ROOMS,
  CAMERA_VIEWS,
  TOUR_SEQUENCE,
  CREW_DATA,
  NAV_GRID,
  WORLD_BOUNDS,
  worldToGrid,
  gridToWorld,
} from "../src/scene/constants.js";
import { astar } from "../src/navigation.ts";

test("Đủ 9 khu vực văn phòng, nhà máy, kho vận và góc camera tương ứng", () => {
  const requiredRooms = [
    "reception",
    "director",
    "sales",
    "marketing",
    "accounting",
    "hr",
    "meeting",
    "opsControl",
    "lounge",
  ];
  for (const id of requiredRooms) {
    assert.ok(ROOMS[id], `Thiếu cấu hình phòng ${id}`);
    assert.ok(CAMERA_VIEWS[id], `Thiếu góc camera phòng ${id}`);
    assert.ok(TOUR_SEQUENCE.includes(id), `Thiếu phòng ${id} trong Auto-Tour`);
  }
  for (const k of ["all", "office", "line", "warehouse"]) {
    assert.ok(CAMERA_VIEWS[k], `Thiếu góc camera chính ${k}`);
  }
});

test("Đủ 12 nhân viên V2 với đầy đủ cá tính và tuyến công việc", () => {
  assert.equal(CREW_DATA.length, 12);
  const hairStyles = new Set(CREW_DATA.map((c) => c.hairStyle));
  const skins = new Set(CREW_DATA.map((c) => c.skin));
  assert.ok(hairStyles.size >= 6, "Cần nhiều kiểu tóc khác nhau");
  assert.ok(skins.size >= 6, "Cần nhiều màu da khác nhau");
  for (const c of CREW_DATA) {
    assert.ok(c.name && c.role && c.dept && c.job);
    assert.ok(Array.isArray(c.workPoints) && c.workPoints.length >= 3);
    assert.ok(c.kpiBase >= 85 && c.kpiBase <= 100);
  }
});

test("Thuật toán A* trên lưới mở rộng 114x78 tìm đường liên thông qua các cửa giữa 9 phòng và nhà máy/kho", () => {
  const { cols, rows, cellSize } = NAV_GRID;
  const grid = new Uint8Array(cols * rows);

  // Mô phỏng tường ngăn với đúng các khoảng hở cửa kính tự động của office.js
  const wallObs = [];
  const addWallWithDoor = (x1, z1, x2, z2, door) => {
    const isX = Math.abs(z2 - z1) < 0.01;
    const start = isX ? Math.min(x1, x2) : Math.min(z1, z2);
    const end = isX ? Math.max(x1, x2) : Math.max(z1, z2);
    const fixed = isX ? z1 : x1;
    const segs = [];
    if (door) {
      const c = isX ? door.x : door.z;
      const half = door.width / 2;
      if (c - half > start + 0.1) segs.push([start, c - half]);
      if (c + half < end - 0.1) segs.push([c + half, end]);
    } else {
      segs.push([start, end]);
    }
    for (const [a, b] of segs) {
      if (isX) wallObs.push([a, b, fixed - 0.12, fixed + 0.12]);
      else wallObs.push([fixed - 0.12, fixed + 0.12, a, b]);
    }
  };

  addWallWithDoor(-18.0, -5.4, -11.6, -5.4, ROOMS.director.door);
  addWallWithDoor(-11.6, -5.4, -4.4, -5.4, ROOMS.meeting.door);
  addWallWithDoor(-4.4, -5.4, 2.8, -5.4, ROOMS.opsControl.door);
  addWallWithDoor(-11.6, -11.8, -11.6, -5.4, null);
  addWallWithDoor(-4.4, -11.8, -4.4, -5.4, null);
  addWallWithDoor(2.85, -11.8, 2.85, -5.4, { x: 2.85, z: -8.6, width: 1.7 });
  addWallWithDoor(2.85, -5.4, 2.85, -2.8, { x: 2.85, z: -4.1, width: 2.0 });
  addWallWithDoor(2.85, -2.8, 2.85, 6.4, { x: 2.85, z: 4.1, width: 1.8 });
  addWallWithDoor(-18.0, -2.8, -12.8, -2.8, ROOMS.hr.door);
  addWallWithDoor(-12.8, -2.8, -7.6, -2.8, ROOMS.accounting.door);
  addWallWithDoor(-7.6, -2.8, -2.4, -2.8, ROOMS.sales.door);
  addWallWithDoor(-2.4, -2.8, 2.8, -2.8, ROOMS.marketing.door);
  addWallWithDoor(-12.8, -2.8, -12.8, 1.8, null);
  addWallWithDoor(-7.6, -2.8, -7.6, 1.8, null);
  addWallWithDoor(-2.4, -2.8, -2.4, 1.8, null);
  addWallWithDoor(-18.0, 1.8, -7.6, 1.8, { x: -10.2, z: 1.8, width: 1.8 });
  addWallWithDoor(-7.6, 1.8, 2.8, 1.8, { x: -1.1, z: 1.8, width: 1.8 });
  addWallWithDoor(-7.6, 1.8, -7.6, 6.4, { x: -7.6, z: 4.1, width: 2.2 });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [wx, wz] = gridToWorld((c + 0.5) * cellSize, (r + 0.5) * cellSize);
      const out =
        wx < WORLD_BOUNDS.minX + 1.2 ||
        wx > WORLD_BOUNDS.maxX - 1.2 ||
        wz < WORLD_BOUNDS.minZ + 1.3 ||
        wz > 6.1;
      const blocked =
        out ||
        wallObs.some(
          ([x1, x2, z1, z2]) =>
            wx > x1 - 0.24 && wx < x2 + 0.24 && wz > z1 - 0.24 && wz < z2 + 0.24,
        );
      if (blocked) grid[r * cols + c] = 1;
    }
  }

  for (const person of CREW_DATA) {
    for (let i = 0; i < person.workPoints.length; i++) {
      const a = person.workPoints[i];
      const b = person.workPoints[(i + 1) % person.workPoints.length];
      const [gsx, gsz] = worldToGrid(a.x, a.z);
      const [gtx, gtz] = worldToGrid(b.x, b.z);
      const path = astar(gsx, gsz, gtx, gtz, grid, cols, rows, cellSize);
      assert.ok(
        path.length > 0,
        `${person.name} không tìm được đường A* từ (${a.x},${a.z}) tới (${b.x},${b.z})`,
      );
    }
  }
});
