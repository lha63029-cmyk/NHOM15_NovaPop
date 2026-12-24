import * as T from "three";
import { PALETTE, PI, ZONES } from "./campus.js";
import { products } from "../model.js";

// Khu C (Kho Nguyên vật liệu) và Khu D (Kho Thành phẩm nâng cấp):
// - Khu C: 3 dãy kệ nguyên liệu 3 tầng + bồn siro dự trữ.
// - Khu D: 4 dãy kệ công nghiệp 4 TẦNG có mã vị trí A01..D02, thùng hàng thay đổi theo state.stock thực tế,
//   2 XE NÂNG ĐIỆN CÓ NGƯỜI LÁI NGỒI TRÊN GHẾ & ĐÈN XOAY CẢNH BÁO CAM!
export function buildWarehouses(world, kit, charModels = null) {
  const staticGroup = kit.group(world);
  const clickables = [];

  // --- KHU C: KHO NGUYÊN VẬT LIỆU (X: -54..-26, Z: -34..-12) ---
  const yc = ZONES.rawWarehouse.floorY;
  for (let row = 0; row < 3; row++) {
    const rz = -30.5 + row * 6.5;
    for (let col = 0; col < 2; col++) {
      const rx = -48.5 + col * 8.5;
      for (const dx of [-3.0, 0, 3.0]) {
        for (const dz of [-1.1, 1.1]) {
          kit.block(staticGroup, rx + dx, yc + 2.6, rz + dz, 0.18, 5.2, 0.18, PALETTE.navyLight);
        }
      }
      for (let lv = 0; lv < 3; lv++) {
        const hy = yc + 0.3 + lv * 1.65;
        kit.block(staticGroup, rx, hy, rz, 6.2, 0.16, 2.3, PALETTE.amber);
        for (let k = -2; k <= 2; k++) {
          kit.block(staticGroup, rx + k * 1.12, hy + 0.55, rz, 0.94, 0.92, 1.5, lv % 2 ? 0xe9c293 : 0xd3e3f8, 0.04);
        }
      }
    }
  }
  // 2 Bồn siro nguyên liệu dự trữ góc Đông Nam Kho C
  for (const sx of [-31.5, -28.5]) {
    kit.tube(staticGroup, sx, yc + 2.0, -14.5, 1.0, 4.0, kit.chromeMat);
    kit.tube(staticGroup, sx, yc + 1.8, -14.5, 1.04, 0.6, PALETTE.amber);
  }
  // Collider click cho Khu C — Kho Nguyên vật liệu (mở bảng BOM & Nhập nguyên liệu)
  const rawHit = new T.Mesh(
    new T.BoxGeometry(27, 6.2, 21),
    new T.MeshBasicMaterial({ visible: false }),
  );
  rawHit.position.set(-40, yc + 3.1, -23);
  rawHit.userData = { pickType: "rawWarehouse", label: "Khu C · Kho Nguyên vật liệu & BOM" };
  world.add(rawHit);
  clickables.push(rawHit);

  // --- KHU D: KHO THÀNH PHẨM — 4 DÃY KỆ 4 TẦNG MÃ A01–D02 (X: +19..+39, Z: -34..-12) ---
  const yd = ZONES.finishedWarehouse.floorY;
  const dynamicCartons = [[], [], [], []];

  function makeCarton(x, y, z, colorHex) {
    const c = kit.group(world, x, y, z);
    kit.block(c, 0, 0.38, 0, 1.15, 0.76, 0.94, 0xf2b576, 0.04);
    kit.block(c, 0, 0.78, 0, 0.18, 0.02, 0.94, 0xffe0aa);
    kit.block(c, 0.16, 0.38, 0.48, 0.5, 0.28, 0.02, colorHex);
    return c;
  }

  const rackCodes = ["A01", "A02", "B01", "B02", "C01", "C02", "D01", "D02"];
  let codeIdx = 0;
  for (let row = 0; row < 4; row++) {
    const rz = -31.0 + row * 4.8;
    for (let bay = 0; bay < 2; bay++) {
      const rx = 23.6 + bay * 6.8;
      for (const dx of [-2.6, 2.6]) {
        for (const dz of [-0.95, 0.95]) {
          kit.block(staticGroup, rx + dx, yd + 3.05, rz + dz, 0.16, 6.1, 0.16, PALETTE.navyLight);
        }
      }
      kit.makeSign(staticGroup, rackCodes[codeIdx++], rx, yd + 6.25, rz + 1.0, 1.5, 0.44, {
        bg: "#121A35",
        accent: "#10B981",
      });
      for (let lv = 0; lv < 4; lv++) {
        const hy = yd + 0.26 + lv * 1.44;
        kit.block(staticGroup, rx, hy, rz, 5.4, 0.14, 2.0, PALETTE.amber);
        for (let slot = 0; slot < 3; slot++) {
          const sku = (row + bay + lv + slot) % 4;
          const carton = makeCarton(
            rx + (slot - 1) * 1.52,
            hy + 0.08,
            rz,
            new T.Color(products[sku].color).getHex(),
          );
          dynamicCartons[sku].push(carton);
        }
      }
    }
  }

  // 2 XE NÂNG ĐIỆN CÓ NGƯỜI ĐIỀU KHIỂN NGỒI TRÊN XE & ĐÈN CẢNH BÁO NHẤP NHÁY
  const beaconMats = [];
  function buildForklift(x, y, z, rotY = 0, driverSpecies = "Chiikawa") {
    const fl = kit.group(world, x, y, z);
    fl.rotation.y = rotY;
    kit.shade(fl, 0, 0, 3.0, 2.2, 0.02);
    kit.block(fl, 0, 0.58, 0, 1.72, 0.62, 1.15, PALETTE.amber, 0.14);
    kit.block(fl, -0.55, 0.98, 0, 0.62, 0.34, 1.15, PALETTE.orange, 0.08);
    for (const wx of [-0.55, 0.56]) {
      for (const wz of [-0.54, 0.54]) {
        kit.tube(fl, wx, 0.32, wz, 0.3, 0.2, PALETTE.navy).rotation.x = PI / 2;
        kit.block(fl, wx, 1.4, wz * 0.85, 0.08, 1.5, 0.08, PALETTE.navy);
      }
    }
    kit.block(fl, 0, 2.15, 0, 1.48, 0.12, 1.25, PALETTE.amber, 0.04);

    const miniDriver = charModels?.hasModels?.() ? charModels.create(driverSpecies, 0.66) : null;
    if (!miniDriver?.group) {
      kit.block(fl, -0.1, 1.24, 0, 0.42, 0.48, 0.46, PALETTE.orange, 0.06);
      kit.block(fl, -0.05, 1.66, 0, 0.42, 0.4, 0.4, 0xffc694, 0.08);
      kit.block(fl, -0.05, 1.88, 0, 0.48, 0.16, 0.48, PALETTE.amber, 0.06);
    }
    // Vô lăng điều khiển
    kit.rod(fl, [0.35, 0.88, 0], [0.22, 1.32, 0], 0.04, PALETTE.navy);

    // Đèn cảnh báo xoay màu cam trên nóc xe nâng
    const bm = new T.MeshStandardMaterial({
      color: PALETTE.amber,
      emissive: PALETTE.amber,
      emissiveIntensity: 0.9,
    });
    beaconMats.push(bm);
    const beacon = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.2, 10), bm);
    beacon.position.set(-0.35, 2.3, 0);
    beacon.userData.exempt = true;
    fl.add(beacon);

    for (const wz of [-0.28, 0.28]) kit.block(fl, 0.9, 1.46, wz, 0.1, 2.35, 0.12, PALETTE.navy);
    const forks = kit.group(fl, 1.35, 0.36, 0);
    for (const wz of [-0.28, 0.28]) kit.block(forks, 0, 0, wz, 1.0, 0.1, 0.08, PALETTE.navy);
    // Pallet gỗ + thùng hàng NovaPop trên càng nâng
    kit.block(forks, 0, 0.1, 0, 1.12, 0.12, 0.98, 0xa86f5b);
    kit.block(forks, 0, 0.52, 0, 1.0, 0.72, 0.88, 0xf2b576, 0.03);
    kit.batch(forks);
    fl.remove(forks);
    kit.batch(fl);
    fl.add(forks);
    if (miniDriver?.group) {
      miniDriver.group.position.set(-0.08, 0.96, 0);
      miniDriver.group.rotation.y = PI / 2;
      fl.add(miniDriver.group);
    }
    return { root: fl, forks };
  }

  const lift1 = buildForklift(36.0, yd, -18.5, 0, "Chiikawa");
  const lift2 = buildForklift(36.0, yd, -28.0, PI, "Hachiware");

  const hit = new T.Mesh(
    new T.BoxGeometry(19, 6.5, 21),
    new T.MeshBasicMaterial({ visible: false }),
  );
  hit.position.set(29, yd + 3.2, -23);
  hit.userData = { pickType: "warehouse", label: "Khu D · Kho Thành phẩm 4 tầng NovaPop" };
  world.add(hit);
  clickables.push(hit);

  kit.batch(staticGroup);

  function update(dt, time, order, state) {
    if (state?.stock) {
      state.stock.forEach((qty, sku) => {
        const list = dynamicCartons[sku];
        if (!list) return;
        const vis = qty <= 0 ? 0 : Math.min(list.length, Math.max(1, Math.ceil((qty / 72) * list.length)));
        list.forEach((c, idx) => (c.visible = idx < vis));
      });
    }

    const stage = order?.stage || 0;
    const p = order && stage === 4 ? Math.min(order.elapsed / 5, 1) : 0;
    lift1.root.position.x = 36.0 + (stage === 4 ? 2.8 * Math.sin(p * PI) : 0);
    lift1.forks.position.y = 0.36 + (stage === 4 ? 1.25 * Math.sin(p * PI * 2) ** 2 : 0);
    lift2.root.position.z = -28.0 + 1.8 * Math.sin(time * 0.45);
    lift2.forks.position.y = 0.36 + 0.45 * Math.max(0, Math.sin(time * 0.9));

    const flash = 0.55 + 0.55 * Math.sin(time * (stage === 4 ? 12 : 4));
    beaconMats.forEach((m) => (m.emissiveIntensity = flash * 1.4));
  }

  return { clickables, update };
}
