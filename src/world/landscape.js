import * as T from "three";
import { CAMPUS, PALETTE, PI, ZONES } from "./campus.js";

// Ngoại cảnh khu công nghiệp thông minh 120m x 90m:
// Cổng chính NOVAPOP + Bảng tên + Chốt bảo vệ + Barrier tự động + Camera an ninh,
// Cổng xe tải Logistics riêng + Barrier tự động, Hàng rào bao quanh,
// Lon NovaPop khổng lồ xoay tại quảng trường, Đài phun nước có hoạt ảnh,
// Cột cờ & Cờ Việt Nam chuyển động, Đèn đường tự bật ban đêm, Cây xanh đung đưa, Ghế đá, Bồn hoa, Billboard 4 vị.
export function buildLandscape(world, kit) {
  const g = kit.group(world);

  // 1. HÀNG RÀO BAO QUANH KHUÔN VIÊN (X: -58..+58, Z: -42..+39.5)
  function buildFenceSegment(x1, z1, x2, z2) {
    const isX = Math.abs(z2 - z1) < 0.01;
    const len = isX ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    if (len < 0.5) return;
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    // Chân tường xây thấp 0.55m
    kit.block(g, mx, 0.28, mz, isX ? len : 0.28, 0.56, isX ? 0.28 : len, PALETTE.white, 0.03);
    // Thanh rào ngang trên & giữa
    kit.block(g, mx, 1.85, mz, isX ? len : 0.08, 0.09, isX ? 0.08 : len, kit.darkMetalMat);
    kit.block(g, mx, 1.2, mz, isX ? len : 0.06, 0.06, isX ? 0.06 : len, kit.darkMetalMat);
    // Các trụ bê tông cách nhau 5m
    const posts = Math.max(2, Math.round(len / 5.5) + 1);
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1);
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      kit.block(g, px, 1.08, pz, 0.36, 2.16, 0.36, PALETTE.white, 0.04);
      kit.block(g, px, 2.2, pz, 0.42, 0.1, 0.42, PALETTE.navyMid, 0.02);
    }
  }

  // Mặt Nam chia đoạn chừa 2 cổng lớn: Cổng Chính (-33..-23) và Cổng Xe Tải (+40..+52)
  buildFenceSegment(CAMPUS.fenceMinX, CAMPUS.fenceMaxZ, CAMPUS.mainGateX - CAMPUS.mainGateW / 2, CAMPUS.fenceMaxZ);
  buildFenceSegment(CAMPUS.mainGateX + CAMPUS.mainGateW / 2, CAMPUS.fenceMaxZ, CAMPUS.truckGateX - CAMPUS.truckGateW / 2, CAMPUS.fenceMaxZ);
  buildFenceSegment(CAMPUS.truckGateX + CAMPUS.truckGateW / 2, CAMPUS.fenceMaxZ, CAMPUS.fenceMaxX, CAMPUS.fenceMaxZ);
  // 3 mặt còn lại (Bắc, Tây, Đông)
  buildFenceSegment(CAMPUS.fenceMinX, CAMPUS.fenceMinZ, CAMPUS.fenceMaxX, CAMPUS.fenceMinZ);
  buildFenceSegment(CAMPUS.fenceMinX, CAMPUS.fenceMinZ, CAMPUS.fenceMinX, CAMPUS.fenceMaxZ);
  buildFenceSegment(CAMPUS.fenceMaxX, CAMPUS.fenceMinZ, CAMPUS.fenceMaxX, CAMPUS.fenceMaxZ);

  // 2. CỔNG CHÍNH NOVAPOP + BẢNG TÊN CÔNG TY + CHỐT BẢO VỆ + BARRIER TỰ ĐỘNG + CAMERA AN NINH
  const barriers = [];

  function buildGate(cx, z, width, title, sub, accentHex, guardSide = 1) {
    const half = width / 2;
    // Hai trụ cổng lớn hiện đại
    for (const side of [-1, 1]) {
      const px = cx + side * (half + 0.7);
      kit.block(g, px, 2.75, z, 1.35, 5.5, 1.5, PALETTE.white, 0.14);
      kit.block(g, px, 2.75, z + 0.76, 0.16, 4.7, 0.1, accentHex === "#7047EB" ? kit.ledViolet : kit.ledCyan, 0.02, {
        castShadow: false,
        exempt: true,
      });
      // Camera an ninh trên đỉnh trụ cổng
      const camHead = kit.group(g, px, 5.65, z + 0.55);
      kit.block(camHead, 0, 0, 0, 0.22, 0.2, 0.48, PALETTE.navy, 0.04);
      kit.tube(camHead, 0, 0, 0.25, 0.06, 0.06, kit.ledCyan).rotation.x = PI / 2;
    }
    // Mái vòm cổng lớn phát sáng chữ NOVAPOP (chỉ chạy viền LED mảnh trước/sau để chữ luôn sắc nét không chói!)
    kit.block(g, cx, 5.65, z, width + 3.2, 1.35, 2.2, PALETTE.navy, 0.18);
    kit.block(g, cx, 6.38, z, width + 3.0, 0.14, 2.1, PALETTE.navyMid, 0.04);
    const gateLedMat = accentHex === "#7047EB" ? kit.ledCyan : kit.ledViolet;
    kit.block(g, cx, 6.42, z + 1.04, width + 2.8, 0.09, 0.12, gateLedMat, 0.02, {
      castShadow: false,
      exempt: true,
    });
    kit.block(g, cx, 6.42, z - 1.04, width + 2.8, 0.09, 0.12, gateLedMat, 0.02, {
      castShadow: false,
      exempt: true,
    });
    kit.makeSign(g, title, cx, 5.68, z + 1.12, width + 1.2, 1.05, {
      bg: "#121A35",
      fg: "#FFFFFF",
      accent: accentHex,
      sub,
      italic: title === "NOVAPOP",
      glow: true,
    });
    kit.makeSign(g, title, cx, 5.68, z - 1.12, width + 1.2, 1.05, {
      bg: "#121A35",
      fg: "#FFFFFF",
      accent: accentHex,
      sub,
      rotY: PI,
      italic: title === "NOVAPOP",
    });

    // Chốt bảo vệ hiện đại ngay cạnh cổng
    const gx = cx + guardSide * (half + 3.1);
    const gz = z - 1.65;
    kit.shade(g, gx, gz, 3.6, 3.0);
    kit.block(g, gx, 1.35, gz, 2.8, 2.7, 2.4, PALETTE.white, 0.12);
    kit.block(g, gx, 2.8, gz, 3.2, 0.22, 2.8, PALETTE.navyMid, 0.06);
    const gWin = new T.Mesh(new T.BoxGeometry(2.3, 1.1, 2.45), kit.facadeGlassMat);
    gWin.position.set(gx, 1.68, gz);
    gWin.userData.exempt = true;
    g.add(gWin);
    kit.makeSign(g, "BẢO VỆ", gx, 2.55, gz + 1.25, 1.6, 0.34, { bg: "#121A35", accent: accentHex });

    // Barrier tự động đóng mở mượt
    const bx = cx + guardSide * (half - 0.35);
    const bz = z - 0.8;
    kit.block(g, bx, 0.56, bz, 0.45, 1.12, 0.45, PALETTE.amber, 0.06);
    kit.block(g, bx, 1.15, bz, 0.36, 0.14, 0.36, PALETTE.navy);
    const armPivot = kit.group(world, bx, 0.96, bz);
    const armLen = width * 0.72;
    const armDir = -guardSide;
    for (let i = 0; i < 6; i++) {
      const segLen = armLen / 6;
      kit.block(
        armPivot,
        armDir * (i * segLen + segLen / 2 + 0.15),
        0,
        0,
        segLen - 0.02,
        0.1,
        0.08,
        i % 2 === 0 ? PALETTE.red : PALETTE.pureWhite,
        0.01,
      );
    }
    const barState = {
      id: title,
      x: cx,
      z,
      pivot: armPivot,
      dir: armDir,
      openAmt: 0,
    };
    barriers.push(barState);
    return barState;
  }

  const mainBarrier = buildGate(
    CAMPUS.mainGateX,
    CAMPUS.fenceMaxZ,
    CAMPUS.mainGateW,
    "NOVAPOP",
    "CỔNG CHÍNH · HÀNH CHÍNH & KHÁCH HÀNG",
    "#7047EB",
    1,
  );
  const truckBarrier = buildGate(
    CAMPUS.truckGateX,
    CAMPUS.fenceMaxZ,
    CAMPUS.truckGateW,
    "CỔNG LOGISTICS",
    "XE TẢI XUẤT NHẬP HÀNG NOVAPOP",
    "#00D9FF",
    -1,
  );

  // Tường đá bảng tên lớn "CÔNG TY CỔ PHẦN NƯỚC GIẢI KHÁT NOVAPOP" đặt trang trọng cạnh Cổng chính
  kit.block(g, -37.2, 1.35, 40.3, 7.6, 2.5, 0.65, PALETTE.navy, 0.1);
  kit.block(g, -37.2, 0.22, 40.3, 8.2, 0.44, 1.1, PALETTE.concrete, 0.06);
  kit.makeSign(g, "CÔNG TY CỔ PHẦN NƯỚC GIẢI KHÁT NOVAPOP", -37.2, 1.4, 40.66, 7.1, 1.9, {
    bg: "#121A35",
    fg: "#F8FAFF",
    accent: "#00D9FF",
    sub: "SMART INDUSTRIAL CAMPUS · 10.800 m²",
  });

  // 3. MÔ HÌNH LON NƯỚC NOVAPOP KHỔNG LỒ LÀM ĐIỂM NHẤN THƯƠNG HIỆU TẠI QUẢNG TRƯỜNG!
  const monumentX = -19.2;
  const monumentZ = 27.6;
  kit.tube(g, monumentX, 0.25, monumentZ, 3.1, 0.5, PALETTE.navyMid, 3.4, 28);
  kit.tube(g, monumentX, 0.68, monumentZ, 2.4, 0.45, PALETTE.white, 2.7, 28);
  const monRing = new T.Mesh(new T.TorusGeometry(2.55, 0.09, 10, 36), kit.ledCyan);
  monRing.rotation.x = PI / 2;
  monRing.position.set(monumentX, 0.92, monumentZ);
  monRing.userData.exempt = true;
  g.add(monRing);

  // Thân lon khổng lồ xoay nhẹ liên tục!
  const giantCan = kit.group(world, monumentX, 1.0, monumentZ);
  const canBody = new T.Mesh(new T.CylinderGeometry(1.48, 1.48, 4.9, 32), kit.giantCanLabelMat());
  canBody.position.y = 2.75;
  canBody.castShadow = true;
  giantCan.add(canBody);
  kit.tube(giantCan, 0, 5.45, 0, 1.24, 0.52, kit.chromeMat, 1.48, 28);
  kit.tube(giantCan, 0, 5.76, 0, 1.32, 0.14, kit.chromeMat, 1.24, 28);
  kit.tube(giantCan, 0, 0.28, 0, 1.48, 0.45, kit.chromeMat, 1.22, 28);
  // Nắp khui lon 3D trên đỉnh
  kit.block(giantCan, 0.15, 5.88, 0, 0.62, 0.06, 0.34, PALETTE.navyLight, 0.02);

  // 4. ĐÀI PHUN NƯỚC CÓ HOẠT ẢNH TẠI TRUNG TÂM QUẢNG TRƯỜNG
  const fx = -28.0;
  const fz = 28.4;
  kit.tube(g, fx, 0.32, fz, 3.3, 0.64, PALETTE.white, 3.55, 28);
  const waterMat = new T.MeshPhysicalMaterial({
    color: 0x26c6f0,
    emissive: 0x006699,
    emissiveIntensity: 0.18,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.0,
    transparent: true,
    opacity: 0.84,
  });
  const waterPool = new T.Mesh(new T.CylinderGeometry(2.95, 2.95, 0.48, 28), waterMat);
  waterPool.position.set(fx, 0.34, fz);
  waterPool.userData.exempt = true;
  g.add(waterPool);
  kit.tube(g, fx, 0.95, fz, 0.45, 1.25, PALETTE.white, 0.72, 16);
  kit.tube(g, fx, 1.5, fz, 1.15, 0.22, PALETTE.ice, 0.65, 20);

  // Các hạt tia nước phun lên & rơi theo quỹ đạo parabol
  const dropGeo = new T.SphereGeometry(0.11, 8, 8);
  const dropMat = new T.MeshStandardMaterial({
    color: 0xdff8ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 0.4,
    roughness: 0.1,
  });
  const dropCount = 32;
  const fountainDrops = new T.InstancedMesh(dropGeo, dropMat, dropCount);
  fountainDrops.userData.exempt = true;
  world.add(fountainDrops);

  // 5. CỘT CỜ & CỜ VIỆT NAM BAY PHẤP PHỚI TRƯỚC QUẢNG TRƯỜNG
  const flagX = -34.2;
  const flagZ = 28.2;
  const flags = [];
  [
    { x: flagX, z: flagZ, h: 9.2, mat: kit.vietnamFlagMat(), w: 2.4, fh: 1.6 },
    { x: flagX - 1.8, z: flagZ + 0.5, h: 7.8, mat: kit.mat(PALETTE.violet, { side: T.DoubleSide }), w: 1.9, fh: 1.25 },
    { x: flagX + 1.8, z: flagZ + 0.5, h: 7.8, mat: kit.mat(PALETTE.cyan, { side: T.DoubleSide }), w: 1.9, fh: 1.25 },
  ].forEach((f, idx) => {
    kit.tube(g, f.x, 0.24, f.z, 0.42, 0.48, PALETTE.white, 0.52, 12);
    kit.tube(g, f.x, f.h / 2 + 0.2, f.z, 0.08, f.h, kit.chromeMat, 0.12, 10);
    kit.sphere(g, f.x, f.h + 0.28, f.z, 0.16, PALETTE.amber, 10);

    const fg = new T.PlaneGeometry(f.w, f.fh, 10, 4);
    fg.translate(f.w / 2, 0, 0);
    const fm = new T.Mesh(fg, f.mat);
    fm.position.set(f.x + 0.08, f.h - f.fh / 2 - 0.12, f.z);
    fm.castShadow = true;
    fm.userData.exempt = true;
    world.add(fm);
    flags.push({ mesh: fm, basePos: fg.attributes.position.array.slice(), phase: idx * 1.4, w: f.w });
  });

  // 6. BIỂN QUẢNG CÁO SẢN PHẨM NOVAPOP LỚN (BILLBOARD NGOÀI TRỜI)
  {
    const bx = 22.5;
    const bz = 32.5;
    kit.tube(g, bx - 2.6, 2.2, bz, 0.22, 4.4, kit.darkMetalMat);
    kit.tube(g, bx + 2.6, 2.2, bz, 0.22, 4.4, kit.darkMetalMat);
    kit.block(g, bx, 5.2, bz, 8.6, 4.4, 0.4, PALETTE.navy, 0.1);
    const board = new T.Mesh(new T.PlaneGeometry(8.1, 4.05), kit.productBillboardMat());
    board.position.set(bx, 5.2, bz + 0.22);
    board.userData.exempt = true;
    g.add(board);
    // 3 đèn rọi chiếu sáng biển quảng cáo
    for (const dx of [-2.8, 0, 2.8]) {
      kit.block(g, bx + dx, 7.55, bz + 0.65, 0.36, 0.18, 0.45, PALETTE.navyMid);
      kit.block(g, bx + dx, 7.45, bz + 0.72, 0.28, 0.08, 0.2, kit.ledWarm, 0.01, { castShadow: false, exempt: true });
    }
  }

  // 7. CÔNG VIÊN SINH HOẠT KHU F: BỒN HOA, GHẾ ĐÁ, BÀN CAFÉ Ô CHE NẮNG
  const flowerColors = [PALETTE.pink, PALETTE.amber, PALETTE.violet, PALETTE.cyan];
  [
    [-3.5, 6.0], [3.5, 6.0], [-3.5, 15.5], [3.5, 15.5],
    [-33.5, 22.5], [-19.5, 22.5],
  ].forEach(([bx, bz], idx) => {
    kit.block(g, bx, 0.22, bz, 3.2, 0.44, 1.5, PALETTE.white, 0.12);
    kit.block(g, bx, 0.46, bz, 2.75, 0.16, 1.1, PALETTE.grassDark, 0.04);
    for (let k = -2; k <= 2; k++) {
      kit.sphere(g, bx + k * 0.52, 0.64, bz + (k % 2) * 0.2, 0.19, flowerColors[(idx + Math.abs(k)) % 4], 8);
    }
  });

  // Ghế đá & bàn cà phê có ô che nắng ngoài trời trong công viên Khu F
  for (const [sx, sz, ry] of [
    [-1.5, 11.2, 0], [4.5, 11.2, PI], [-23.5, 31.8, -0.5], [-32.5, 31.8, 0.5],
  ]) {
    const bench = kit.group(g, sx, 0, sz);
    bench.rotation.y = ry;
    kit.block(bench, 0, 0.46, 0, 1.9, 0.12, 0.62, PALETTE.concrete, 0.04);
    kit.block(bench, 0, 0.78, -0.26, 1.9, 0.45, 0.1, PALETTE.woodWarm, 0.03);
    kit.block(bench, -0.68, 0.22, 0, 0.2, 0.44, 0.52, PALETTE.concreteDark);
    kit.block(bench, 0.68, 0.22, 0, 0.2, 0.44, 0.52, PALETTE.concreteDark);
  }
  for (const [ux, uz, col] of [[1.5, 14.5, PALETTE.violet], [6.2, 14.5, PALETTE.pink]]) {
    kit.tube(g, ux, 0.42, uz, 0.08, 0.84, kit.darkMetalMat);
    kit.tube(g, ux, 0.85, uz, 0.75, 0.08, PALETTE.white, 0.75, 16);
    kit.tube(g, ux, 1.65, uz, 0.05, 2.3, kit.chromeMat);
    kit.tube(g, ux, 2.75, uz, 0.12, 0.52, col, 1.65, 14);
  }

  // 8. CÂY XANH NHIỀU KÍCH THƯỚC KHẮP KHUÔN VIÊN (InstancedMesh + hoạt ảnh đung đưa nhẹ theo gió!)
  const treeCoords = [
    // Viền Tây
    [-56.2, -38], [-56.2, -8], [-56.2, 6], [-56.2, 14], [-56.2, 20], [-56.2, 38],
    // Viền Bắc
    [-46, -40.8], [-32, -40.8], [-16, -40.8], [0, -40.8], [16, -40.8], [32, -40.8], [56.2, -36],
    // Viền Đông & Công viên Khu F
    [56.2, -16], [56.2, 4], [56.2, 28],
    [-4.2, 3.2], [1.2, 3.2], [6.4, 3.2], [-4.2, 10.5], [6.8, 10.2], [-4.2, 18.2], [6.8, 18.2],
    // Xung quanh Hành chính, Quảng trường & Bãi xe
    [-48, 8], [-48, 17], [-11, 23], [-36, 22], [-15, 22],
    [16, 23], [28, 23], [32, 33], [-48, 38], [-16, 38], [8, 38], [28, 38],
  ];
  const treeCount = treeCoords.length;
  const trunkGeo = new T.CylinderGeometry(0.18, 0.3, 2.0, 9);
  const crownGeo = new T.IcosahedronGeometry(1.38, 2);
  const subCrownGeo = new T.IcosahedronGeometry(0.92, 1);
  const trunkInst = new T.InstancedMesh(trunkGeo, kit.mat(0x69462f, { roughness: 0.9, bump: true }), treeCount);
  // Tán cây 2 tầng tự nhiên hơn thay vì 1 khối đơn điệu!
  const crownMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.02,
    bumpMap: kit.fineBumpTex,
    bumpScale: 0.05,
  });
  const crownInst = new T.InstancedMesh(crownGeo, crownMat, treeCount);
  const subCrownInst = new T.InstancedMesh(subCrownGeo, crownMat, treeCount * 2);
  trunkInst.castShadow = crownInst.castShadow = subCrownInst.castShadow = true;
  crownInst.receiveShadow = subCrownInst.receiveShadow = true;

  const tDummy = new T.Object3D();
  const cTmp = new T.Color();
  const treeMeta = treeCoords.map(([x, z], i) => {
    const scale = 0.8 + (i % 4) * 0.22;
    tDummy.position.set(x, 0.98 * scale, z);
    tDummy.scale.set(scale, scale, scale);
    tDummy.rotation.set(0, i * 0.7, 0);
    tDummy.updateMatrix();
    trunkInst.setMatrixAt(i, tDummy.matrix);

    tDummy.position.set(x, 2.38 * scale, z);
    tDummy.scale.set(scale, scale * 1.05, scale);
    tDummy.updateMatrix();
    crownInst.setMatrixAt(i, tDummy.matrix);
    cTmp.setHex(PALETTE.grass);
    crownInst.setColorAt(i, cTmp);

    // 2 chùm lá phụ tạo dáng cây tự nhiên (k=0 tán nhánh hông, k=1 tầng chóp trên phủ tuyết Mùa Đông!)
    const subOffsets = [];
    for (let k = 0; k < 2; k++) {
      const ang = i * 1.7 + k * 2.6;
      const ox = Math.cos(ang) * (k === 0 ? 0.72 : 0.22) * scale;
      const oy = (k === 0 ? 2.02 : 3.08) * scale;
      const oz = Math.sin(ang) * (k === 0 ? 0.72 : 0.22) * scale;
      const sc = scale * (k === 0 ? 0.94 : 0.88);
      subOffsets.push({ ox, oy, oz, sc });
      tDummy.position.set(x + ox, oy, z + oz);
      tDummy.scale.set(sc, k === 1 ? sc * 0.72 : sc, sc);
      tDummy.updateMatrix();
      subCrownInst.setMatrixAt(i * 2 + k, tDummy.matrix);
      subCrownInst.setColorAt(i * 2 + k, cTmp);
    }
    return { x, z, scale, phase: i * 0.9, subOffsets };
  });
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  if (subCrownInst.instanceColor) subCrownInst.instanceColor.needsUpdate = true;
  world.add(trunkInst, crownInst, subCrownInst);

  // 9. HỆ THỐNG ĐÈN ĐƯỜNG + ĐÈN TRỤ SÂN VƯỜN + QUẦNG ÁNH SÁNG ẤM BAN ĐÊM (1 draw call InstancedMesh!)
  const lampPositions = [
    [-52, 40.8], [-38, 40.8], [-18, 40.8], [0, 40.8], [18, 40.8], [34, 40.8], [54, 40.8],
    [-22, 23], [-34, 23], [-8, -2.5], [16, -2.5], [38, -2.5],
    [40.5, -26], [40.5, -10], [40.5, 8], [40.5, 28], [55.2, 8], [55.2, -16],
  ];
  for (const [lx, lz] of lampPositions) {
    kit.tube(g, lx, 2.3, lz, 0.09, 4.6, kit.darkMetalMat, 0.13, 8);
    kit.block(g, lx, 4.62, lz, 0.22, 0.14, 0.9, PALETTE.navyMid, 0.03);
    kit.block(g, lx, 4.5, lz, 0.34, 0.1, 0.56, kit.ledWarm, 0.02, { castShadow: false, exempt: true });
  }

  // 8 đèn trụ sân vườn thấp dọc lối đi bộ nối Khu A <-> Công viên <-> Căn tin Khu F
  const bollardPositions = [
    [-11.2, 20.6], [-5.2, 20.6], [0.8, 20.6], [6.8, 20.6],
    [-8.6, 5.2], [-8.6, 15.8], [8.8, 6.2], [8.8, 16.0],
  ];
  for (const [bx, bz] of bollardPositions) {
    kit.tube(g, bx, 0.36, bz, 0.08, 0.72, PALETTE.navyMid, 0.1, 8);
    kit.tube(g, bx, 0.74, bz, 0.11, 0.16, kit.ledWarm, 0.11, 8, { castShadow: false, exempt: true });
    kit.tube(g, bx, 0.85, bz, 0.14, 0.06, PALETTE.navy, 0.14, 8);
  }

  // Quầng sáng vàng ấm chiếu xuống mặt đất dưới mỗi cột đèn đường & đèn vườn khi Ban đêm (không gây nặng GPU!)
  const poolCanvas = document.createElement("canvas");
  poolCanvas.width = poolCanvas.height = 128;
  const pctx = poolCanvas.getContext("2d");
  const pgr = pctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  pgr.addColorStop(0, "rgba(255, 224, 138, 0.42)");
  pgr.addColorStop(0.45, "rgba(255, 210, 110, 0.18)");
  pgr.addColorStop(1, "rgba(255, 200, 90, 0.0)");
  pctx.fillStyle = pgr;
  pctx.fillRect(0, 0, 128, 128);
  const poolTex = new T.CanvasTexture(poolCanvas);
  const poolMat = new T.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    opacity: 0.85,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const totalPools = lampPositions.length + bollardPositions.length;
  const poolGeo = new T.PlaneGeometry(1, 1);
  poolGeo.rotateX(-PI / 2);
  const nightPools = new T.InstancedMesh(poolGeo, poolMat, totalPools);
  nightPools.userData.noAO = true;
  nightPools.userData.exempt = true;
  nightPools.visible = false;
  const pDummy = new T.Object3D();
  lampPositions.forEach(([lx, lz], idx) => {
    pDummy.position.set(lx, 0.115, lz);
    pDummy.scale.set(9.2, 1, 9.2);
    pDummy.updateMatrix();
    nightPools.setMatrixAt(idx, pDummy.matrix);
  });
  bollardPositions.forEach(([bx, bz], idx) => {
    pDummy.position.set(bx, 0.115, bz);
    pDummy.scale.set(3.4, 1, 3.4);
    pDummy.updateMatrix();
    nightPools.setMatrixAt(lampPositions.length + idx, pDummy.matrix);
  });
  world.add(nightPools);

  kit.batch(g);

  // Hoạt ảnh nhẹ cho: Lon khổng lồ, Đài phun nước, Cờ Việt Nam, Cây xanh đung đưa & Barrier tự động
  const dropDummy = new T.Object3D();
  const swayDummy = new T.Object3D();

  function update(dt, time, truckPos, employees) {
    // 1. Lon NovaPop khổng lồ xoay nhẹ trên bệ LED
    giantCan.rotation.y += dt * 0.38;

    // 2. Tia nước đài phun nước chuyển động parabol liên tục
    for (let i = 0; i < dropCount; i++) {
      const u = (time * 0.72 + (i / dropCount) * 2.0) % 1.0;
      const angle = (i % 8) * (PI / 4) + (i >= 16 ? PI / 8 : 0);
      const radius = 0.22 + u * (i >= 16 ? 2.1 : 1.35);
      const peak = i >= 16 ? 1.85 : 2.55;
      const y = 1.55 + peak * (4 * u * (1 - u)) - u * 1.1;
      dropDummy.position.set(fx + Math.cos(angle) * radius, Math.max(0.55, y), fz + Math.sin(angle) * radius);
      const sc = 0.75 + 0.55 * Math.sin(u * PI);
      dropDummy.scale.setScalar(sc);
      dropDummy.updateMatrix();
      fountainDrops.setMatrixAt(i, dropDummy.matrix);
    }
    fountainDrops.instanceMatrix.needsUpdate = true;

    // 3. Cờ Việt Nam & cờ NovaPop gợn sóng theo gió
    for (const f of flags) {
      const pos = f.mesh.geometry.attributes.position;
      const base = f.basePos;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const ratio = bx / f.w;
        const wave = Math.sin(bx * 2.8 - time * 5.2 + f.phase) * 0.18 * ratio;
        pos.setXYZ(i, bx, by + wave * 0.25, wave);
      }
      pos.needsUpdate = true;
    }

    // 4. Tán cây 2 tầng đung đưa đồng bộ nhẹ theo gió
    for (let i = 0; i < treeMeta.length; i++) {
      const m = treeMeta[i];
      const sway = Math.sin(time * 1.5 + m.phase) * 0.045;
      swayDummy.position.set(m.x + sway * 1.2, 2.38 * m.scale, m.z);
      swayDummy.rotation.set(sway * 0.6, m.phase, -sway);
      swayDummy.scale.set(m.scale, m.scale * 1.05, m.scale);
      swayDummy.updateMatrix();
      crownInst.setMatrixAt(i, swayDummy.matrix);

      for (let k = 0; k < 2; k++) {
        const sub = m.subOffsets[k];
        swayDummy.position.set(m.x + sub.ox + sway * (1.1 + k * 0.35), sub.oy, m.z + sub.oz);
        swayDummy.rotation.set(sway * 0.5, m.phase + k, -sway);
        swayDummy.scale.set(sub.sc, k === 1 ? sub.sc * 0.72 : sub.sc, sub.sc);
        swayDummy.updateMatrix();
        subCrownInst.setMatrixAt(i * 2 + k, swayDummy.matrix);
      }
    }
    crownInst.instanceMatrix.needsUpdate = true;
    subCrownInst.instanceMatrix.needsUpdate = true;

    // 5. Barrier tự động nâng lên khi xe tải hoặc nhân viên lại gần cổng!
    let truckNear = false;
    if (truckPos) {
      const dist = Math.hypot(truckPos.x - truckBarrier.x, truckPos.z - truckBarrier.z);
      truckNear = dist < 11.5;
    }
    truckBarrier.openAmt += ((truckNear ? 1 : 0) - truckBarrier.openAmt) * Math.min(1, dt * 4.5);
    truckBarrier.pivot.rotation.z = -truckBarrier.dir * truckBarrier.openAmt * 1.38;

    let mainNear = false;
    if (employees) {
      for (const a of employees) {
        if (Math.hypot(a.actor.position.x - mainBarrier.x, a.actor.position.z - mainBarrier.z) < 7.5) {
          mainNear = true;
          break;
        }
      }
    }
    mainBarrier.openAmt += ((mainNear ? 1 : 0) - mainBarrier.openAmt) * Math.min(1, dt * 4.5);
    mainBarrier.pivot.rotation.z = -mainBarrier.dir * mainBarrier.openAmt * 1.35;
  }

  function setNight(on) {
    nightPools.visible = !!on;
  }

  function setSeason(seasonId, cfg) {
    if (seasonId === "winter") {
      // Mùa Đông: Tán chính màu xanh thông đậm có chiều sâu + tầng chóp trên phủ tuyết trắng tự nhiên!
      const pineBase = [0x26544a, 0x2f6458, 0x1e4a41, 0x356b5e];
      const pineFrost = [0x477870, 0x568780, 0x3c6b63];
      const snowTop = [0xf0f7ff, 0xe2f0ff, 0xeaf4ff];
      for (let i = 0; i < treeCount; i++) {
        cTmp.setHex(pineBase[i % pineBase.length]);
        crownInst.setColorAt(i, cTmp);
        cTmp.setHex(pineFrost[i % pineFrost.length]);
        subCrownInst.setColorAt(i * 2, cTmp);
        cTmp.setHex(snowTop[i % snowTop.length]);
        subCrownInst.setColorAt(i * 2 + 1, cTmp);
      }
    } else {
      const palette = cfg?.treeColors || [PALETTE.grass];
      for (let i = 0; i < treeCount; i++) {
        cTmp.setHex(palette[i % palette.length]);
        crownInst.setColorAt(i, cTmp);
        cTmp.setHex(palette[(i + 1) % palette.length]);
        subCrownInst.setColorAt(i * 2, cTmp);
        cTmp.setHex(palette[(i + 2) % palette.length]);
        subCrownInst.setColorAt(i * 2 + 1, cTmp);
      }
    }
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    if (subCrownInst.instanceColor) subCrownInst.instanceColor.needsUpdate = true;
  }

  return { group: g, update, barriers, setSeason, setNight };
}
