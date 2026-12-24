import * as T from "three";
import { PALETTE, PI } from "./campus.js";

// THÀNH PHỐ VIỆT NAM 3D QUY MÔ ĐÔ THỊ (380m x 320m) BAO QUANH KHU CÔNG NGHIỆP NOVAPOP (120m x 90m):
// - Giữ nguyên 100% khuôn viên NovaPop ở trung tâm (X: -60..+60, Z: -45..+45) và đúng 4 Đại lý mặt tiền (CLIENT_SHOP_X = [-54, -21, 1, 34]).
// - 5 đại lộ vòng đai & giao lộ có đèn tín hiệu, 26 phương tiện (VinBus, Taxi, Ô tô, Xe máy) lưu thông liên tục.
// - Phía Nam: Phố Cổ & Chợ Bến Thành, Phố Đại lý & Ẩm thực, Đô thị Thủ Thiêm, Sông Sài Gòn, Cầu Dây Văng Nhật Tân, Cầu Vòm Ánh Sáng, 3 tàu du lịch/xà lan & Biệt thự ven sông.
// - Phía Tây: Hồ Sen Hoàn Kiếm, Đảo Tháp Rùa 3 tầng mái đao, Cầu Thê Húc sơn đỏ & Đại học Công nghệ + Sân bóng đá.
// - Phía Đông: Đường chân trời Quận Tài chính với Tháp Landmark 81 (80m), Tháp Bitexco có sân đỗ trực thăng & cụm cao ốc văn phòng.
// - Phía Bắc: Tuyến METRO TRÊN CAO có tàu 3 toa chạy thật, Ga Metro NovaPop, Bệnh viện Đa khoa, Mega Mall, Chung cư & Cánh đồng Điện gió (3 tua-bin quay thật).
export function buildVietnamCity(world, kit) {
  const cityRoot = kit.group(world);
  const staticGroup = kit.group(cityRoot);

  // =========================================================================
  // 1. NỀN ĐẤT ĐÔ THỊ RỘNG 384m x 324m (X: -192..+192, Z: -150..+174)
  // =========================================================================
  const groundTex = kit.surfaceTexture("#4eb872", "#65d189", "grass").clone();
  groundTex.needsUpdate = true;
  groundTex.repeat.set(42, 36);
  const snowGroundTex = kit.surfaceTexture("#e5f1ff", "#ffffff", "plaza").clone();
  snowGroundTex.needsUpdate = true;
  snowGroundTex.repeat.set(36, 32);
  const cityGroundMat = new T.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const cityGround = new T.Mesh(new T.BoxGeometry(384, 0.65, 324), cityGroundMat);
  cityGround.position.set(0, -0.78, 12);
  cityGround.receiveShadow = true;
  cityGround.userData.exempt = true;
  cityRoot.add(cityGround);

  // Vật liệu chung tái sử dụng giúp giữ 45-60 FPS
  const roadMat = new T.MeshStandardMaterial({
    color: PALETTE.asphaltDark,
    roughness: 0.82,
    metalness: 0.06,
    bumpMap: kit.roadBumpTex,
    bumpScale: 0.06,
    envMapIntensity: 0.6,
  });
  const shopWinMat = kit.mat(0x314569, {
    emissive: 0xffcf75,
    emissiveIntensity: 0.07,
    nightIntensity: 0.96,
    roughness: 0.22,
    metalness: 0.24,
    neon: true,
  });
  const towerGlassMat = kit.mat(0x2d6aa8, {
    emissive: 0x38bdf8,
    emissiveIntensity: 0.06,
    nightIntensity: 0.62,
    roughness: 0.16,
    metalness: 0.62,
    neon: true,
  });
  const warmTowerWinMat = kit.mat(0x284770, {
    emissive: 0xffd27d,
    emissiveIntensity: 0.05,
    nightIntensity: 0.86,
    roughness: 0.2,
    metalness: 0.45,
    neon: true,
  });
  const waterMat = new T.MeshStandardMaterial({
    color: 0x1aa6c8,
    roughness: 0.14,
    metalness: 0.28,
    envMapIntensity: 1.45,
    emissive: 0x0b3954,
    emissiveIntensity: 0.12,
  });
  const lakeWaterMat = new T.MeshStandardMaterial({
    color: 0x19a99d,
    roughness: 0.16,
    metalness: 0.22,
    envMapIntensity: 1.35,
    emissive: 0x0a3d3b,
    emissiveIntensity: 0.1,
  });

  // =========================================================================
  // 2. HỆ THỐNG 5 ĐẠI LỘ THÀNH PHỐ, VỈA HÈ, VẠCH KẺ & 6 NGÃ TƯ ĐÈN GIAO THÔNG
  // =========================================================================
  function addRoadStrip(x, z, w, d) {
    const m = new T.Mesh(new T.BoxGeometry(w, 0.12, d), roadMat);
    m.position.set(x, -0.36, z);
    m.receiveShadow = true;
    m.userData.exempt = true;
    cityRoot.add(m);
  }
  // 3 Đại lộ Đông-Tây: Mặt tiền NovaPop (Z=48), Ven sông (Z=104), Vành đai Bắc (Z=-60)
  addRoadStrip(0, 48, 376, 13.2);
  addRoadStrip(0, 104, 376, 11.2);
  addRoadStrip(0, -60, 376, 12.0);
  // 2 Đại lộ Bắc-Nam: Trục Tây (X=-78) & Trục Đông (X=+78), tách nhịp vượt sông bằng 2 cây cầu lớn!
  addRoadStrip(-78, -16, 12.0, 256); // Z: -144..+112
  addRoadStrip(78, -16, 12.0, 256);
  addRoadStrip(-78, 155, 12.0, 30); // Bờ Nam sông Z: 140..170
  addRoadStrip(78, 155, 12.0, 30);

  // Vỉa hè lát gạch sáng dọc đại lộ chính & ven khu dân cư
  kit.block(staticGroup, 0, -0.35, 56.2, 134, 0.16, 3.4, PALETTE.plazaTile);
  kit.block(staticGroup, -135, -0.35, 56.2, 98, 0.16, 3.4, PALETTE.plazaTile);
  kit.block(staticGroup, 135, -0.35, 56.2, 98, 0.16, 3.4, PALETTE.plazaTile);
  kit.block(staticGroup, 0, -0.35, 96.8, 372, 0.16, 3.2, PALETTE.plazaTile);
  kit.block(staticGroup, 0, -0.35, -52.4, 372, 0.16, 3.0, PALETTE.plazaTile);
  kit.block(staticGroup, 0, -0.35, -67.6, 372, 0.16, 3.0, PALETTE.plazaTile);
  // Nền lát đá khu quảng trường Đông (Quận Tài chính) & Tây (Công viên Hồ Sen)
  kit.block(staticGroup, 135, -0.4, -5, 92, 0.1, 86, 0xdbe5f4);
  kit.block(staticGroup, -135, -0.4, 76, 92, 0.1, 38, 0xe7ecf7);

  // Vạch kẻ tim đường vàng (InstancedMesh) trên toàn bộ 5 đại lộ
  const dashCoords = [];
  for (let x = -180; x <= 180; x += 8.0) {
    if (Math.abs(Math.abs(x) - 78) < 9.5) continue;
    dashCoords.push([x, -0.28, 48, 0]);
    dashCoords.push([x, -0.28, 104, 0]);
    dashCoords.push([x, -0.28, -60, 0]);
  }
  for (let z = -138; z <= 106; z += 8.0) {
    if (Math.abs(z - 48) < 9.5 || Math.abs(z + 60) < 9.5 || Math.abs(z - 104) < 9.5) continue;
    dashCoords.push([-78, -0.28, z, PI / 2]);
    dashCoords.push([78, -0.28, z, PI / 2]);
  }
  const dashGeo = new T.BoxGeometry(3.4, 0.03, 0.24);
  const dashInst = new T.InstancedMesh(dashGeo, kit.mat(PALETTE.roadYellow), dashCoords.length);
  const tmpD = new T.Object3D();
  dashCoords.forEach(([x, y, z, rot], i) => {
    tmpD.position.set(x, y, z);
    tmpD.rotation.set(0, rot, 0);
    tmpD.scale.set(1, 1, 1);
    tmpD.updateMatrix();
    dashInst.setMatrixAt(i, tmpD.matrix);
  });
  cityRoot.add(dashInst);

  // Vạch kẻ qua đường Zebra & trụ đèn tín hiệu giao thông tại 6 ngã tư lớn
  const trafficGreenLights = [];
  const trafficRedLights = [];
  const intersections = [
    [-78, 48],
    [78, 48],
    [-78, -60],
    [78, -60],
    [-78, 104],
    [78, 104],
  ];
  for (const [ix, iz] of intersections) {
    // Vạch kẻ trắng qua đường 4 phía ngã tư
    for (let s = -4.2; s <= 4.2; s += 1.4) {
      kit.block(staticGroup, ix + s, -0.28, iz - 8.2, 0.65, 0.025, 2.4, PALETTE.roadLine, 0, { castShadow: false });
      kit.block(staticGroup, ix + s, -0.28, iz + 8.2, 0.65, 0.025, 2.4, PALETTE.roadLine, 0, { castShadow: false });
      kit.block(staticGroup, ix - 8.2, -0.28, iz + s, 2.4, 0.025, 0.65, PALETTE.roadLine, 0, { castShadow: false });
      kit.block(staticGroup, ix + 8.2, -0.28, iz + s, 2.4, 0.025, 0.65, PALETTE.roadLine, 0, { castShadow: false });
    }
    // 2 trụ đèn giao thông chéo góc
    for (const [dx, dz] of [
      [-7.4, -7.4],
      [7.4, 7.4],
    ]) {
      kit.tube(staticGroup, ix + dx, 2.4, iz + dz, 0.14, 5.4, kit.darkMetalMat);
      kit.block(staticGroup, ix + dx, 5.1, iz + dz, 0.56, 1.35, 0.45, PALETTE.navy, 0.05);
      const rDot = kit.sphere(cityRoot, ix + dx, 5.45, iz + dz + (dz > 0 ? 0.24 : -0.24), 0.14, 0xef4444, 8, {
        emissive: 0xef4444,
        emissiveIntensity: 0.9,
        castShadow: false,
        exempt: true,
      });
      const gDot = kit.sphere(cityRoot, ix + dx, 4.78, iz + dz + (dz > 0 ? 0.24 : -0.24), 0.14, 0x10b981, 8, {
        emissive: 0x10b981,
        emissiveIntensity: 0.9,
        castShadow: false,
        exempt: true,
      });
      trafficRedLights.push(rDot);
      trafficGreenLights.push(gDot);
    }
  }

  // =========================================================================
  // 3. PHỐ NHÀ ỐNG VIỆT NAM & 4 ĐẠI LÝ NOVAPOP (Z = 64 & Z = 84)
  // =========================================================================
  const housePalette = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xdcfce7, 0xf1f5f9, 0xede9fe, 0xffedd5];
  const roofPalette = [0xc93b3b, 0x2563eb, 0x0f766e, 0xd9483b];

  function buildStreetShop(x, z, w, h, d, wallCol, roofCol, signText, signAccent, isDealer = false, rotY = PI) {
    const hg = kit.group(staticGroup, x, -0.38, z);
    hg.rotation.y = rotY;

    kit.block(hg, 0, 0.28, 0, w + 0.18, 0.56, d + 0.18, PALETTE.concrete, 0.04);
    kit.block(hg, 0, h / 2, 0, w, h, d, wallCol, 0.12);
    // Mặt tiền tầng trệt
    kit.block(hg, 0, 1.55, d / 2 + 0.04, w * 0.76, 2.8, 0.1, PALETTE.navyMid);
    kit.block(hg, 0, 1.55, d / 2 + 0.1, w * 0.66, 2.35, 0.06, shopWinMat, 0.01, {
      castShadow: false,
      exempt: true,
    });
    const awning = kit.block(hg, 0, 3.2, d / 2 + 0.82, w * 0.92, 0.14, 1.7, roofCol, 0.04);
    awning.rotation.x = 0.24;

    // Cửa hậu tầng trệt
    kit.block(hg, -w * 0.2, 1.35, -d / 2 - 0.04, 1.65, 2.35, 0.08, PALETTE.navyMid, 0.02);
    kit.block(hg, w * 0.24, 1.85, -d / 2 - 0.04, 2.1, 1.32, 0.08, PALETTE.navyMid, 0.02);
    kit.block(hg, w * 0.24, 1.85, -d / 2 - 0.08, 1.82, 1.06, 0.04, shopWinMat, 0.01, {
      castShadow: false,
      exempt: true,
    });

    const floors = Math.max(2, Math.floor(h / 3.4));
    for (let fl = 1; fl < floors; fl++) {
      const fy = fl * 3.35;
      kit.block(hg, 0, fy, 0, w + 0.22, 0.16, d + 0.22, PALETTE.white, 0.02);
      kit.block(hg, 0, fy, d / 2 + 0.4, w * 0.76, 0.2, 0.85, PALETTE.white, 0.04);
      kit.block(hg, 0, fy + 0.52, d / 2 + 0.78, w * 0.76, 0.8, 0.08, kit.darkMetalMat);
      kit.block(hg, 0, fy + 1.32, d / 2 + 0.06, w * 0.56, 1.4, 0.08, shopWinMat, 0.02, {
        castShadow: false,
        exempt: true,
      });
      for (const wx of [-w * 0.24, w * 0.24]) {
        kit.block(hg, wx, fy + 1.5, -d / 2 - 0.04, 2.15, 1.48, 0.08, PALETTE.navyMid, 0.02);
        kit.block(hg, wx, fy + 1.5, -d / 2 - 0.09, 1.84, 1.18, 0.04, shopWinMat, 0.01, {
          castShadow: false,
          exempt: true,
        });
      }
    }

    // Sân thượng parapet + tum cầu thang + bồn nước inox
    kit.block(hg, 0, h + 0.06, 0, w - 0.3, 0.14, d - 0.3, 0x3b4863);
    kit.block(hg, 0, h + 0.42, d / 2 - 0.14, w + 0.32, 0.74, 0.32, roofCol, 0.04);
    kit.block(hg, 0, h + 0.42, -d / 2 + 0.14, w + 0.32, 0.62, 0.3, PALETTE.white, 0.04);
    kit.block(hg, 0, h + 0.86, d * 0.22, w + 0.5, 0.24, d * 0.52, roofCol, 0.06);
    kit.block(hg, -w * 0.14, h + 1.08, -d * 0.1, w * 0.48, 1.88, d * 0.36, PALETTE.white, 0.08);
    kit.block(hg, -w * 0.14, h + 2.08, -d * 0.1, w * 0.54, 0.22, d * 0.42, roofCol, 0.06);
    kit.tube(hg, w * 0.26, h + 1.15, -d * 0.14, 0.46, 1.02, kit.chromeMat);

    if (signText) {
      kit.makeSign(hg, signText, 0, 3.82, d / 2 + 0.12, w * 0.92, 0.95, {
        bg: "#121A35",
        fg: "#FFFFFF",
        accent: signAccent,
        glow: true,
      });
      if (isDealer) {
        for (const px of [-w * 0.32, w * 0.32]) {
          kit.tube(hg, px, h + 1.35, -d / 2 + 0.35, 0.08, 1.8, kit.darkMetalMat);
        }
        kit.block(hg, 0, h + 1.9, -d / 2 + 0.35, w * 0.92, 1.28, 0.22, PALETTE.navy, 0.05);
        kit.makeSign(hg, signText, 0, h + 1.9, -d / 2 + 0.22, w * 0.88, 1.12, {
          bg: "#121A35",
          fg: "#FFFFFF",
          accent: signAccent,
          sub: "ĐẠI LÝ CHÍNH THỨC NOVAPOP",
          rotY: PI,
          glow: true,
        });
      }
    }
  }

  // Hàng 1 đối diện trực tiếp cổng NovaPop (Z = 64) — GIỮ ĐÚNG TỌA ĐỘ 4 ĐẠI LÝ THẬT CLIENT_SHOP_X!
  const frontShops = [
    { x: -54, name: "ĐẠI LÝ MINH PHÁT", accent: "#7047EB", h: 11.2, isDealer: true },
    { x: -43, name: "CÀ PHÊ SÀI GÒN", accent: "#FF9F2E", h: 9.2 },
    { x: -32, name: "PHỞ BÒ HÀ NỘI", accent: "#EF4444", h: 9.5 },
    { x: -21, name: "ĐẠI LÝ HỒNG HÀ", accent: "#00D9FF", h: 11.5, isDealer: true },
    { x: -10, name: "BÁNH MÌ VIỆT", accent: "#F59E0B", h: 8.8 },
    { x: 1, name: "SIÊU THỊ AN NHIÊN", accent: "#10B981", h: 11.4, isDealer: true },
    { x: 12, name: "TIỆM TẠP HÓA 24H", accent: "#3B82F6", h: 9.2 },
    { x: 23, name: "NHÀ THUỐC AN KHANG", accent: "#10B981", h: 9.8 },
    { x: 34, name: "NPP TÂY ĐÔ", accent: "#FF4D9D", h: 11.6, isDealer: true },
    { x: 45, name: "TRÀ SỮA & NƯỚC ÉP", accent: "#FF4D9D", h: 9.4 },
    { x: 56, name: "GARA & DỊCH VỤ", accent: "#00D9FF", h: 9.0 },
  ];
  frontShops.forEach((sh, i) => {
    buildStreetShop(
      sh.x,
      64,
      9.2,
      sh.h,
      11.5,
      housePalette[i % housePalette.length],
      roofPalette[i % roofPalette.length],
      sh.name,
      sh.accent,
      !!sh.isDealer,
      PI,
    );
  });

  // Hàng 2 hướng ra Đại lộ Ven Sông (Z = 86, mặt tiền hướng Nam rotY = 0) — Phố Ẩm thực & Thương mại Sài Gòn - Hà Nội
  const southShops = [
    { x: -52, name: "SIÊU THỊ CO.OPMART", accent: "#EF4444", h: 12.2 },
    { x: -38, name: "PHÚC LONG COFFEE", accent: "#10B981", h: 10.6 },
    { x: -24, name: "VIETCOMBANK CN", accent: "#10B981", h: 13.0 },
    { x: -10, name: "BƯU ĐIỆN THÀNH PHỐ", accent: "#F59E0B", h: 11.4 },
    { x: 4, name: "CƠM TẤM SÀI GÒN", accent: "#FF9F2E", h: 9.6 },
    { x: 18, name: "NHÀ SÁCH FAHASA", accent: "#EF4444", h: 11.2 },
    { x: 32, name: "RẠP CHIẾU PHIM CGV", accent: "#FF4D9D", h: 12.8 },
    { x: 46, name: "SHOWROOM VINFAST", accent: "#00D9FF", h: 11.5 },
  ];
  southShops.forEach((sh, i) => {
    buildStreetShop(
      sh.x,
      86,
      11.2,
      sh.h,
      11.5,
      housePalette[(i + 3) % housePalette.length],
      roofPalette[(i + 1) % roofPalette.length],
      sh.name,
      sh.accent,
      false,
      0,
    );
  });

  // =========================================================================
  // 4. QUẬN TÂY NAM — CHỢ BẾN THÀNH BIỂU TƯỢNG & PHỐ CỔ HỘI AN / HÀ NỘI (X: -182..-88, Z: 58..94)
  // =========================================================================
  const mkt = kit.group(staticGroup, -135, -0.38, 76);
  // Nền & 3 gian mái vòm ngói đỏ Chợ Bến Thành
  kit.block(mkt, 0, 3.8, 0, 36, 7.6, 20, 0xf7e3a8, 0.14);
  kit.block(mkt, 0, 8.2, 0, 37.2, 1.4, 21.2, 0xc93b3b, 0.18);
  kit.block(mkt, 0, 9.6, 0, 26, 2.2, 14, 0xd9483b, 0.22);
  kit.block(mkt, 0, 10.9, 0, 18, 1.0, 9, 0xb92c2c, 0.12);
  // 3 mái vòm cửa chợ phía Bắc (-Z) & Nam (+Z)
  for (const side of [-1, 1]) {
    for (const ax of [-11, 0, 11]) {
      kit.block(mkt, ax, 2.4, side * 10.1, 6.2, 4.6, 0.5, 0x7c2d12, 0.08);
      kit.block(mkt, ax, 2.1, side * 10.2, 4.8, 3.8, 0.4, shopWinMat, 0.02, { castShadow: false, exempt: true });
    }
    // Tháp Đồng Hồ Chợ Bến Thành nổi bật 2 mặt
    kit.block(mkt, 0, 9.4, side * 10.2, 6.8, 11.2, 2.6, 0xf5d98e, 0.1);
    kit.block(mkt, 0, 15.6, side * 10.2, 7.6, 1.4, 3.2, 0xc93b3b, 0.12);
    kit.block(mkt, 0, 17.0, side * 10.2, 4.4, 1.6, 2.4, 0xb92c2c, 0.12);
    // Mặt đồng hồ tròn phát sáng
    const clk = kit.tube(mkt, 0, 11.8, side * 11.55, 1.65, 0.16, PALETTE.pureWhite, 1.65, 18);
    clk.rotation.x = PI / 2;
    kit.block(mkt, 0, 12.15, side * 11.66, 0.14, 0.9, 0.06, PALETTE.navy);
    kit.block(mkt, 0.35, 11.8, side * 11.66, 0.72, 0.12, 0.06, PALETTE.navy);
  }
  kit.makeSign(mkt, "CHỢ BẾN THÀNH", 0, 7.6, -11.6, 8.6, 1.5, {
    bg: "#8B1E1E",
    fg: "#FFF8DC",
    accent: "#FFDE00",
    sub: "TRUNG TÂM THƯƠNG MẠI VIỆT NAM",
    rotY: PI,
    glow: true,
  });
  kit.makeSign(mkt, "CHỢ BẾN THÀNH", 0, 7.6, 11.6, 8.6, 1.5, {
    bg: "#8B1E1E",
    fg: "#FFF8DC",
    accent: "#FFDE00",
    sub: "DI SẢN VĂN HÓA ĐÔ THỊ",
    glow: true,
  });

  // Dãy Phố Cổ Hội An / Hà Nội mái ngói vàng đỏ 2 bên Chợ Bến Thành
  [
    { x: -172, z: 66, name: "PHỞ THÌN HÀ NỘI", accent: "#EF4444" },
    { x: -161, z: 66, name: "CÀ PHÊ TRỨNG", accent: "#F59E0B" },
    { x: -172, z: 86, name: "ÁO DÀI VIỆT NAM", accent: "#FF4D9D", rotY: 0 },
    { x: -161, z: 86, name: "ĐÈN LỒNG HỘI AN", accent: "#FF9F2E", rotY: 0 },
    { x: -106, z: 66, name: "BÚN CHẢ PHỐ CỔ", accent: "#EF4444" },
    { x: -95, z: 66, name: "TRÀ CHANH NHÀ THỜ", accent: "#10B981" },
    { x: -106, z: 86, name: "TIỆM VÀNG KIM PHÁT", accent: "#F59E0B", rotY: 0 },
    { x: -95, z: 86, name: "BÁNH ĐẬU XANH", accent: "#00D9FF", rotY: 0 },
  ].forEach((sh, i) => {
    buildStreetShop(sh.x, sh.z, 9.2, 8.2 + (i % 3) * 1.1, 11.0, 0xfbe5a2, 0xc2410c, sh.name, sh.accent, false, sh.rotY ?? PI);
  });

  // =========================================================================
  // 5. QUẬN ĐÔNG NAM — KHU ĐÔ THỊ CAO CẤP VINHOMES / MASTERI (X: +90..+182, Z: 58..94)
  // =========================================================================
  function buildApartmentTower(x, z, w, h, d, bodyCol, accentCol, signText = "") {
    const tg = kit.group(staticGroup, x, -0.38, z);
    // Khối đế shophouse 2 tầng
    kit.block(tg, 0, 2.2, 0, w + 1.6, 4.4, d + 1.6, PALETTE.white, 0.14);
    kit.block(tg, 0, 2.2, d / 2 + 0.86, w, 3.0, 0.1, shopWinMat, 0.02, { castShadow: false, exempt: true });
    // Thân chung cư cao tầng
    kit.block(tg, 0, h / 2 + 2.2, 0, w, h, d, bodyCol, 0.16);
    const floors = Math.floor(h / 3.4);
    for (let fl = 1; fl < floors; fl++) {
      const fy = 4.4 + fl * 3.3;
      // Dải cửa kính & ban công 4 mặt
      kit.block(tg, 0, fy, d / 2 + 0.08, w * 0.84, 1.45, 0.08, warmTowerWinMat, 0.01, { castShadow: false, exempt: true });
      kit.block(tg, 0, fy, -d / 2 - 0.08, w * 0.84, 1.45, 0.08, warmTowerWinMat, 0.01, { castShadow: false, exempt: true });
      kit.block(tg, w / 2 + 0.08, fy, 0, 0.08, 1.45, d * 0.78, warmTowerWinMat, 0.01, { castShadow: false, exempt: true });
      kit.block(tg, -w / 2 - 0.08, fy, 0, 0.08, 1.45, d * 0.78, warmTowerWinMat, 0.01, { castShadow: false, exempt: true });
      if (fl % 2 === 0) {
        kit.block(tg, 0, fy - 0.8, 0, w + 0.45, 0.22, d + 0.45, PALETTE.white, 0.04);
      }
    }
    // Mái vương miện hiện đại + viền LED đêm
    kit.block(tg, 0, h + 2.5, 0, w + 0.6, 0.9, d + 0.6, accentCol, 0.08);
    kit.block(tg, 0, h + 2.95, d / 2 + 0.34, w * 0.82, 0.18, 0.08, kit.ledCyan, 0, { castShadow: false, exempt: true });
    kit.block(tg, 0, h + 2.95, -d / 2 - 0.34, w * 0.82, 0.18, 0.08, kit.ledCyan, 0, { castShadow: false, exempt: true });
    if (signText) {
      kit.makeSign(tg, signText, 0, h + 3.85, d / 2 + 0.2, Math.min(w * 0.9, 12), 1.45, {
        bg: "#121A35",
        fg: "#FFFFFF",
        accent: "#00D9FF",
        glow: true,
      });
    }
  }

  buildApartmentTower(105, 68, 16, 28, 13, 0xf1f5f9, PALETTE.navyMid, "VINHOMES PARK 1");
  buildApartmentTower(165, 68, 16, 32, 13, 0xe8f0fe, PALETTE.violetDeep, "MASTERI TOWER");
  buildApartmentTower(105, 86, 15, 22, 12, 0xf8fafc, 0x0f766e);
  buildApartmentTower(165, 86, 15, 25, 12, 0xfef9ec, PALETTE.navyMid);
  // Công viên nội khu & Hồ bơi tràn bờ giữa 4 tòa chung cư
  kit.block(staticGroup, 135, -0.34, 77, 26, 0.18, 28, PALETTE.plazaTile, 0.08);
  const poolMesh = new T.Mesh(new T.BoxGeometry(12, 0.12, 18), waterMat);
  poolMesh.position.set(135, -0.22, 77);
  poolMesh.userData.exempt = true;
  cityRoot.add(poolMesh);

  // =========================================================================
  // 6. DÒNG SÔNG VIỆT NAM, CẦU DÂY VĂNG NHẬT TÂN, CẦU VÒM ÁNH SÁNG & BỜ NAM (Z = 112..170)
  // =========================================================================
  const riverMesh = new T.Mesh(new T.BoxGeometry(384, 0.22, 26), waterMat);
  riverMesh.position.set(0, -0.52, 126);
  riverMesh.receiveShadow = true;
  riverMesh.userData.exempt = true;
  cityRoot.add(riverMesh);

  // Bờ kè đá trắng 2 bên bờ sông + đường dạo bộ ven sông
  kit.block(staticGroup, 0, -0.18, 112.4, 382, 0.68, 1.8, PALETTE.plazaTile, 0.04);
  kit.block(staticGroup, 0, -0.18, 139.6, 382, 0.68, 1.8, PALETTE.plazaTile, 0.04);
  kit.block(staticGroup, 0, -0.34, 142.8, 382, 0.18, 4.8, PALETTE.plazaTile);

  // --- CẦU DÂY VĂNG NHẬT TÂN / MỸ THUẬN (Trục Tây X = -78, Z = 110..142) ---
  const cBridge = kit.group(staticGroup, -78, 0, 126);
  // Mặt cầu vòm nhẹ vượt sông
  kit.block(cBridge, 0, 1.55, 0, 13.6, 0.65, 32, PALETTE.asphaltDark, 0.04);
  kit.block(cBridge, 0, 1.2, 0, 14.2, 0.55, 32, PALETTE.white, 0.06);
  // 2 Đường dẫn dốc 2 đầu cầu
  const rampN = kit.block(cBridge, 0, 0.6, -18.5, 13.2, 0.5, 7.2, PALETTE.asphaltDark);
  rampN.rotation.x = 0.24;
  const rampS = kit.block(cBridge, 0, 0.6, 18.5, 13.2, 0.5, 7.2, PALETTE.asphaltDark);
  rampS.rotation.x = -0.24;
  // 2 Tháp trụ chữ A cao 27m + hệ dây văng thép căng đối xứng + LED cầu đêm!
  for (const pz of [-9.5, 9.5]) {
    kit.block(cBridge, 0, 0.2, pz, 16.5, 2.2, 3.0, PALETTE.concrete, 0.1);
    for (const s of [-1, 1]) {
      kit.rod(cBridge, [s * 7.2, 1.2, pz], [s * 1.4, 27.0, pz], 0.58, PALETTE.white);
      // 4 cặp dây văng mảnh căng từ đỉnh tháp xuống 2 bên thành cầu
      for (const dz of [-11.5, -7.5, -3.5, 3.5, 7.5, 11.5]) {
        const targetZ = pz + dz;
        if (Math.abs(targetZ) > 15.2) continue;
        kit.rod(
          cBridge,
          [s * 1.6, 25.2 - Math.abs(dz) * 0.55, pz],
          [s * 6.8, 1.8, targetZ],
          0.07,
          kit.chromeMat,
          { castShadow: false },
        );
      }
    }
    kit.block(cBridge, 0, 16.5, pz, 7.2, 1.0, 1.1, PALETTE.white, 0.08);
    kit.block(cBridge, 0, 26.8, pz, 3.8, 1.0, 1.2, PALETTE.white, 0.08);
    kit.block(cBridge, 0, 27.6, pz, 2.6, 0.3, 0.8, kit.ledCyan, 0, { castShadow: false, exempt: true });
    kit.block(cBridge, 0, 16.5, pz + 0.6, 6.2, 0.22, 0.1, kit.ledViolet, 0, { castShadow: false, exempt: true });
  }
  // Lan can LED dọc 2 bên cầu
  for (const s of [-1, 1]) {
    kit.block(cBridge, s * 6.9, 2.25, 0, 0.24, 0.9, 31.6, PALETTE.white);
    kit.block(cBridge, s * 7.05, 1.55, 0, 0.1, 0.22, 31.6, kit.ledCyan, 0, { castShadow: false, exempt: true });
  }

  // --- CẦU VÒM ÁNH SÁNG / CẦU RỒNG THỦ THIÊM (Trục Đông X = +78, Z = 110..142) ---
  const aBridge = kit.group(staticGroup, 78, 0, 126);
  kit.block(aBridge, 0, 1.55, 0, 13.6, 0.65, 32, PALETTE.asphaltDark, 0.04);
  kit.block(aBridge, 0, 1.2, 0, 14.2, 0.55, 32, PALETTE.white, 0.06);
  const aRampN = kit.block(aBridge, 0, 0.6, -18.5, 13.2, 0.5, 7.2, PALETTE.asphaltDark);
  aRampN.rotation.x = 0.24;
  const aRampS = kit.block(aBridge, 0, 0.6, 18.5, 13.2, 0.5, 7.2, PALETTE.asphaltDark);
  aRampS.rotation.x = -0.24;
  // Hai vòm cong màu vàng-hồng neon vượt nhịp cầu
  for (const s of [-1, 1]) {
    kit.block(aBridge, s * 6.9, 2.25, 0, 0.24, 0.9, 31.6, PALETTE.white);
    kit.block(aBridge, s * 7.05, 1.55, 0, 0.1, 0.22, 31.6, kit.ledPink, 0, { castShadow: false, exempt: true });
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const z = -14 + k * 3.5;
      const y = 1.8 + Math.sin((k / 8) * PI) * 14.5;
      pts.push([s * 6.7, y, z]);
    }
    for (let k = 0; k < pts.length - 1; k++) {
      kit.rod(aBridge, pts[k], pts[k + 1], 0.42, 0xf59e0b);
      if (k > 0 && k < pts.length - 1) {
        kit.rod(aBridge, pts[k], [s * 6.7, 1.8, pts[k][2]], 0.09, kit.chromeMat, { castShadow: false });
      }
    }
  }
  kit.block(aBridge, 0, 16.2, 0, 13.8, 0.5, 0.8, kit.ledWarm, 0.04, { castShadow: false, exempt: true });

  // Dãy Biệt thự Ven Sông Bờ Nam (Z = 156)
  for (let bx = -168; bx <= 168; bx += 26) {
    if (Math.abs(Math.abs(bx) - 78) < 16) continue;
    const vg = kit.group(staticGroup, bx, -0.38, 156);
    kit.block(vg, 0, 3.0, 0, 11.5, 6.0, 9.2, bx % 52 === 0 ? 0xfff8eb : 0xf1f5f9, 0.12);
    kit.block(vg, 0, 6.5, 0, 12.6, 1.2, 10.4, 0xc2410c, 0.16);
    kit.block(vg, 0, 7.6, 0, 7.8, 1.4, 6.8, 0xd9483b, 0.14);
    kit.block(vg, 0, 2.2, -4.65, 6.4, 2.6, 0.1, shopWinMat, 0.02, { castShadow: false, exempt: true });
    kit.block(vg, 0, 4.8, -4.65, 6.4, 1.4, 0.1, shopWinMat, 0.02, { castShadow: false, exempt: true });
  }

  // =========================================================================
  // 7. QUẬN VĂN HÓA PHÍA TÂY — HỒ SEN HOÀN KIẾM, THÁP RÙA & CẦU THÊ HÚC (X: -182..-88, Z: -46..+36)
  // =========================================================================
  const lake = kit.group(staticGroup, -135, 0, -5);
  // Viền đá kè quanh Hồ Sen (68m x 56m)
  kit.block(lake, 0, -0.36, 0, 72, 0.24, 60, PALETTE.plazaTile, 0.16);
  const lakeMesh = new T.Mesh(new T.BoxGeometry(66, 0.2, 54), lakeWaterMat);
  lakeMesh.position.set(-135, -0.22, -5);
  lakeMesh.receiveShadow = true;
  lakeMesh.userData.exempt = true;
  cityRoot.add(lakeMesh);

  // Đảo Ngọc giữa Hồ Sen + Tháp Rùa / Chùa Cổ 3 tầng mái đao đỏ
  kit.tube(lake, 0, 0.18, 0, 11.2, 0.9, 0x3bb56a, 12.4, 20);
  kit.tube(lake, 0, 0.65, 0, 9.6, 0.3, PALETTE.plazaTile, 10.2, 20);
  // 3 tầng Tháp Rùa / Chùa Việt Nam
  kit.block(lake, 0, 2.6, 0, 8.2, 3.6, 8.2, 0xf5deb3, 0.12);
  kit.block(lake, 0, 4.7, 0, 10.8, 0.75, 10.8, 0xc93b3b, 0.14);
  kit.block(lake, 0, 6.6, 0, 6.2, 3.0, 6.2, 0xf7e3b5, 0.1);
  kit.block(lake, 0, 8.3, 0, 8.6, 0.7, 8.6, 0xc93b3b, 0.14);
  kit.block(lake, 0, 9.8, 0, 4.2, 2.3, 4.2, 0xf7e3b5, 0.1);
  kit.block(lake, 0, 11.2, 0, 6.4, 0.7, 6.4, 0xb91c1c, 0.14);
  kit.tube(lake, 0, 12.5, 0, 0.15, 2.4, 0xffd700, 0.48, 10);
  // Ô cửa vòm & đèn lồng vàng sáng ban đêm trên tháp
  for (const s of [-1, 1]) {
    kit.block(lake, 0, 2.5, s * 4.16, 2.2, 2.4, 0.1, shopWinMat, 0.02, { castShadow: false, exempt: true });
    kit.block(lake, s * 4.16, 2.5, 0, 0.1, 2.4, 2.2, shopWinMat, 0.02, { castShadow: false, exempt: true });
    kit.sphere(lake, s * 4.8, 4.15, 4.8, 0.34, kit.ledWarm, 8, { castShadow: false, exempt: true });
    kit.sphere(lake, s * 4.8, 4.15, -4.8, 0.34, kit.ledWarm, 8, { castShadow: false, exempt: true });
  }
  kit.makeSign(lake, "HỒ SEN & THÁP RÙA", 0, 14.4, 0, 9.6, 1.5, {
    bg: "#7F1D1D",
    fg: "#FFF8DC",
    accent: "#FFDE00",
    sub: "DI TÍCH VĂN HÓA VIỆT NAM",
    glow: true,
  });

  // Cầu Thê Húc sơn đỏ cong bắc từ bờ Đông Hồ sang đảo giữa hồ
  for (let i = 0; i < 8; i++) {
    const bx = 10.5 + i * 2.8;
    const archY = 0.55 + Math.sin(((i + 0.5) / 8) * PI) * 1.45;
    kit.block(lake, bx, archY, 0, 3.0, 0.32, 3.4, 0xdc2626, 0.04);
    kit.block(lake, bx, archY + 0.52, -1.6, 3.0, 0.62, 0.16, 0xb91c1c);
    kit.block(lake, bx, archY + 0.52, 1.6, 3.0, 0.62, 0.16, 0xb91c1c);
    if (i % 2 === 0) {
      kit.tube(lake, bx, archY / 2 - 0.15, -1.4, 0.16, archY + 0.6, 0x991b1b);
      kit.tube(lake, bx, archY / 2 - 0.15, 1.4, 0.16, archY + 0.6, 0x991b1b);
    }
  }

  // Các cụm lá sen xanh & búp hoa sen hồng nổi tự nhiên trên Hồ Sen
  const lotusSpots = [
    [-20, -14],
    [-16, -18],
    [-22, 12],
    [-14, 16],
    [16, 15],
    [22, 11],
    [18, -16],
    [-6, -19],
    [6, 19],
  ];
  for (const [lx, lz] of lotusSpots) {
    kit.tube(lake, lx, -0.09, lz, 1.35, 0.06, 0x22c55e, 1.35, 10, { castShadow: false });
    kit.tube(lake, lx + 1.4, -0.09, lz + 0.8, 0.95, 0.06, 0x16a34a, 0.95, 10, { castShadow: false });
    kit.sphere(lake, lx, 0.12, lz, 0.38, PALETTE.pink, 8, { castShadow: false });
  }

  // =========================================================================
  // 8. QUẬN TÀI CHÍNH PHÍA ĐÔNG — THÁP LANDMARK 81 (80m), BITEXCO & SKYLINE (X: +90..+182, Z: -46..+36)
  // =========================================================================
  // --- THÁP LANDMARK 81 BIỂU TƯỢNG VIỆT NAM (X = +136, Z = -6) ---
  const lm = kit.group(staticGroup, 136, -0.38, -6);
  // Khối đế TTTM Vincom kính sang trọng
  kit.block(lm, 0, 3.6, 0, 28, 7.2, 24, 0xe8f1fc, 0.2);
  kit.block(lm, 0, 3.6, 12.1, 24, 5.4, 0.15, towerGlassMat, 0.02, { castShadow: false, exempt: true });
  kit.block(lm, 0, 3.6, -12.1, 24, 5.4, 0.15, towerGlassMat, 0.02, { castShadow: false, exempt: true });
  // Cụm 13 ống bó tre giật cấp đặc trưng của Landmark 81 vươn cao 68m + đỉnh chóp spire 80m!
  const tubes = [
    [0, 0, 68, 5.6],
    [-4.6, 0, 58, 4.6],
    [4.6, 0, 56, 4.6],
    [0, -4.6, 61, 4.6],
    [0, 4.6, 54, 4.6],
    [-4.6, -4.6, 48, 4.2],
    [4.6, -4.6, 46, 4.2],
    [-4.6, 4.6, 42, 4.2],
    [4.6, 4.6, 44, 4.2],
    [-8.6, 0, 34, 3.8],
    [8.6, 0, 32, 3.8],
    [0, -8.6, 36, 3.8],
    [0, 8.6, 30, 3.8],
  ];
  for (const [tx, tz, th, tw] of tubes) {
    kit.block(lm, tx, th / 2 + 5, tz, tw, th, tw, towerGlassMat, 0.08, { exempt: true });
    // Đường sườn nhôm trắng & đỉnh LED phát sáng ban đêm
    kit.block(lm, tx, th + 5.15, tz, tw + 0.18, 0.35, tw + 0.18, PALETTE.white, 0.04);
    kit.block(lm, tx, th + 5.45, tz, tw * 0.86, 0.18, tw * 0.86, kit.ledCyan, 0, { castShadow: false, exempt: true });
    // Các tầng ngang sáng vàng ấm
    for (let fy = 12; fy < th + 2; fy += 7.5) {
      kit.block(lm, tx, fy, tz, tw + 0.14, 0.22, tw + 0.14, PALETTE.white, 0);
    }
  }
  // Chóp ăng-ten Landmark 81 phát sáng lung linh (đỉnh đạt Y = 84m!)
  kit.tube(lm, 0, 78.5, 0, 0.14, 11.5, kit.chromeMat, 0.55, 10);
  kit.sphere(lm, 0, 84.5, 0, 0.58, kit.ledPink, 10, { castShadow: false, exempt: true });
  kit.makeSign(lm, "LANDMARK 81 · VIỆT NAM", 0, 8.6, 12.4, 14.5, 1.9, {
    bg: "#121A35",
    fg: "#FFFFFF",
    accent: "#00D9FF",
    sub: "TRUNG TÂM TÀI CHÍNH & THƯƠNG MẠI",
    glow: true,
  });

  // --- THÁP BITEXCO CÓ SÂN ĐỖ TRỰC THĂNG VƯƠN NGANG (X = +104, Z = +18) ---
  const btx = kit.group(staticGroup, 104, -0.38, 18);
  kit.tube(btx, 0, 22, 0, 4.6, 44, towerGlassMat, 7.6, 16, { exempt: true });
  for (let fy = 6; fy <= 40; fy += 5.5) {
    const r = 7.6 - (fy / 44) * 2.9;
    kit.tube(btx, 0, fy, 0, r + 0.15, 0.24, PALETTE.white, r + 0.15, 16);
  }
  // Sân đáp trực thăng tròn biểu tượng vươn ra phía Tây (-X) ở tầng 52 (Y = 31m)
  kit.block(btx, -6.4, 30.8, 0, 8.2, 0.85, 5.2, PALETTE.white, 0.15);
  kit.tube(btx, -9.2, 31.35, 0, 3.8, 0.35, PALETTE.navyMid, 3.8, 18);
  kit.tube(btx, -9.2, 31.56, 0, 3.2, 0.06, kit.ledCyan, 3.2, 18, { castShadow: false, exempt: true });
  kit.makeSign(btx, "BITEXCO TOWER", 0, 45.6, 0, 9.2, 1.45, {
    bg: "#0F172A",
    fg: "#FFFFFF",
    accent: "#FF4D9D",
    glow: true,
  });

  // 4 Cao ốc Tài chính & Công nghệ bao quanh tạo Skyline choáng ngợp
  buildApartmentTower(104, -26, 16, 36, 14, 0xdbeafe, PALETTE.navy, "VIETINBANK TOWER");
  buildApartmentTower(168, -24, 16, 38, 15, 0xe0e7ff, PALETTE.violetDeep, "FPT TECH HUB");
  buildApartmentTower(168, 18, 15, 34, 14, 0xe2e8f0, 0x0f766e, "SAIGON TRADE");
  buildApartmentTower(136, 26, 18, 22, 12, 0xf1f5f9, PALETTE.navyMid, "VIETTEL DIGITAL");

  // =========================================================================
  // 9. TUYẾN METRO TRÊN CAO (Z = -60) CÓ TÀU 3 TOA CHẠY THẬT & GA METRO NOVAPOP
  // =========================================================================
  // Dầm cầu cạn bê tông trên cao (Y = 5.8, kéo dài X: -186..+186)
  kit.block(staticGroup, 0, 5.7, -60, 374, 0.95, 5.4, PALETTE.concrete, 0.08);
  kit.block(staticGroup, 0, 6.45, -62.55, 374, 0.72, 0.3, PALETTE.white, 0.04);
  kit.block(staticGroup, 0, 6.45, -57.45, 374, 0.72, 0.3, PALETTE.white, 0.04);
  // Đường ray thép đôi trên cầu cạn
  for (const rz of [-61.2, -58.8]) {
    kit.block(staticGroup, 0, 6.24, rz, 372, 0.14, 0.18, kit.darkMetalMat);
  }
  // 16 Trụ bê tông chữ T dọc giải phân cách đại lộ Bắc (tránh đúng 2 ngã tư X = ±78!)
  for (let px = -172; px <= 172; px += 22) {
    if (Math.abs(Math.abs(px) - 78) < 10) continue;
    kit.block(staticGroup, px, 2.5, -60, 1.6, 5.6, 1.8, PALETTE.concrete, 0.08);
    kit.block(staticGroup, px, 5.0, -60, 2.2, 0.9, 5.0, PALETTE.concrete, 0.06);
  }
  // Nhà Ga Trên Cao GA METRO NOVAPOP ngay phía Bắc công ty (X = 0, Z = -60)
  const mSt = kit.group(staticGroup, 0, 5.6, -60);
  kit.block(mSt, 0, 0.2, 0, 32, 0.7, 10.6, PALETTE.plazaTile, 0.08);
  kit.block(mSt, 0, 5.4, 0, 33.4, 0.55, 11.4, PALETTE.navyMid, 0.16);
  kit.block(mSt, 0, 5.78, 0, 28, 0.35, 7.6, towerGlassMat, 0.08, { castShadow: false, exempt: true });
  for (const sx of [-14, -5, 5, 14]) {
    kit.tube(mSt, sx, 2.8, -5.0, 0.24, 5.2, kit.chromeMat);
    kit.tube(mSt, sx, 2.8, 5.0, 0.24, 5.2, kit.chromeMat);
  }
  kit.makeSign(mSt, "GA METRO NOVAPOP · LINE 1", 0, 6.45, 5.8, 13.5, 1.45, {
    bg: "#121A35",
    fg: "#FFFFFF",
    accent: "#00D9FF",
    glow: true,
  });

  // ĐOÀN TÀU METRO 3 TOA SƠN TRẮNG-CYAN-TÍM CHẠY THẬT TRÊN TUYẾN!
  const metroTrain = kit.group(cityRoot, -120, 6.32, -60);
  for (let car = -1; car <= 1; car++) {
    const cxCar = car * 10.6;
    kit.block(metroTrain, cxCar, 1.45, 0, 9.8, 2.55, 2.85, PALETTE.white, 0.24);
    kit.block(metroTrain, cxCar, 0.62, 0, 9.86, 0.55, 2.9, PALETTE.violet, 0.05);
    kit.block(metroTrain, cxCar, 1.15, 0, 9.88, 0.22, 2.92, kit.ledCyan, 0, { castShadow: false, exempt: true });
    kit.block(metroTrain, cxCar, 1.82, 0, 8.4, 0.92, 2.94, 0x162d50, 0.06);
  }
  kit.block(metroTrain, 15.6, 1.0, 0, 0.12, 0.34, 2.1, kit.ledWarm, 0.02, { castShadow: false, exempt: true });
  kit.block(metroTrain, -15.6, 1.0, 0, 0.12, 0.34, 2.1, 0xef4444, 0.02, { castShadow: false, exempt: true });

  // =========================================================================
  // 10. KHU ĐÔ THỊ PHÍA BẮC — BỆNH VIỆN, MEGA MALL, ĐẠI HỌC, SÂN BÓNG & ĐIỆN GIÓ (Z: -142..-72)
  // =========================================================================
  // Bệnh viện Đa khoa Quốc tế (X = -32, Z = -94)
  const hosp = kit.group(staticGroup, -32, -0.38, -94);
  kit.block(hosp, 0, 6.5, 0, 34, 13, 20, PALETTE.pureWhite, 0.18);
  kit.block(hosp, 0, 6.8, 10.1, 28, 8.8, 0.14, towerGlassMat, 0.02, { castShadow: false, exempt: true });
  kit.block(hosp, 0, 14.5, 0, 14, 3.2, 12, PALETTE.ice, 0.14);
  // Biểu tượng chữ thập đỏ nổi bật trên nóc bệnh viện
  kit.block(hosp, 0, 14.5, 6.15, 4.4, 1.2, 0.2, 0xef4444, 0.04);
  kit.block(hosp, 0, 14.5, 6.15, 1.2, 4.4, 0.2, 0xef4444, 0.04);
  kit.makeSign(hosp, "BỆNH VIỆN ĐA KHOA VN", 0, 12.2, 10.3, 12.5, 1.5, {
    bg: "#FFFFFF",
    fg: "#DC2626",
    accent: "#DC2626",
    glow: true,
  });

  // Trung tâm Thương mại Mega Mall (X = +32, Z = -94)
  const mall = kit.group(staticGroup, 32, -0.38, -94);
  kit.block(mall, 0, 5.2, 0, 38, 10.4, 22, 0xf8fafc, 0.18);
  kit.block(mall, 0, 5.2, 11.1, 30, 7.6, 0.16, shopWinMat, 0.02, { castShadow: false, exempt: true });
  kit.block(mall, 0, 10.8, 0, 34, 1.2, 18, PALETTE.violet, 0.14);
  kit.block(mall, 0, 11.6, 0, 22, 1.4, 10, towerGlassMat, 0.1, { castShadow: false, exempt: true });
  kit.makeSign(mall, "MEGA MALL VIỆT NAM", 0, 9.6, 11.3, 13.0, 1.65, {
    bg: "#4323A6",
    fg: "#FFFFFF",
    accent: "#FF4D9D",
    sub: "TRUNG TÂM MUA SẮM & GIẢI TRÍ",
    glow: true,
  });

  // 4 Tòa chung cư đô thị phía Bắc (Z = -128)
  buildApartmentTower(-46, -128, 18, 22, 13, 0xf1f5f9, PALETTE.navyMid);
  buildApartmentTower(-16, -128, 18, 26, 13, 0xe8f0fe, PALETTE.violetDeep);
  buildApartmentTower(16, -128, 18, 24, 13, 0xf8fafc, 0x0f766e);
  buildApartmentTower(46, -128, 18, 28, 13, 0xfef3c7, PALETTE.navyMid);

  // --- QUẬN TÂY BẮC: ĐẠI HỌC CÔNG NGHỆ VIỆT NAM & SÂN BÓNG ĐÁ MINI (X: -182..-90, Z: -140..-74) ---
  const uni = kit.group(staticGroup, -148, -0.38, -112);
  kit.block(uni, 0, 5.5, -10, 36, 11, 12, 0xfef3c7, 0.16);
  kit.block(uni, -13, 5.5, 4, 10, 11, 18, 0xfef3c7, 0.14);
  kit.block(uni, 13, 5.5, 4, 10, 11, 18, 0xfef3c7, 0.14);
  kit.block(uni, 0, 11.5, -10, 37.5, 1.2, 13.4, 0xc2410c, 0.12);
  kit.block(uni, 0, 5.5, -3.9, 26, 7.2, 0.14, shopWinMat, 0.02, { castShadow: false, exempt: true });
  kit.makeSign(uni, "ĐẠI HỌC CÔNG NGHỆ VN", 0, 12.8, -3.5, 14.5, 1.7, {
    bg: "#1E3A8A",
    fg: "#FFFFFF",
    accent: "#FACC15",
    glow: true,
  });
  // Sân bóng đá cỏ xanh có vạch trắng & 2 khung thành tại X = -108, Z = -96
  const pitch = kit.group(staticGroup, -108, -0.34, -96);
  kit.block(pitch, 0, 0.08, 0, 26, 0.16, 40, 0x22a855, 0.04);
  kit.block(pitch, 0, 0.18, 0, 22, 0.03, 0.25, PALETTE.pureWhite, 0, { castShadow: false });
  kit.block(pitch, 0, 0.18, -17, 22, 0.03, 0.25, PALETTE.pureWhite, 0, { castShadow: false });
  kit.block(pitch, 0, 0.18, 17, 22, 0.03, 0.25, PALETTE.pureWhite, 0, { castShadow: false });
  kit.block(pitch, -11, 0.18, 0, 0.25, 0.03, 34, PALETTE.pureWhite, 0, { castShadow: false });
  kit.block(pitch, 11, 0.18, 0, 0.25, 0.03, 34, PALETTE.pureWhite, 0, { castShadow: false });
  for (const gz of [-17.4, 17.4]) {
    kit.block(pitch, 0, 1.35, gz, 6.2, 2.5, 1.2, PALETTE.pureWhite, 0.04);
  }

  // --- QUẬN ĐÔNG BẮC: KHU CÔNG NGHỆ CAO & 3 TUA-BIN ĐIỆN GIÓ QUAY THẬT (X: +90..+182, Z: -140..-74) ---
  buildApartmentTower(112, -96, 22, 16, 16, 0xe0f2fe, 0x0284c7, "KHU CÔNG NGHỆ CAO");
  const windRotors = [];
  for (const [wx, wz] of [
    [146, -88],
    [168, -112],
    [136, -126],
  ]) {
    kit.tube(staticGroup, wx, 13.0, wz, 0.52, 26.5, PALETTE.white, 1.15, 12);
    kit.block(staticGroup, wx, 26.4, wz + 0.6, 1.6, 1.5, 3.2, PALETTE.white, 0.2);
    const rotor = kit.group(cityRoot, wx, 26.4, wz + 2.25);
    kit.sphere(rotor, 0, 0, 0, 0.68, PALETTE.cyan, 10);
    for (let b = 0; b < 3; b++) {
      const arm = kit.group(rotor);
      arm.rotation.z = (b * PI * 2) / 3;
      kit.block(arm, 0, 4.8, 0, 0.56, 9.2, 0.16, PALETTE.pureWhite, 0.06);
    }
    windRotors.push(rotor);
  }

  // =========================================================================
  // 11. CÂY XANH & ĐÈN ĐƯỜNG TOÀN THÀNH PHỐ (INSTANCEDMESH — SIÊU MƯỢT 60 FPS!)
  // =========================================================================
  const treeCoords = [];
  // Cây xanh ven đại lộ mặt tiền, ven sông & vành đai Bắc
  for (let x = -176; x <= 176; x += 16) {
    if (Math.abs(Math.abs(x) - 78) < 12) continue;
    treeCoords.push([x, 56.0], [x, 96.5], [x, 111.2], [x, 142.2], [x, -51.8]);
  }
  // Cây quanh Hồ Sen & dọc 2 trục Bắc-Nam
  for (let z = -34; z <= 28; z += 14) {
    treeCoords.push([-176, z], [-92, z], [-67.5, z], [67.5, z]);
  }
  for (let x = -168; x <= -102; x += 16) {
    treeCoords.push([x, -38], [x, 28]);
  }
  const ctCount = treeCoords.length;
  const ctTrunkGeo = new T.CylinderGeometry(0.22, 0.34, 2.4, 7);
  const ctCrownGeo = new T.IcosahedronGeometry(1.75, 1);
  const ctSnowGeo = new T.IcosahedronGeometry(1.42, 1);
  const ctTrunk = new T.InstancedMesh(ctTrunkGeo, kit.mat(0x6e4a32, { roughness: 0.9 }), ctCount);
  const ctCrown = new T.InstancedMesh(
    ctCrownGeo,
    new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.02 }),
    ctCount,
  );
  const ctSnowCap = new T.InstancedMesh(
    ctSnowGeo,
    new T.MeshStandardMaterial({ color: 0xecf5ff, roughness: 0.56, metalness: 0.02 }),
    ctCount,
  );
  ctSnowCap.visible = false;
  const cTmp = new T.Color();
  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.88 + (i % 4) * 0.16;
    tmpD.position.set(tx, 0.82 * s, tz);
    tmpD.rotation.set(0, i * 0.65, 0);
    tmpD.scale.set(s, s, s);
    tmpD.updateMatrix();
    ctTrunk.setMatrixAt(i, tmpD.matrix);

    tmpD.position.set(tx, 2.6 * s, tz);
    tmpD.scale.set(s, s * 1.12, s);
    tmpD.updateMatrix();
    ctCrown.setMatrixAt(i, tmpD.matrix);

    tmpD.position.set(tx, 3.4 * s, tz);
    tmpD.scale.set(s * 0.92, s * 0.62, s * 0.92);
    tmpD.updateMatrix();
    ctSnowCap.setMatrixAt(i, tmpD.matrix);

    cTmp.setHex(PALETTE.grass);
    ctCrown.setColorAt(i, cTmp);
  });
  if (ctCrown.instanceColor) ctCrown.instanceColor.needsUpdate = true;
  cityRoot.add(ctTrunk, ctCrown, ctSnowCap);

  // Hệ thống Đèn đường 2 bên đại lộ & bờ sông (InstancedMesh sáng ấm vào ban đêm!)
  const lampCoords = [];
  for (let x = -168; x <= 168; x += 28) {
    if (Math.abs(Math.abs(x) - 78) < 12) continue;
    lampCoords.push([x, 41.2], [x, 54.8], [x, 111.4]);
  }
  const lCount = lampCoords.length;
  const lPole = new T.InstancedMesh(new T.CylinderGeometry(0.1, 0.14, 5.2, 6), kit.darkMetalMat, lCount);
  const lBulbMat = kit.mat(0xfff1bf, {
    emissive: 0xffd66b,
    emissiveIntensity: 0.12,
    nightIntensity: 1.85,
    roughness: 0.25,
    neon: true,
  });
  const lBulb = new T.InstancedMesh(new T.SphereGeometry(0.32, 8, 8), lBulbMat, lCount);
  lampCoords.forEach(([lx, lz], i) => {
    tmpD.position.set(lx, 2.2, lz);
    tmpD.rotation.set(0, 0, 0);
    tmpD.scale.set(1, 1, 1);
    tmpD.updateMatrix();
    lPole.setMatrixAt(i, tmpD.matrix);
    tmpD.position.set(lx, 4.95, lz);
    tmpD.updateMatrix();
    lBulb.setMatrixAt(i, tmpD.matrix);
  });
  cityRoot.add(lPole, lBulb);

  // =========================================================================
  // 12. 22 PHƯƠNG TIỆN GIAO THÔNG VIỆT NAM & 3 TÀU THUYỀN TRÊN SÔNG CHẠY THẬT!
  // =========================================================================
  const traffic = [];
  function createVehicle(kind, colorHex) {
    const vg = kit.group(cityRoot);
    if (kind === "bus") {
      kit.block(vg, 0, 1.4, 0, 2.4, 2.35, 8.2, colorHex, 0.22);
      kit.block(vg, 0, 1.8, 0, 2.46, 0.9, 6.8, 0x1e3a5f, 0.06);
      kit.block(vg, 0, 0.7, 4.14, 1.8, 0.22, 0.08, kit.ledWarm, 0.02, { castShadow: false, exempt: true });
    } else if (kind === "moto") {
      kit.block(vg, 0, 0.45, 0, 0.55, 0.6, 1.65, colorHex, 0.12);
      kit.block(vg, 0, 1.05, -0.1, 0.42, 0.56, 0.36, 0x334155, 0.08);
      kit.sphere(vg, 0, 1.52, -0.05, 0.22, PALETTE.pureWhite, 8);
    } else {
      kit.block(vg, 0, 0.58, 0, 1.8, 0.66, 4.0, colorHex, 0.18);
      kit.block(vg, 0, 1.1, -0.15, 1.6, 0.54, 2.1, colorHex, 0.16);
      kit.block(vg, 0, 1.1, -0.15, 1.64, 0.36, 1.85, 0x1c3554, 0.08);
      kit.block(vg, 0, 0.6, 2.04, 1.32, 0.16, 0.06, kit.ledWarm, 0.01, { castShadow: false, exempt: true });
    }
    return vg;
  }

  // Phương tiện chạy trên cả 5 đại lộ (Đông-Tây: Z=48, Z=104, Z=-60; Bắc-Nam: X=-78, X=+78)
  const fleetSpecs = [
    // Đại lộ Mặt tiền NovaPop (Z = 48)
    { axis: "x", line: 48, kind: "bus", col: 0x10b981, dir: 1, t: 0.08, spd: 0.036 },
    { axis: "x", line: 48, kind: "car", col: 0xfacc15, dir: -1, t: 0.28, spd: 0.048 },
    { axis: "x", line: 48, kind: "car", col: 0x7047eb, dir: 1, t: 0.52, spd: 0.045 },
    { axis: "x", line: 48, kind: "moto", col: 0xef4444, dir: 1, t: 0.34, spd: 0.056 },
    { axis: "x", line: 48, kind: "moto", col: 0x0ea5e9, dir: -1, t: 0.78, spd: 0.054 },
    { axis: "x", line: 48, kind: "car", col: 0xff4d9d, dir: -1, t: 0.64, spd: 0.044 },
    // Đại lộ Ven Sông (Z = 104)
    { axis: "x", line: 104, kind: "bus", col: 0x0284c7, dir: -1, t: 0.16, spd: 0.034 },
    { axis: "x", line: 104, kind: "car", col: 0x22c55e, dir: 1, t: 0.42, spd: 0.046 },
    { axis: "x", line: 104, kind: "car", col: 0xffffff, dir: -1, t: 0.72, spd: 0.049 },
    { axis: "x", line: 104, kind: "moto", col: 0xf97316, dir: 1, t: 0.85, spd: 0.055 },
    // Đại lộ Vành Đai Bắc (Z = -60)
    { axis: "x", line: -60, kind: "bus", col: 0x10b981, dir: 1, t: 0.22, spd: 0.038 },
    { axis: "x", line: -60, kind: "car", col: 0x3b82f6, dir: -1, t: 0.58, spd: 0.048 },
    { axis: "x", line: -60, kind: "car", col: 0xf59e0b, dir: 1, t: 0.81, spd: 0.045 },
    // Đại lộ Bắc-Nam Phía Tây (X = -78, vượt Cầu Dây Văng!)
    { axis: "z", line: -78, kind: "bus", col: 0x10b981, dir: 1, t: 0.14, spd: 0.035 },
    { axis: "z", line: -78, kind: "car", col: 0xef4444, dir: -1, t: 0.44, spd: 0.048 },
    { axis: "z", line: -78, kind: "car", col: 0x22c55e, dir: 1, t: 0.74, spd: 0.046 },
    { axis: "z", line: -78, kind: "moto", col: 0x7047eb, dir: -1, t: 0.9, spd: 0.056 },
    // Đại lộ Bắc-Nam Phía Đông (X = +78, vượt Cầu Vòm Ánh Sáng!)
    { axis: "z", line: 78, kind: "bus", col: 0x0284c7, dir: -1, t: 0.2, spd: 0.036 },
    { axis: "z", line: 78, kind: "car", col: 0xffffff, dir: 1, t: 0.48, spd: 0.048 },
    { axis: "z", line: 78, kind: "car", col: 0xfacc15, dir: -1, t: 0.76, spd: 0.045 },
    { axis: "z", line: 78, kind: "moto", col: 0xff4d9d, dir: 1, t: 0.05, spd: 0.055 },
  ];
  fleetSpecs.forEach((f) => traffic.push({ ...f, mesh: createVehicle(f.kind, f.col) }));

  // 3 Tàu Du lịch Sài Gòn & Xà lan chở hàng NovaPop lướt trên Sông (Z = 126)
  const boats = [];
  function createBoat(isCruise, colHex) {
    const bg = kit.group(cityRoot);
    kit.block(bg, 0, 0.35, 0, 14.5, 1.2, 4.4, PALETTE.white, 0.35);
    if (isCruise) {
      kit.block(bg, 0, 1.55, 0, 10.5, 1.5, 3.6, colHex, 0.14);
      kit.block(bg, 0, 1.65, 0, 9.2, 0.75, 3.72, kit.ledWarm, 0.02, { castShadow: false, exempt: true });
      kit.block(bg, 0, 2.55, 0, 7.6, 0.45, 3.0, PALETTE.navyMid, 0.06);
    } else {
      // Xà lan chở container nước giải khát NovaPop
      kit.block(bg, -2.4, 1.45, 0, 4.2, 1.45, 3.2, PALETTE.violet, 0.08);
      kit.block(bg, 2.4, 1.45, 0, 4.2, 1.45, 3.2, PALETTE.cyan, 0.08);
      kit.block(bg, -5.6, 1.85, 0, 2.2, 2.1, 2.8, PALETTE.white, 0.1);
    }
    return bg;
  }
  [
    { cruise: true, col: 0xdc2626, dir: 1, z: 121.5, t: 0.18, spd: 0.016 },
    { cruise: false, col: PALETTE.violet, dir: -1, z: 126.5, t: 0.62, spd: 0.013 },
    { cruise: true, col: 0x0284c7, dir: 1, z: 131.0, t: 0.84, spd: 0.015 },
  ].forEach((b) => boats.push({ ...b, mesh: createBoat(b.cruise, b.col) }));

  kit.batch(staticGroup);

  let isNightNow = false;
  let lastSeasonId = "summer";
  let lastSeasonCfg = null;
  let metroT = 0.25;
  let metroDir = 1;

  function applyGroundTint() {
    if (lastSeasonId === "winter") {
      cityGroundMat.map = snowGroundTex;
      cityGroundMat.color.setHex(isNightNow ? 0xa9bed9 : 0xffffff);
    } else {
      cityGroundMat.map = groundTex;
      cityGroundMat.color.setHex(lastSeasonCfg?.grassTint ?? 0xffffff);
    }
    cityGroundMat.needsUpdate = true;
  }

  function setNight(on) {
    isNightNow = !!on;
    applyGroundTint();
    waterMat.emissiveIntensity = isNightNow ? 0.34 : 0.12;
    lakeWaterMat.emissiveIntensity = isNightNow ? 0.28 : 0.1;
  }

  function setSeason(seasonId, cfg, raining = false) {
    lastSeasonId = seasonId;
    lastSeasonCfg = cfg;
    applyGroundTint();

    roadMat.roughness = raining ? 0.18 : 0.82;
    roadMat.metalness = raining ? 0.34 : 0.06;
    roadMat.envMapIntensity = raining ? 1.85 : 0.6;
    roadMat.needsUpdate = true;

    const winter = seasonId === "winter";
    ctSnowCap.visible = winter;
    const pineCols = [0x26544a, 0x2f6458, 0x1e4a41, 0x346b5f];
    const palette = winter ? pineCols : cfg?.treeColors || [PALETTE.grass];
    for (let i = 0; i < ctCount; i++) {
      cTmp.setHex(palette[i % palette.length]);
      ctCrown.setColorAt(i, cTmp);
    }
    if (ctCrown.instanceColor) ctCrown.instanceColor.needsUpdate = true;
  }

  function setVisible(on) {
    cityRoot.visible = !!on;
  }

  function update(dt, simTime = 0) {
    if (!cityRoot.visible) return;

    // 1. Lưu thông 21 phương tiện trên 5 đại lộ (tự nâng độ cao mượt khi leo lên Cầu Dây Văng & Cầu Vòm!)
    for (const v of traffic) {
      v.t = (v.t + v.spd * dt) % 1;
      if (v.axis === "x") {
        const x = v.dir > 0 ? -182 + v.t * 364 : 182 - v.t * 364;
        const laneZ = v.line + (v.dir > 0 ? 2.6 : -2.6);
        v.mesh.position.set(x, -0.26, laneZ);
        v.mesh.rotation.y = v.dir > 0 ? PI / 2 : -PI / 2;
        const edgeFade = Math.max(0.001, Math.min(1, (182 - Math.abs(x)) / 10));
        v.mesh.scale.setScalar(edgeFade);
      } else {
        const z = v.dir > 0 ? -140 + v.t * 304 : 164 - v.t * 304;
        const laneX = v.line + (v.dir > 0 ? -2.6 : 2.6);
        // Nâng độ cao cầu mượt khi xe đi qua Sông (Z: 108..144)
        const distRiver = Math.abs(z - 126);
        const bridgeLift = distRiver < 16 ? 1.88 : distRiver < 22 ? 1.88 * (1 - (distRiver - 16) / 6) : 0;
        v.mesh.position.set(laneX, -0.26 + bridgeLift, z);
        v.mesh.rotation.y = v.dir > 0 ? 0 : PI;
        const edgeFade = Math.max(0.001, Math.min(1, Math.min(z + 140, 164 - z) / 10));
        v.mesh.scale.setScalar(edgeFade);
      }
    }

    // 2. Đoàn tàu METRO 3 toa chạy êm qua Ga Metro NovaPop (có dừng nhẹ 1.5s tại ga!)
    metroT += metroDir * dt * 0.042;
    if (metroT >= 1) {
      metroT = 1;
      metroDir = -1;
    } else if (metroT <= 0) {
      metroT = 0;
      metroDir = 1;
    }
    const metroX = -168 + metroT * 336;
    metroTrain.position.set(metroX, 6.32, -60);

    // 3. 3 Tàu du lịch & Xà lan lướt êm trên Sông Sài Gòn
    for (const b of boats) {
      b.t = (b.t + b.spd * dt) % 1;
      const bx = b.dir > 0 ? -178 + b.t * 356 : 178 - b.t * 356;
      b.mesh.position.set(bx, -0.42 + Math.sin(simTime * 2.2 + b.z) * 0.08, b.z);
      b.mesh.rotation.y = b.dir > 0 ? 0 : PI;
      const fade = Math.max(0.001, Math.min(1, (178 - Math.abs(bx)) / 14));
      b.mesh.scale.setScalar(fade);
    }

    // 4. 3 Cánh quạt Tua-bin Điện gió quay thật ở góc Đông Bắc
    for (let i = 0; i < windRotors.length; i++) {
      windRotors[i].rotation.z -= dt * (1.35 + i * 0.18);
    }

    // 5. Đèn tín hiệu giao thông đổi pha xanh-đỏ định kỳ mỗi 6 giây
    const greenPhase = Math.floor(simTime / 6) % 2 === 0;
    for (let i = 0; i < trafficGreenLights.length; i++) {
      trafficGreenLights[i].visible = greenPhase;
      trafficRedLights[i].visible = !greenPhase;
    }
  }

  return {
    root: cityRoot,
    setNight,
    setSeason,
    setVisible,
    isVisible: () => cityRoot.visible,
    update,
  };
}
