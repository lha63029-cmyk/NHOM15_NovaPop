import * as T from "three";
import { PALETTE, PI, ROOMS } from "./constants.js";
import { products } from "../model.js";

// Khu vực Nhà máy Sản xuất, Kho hàng và Đường vận chuyển + Xe nâng + Xe tải (nền tảng V2, giữ 100% logic V1 và mở rộng chi tiết).
export function buildFactoryAndWarehouse(world, kit) {
  const staticGroup = kit.group(world);
  const obstacles = [];
  const clickables = [];
  const addObstacle = (x1, x2, z1, z2) => obstacles.push([x1, x2, z1, z2]);

  const ledCyan = kit.mat(PALETTE.cyan, {
    emissive: PALETTE.cyan,
    emissiveIntensity: 0.72,
    nightIntensity: 2.1,
    neon: true,
  });
  const ledAmber = kit.mat(PALETTE.amber, {
    emissive: PALETTE.amber,
    emissiveIntensity: 0.65,
    nightIntensity: 1.9,
    neon: true,
  });

  // 1. SÀN NHÀ MÁY (X: 3.1..11.4, Z: -11.8..6.4) & SÀN KHO HÀNG (X: 11.4..18.0, Z: -11.8..6.4)
  for (const [r, base, line, style] of [
    [ROOMS.factory, "#d6e6f9", "#8ebae8", "tech"],
    [ROOMS.warehouse, "#f8e8d3", "#e2bd91", "tile"],
  ]) {
    const w = r.x2 - r.x1;
    const d = r.z2 - r.z1;
    const tex = kit.floorTileTexture(base, line, style).clone();
    tex.needsUpdate = true;
    tex.repeat.set(w / 2.2, d / 2.2);
    const floor = new T.Mesh(
      new T.BoxGeometry(w, 0.08, d),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0.1 }),
    );
    floor.position.set((r.x1 + r.x2) / 2, -0.02, (r.z1 + r.z2) / 2);
    floor.receiveShadow = true;
    floor.userData.exempt = true;
    staticGroup.add(floor);
  }

  // Tường Bắc Nhà máy & Kho hàng (X: 3.0..18.1, Z = -11.92)
  kit.block(staticGroup, 10.55, 1.72, -11.92, 15.2, 3.44, 0.24, PALETTE.whiteBlue, 0.04);
  kit.block(staticGroup, 10.55, 3.46, -11.92, 15.3, 0.14, 0.34, PALETTE.navyMid, 0.03);
  kit.block(staticGroup, 7.25, 3.32, -11.76, 8.2, 0.06, 0.06, ledCyan, 0.01, { castShadow: false, exempt: true });
  kit.block(staticGroup, 14.7, 3.32, -11.76, 6.4, 0.06, 0.06, ledAmber, 0.01, { castShadow: false, exempt: true });
  addObstacle(2.9, 18.2, -12.15, -11.65);

  // Tường Đông Kho hàng
  kit.block(staticGroup, 18.08, 1.35, -2.7, 0.18, 2.7, 18.3, PALETTE.whiteBlue, 0.03);
  kit.block(staticGroup, 18.08, 2.72, -2.7, 0.24, 0.1, 18.4, PALETTE.amber, 0.02);
  addObstacle(17.85, 18.35, -12.0, 6.5);

  // Biển tên khu vực Nhà máy & Kho hàng bằng tiếng Việt
  kit.makeSign(staticGroup, "NHÀ MÁY SẢN XUẤT NƯỚC NGỌT", 7.25, 2.95, -11.75, 5.2, 0.62, {
    bg: "#10152B",
    accent: "#00D9FF",
    sub: "SMART CANNING LINE",
  });
  kit.makeSign(staticGroup, "KHO HÀNG & VẬN CHUYỂN", 14.7, 2.95, -11.75, 4.6, 0.62, {
    bg: "#10152B",
    accent: "#FF9F2E",
    sub: "LOGISTICS & INVENTORY",
  });

  // 2. HỆ THỐNG 3 BỒN CHỨA NGUYÊN LIỆU PHA CHẾ (Z = -9.2)
  for (let i = 0; i < 3; i++) {
    const x = 4.9 + i * 2.35;
    const z = -9.2;
    const tone = [PALETTE.violet, PALETTE.cyan, PALETTE.pink][i];
    kit.shade(staticGroup, x, z, 2.6, 2.3);
    kit.tube(staticGroup, x, 0.2, z, 0.94, 0.38, PALETTE.navy);
    kit.tube(staticGroup, x, 1.35, z, 0.84, 2.1, 0xf2f7ff, 0.84, 22, { roughness: 0.25, metalness: 0.45 });
    kit.tube(staticGroup, x, 1.25, z, 0.865, 0.62, tone, 0.865, 22);
    kit.tube(staticGroup, x, 2.42, z, 0.87, 0.14, kit.metalMat);
    kit.tube(staticGroup, x, 2.66, z, 0.34, 0.36, PALETTE.ice, 0.84);
    kit.tube(staticGroup, x, 2.88, z, 0.32, 0.1, tone);
    kit.makeSign(staticGroup, `BỒN 0${i + 1}`, x, 1.25, z + 0.88, 0.72, 0.32, {
      bg: "#10152B",
      accent: ["#7C3AED", "#00D9FF", "#FF4DA6"][i],
    });
    kit.rod(staticGroup, [x, 2.86, z], [x, 3.12, z], 0.08, kit.metalMat);
    kit.rod(staticGroup, [x, 3.12, z], [x, 3.12, -11.4], 0.08, kit.metalMat);
  }
  kit.rod(staticGroup, [4.6, 3.12, -11.4], [9.9, 3.12, -11.4], 0.09, kit.metalMat);
  addObstacle(3.7, 10.8, -11.2, -7.8);

  // 3. DÂY CHUYỀN CHIẾT RÓT & ĐÓNG NẮP (X: 4.1..10.4, Z = -0.6)
  const beltZ = -0.6;
  kit.shade(staticGroup, 7.25, beltZ, 7.6, 2.8);
  for (const x of [4.4, 6.2, 8.2, 10.1]) {
    for (const z of [beltZ - 0.52, beltZ + 0.52]) {
      kit.block(staticGroup, x, 0.48, z, 0.17, 0.96, 0.17, kit.metalMat);
    }
  }
  kit.block(staticGroup, 7.25, 0.95, beltZ, 6.4, 0.28, 1.38, PALETTE.navy, 0.06);

  // 26 con lăn bằng InstancedMesh tối ưu hiệu năng
  const rollerGeo = new T.CylinderGeometry(0.105, 0.105, 1.24, 10);
  rollerGeo.rotateX(PI / 2);
  const rollers = new T.InstancedMesh(rollerGeo, kit.metalMat, 26);
  rollers.castShadow = rollers.receiveShadow = true;
  const rDummy = new T.Object3D();
  for (let i = 0; i < 26; i++) {
    rDummy.position.set(4.24 + i * 0.24, 1.09, beltZ);
    rDummy.updateMatrix();
    rollers.setMatrixAt(i, rDummy.matrix);
  }
  staticGroup.add(rollers);

  for (const z of [beltZ - 0.67, beltZ + 0.67]) {
    kit.block(staticGroup, 7.25, 1.15, z, 6.5, 0.17, 0.12, 0xb8cae5);
    kit.block(staticGroup, 7.25, 1.25, z, 6.5, 0.04, 0.11, ledCyan, 0, { castShadow: false, exempt: true });
  }

  // Hai trạm máy Chiết rót & Đóng nắp kèm đèn báo trạng thái động
  const beaconMats = [];
  for (const [idx, mx] of [5.4, 9.0].entries()) {
    const col = idx === 0 ? 0x2563eb : PALETTE.violet;
    for (const z of [beltZ - 0.8, beltZ + 0.8]) {
      kit.block(staticGroup, mx, 1.28, z, 0.42, 2.55, 0.24, col, 0.04);
    }
    kit.block(staticGroup, mx, 2.55, beltZ, 0.88, 0.56, 2.02, col, 0.08);
    kit.block(staticGroup, mx, 2.55, beltZ + 1.03, 0.66, 0.28, 0.05, PALETTE.navy);
    kit.makeSign(staticGroup, idx === 0 ? "CHIẾT RÓT" : "ĐÓNG NẮP", mx, 2.55, beltZ + 1.07, 0.62, 0.24, {
      bg: "#0f1733",
      accent: idx === 0 ? "#00D9FF" : "#FF4DA6",
    });
    const bMat = new T.MeshStandardMaterial({
      color: PALETTE.green,
      emissive: PALETTE.green,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    beaconMats.push(bMat);
    const beacon = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.22, 14), bMat);
    beacon.position.set(mx, 2.94, beltZ);
    beacon.userData.exempt = true;
    world.add(beacon);
  }
  addObstacle(3.85, 10.65, beltZ - 1.15, beltZ + 1.15);

  const presses = [5.4, 9.0].map((x) => kit.tube(world, x, 2.12, beltZ, 0.135, 0.46, kit.chromeMat));

  // Lon nước NovaPop di chuyển trên băng chuyền (đổi màu theo SKU đang sản xuất)
  const cansGroup = kit.group(world);
  const canBodyMat = new T.MeshStandardMaterial({
    color: PALETTE.violet,
    roughness: 0.3,
    metalness: 0.45,
  });
  const cans = [];
  for (let j = 0; j < 10; j++) {
    const can = kit.group(cansGroup, 4.2 + j * 0.61, 1.2, beltZ);
    kit.tube(can, 0, 0.27, 0, 0.145, 0.43, canBodyMat);
    kit.tube(can, 0, 0.51, 0, 0.122, 0.06, kit.chromeMat, 0.145);
    kit.tube(can, 0, 0.032, 0, 0.145, 0.06, kit.chromeMat, 0.122);
    const stripe = kit.block(can, 0, 0.27, 0.146, 0.19, 0.06, 0.015, PALETTE.white);
    stripe.rotation.z = 0.85;
    cans.push(can);
  }

  // Bảng tiến độ sản xuất số trên mặt trước dây chuyền
  const gaugeCanvas = document.createElement("canvas");
  gaugeCanvas.width = 256;
  gaugeCanvas.height = 96;
  const gctx = gaugeCanvas.getContext("2d");
  const gaugeTex = new T.CanvasTexture(gaugeCanvas);
  gaugeTex.colorSpace = T.SRGBColorSpace;
  const gaugeMat = new T.MeshStandardMaterial({
    map: gaugeTex,
    emissiveMap: gaugeTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  kit.block(staticGroup, 7.25, 1.62, beltZ - 1.5, 1.9, 0.78, 0.1, PALETTE.navy, 0.04);
  const gaugeMesh = new T.Mesh(new T.PlaneGeometry(1.76, 0.64), gaugeMat);
  gaugeMesh.position.set(7.25, 1.62, beltZ - 1.44);
  gaugeMesh.userData.exempt = true;
  staticGroup.add(gaugeMesh);

  let lastGaugeText = "";
  function updateGauge(text, pct, colorHex) {
    const key = `${text}_${Math.round(pct * 20)}_${colorHex}`;
    if (key === lastGaugeText) return;
    lastGaugeText = key;
    gctx.fillStyle = "#0e1530";
    gctx.fillRect(0, 0, 256, 96);
    gctx.fillStyle = colorHex;
    gctx.fillRect(0, 0, 256, 6);
    gctx.fillStyle = "#F4F7FF";
    gctx.font = "800 18px Inter, Arial, sans-serif";
    gctx.textAlign = "center";
    gctx.fillText(text, 128, 34, 240);
    gctx.fillStyle = "#1c284f";
    gctx.fillRect(20, 56, 216, 20);
    gctx.fillStyle = colorHex;
    gctx.fillRect(20, 56, Math.max(4, Math.round(216 * pct)), 20);
    gaugeTex.needsUpdate = true;
  }
  updateGauge("MÁY SẴN SÀNG", 0, "#10B981");

  // Collider click cho dây chuyền sản xuất
  const machineHit = new T.Mesh(
    new T.BoxGeometry(6.8, 3.0, 2.4),
    new T.MeshBasicMaterial({ visible: false }),
  );
  machineHit.position.set(7.25, 1.5, beltZ);
  machineHit.userData = { pickType: "machine", label: "Dây chuyền chiết rót & đóng nắp NovaPop" };
  world.add(machineHit);
  clickables.push(machineHit);

  // 4. KHO HÀNG: KỆ NHIỀU TẦNG, THÙNG HÀNG THEO TỒN KHO THỰC TẾ, PALLET & XE NÂNG
  function makeCarton(parent, x, y, z, scale = 0.78, color = PALETTE.violet) {
    const k = kit.group(parent, x, y, z);
    k.scale.setScalar(scale);
    kit.block(k, 0, 0.34, 0, 0.96, 0.66, 0.78, 0xf2b576, 0.03);
    kit.block(k, 0, 0.675, 0, 0.16, 0.018, 0.78, 0xffdfa8);
    kit.block(k, 0.16, 0.32, 0.4, 0.44, 0.25, 0.02, color);
    kit.block(k, 0.16, 0.33, 0.415, 0.24, 0.04, 0.015, PALETTE.white);
    return k;
  }

  // Hai dãy kệ kho 3 tầng sát tường Bắc kho (X = 13.3 và 16.2, Z = -9.6)
  // Lưu danh sách thùng theo từng SKU để bật/tắt đúng theo tồn kho thực tế `state.stock`!
  const dynamicCartons = [[], [], [], []];
  for (const [rackIdx, rx] of [13.2, 16.1].entries()) {
    kit.shade(staticGroup, rx, -9.5, 3.4, 2.5);
    for (const dx of [-1.22, 1.22]) {
      for (const z of [-10.35, -8.85]) {
        kit.block(staticGroup, rx + dx, 1.65, z, 0.12, 3.3, 0.12, PALETTE.navyLight);
      }
    }
    for (let level = 0; level < 3; level++) {
      const h = 0.18 + level * 1.02;
      kit.block(staticGroup, rx, h, -9.6, 2.62, 0.12, 1.62, PALETTE.amber);
      for (let slot = 0; slot < 3; slot++) {
        const sku = (rackIdx * 2 + level + slot) % 4;
        const c = makeCarton(
          world,
          rx + (slot - 1) * 0.78,
          h + 0.07,
          -9.4,
          0.76,
          new T.Color(products[sku].color).getHex(),
        );
        dynamicCartons[sku].push(c);
      }
    }
  }
  addObstacle(11.75, 17.6, -10.7, -8.4);

  // Ba cụm pallet hàng dọc mép Đông Kho (X = 16.4, Z = -5.2, -2.0, +1.2)
  for (const [pIdx, pz] of [-5.2, -2.0, 1.2].entries()) {
    const px = 16.4;
    kit.shade(staticGroup, px, pz, 2.6, 2.2);
    kit.block(staticGroup, px, 0.11, pz, 1.9, 0.16, 1.5, 0xa86f5b);
    for (let j = 0; j < 4; j++) {
      kit.block(staticGroup, px - 0.68 + j * 0.45, 0.23, pz, 0.34, 0.09, 1.5, 0xf3c38c);
    }
    for (let k = 0; k < 2; k++) {
      for (let h = 0; h < 2; h++) {
        const sku = (pIdx + k + h) % 4;
        const c = makeCarton(
          world,
          px + (k - 0.5) * 0.84,
          0.28 + h * 0.58,
          pz,
          0.82,
          new T.Color(products[sku].color).getHex(),
        );
        dynamicCartons[sku].push(c);
      }
    }
  }
  addObstacle(15.2, 17.7, -6.3, 2.3);

  // Collider click cho khu Kho hàng
  const warehouseHit = new T.Mesh(
    new T.BoxGeometry(6.0, 3.4, 12.2),
    new T.MeshBasicMaterial({ visible: false }),
  );
  warehouseHit.position.set(14.8, 1.7, -4.6);
  warehouseHit.userData = { pickType: "warehouse", label: "Kho hàng thành phẩm NovaPop" };
  world.add(warehouseHit);
  clickables.push(warehouseHit);

  // 5. XE NÂNG ĐIỆN TRONG KHO
  const lift = kit.group(world, 12.8, 0, 2.4);
  kit.shade(lift, 0, 0, 2.6, 1.9);
  kit.block(lift, 0, 0.52, 0, 1.56, 0.54, 1.0, PALETTE.amber, 0.14);
  kit.block(lift, -0.52, 0.88, 0, 0.54, 0.3, 1.0, PALETTE.orange, 0.06);
  for (const x of [-0.5, 0.52]) {
    for (const z of [-0.48, 0.48]) {
      kit.tube(lift, x, 0.29, z, 0.28, 0.17, PALETTE.navy).rotation.x = PI / 2;
      kit.tube(lift, x, 0.29, z * 1.18, 0.12, 0.02, kit.chromeMat).rotation.x = PI / 2;
      kit.block(lift, x, 1.28, z * 0.84, 0.07, 1.36, 0.07, PALETTE.navy);
    }
  }
  kit.block(lift, 0, 1.97, 0, 1.34, 0.12, 1.14, PALETTE.amber, 0.03);
  kit.block(lift, -0.15, 1.1, 0, 0.42, 0.44, 0.56, PALETTE.navy);
  for (const z of [-0.24, 0.24]) kit.block(lift, 0.82, 1.24, z, 0.085, 1.94, 0.1, PALETTE.navy);
  const forks = kit.group(lift, 1.2, 0.36, 0);
  for (const z of [-0.24, 0.24]) kit.block(forks, 0, 0, z, 0.88, 0.09, 0.074, PALETTE.navy);
  makeCarton(forks, 0, 0.055, 0, 0.88, PALETTE.violet);
  kit.batch(forks);
  lift.remove(forks);
  kit.batch(lift);
  lift.add(forks);
  addObstacle(11.6, 14.3, 1.3, 3.6);

  // 6. ĐƯỜNG GIAO HÀNG, BÃI ĐỖ, CỔNG XUẤT HÀNG & XE TẢI NOVAPOP
  // Đường nhựa chạy dọc toàn mặt Nam (Z = 6.7 .. 11.7)
  kit.block(staticGroup, 0, -0.02, 9.25, 37.6, 0.08, 4.9, PALETTE.asphalt);
  for (const z of [6.92, 11.58]) {
    kit.block(staticGroup, 0, 0.025, z, 37.2, 0.015, 0.07, 0xfde68a);
  }
  // Vạch đứt tim đường bằng InstancedMesh
  const dashGeo = new T.BoxGeometry(1.15, 0.014, 0.09);
  const dashes = new T.InstancedMesh(dashGeo, kit.mat(PALETTE.asphaltLine), 20);
  const dDummy = new T.Object3D();
  for (let i = 0; i < 20; i++) {
    dDummy.position.set(-17.1 + i * 1.8, 0.026, 9.25);
    dDummy.updateMatrix();
    dashes.setMatrixAt(i, dDummy.matrix);
  }
  staticGroup.add(dashes);

  // Vạch sang đường trước cửa Quầy Lễ tân (X = -12.8)
  for (let i = 0; i < 6; i++) {
    kit.block(staticGroup, -14.0 + i * 0.48, 0.028, 9.25, 0.26, 0.014, 3.6, PALETTE.whiteBlue);
  }

  // Bờ vỉa hè sơn trắng-xanh & cọc tiêu an toàn
  for (let i = 0; i < 44; i++) {
    kit.block(staticGroup, -18.2 + i * 0.85, 0.07, 6.64, 0.82, 0.14, 0.18, i % 2 ? PALETTE.whiteBlue : PALETTE.navyLight);
  }
  for (const bx of [-17.4, -10.0, -3.5, 3.1, 11.3, 17.4]) {
    kit.tube(staticGroup, bx, 0.34, 6.52, 0.09, 0.64, PALETTE.amber);
    kit.tube(staticGroup, bx, 0.46, 6.52, 0.098, 0.1, PALETTE.navy);
  }

  // Cổng xuất hàng khu Kho vận
  kit.block(staticGroup, 11.5, 1.5, 6.4, 0.3, 3.0, 0.35, PALETTE.navyMid);
  kit.block(staticGroup, 17.5, 1.5, 6.4, 0.3, 3.0, 0.35, PALETTE.navyMid);
  kit.block(staticGroup, 14.5, 2.95, 6.4, 6.3, 0.42, 0.4, PALETTE.navyMid, 0.04);
  kit.makeSign(staticGroup, "CỔNG XUẤT NHẬP HÀNG", 14.5, 2.95, 6.62, 3.8, 0.32, {
    bg: "#10152B",
    accent: "#FF9F2E",
  });

  // XE TẢI VẬN CHUYỂN NOVAPOP (có bánh quay theo quãng đường, cửa thùng đóng mở, đèn pha sáng ban đêm)
  const truckHomeX = 12.2;
  const truck = kit.group(world, truckHomeX, 0, 8.95);
  kit.shade(truck, 0, 0, 7.2, 2.9, 0.03);

  const truckStatic = kit.group(truck);
  kit.block(truckStatic, 0, 0.68, 0, 5.7, 0.34, 1.82, PALETTE.navy, 0.1);
  kit.block(truckStatic, 0.9, 1.66, 0, 4.0, 2.04, 1.9, PALETTE.violet, 0.12);
  for (const s of [-1, 1]) {
    const side = kit.makeSign(truck, "NovaPop", 0.9, 1.72, s * 0.97, 3.55, 0.96, {
      bg: "#5b21b6",
      fg: "#ffffff",
      accent: "#00D9FF",
      sub: "GIAO HÀNG NHANH",
      italic: true,
    });
    if (s < 0) side.rotation.y = PI;
    kit.block(truckStatic, 0.88, 0.84, s * 0.965, 3.76, 0.08, 0.04, PALETTE.cyan);
  }
  // Cabin xe tải
  kit.block(truckStatic, -2.06, 1.04, 0, 1.78, 0.86, 1.88, 0x06b6d4, 0.15);
  kit.block(truckStatic, -2.0, 1.86, 0, 1.54, 1.02, 1.8, PALETTE.cyan, 0.14);
  kit.block(truckStatic, -2.02, 1.88, 0, 1.62, 0.66, 1.84, 0x1e3a5f, 0.09);
  kit.block(truckStatic, -1.98, 2.34, 0, 1.7, 0.19, 1.94, PALETTE.whiteBlue, 0.07);
  kit.block(truckStatic, -2.96, 0.75, 0, 0.22, 0.22, 1.94, PALETTE.whiteBlue, 0.04);

  // Đèn pha phát sáng
  const headlightMat = kit.mat(0xfff9c4, {
    emissive: 0xfff59d,
    emissiveIntensity: 0.7,
    nightIntensity: 2.5,
    neon: true,
  });
  for (const s of [-1, 1]) {
    kit.block(truck, -2.95, 1.14, s * 0.64, 0.09, 0.19, 0.36, headlightMat, 0.02, {
      castShadow: false,
      exempt: true,
    });
    kit.block(truckStatic, -2.58, 1.92, s * 1.04, 0.16, 0.34, 0.16, PALETTE.navy);
  }
  kit.batch(truckStatic);

  // 2 cánh cửa thùng sau xe tải (mở ra khi xuất kho stage === 4)
  const makeRearDoor = (side) => {
    const pivot = kit.group(truck, 2.9, 1.66, side * 0.9);
    kit.block(pivot, 0, 0, -side * 0.44, 0.08, 1.88, 0.86, 0x6d28d9, 0.02);
    kit.block(pivot, 0.05, 0, -side * 0.76, 0.04, 0.65, 0.06, kit.chromeMat);
    return pivot;
  };
  const rearDoorL = makeRearDoor(-1);
  const rearDoorR = makeRearDoor(1);

  // 6 bánh xe quay thực theo quãng đường
  const wheelGroups = [];
  for (const wx of [-2.04, 1.48, 2.26]) {
    for (const s of [-1, 1]) {
      const wg = kit.group(truck, wx, 0.44, s * 0.9);
      const tire = kit.tube(wg, 0, 0, 0, 0.42, 0.22, 0x1c253d, 0.42, 16);
      tire.rotation.x = PI / 2;
      const rim = kit.tube(wg, 0, 0, s * 0.11, 0.22, 0.03, PALETTE.ice, 0.22, 12);
      rim.rotation.x = PI / 2;
      // Nan hoa để thấy rõ bánh quay!
      kit.block(wg, 0, 0, s * 0.125, 0.34, 0.06, 0.02, PALETTE.navy);
      kit.block(wg, 0, 0, s * 0.125, 0.06, 0.34, 0.02, PALETTE.navy);
      wheelGroups.push(wg);
    }
  }

  // Collider click cho Xe tải
  const truckHit = new T.Mesh(
    new T.BoxGeometry(6.2, 2.8, 2.4),
    new T.MeshBasicMaterial({ visible: false }),
  );
  truckHit.position.set(0, 1.4, 0);
  truckHit.userData = { pickType: "truck", label: "Xe tải giao hàng NovaPop" };
  truck.add(truckHit);
  clickables.push(truckHit);

  kit.batch(staticGroup);

  // Biến trạng thái hoạt ảnh
  let beltOffset = 0;
  let truckBack = 0;
  let priorStage = 0;
  let lastTruckX = truckHomeX;
  let wheelAngle = 0;
  let manualLineRun = false;

  function setManualLine(on) {
    manualLineRun = !!on;
  }

  function updateStockVisuals(stockArr) {
    if (!stockArr) return;
    stockArr.forEach((qty, sku) => {
      const list = dynamicCartons[sku];
      if (!list) return;
      const visibleCount = qty <= 0 ? 0 : Math.min(list.length, Math.max(1, Math.ceil((qty / 70) * list.length)));
      list.forEach((c, idx) => {
        c.visible = idx < visibleCount;
      });
    });
  }

  function update(dt, time, order, state) {
    const stage = order?.stage || 0;
    const dur = [1, 3, 4, 10, 5, 7][stage] || 1;
    const p = order ? Math.min(order.elapsed / dur, 1) : 0;

    // Cập nhật số lượng thùng hàng trên kệ theo tồn kho thực tế
    if (state?.stock) updateStockVisuals(state.stock);

    // Dây chuyền sản xuất
    const running = stage === 3 || manualLineRun;
    const activeSku = order?.sku ?? 0;
    canBodyMat.color.set(products[activeSku].color);

    if (running) {
      beltOffset += dt * 0.92;
      const pulse = 0.5 + 0.5 * Math.sin(time * 8);
      beaconMats.forEach((m) => {
        m.color.setHex(stage === 3 ? PALETTE.cyan : PALETTE.violet);
        m.emissive.setHex(stage === 3 ? PALETTE.cyan : PALETTE.violet);
        m.emissiveIntensity = 0.7 + pulse * 1.4;
      });
      if (stage === 3) {
        updateGauge(`ĐÓNG LON ${products[activeSku].code} · ${Math.round(p * 100)}%`, p, products[activeSku].color);
      } else {
        updateGauge("CHẠY KIỂM TRA DÂY CHUYỀN", (time * 0.25) % 1, "#7C3AED");
      }
    } else {
      beaconMats.forEach((m) => {
        m.color.setHex(PALETTE.green);
        m.emissive.setHex(PALETTE.green);
        m.emissiveIntensity = 0.65;
      });
      updateGauge("MÁY SẴN SÀNG", 0, "#10B981");
    }

    cans.forEach((c, i) => {
      c.position.x = 4.18 + ((i * 0.62 + beltOffset) % 6.2);
      c.rotation.y = beltOffset * 2.0 + i * 0.45;
    });
    presses.forEach((m, i) => {
      m.position.y = 2.12 + (running ? 0.16 * Math.sin(i * 1.8 + time * 10) : 0);
    });

    // Xe nâng xuất kho (stage === 4)
    lift.position.x = 12.8 + (stage === 4 ? 0.95 * Math.sin(p * PI * 2) : 0);
    lift.position.z = 2.4 + (stage === 4 ? 1.55 * Math.sin(p * PI) : 0);
    forks.position.y = 0.34 + (stage === 4 ? 0.85 * Math.sin(p * PI) ** 2 : 0);

    // Cửa thùng xe tải đóng mở mượt khi đang bốc hàng (stage === 4)
    const doorTarget = stage === 4 ? 1.75 : 0;
    rearDoorL.rotation.y += (-doorTarget - rearDoorL.rotation.y) * Math.min(1, dt * 6);
    rearDoorR.rotation.y += (doorTarget - rearDoorR.rotation.y) * Math.min(1, dt * 6);

    // Xe tải rời nhà máy khi giao hàng (stage === 5) và quay về sau khi hoàn thành
    if (priorStage === 5 && stage !== 5) truckBack = 1;
    truckBack = Math.max(0, truckBack - dt / 5.5);
    const travelRatio = stage === 5 ? p : truckBack;
    truck.position.x = truckHomeX - 24.5 * (0.5 - 0.5 * Math.cos(PI * travelRatio));

    // Quay bánh xe theo đúng quãng đường di chuyển
    const dx = truck.position.x - lastTruckX;
    lastTruckX = truck.position.x;
    if (Math.abs(dx) > 0.0001) {
      wheelAngle += dx / 0.42; // r = 0.42
      for (const wg of wheelGroups) wg.rotation.z = -wheelAngle;
    }

    priorStage = stage;
  }

  return {
    obstacles,
    clickables,
    update,
    setManualLine,
    isManualLine: () => manualLineRun,
    getTruckPosition: () => truck.position.clone(),
    getTruckStatus: (order) => {
      if (order?.stage === 4) return "Đang bốc hàng lên thùng";
      if (order?.stage === 5) return "Đang giao hàng đến đại lý";
      if (truckBack > 0.02) return "Đang quay về nhà máy";
      return "Đang đỗ tại bãi xuất hàng";
    },
  };
}
