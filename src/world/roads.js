import * as T from "three";
import { CAMPUS, PALETTE, PI, ZONES } from "./campus.js";

// Hạ tầng nền đất Diorama 120m x 90m, hệ thống đường nội bộ tách luồng, bùng binh xe tải,
// vỉa hè, bãi đỗ ô tô + trạm sạc EV, bãi đỗ xe máy có mái che, và biển chỉ dẫn giao thông.
export function buildRoadsAndParking(world, kit) {
  const g = kit.group(world);
  const W = CAMPUS.width;
  const D = CAMPUS.depth;

  // 1. ĐẾ DIORAMA KHU CÔNG NGHIỆP NHIỀU TẦNG BO CẠNH + VIỀN LED
  kit.block(g, 0, -2.4, 0, W + 6.4, 3.2, D + 6.4, PALETTE.navy, 1.2, {
    roughness: 0.55,
    metalness: 0.2,
    castShadow: false,
  });
  kit.block(g, 0, -0.68, 0, W + 4.0, 0.9, D + 4.0, PALETTE.white, 0.7, {
    roughness: 0.5,
    castShadow: false,
  });
  // Dải đèn LED cyan chạy quanh chu vi đế đảo Diorama
  kit.block(g, 0, -1.08, D / 2 + 2.85, W + 5.2, 0.22, 0.22, kit.ledCyan, 0.05, { castShadow: false, exempt: true });
  kit.block(g, 0, -1.08, -(D / 2 + 2.85), W + 5.2, 0.22, 0.22, kit.ledCyan, 0.05, { castShadow: false, exempt: true });
  kit.block(g, W / 2 + 2.85, -1.08, 0, 0.22, 0.22, D + 5.2, kit.ledViolet, 0.05, { castShadow: false, exempt: true });
  kit.block(g, -(W / 2 + 2.85), -1.08, 0, 0.22, 0.22, D + 5.2, kit.ledViolet, 0.05, { castShadow: false, exempt: true });

  // Mặt nền thảm cỏ xanh tổng thể khuôn viên (120m x 90m) — đổi màu mượt theo 4 mùa Xuân/Hạ/Thu/Đông
  const grassTex = kit.surfaceTexture("#41ba6e", "#56d685", "grass").clone();
  grassTex.needsUpdate = true;
  grassTex.repeat.set(18, 14);
  const snowTex = kit.surfaceTexture("#e8f3ff", "#ffffff", "plaza").clone();
  snowTex.needsUpdate = true;
  snowTex.repeat.set(14, 10);
  const grassMat = new T.MeshStandardMaterial({ map: grassTex, roughness: 0.85, metalness: 0.02 });
  const grassMesh = new T.Mesh(new T.BoxGeometry(W + 1.2, 0.28, D + 1.2), grassMat);
  grassMesh.position.set(0, -0.14, 0);
  grassMesh.receiveShadow = true;
  grassMesh.userData.exempt = true;
  g.add(grassMesh);

  // Sân nền bê tông công nghiệp sạch dưới cụm Kho C - Nhà máy B - Kho D (X: -56..+40, Z: -36..-10)
  const concTex = kit.surfaceTexture("#dde5f3", "#c3cfe6", "plaza").clone();
  concTex.needsUpdate = true;
  concTex.repeat.set(16, 5);
  const concPad = new T.Mesh(
    new T.BoxGeometry(96, 0.06, 26),
    new T.MeshStandardMaterial({ map: concTex, roughness: 0.72, metalness: 0.05 }),
  );
  concPad.position.set(-8, 0.02, -23);
  concPad.receiveShadow = true;
  concPad.userData.exempt = true;
  g.add(concPad);

  // 2. HỆ THỐNG ĐƯỜNG NHỰA NỘI BỘ PBR CÓ VÂN SẦN & BÓNG ƯỚT PHẢN CHIẾU KHI MƯA!
  const asphaltTex = kit.surfaceTexture("#2b3349", "#1d2438", "asphalt");
  const roadMats = [];
  function layRoad(x, z, w, d, y = 0.04) {
    const tex = asphaltTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, w / 5), Math.max(1, d / 5));
    const rMat = new T.MeshStandardMaterial({
      map: tex,
      bumpMap: kit.roadBumpTex,
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.08,
      envMapIntensity: 0.9,
    });
    roadMats.push(rMat);
    const m = new T.Mesh(new T.BoxGeometry(w, 0.08, d), rMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.userData.exempt = true;
    g.add(m);
    return m;
  }

  // (a) Đại lộ mặt tiền bên ngoài hàng rào (Z: +40.5 .. +45.5, dài 120m)
  layRoad(0, 42.9, 120, 5.2, 0.04);

  // (b) Luồng Nhân viên & Khách (Tây & Nam):
  // - Trục vào Cổng Chính (X = -28, rộng 8.5m, từ Z = 36 .. 41)
  layRoad(CAMPUS.mainGateX, 38.2, 8.6, 5.4, 0.045);
  // - Đường nối Bãi Ô tô Tây Nam <-> Cổng chính <-> Bãi Xe máy Nam Giữa (Z = 34.5..38.8)
  layRoad(-20, 36.6, 72, 4.4, 0.042);

  // (c) Luồng Xe Tải & Logistics (Đông & Vành đai Bắc — hoàn toàn tách biệt!):
  // - Đại lộ Logistics Trục Đông (X = +40..+55, từ Z = -40 .. +41)
  layRoad(47.5, 0.8, 15.2, 81.2, 0.045);
  // - Đường Vành đai Công nghiệp Bắc nối Trục Đông sang Dock nhập Kho Nguyên liệu C (Z = -40.5..-35.0)
  layRoad(-2, -37.8, 108, 5.6, 0.042);
  // - Đường nhánh Tây vào phía Tây Kho C (X = -56.2..-52, Z = -38..-12)
  layRoad(-55.6, -24.5, 3.6, 26, 0.042);
  // - Trục công vụ kết nối giữa Cụm sản xuất và Hành chính (Z = -9.5..-3.5, X = -54..+41)
  layRoad(-6.5, -6.5, 95, 6.2, 0.042);

  // BÙNG BINH / SÂN QUAY ĐẦU XE TẢI (Khu E, tâm X = 46, Z = 16)
  {
    const rb = ZONES.logistics.roundabout;
    // Mặt sân nhựa mở rộng tròn/vuông bo cạnh quanh bùng binh
    const padGeo = new T.CylinderGeometry(rb.outerR + 2.2, rb.outerR + 2.2, 0.08, 36);
    const padMat = new T.MeshStandardMaterial({
      color: PALETTE.asphalt,
      bumpMap: kit.roadBumpTex,
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.08,
      envMapIntensity: 0.9,
    });
    roadMats.push(padMat);
    const pad = new T.Mesh(padGeo, padMat);
    pad.position.set(rb.x, 0.048, rb.z);
    pad.receiveShadow = true;
    pad.userData.exempt = true;
    g.add(pad);

    // Vạch tròn trắng quanh bùng binh
    const ring = new T.Mesh(
      new T.RingGeometry(rb.innerR + 1.4, rb.innerR + 1.65, 36),
      kit.mat(PALETTE.roadLine, { roughness: 0.5, side: T.DoubleSide }),
    );
    ring.rotation.x = -PI / 2;
    ring.position.set(rb.x, 0.095, rb.z);
    ring.userData.exempt = true;
    g.add(ring);

    // Đảo bùng binh xanh nâng cao + viền đá + biển chỉ hướng
    kit.tube(g, rb.x, 0.22, rb.z, rb.innerR, 0.36, PALETTE.concrete, rb.innerR + 0.25, 28);
    kit.tube(g, rb.x, 0.42, rb.z, rb.innerR - 0.3, 0.14, PALETTE.grassLight, rb.innerR - 0.3, 28);
    // Vòng LED cyan mảnh trên thành đảo bùng binh
    const ledRing = new T.Mesh(
      new T.TorusGeometry(rb.innerR - 0.05, 0.06, 8, 32),
      kit.ledCyan,
    );
    ledRing.rotation.x = PI / 2;
    ledRing.position.set(rb.x, 0.43, rb.z);
    ledRing.userData.exempt = true;
    g.add(ledRing);
    // Cây cảnh trung tâm bùng binh + cột chỉ hướng
    kit.tube(g, rb.x, 1.4, rb.z, 0.24, 2.2, 0x6b472f, 0.32, 10);
    kit.sphere(g, rb.x, 2.8, rb.z, 1.35, PALETTE.grass, 14);
    kit.sphere(g, rb.x + 0.75, 2.3, rb.z + 0.5, 0.85, PALETTE.grassLight, 12);
    kit.sphere(g, rb.x - 0.7, 2.4, rb.z - 0.45, 0.9, PALETTE.grassDark, 12);
  }

  // 3. VẠCH KẺ ĐƯỜNG & VẠCH QUA ĐƯỜNG (InstancedMesh tối ưu)
  const dashGeo = new T.BoxGeometry(2.2, 0.02, 0.16);
  const dashList = [];
  // Tim đường đại lộ mặt tiền
  for (let x = -56; x <= 56; x += 4.5) dashList.push([x, 0.09, 42.9, 0]);
  // Tim đường Trục Đông Logistics
  for (let z = -34; z <= 36; z += 4.6) {
    if (Math.abs(z - 16) < 9.5) continue; // Tránh đè lên đảo bùng binh
    dashList.push([47.5, 0.09, z, PI / 2]);
  }
  // Tim đường Vành đai Bắc
  for (let x = -50; x <= 42; x += 4.6) dashList.push([x, 0.09, -37.8, 0]);
  // Tim trục giữa
  for (let x = -48; x <= 38; x += 4.6) dashList.push([x, 0.09, -6.5, 0]);

  const dashInst = new T.InstancedMesh(dashGeo, kit.mat(PALETTE.roadLine), dashList.length);
  const dummy = new T.Object3D();
  dashList.forEach(([x, y, z, ry], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    dashInst.setMatrixAt(i, dummy.matrix);
  });
  dashInst.userData.exempt = true;
  g.add(dashInst);

  // Vạch qua đường trắng (Zebra Crossings) tại Cổng chính, Quảng trường & Trục giữa
  const zebraGeo = new T.BoxGeometry(0.45, 0.022, 3.0);
  const zebraSpots = [];
  // Trước Cổng chính trên đại lộ
  for (let i = -4; i <= 4; i++) zebraSpots.push([CAMPUS.mainGateX + i * 0.9, 0.095, 42.9, 0]);
  // Lối đi bộ qua trục giữa (nối Hành chính Khu A sang Nhà máy Khu B)
  for (let i = -3; i <= 3; i++) zebraSpots.push([-14 + i * 0.85, 0.095, -6.5, 0]);
  for (let i = -3; i <= 3; i++) zebraSpots.push([12 + i * 0.85, 0.095, -6.5, 0]);
  const zebraInst = new T.InstancedMesh(zebraGeo, kit.mat(PALETTE.white), zebraSpots.length);
  zebraSpots.forEach(([x, y, z, ry], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    zebraInst.setMatrixAt(i, dummy.matrix);
  });
  zebraInst.userData.exempt = true;
  g.add(zebraInst);

  // 4. VỈA HÈ & ĐƯỜNG ĐI BỘ NỘI BỘ DÀNH RIÊNG CHO NHÂN VIÊN
  const walkTex = kit.surfaceTexture("#edf2fc", "#cbd5eb", "plaza");
  function layWalkway(x, z, w, d) {
    const tex = walkTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, w / 3), Math.max(1, d / 3));
    const m = new T.Mesh(
      new T.BoxGeometry(w, 0.14, d),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.62 }),
    );
    m.position.set(x, 0.07, z);
    m.receiveShadow = true;
    m.userData.exempt = true;
    g.add(m);
  }
  // Quảng trường lớn trước Tòa nhà Hành chính Khu A
  layWalkway(-25.5, 27.5, 22, 15);
  // Lối đi bộ rộng từ Hành chính Khu A sang Công viên & Căn tin Khu F
  layWalkway(-9, 11, 6.2, 18);
  // Vỉa hè dọc mặt Nam khu Hành chính & Công viên
  layWalkway(-6, 21.6, 72, 2.8);
  // Đường đi bộ nối Hành chính / Công viên lên Nhà máy
  layWalkway(-14, -1.0, 3.8, 5.2);
  layWalkway(12, -1.0, 3.8, 5.2);

  // 5. BÃI ĐỖ XE Ô TÔ + TRẠM SẠC XE ĐIỆN EV (Khu G Tây Nam: X: -56..-37, Z: +24..+36)
  {
    const cp = ZONES.gates.carParking;
    const w = cp.x2 - cp.x1;
    const d = cp.z2 - cp.z1;
    const cx = (cp.x1 + cp.x2) / 2;
    const cz = (cp.z1 + cp.z2) / 2;
    layRoad(cx, cz, w, d, 0.045);

    // Kẻ 6 ô đỗ xe ô tô mỗi hàng (trên Z=26.5 và dưới Z=32.5)
    for (let i = 0; i <= 6; i++) {
      const lx = cp.x1 + 1.0 + i * 2.85;
      kit.block(g, lx, 0.095, 26.8, 0.12, 0.02, 4.4, PALETTE.roadLine, 0, { castShadow: false });
      kit.block(g, lx, 0.095, 32.4, 0.12, 0.02, 4.4, PALETTE.roadLine, 0, { castShadow: false });
    }
    kit.block(g, cx, 0.095, 29.6, w - 2.0, 0.02, 0.14, PALETTE.roadYellow, 0, { castShadow: false });

    // Trạm sạc xe điện EV với mái pin mặt trời & 3 trụ sạc phát sáng cyan!
    const evX = -46.5;
    const evZ = 25.0;
    kit.block(g, evX, 3.15, evZ, 12.2, 0.16, 4.2, PALETTE.navyMid, 0.04);
    const solarTex = kit.surfaceTexture("#142a5c", "#3a65c2", "solar").clone();
    solarTex.needsUpdate = true;
    solarTex.repeat.set(4, 2);
    const evSolar = new T.Mesh(
      new T.BoxGeometry(11.6, 0.08, 3.7),
      new T.MeshStandardMaterial({ map: solarTex, roughness: 0.25, metalness: 0.65 }),
    );
    evSolar.position.set(evX, 3.28, evZ);
    evSolar.rotation.x = 0.08;
    evSolar.userData.exempt = true;
    g.add(evSolar);
    for (const px of [-52, -46.5, -41]) {
      kit.block(g, px, 1.58, evZ - 1.5, 0.24, 3.1, 0.24, kit.darkMetalMat);
      // Trụ sạc EV
      kit.block(g, px + 0.85, 0.72, evZ - 1.3, 0.42, 1.42, 0.34, PALETTE.white, 0.05);
      kit.block(g, px + 0.85, 0.95, evZ - 1.11, 0.26, 0.36, 0.04, kit.ledCyan, 0.01, {
        castShadow: false,
        exempt: true,
      });
    }
    kit.makeSign(g, "TRẠM SẠC XE ĐIỆN EV", evX, 3.55, evZ + 2.12, 4.2, 0.56, {
      bg: "#121A35",
      accent: "#00D9FF",
    });

    // Dựng 6 chiếc ô tô Cartoon Voxel 3D đỗ ngay ngắn trong bãi xe
    const carColors = [0x7047eb, 0x0ea5e9, 0xf8faff, 0xff4d9d, 0x10b981, 0xf59e0b];
    const carPositions = [
      [-53.6, 26.8, 0],
      [-50.7, 26.8, 0],
      [-45.0, 26.8, 0],
      [-42.1, 26.8, 0],
      [-50.7, 32.4, PI],
      [-42.1, 32.4, PI],
    ];
    carPositions.forEach(([x, z, ry], idx) => {
      const car = kit.group(g, x, 0.08, z);
      car.rotation.y = ry;
      kit.shade(car, 0, 0, 2.2, 4.2, 0.02);
      kit.block(car, 0, 0.56, 0, 1.72, 0.62, 3.75, carColors[idx], 0.18);
      kit.block(car, 0, 1.08, -0.15, 1.52, 0.54, 2.0, carColors[idx], 0.16);
      kit.block(car, 0, 1.08, -0.15, 1.56, 0.38, 1.75, 0x1e3554, 0.08);
      // 4 bánh xe
      for (const sx of [-0.82, 0.82]) {
        for (const sz of [-1.15, 1.15]) {
          kit.tube(car, sx, 0.28, sz, 0.28, 0.18, PALETTE.navy).rotation.z = PI / 2;
        }
      }
      // Đèn pha & đèn hậu
      for (const sx of [-0.56, 0.56]) {
        kit.block(car, sx, 0.58, 1.88, 0.3, 0.14, 0.06, kit.ledWarm, 0.01, { castShadow: false, exempt: true });
        kit.block(car, sx, 0.58, -1.88, 0.32, 0.14, 0.06, PALETTE.red);
      }
    });
  }

  // 6. BÃI ĐỖ XE MÁY CÓ MÁI CHE (Khu G Nam Giữa: X: -11..+13, Z: +25.5..+34)
  {
    const mx = 1.0;
    const mz = 29.6;
    const mw = 23.5;
    const md = 8.4;
    layRoad(mx, mz, mw, md, 0.045);

    // Khung mái vòm che nắng thép trắng-tím hiện đại
    for (let x = -9.5; x <= 11.5; x += 5.25) {
      kit.block(g, x, 1.55, mz - 3.6, 0.2, 3.1, 0.2, kit.darkMetalMat);
      kit.block(g, x, 1.55, mz + 3.6, 0.2, 3.1, 0.2, kit.darkMetalMat);
    }
    kit.block(g, mx, 3.15, mz, mw + 0.6, 0.16, md + 0.4, PALETTE.white, 0.06);
    kit.block(g, mx, 3.24, mz, mw + 0.4, 0.08, 0.45, kit.ledViolet, 0.02, { castShadow: false, exempt: true });
    kit.makeSign(g, "BÃI ĐỖ XE MÁY NHÂN VIÊN", mx, 3.5, mz + 4.35, 5.2, 0.58, {
      bg: "#121A35",
      accent: "#7047EB",
    });

    // InstancedMesh 18 chiếc xe máy dựng gọn gàng thành 2 hàng
    const bikeCount = 18;
    const bikeBodyGeo = new T.BoxGeometry(0.46, 0.55, 1.45);
    const bikeSeatGeo = new T.BoxGeometry(0.38, 0.16, 0.68);
    const bikeBody = new T.InstancedMesh(bikeBodyGeo, kit.mat(PALETTE.navyMid), bikeCount);
    const bikeSeat = new T.InstancedMesh(bikeSeatGeo, kit.mat(PALETTE.violet), bikeCount);
    bikeBody.castShadow = true;
    const bDummy = new T.Object3D();
    for (let i = 0; i < bikeCount; i++) {
      const row = i < 9 ? 0 : 1;
      const col = i % 9;
      const bx = -8.5 + col * 2.3;
      const bz = row === 0 ? mz - 1.8 : mz + 1.8;
      bDummy.position.set(bx, 0.44, bz);
      bDummy.rotation.set(0, row === 0 ? 0 : PI, 0);
      bDummy.updateMatrix();
      bikeBody.setMatrixAt(i, bDummy.matrix);
      bDummy.position.set(bx, 0.78, bz + (row === 0 ? -0.15 : 0.15));
      bDummy.updateMatrix();
      bikeSeat.setMatrixAt(i, bDummy.matrix);
    }
    g.add(bikeBody, bikeSeat);
  }

  // 7. BIỂN CHỈ DẪN GIAO THÔNG NỘI BỘ
  function placeDirectionSign(x, z, text, sub, rotY = 0, accent = "#00D9FF") {
    kit.tube(g, x, 1.35, z, 0.08, 2.7, kit.darkMetalMat);
    kit.block(g, x, 2.55, z, 2.4, 0.9, 0.12, PALETTE.navy, 0.04).rotation.y = rotY;
    kit.makeSign(g, text, x + Math.sin(rotY) * 0.08, 2.55, z + Math.cos(rotY) * 0.08, 2.25, 0.78, {
      bg: "#121A35",
      accent,
      sub,
      rotY,
    });
  }
  placeDirectionSign(-21, 35.8, "← BÃI Ô TÔ / EV", "HÀNH CHÍNH ↑ · XE MÁY →", 0, "#7047EB");
  placeDirectionSign(39.2, 23.5, "LUỒNG XE TẢI", "KHO THÀNH PHẨM ↑ · DOCK 1-3", -PI / 4, "#00D9FF");
  placeDirectionSign(17, -2.5, "← NHÀ MÁY SX", "KHO THÀNH PHẨM →", 0, "#10B981");

  kit.batch(g);

  let isNightNow = false;
  let lastSeasonId = "summer";
  let lastSeasonCfg = null;
  let lastRaining = false;

  function applyGround() {
    if (lastSeasonId === "winter") {
      grassMat.map = snowTex;
      grassMat.color.setHex(isNightNow ? 0xafc4df : 0xffffff);
      grassMat.roughness = 0.58;
    } else {
      grassMat.map = grassTex;
      grassMat.color.setHex(lastSeasonCfg?.grassTint ?? 0xffffff);
      grassMat.roughness = lastRaining ? 0.68 : 0.86;
    }
    grassMat.needsUpdate = true;
  }

  function setNight(on) {
    isNightNow = !!on;
    applyGround();
  }

  function setSeason(seasonId, cfg, raining = false) {
    lastSeasonId = seasonId;
    lastSeasonCfg = cfg;
    lastRaining = !!raining;
    applyGround();
    // Khi trời mưa, mặt đường nhựa trở nên ướt bóng phản chiếu bầu trời & đèn neon như thật!
    for (const rm of roadMats) {
      rm.roughness = raining ? 0.18 : 0.84;
      rm.metalness = raining ? 0.32 : 0.08;
      rm.envMapIntensity = raining ? 1.85 : 0.85;
    }
  }

  return { group: g, setSeason, setNight };
}
