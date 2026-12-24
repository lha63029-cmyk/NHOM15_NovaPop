import * as T from "three";
import { PALETTE, PI, ZONES } from "./campus.js";
import { products } from "../model.js";

// Nhà máy Sản xuất Quy mô lớn Khu B (X: -20..+14, Z: -34..-11):
// - 4 bồn chứa công nghiệp bằng thép + đường ống + đồng hồ áp suất.
// - Dây chuyền 1: Nước ngọt đóng lon (chiết rót piston lên xuống, đóng nắp, dán nhãn).
// - Dây chuyền 2: Nước ngọt đóng chai PET (băng chuyền song song, chai nước có cổ & nắp chạy liên tục).
// - Dây chuyền 3: Đóng gói & Phân loại với 2 CÁNH TAY ROBOT 3 KHỚP gắp lon/thùng đặt lên pallet + máy đóng thùng!
// - 3 phòng chức năng vách kính phía Nam xưởng: Phòng Điều khiển SX, Phòng R&D, Phòng QC.
export function buildFactoryInterior(world, kit) {
  const b = ZONES.factory;
  const g = kit.group(world);
  const y0 = b.floorY;
  const clickables = [];

  // 1. HỆ THỐNG 4 BỒN CHỨA CÔNG NGHIỆP BẰNG THÉP + VAN & ĐỒNG HỒ ÁP SUẤT (Z = -30.5)
  for (let i = 0; i < 4; i++) {
    const x = -15.2 + i * 4.4;
    const z = -30.5;
    const tone = [PALETTE.violet, PALETTE.orange, PALETTE.green, PALETTE.pink][i];
    kit.shade(g, x, z, 3.6, 3.6, y0 + 0.02);
    kit.tube(g, x, y0 + 0.35, z, 1.38, 0.7, PALETTE.navy);
    kit.tube(g, x, y0 + 2.8, z, 1.25, 4.4, 0xf2f7ff, 1.25, 22, { roughness: 0.24, metalness: 0.5 });
    kit.tube(g, x, y0 + 2.5, z, 1.28, 1.15, tone, 1.28, 22);
    kit.tube(g, x, y0 + 5.15, z, 1.28, 0.25, kit.metalMat);
    kit.tube(g, x, y0 + 5.65, z, 0.45, 0.75, PALETTE.ice, 1.25);
    // Đồng hồ áp suất & van điều khiển mặt trước bồn
    kit.tube(g, x, y0 + 1.45, z + 1.3, 0.26, 0.08, PALETTE.pureWhite).rotation.x = PI / 2;
    kit.tube(g, x, y0 + 1.45, z + 1.35, 0.2, 0.04, PALETTE.navy).rotation.x = PI / 2;
    kit.tube(g, x + 0.65, y0 + 1.1, z + 1.15, 0.16, 0.06, PALETTE.red).rotation.x = PI / 2;
    kit.rod(g, [x, y0 + 6.0, z], [x, y0 + 6.5, z], 0.14, kit.chromeMat);
    kit.rod(g, [x, y0 + 6.5, z], [x, y0 + 6.5, -33.2], 0.14, kit.chromeMat);
  }
  kit.rod(g, [-15.8, y0 + 6.5, -33.2], [1.0, y0 + 6.5, -33.2], 0.16, kit.chromeMat);

  // Vật liệu màu sản phẩm động theo SKU đang sản xuất
  const productMat = new T.MeshStandardMaterial({
    color: PALETTE.violet,
    roughness: 0.26,
    metalness: 0.45,
  });
  const beaconMats = [];

  function buildConveyorBase(cx, z, len, accentHex, stations) {
    kit.shade(g, cx, z, len + 1.4, 2.8, y0 + 0.02);
    for (let x = cx - len / 2 + 1.2; x <= cx + len / 2 - 1.0; x += 3.8) {
      for (const sz of [z - 0.7, z + 0.7]) {
        kit.block(g, x, y0 + 0.6, sz, 0.2, 1.2, 0.2, kit.darkMetalMat);
      }
    }
    kit.block(g, cx, y0 + 1.25, z, len, 0.34, 1.56, PALETTE.navy, 0.06);
    kit.block(g, cx, y0 + 1.46, z - 0.8, len, 0.06, 0.08, kit.ledCyan, 0, { castShadow: false, exempt: true });
    kit.block(g, cx, y0 + 1.46, z + 0.8, len, 0.06, 0.08, kit.ledCyan, 0, { castShadow: false, exempt: true });

    const rCount = Math.floor(len / 0.55);
    const rollerGeo = new T.CylinderGeometry(0.12, 0.12, 1.42, 8);
    rollerGeo.rotateX(PI / 2);
    const rollers = new T.InstancedMesh(rollerGeo, kit.metalMat, rCount);
    const rd = new T.Object3D();
    for (let i = 0; i < rCount; i++) {
      rd.position.set(cx - len / 2 + 0.4 + i * 0.55, y0 + 1.44, z);
      rd.updateMatrix();
      rollers.setMatrixAt(i, rd.matrix);
    }
    g.add(rollers);

    const presses = [];
    for (const st of stations) {
      for (const sz of [z - 0.96, z + 0.96]) {
        kit.block(g, st.x, y0 + 1.78, sz, 0.52, 3.55, 0.3, st.col, 0.05);
      }
      kit.block(g, st.x, y0 + 3.58, z, 1.28, 0.76, 2.45, st.col, 0.08);
      kit.makeSign(g, st.label, st.x, y0 + 3.58, z + 1.26, 1.22, 0.36, {
        bg: "#121A35",
        accent: accentHex,
      });
      const bm = new T.MeshStandardMaterial({
        color: PALETTE.green,
        emissive: PALETTE.green,
        emissiveIntensity: 0.9,
      });
      beaconMats.push(bm);
      const bc = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.28, 10), bm);
      bc.position.set(st.x, y0 + 4.12, z);
      bc.userData.exempt = true;
      world.add(bc);
      presses.push(kit.tube(world, st.x, y0 + 2.85, z, 0.18, 0.85, kit.chromeMat));
    }
    return presses;
  }

  // 2. DÂY CHUYỀN 1: NƯỚC NGỌT ĐÓNG LON (Z = -19.2, X: -16..+4)
  const line1Z = -19.2;
  const presses1 = buildConveyorBase(-6.0, line1Z, 19.6, "#00D9FF", [
    { x: -11.5, col: 0x2563eb, label: "CHIẾT RÓT LON" },
    { x: -5.2, col: PALETTE.violet, label: "ĐÓNG NẮP LON" },
    { x: 0.8, col: PALETTE.pink, label: "DÁN NHÃN LON" },
  ]);
  const cans = [];
  for (let i = 0; i < 14; i++) {
    const c = kit.group(world, -15.4 + i * 1.38, y0 + 1.56, line1Z);
    kit.tube(c, 0, 0.3, 0, 0.18, 0.52, productMat);
    kit.tube(c, 0, 0.59, 0, 0.15, 0.07, kit.chromeMat, 0.18);
    cans.push(c);
  }

  // 3. DÂY CHUYỀN 2: NƯỚC NGỌT ĐÓNG CHAI PET (Z = -25.2, X: -16..+4)
  const line2Z = -25.2;
  const presses2 = buildConveyorBase(-6.0, line2Z, 19.6, "#FF4D9D", [
    { x: -10.5, col: 0x0284c7, label: "CHIẾT CHAI PET" },
    { x: -2.2, col: 0x7c3aed, label: "SIẾT NẮP CHAI" },
  ]);
  const bottles = [];
  for (let i = 0; i < 12; i++) {
    const bt = kit.group(world, -15.2 + i * 1.6, y0 + 1.56, line2Z);
    kit.tube(bt, 0, 0.34, 0, 0.17, 0.62, productMat);
    kit.tube(bt, 0, 0.74, 0, 0.08, 0.22, PALETTE.ice, 0.17);
    kit.tube(bt, 0, 0.88, 0, 0.09, 0.09, PALETTE.white);
    bottles.push(bt);
  }

  // 4. DÂY CHUYỀN 3: ĐÓNG GÓI, PHÂN LOẠI & 2 CÁNH TAY ROBOT GẮP SẢN PHẨM (X: +5..+13.2, Z: -26..-18)
  kit.block(g, 9.2, y0 + 1.25, -22.2, 7.6, 0.36, 2.2, PALETTE.navy, 0.08);
  // Máy đóng thùng carton tự động nối sang cầu chuyển Kho Thành phẩm D
  kit.block(g, 11.4, y0 + 2.45, -22.2, 2.6, 2.5, 2.8, PALETTE.violet, 0.1);
  kit.makeSign(g, "ĐÓNG THÙNG TỰ ĐỘNG", 11.4, y0 + 3.2, -20.76, 2.4, 0.44, { bg: "#121A35", accent: "#00D9FF" });
  const cartonsLine3 = [];
  for (let i = 0; i < 4; i++) {
    const k = kit.group(world, 6.2 + i * 1.85, y0 + 1.46, -22.2);
    kit.block(k, 0, 0.38, 0, 1.05, 0.72, 0.88, 0xf2b576, 0.04);
    kit.block(k, 0.15, 0.38, 0.45, 0.48, 0.28, 0.02, productMat);
    cartonsLine3.push(k);
  }

  // 2 CÁNH TAY ROBOT CÔNG NGHIỆP 3 KHỚP (gắp lon/chai sang dây chuyền đóng thùng!)
  function createRobotArm(rx, rz) {
    const base = kit.group(world, rx, y0, rz);
    kit.tube(base, 0, 0.32, 0, 0.72, 0.64, PALETTE.navy, 0.85, 16);
    const turret = kit.group(base, 0, 0.68, 0);
    kit.block(turret, 0, 0.3, 0, 0.85, 0.6, 0.85, PALETTE.amber, 0.1);
    const shoulder = kit.group(turret, 0, 0.55, 0);
    kit.block(shoulder, 0, 1.0, 0, 0.34, 2.0, 0.34, PALETTE.amber, 0.08);
    kit.sphere(shoulder, 0, 2.0, 0, 0.28, PALETTE.navy, 10);
    const elbow = kit.group(shoulder, 0, 2.0, 0);
    kit.block(elbow, 0, 0.85, 0, 0.26, 1.7, 0.26, PALETTE.white, 0.06);
    kit.block(elbow, 0, 1.78, 0, 0.42, 0.18, 0.42, kit.darkMetalMat, 0.03);
    // Kẹp gắp đôi phát sáng cyan
    kit.block(elbow, -0.16, 1.98, 0, 0.07, 0.32, 0.12, kit.ledCyan, 0.01, { castShadow: false, exempt: true });
    kit.block(elbow, 0.16, 1.98, 0, 0.07, 0.32, 0.12, kit.ledCyan, 0.01, { castShadow: false, exempt: true });
    return { turret, shoulder, elbow };
  }
  const robot1 = createRobotArm(6.2, -19.0);
  const robot2 = createRobotArm(6.2, -25.4);

  // 5. 3 PHÒNG CHỨC NĂNG TRONG NHÀ MÁY (Phía Nam xưởng Z = -15..-11.5): Điều khiển SX, R&D, QC
  const factoryRooms = [
    { x: -14.2, w: 9.2, title: "PHÒNG ĐIỀU KHIỂN SX", accent: "#00D9FF" },
    { x: -1.5, w: 9.2, title: "PHÒNG NGHIÊN CỨU R&D", accent: "#7047EB" },
    { x: 9.2, w: 8.2, title: "PHÒNG KIỂM ĐỊNH QC", accent: "#10B981" },
  ];
  for (const fr of factoryRooms) {
    kit.block(g, fr.x, y0 + 0.22, -15.4, fr.w, 0.44, 0.14, PALETTE.white);
    const gl = new T.Mesh(new T.BoxGeometry(fr.w, 2.2, 0.08), kit.innerGlassMat);
    gl.position.set(fr.x, y0 + 1.55, -15.4);
    gl.userData.exempt = true;
    g.add(gl);
    kit.block(g, fr.x, y0 + 0.78, -13.4, fr.w * 0.56, 0.1, 1.1, PALETTE.white, 0.04);
    kit.block(g, fr.x, y0 + 0.38, -13.4, fr.w * 0.46, 0.74, 0.85, PALETTE.navyMid);
    kit.makeSign(g, fr.title, fr.x, y0 + 2.85, -15.35, Math.min(fr.w - 1.2, 5.2), 0.52, {
      bg: "#121A35",
      accent: fr.accent,
    });
  }

  // Bảng SCADA tiến độ sản xuất lớn
  const scada = kit.createLiveDashboard("SCADA · 3 DÂY CHUYỀN & ROBOT NOVAPOP", "#00D9FF");
  kit.block(g, 8.2, y0 + 4.2, -33.2, 7.6, 3.4, 0.22, PALETTE.navy, 0.08);
  const scadaMesh = new T.Mesh(new T.PlaneGeometry(7.1, 3.0), scada.material);
  scadaMesh.position.set(8.2, y0 + 4.2, -33.05);
  scadaMesh.userData.exempt = true;
  g.add(scadaMesh);

  // Collider click cho Nhà máy 3 Dây chuyền
  const hit = new T.Mesh(
    new T.BoxGeometry(28, 5.5, 14),
    new T.MeshBasicMaterial({ visible: false }),
  );
  hit.position.set(-2.5, y0 + 2.7, -22.2);
  hit.userData = { pickType: "machine", label: "Khu B · Nhà máy 3 Dây chuyền & Robot NovaPop" };
  world.add(hit);
  clickables.push(hit);

  kit.batch(g);

  let beltOffset = 0;
  let manualRun = false;

  function update(dt, time, order) {
    const stage = order?.stage || 0;
    const running = stage === 3 || manualRun;
    const sku = order?.sku ?? 0;
    productMat.color.set(products[sku].color);

    if (running) {
      beltOffset += dt * 2.3;
      const pulse = 0.6 + 0.5 * Math.sin(time * 8);
      beaconMats.forEach((m) => {
        m.color.setHex(stage === 3 ? PALETTE.cyan : PALETTE.violet);
        m.emissive.setHex(stage === 3 ? PALETTE.cyan : PALETTE.violet);
        m.emissiveIntensity = 0.8 + pulse * 1.2;
      });
    } else {
      beaconMats.forEach((m) => {
        m.color.setHex(PALETTE.green);
        m.emissive.setHex(PALETTE.green);
        m.emissiveIntensity = 0.7;
      });
    }

    // Dây chuyền 1 (Lon), Dây chuyền 2 (Chai PET), Dây chuyền 3 (Thùng carton)
    cans.forEach((c, i) => {
      c.position.x = -15.5 + ((i * 1.38 + beltOffset) % 19.3);
      c.rotation.y = beltOffset * 1.4 + i * 0.4;
    });
    bottles.forEach((bt, i) => {
      bt.position.x = -15.5 + ((i * 1.6 + beltOffset * 0.88) % 19.2);
    });
    cartonsLine3.forEach((k, i) => {
      k.position.x = 5.6 + ((i * 1.85 + beltOffset * 0.55) % 7.4);
    });

    presses1.forEach((m, i) => {
      m.position.y = y0 + 2.85 + (running ? 0.36 * Math.sin(i * 1.7 + time * 10) : 0);
    });
    presses2.forEach((m, i) => {
      m.position.y = y0 + 2.85 + (running ? 0.34 * Math.sin(i * 2.1 + time * 9) : 0);
    });

    // Hoạt ảnh 2 cánh tay Robot 3 khớp gắp sản phẩm đặt vào máy đóng thùng!
    const rSpeed = running ? 2.4 : 0.45;
    const wave1 = Math.sin(time * rSpeed);
    robot1.turret.rotation.y = 0.65 * wave1 - 0.8;
    robot1.shoulder.rotation.z = 0.38 + 0.25 * Math.cos(time * rSpeed);
    robot1.elbow.rotation.z = 0.95 - 0.35 * Math.sin(time * rSpeed * 2);

    const wave2 = Math.cos(time * rSpeed + 1.0);
    robot2.turret.rotation.y = 0.65 * wave2 + 0.8;
    robot2.shoulder.rotation.z = 0.38 + 0.25 * Math.sin(time * rSpeed);
    robot2.elbow.rotation.z = 0.95 - 0.35 * Math.cos(time * rSpeed * 2);
  }

  return {
    clickables,
    update,
    setManualLine: (on) => (manualRun = !!on),
    isManualLine: () => manualRun,
  };
}
