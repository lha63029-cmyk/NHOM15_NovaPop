import * as T from "three";
import { PALETTE, PI, ZONES } from "./campus.js";

// Kiến trúc Cao cấp Chuẩn Corporate Campus & Smart Factory cho 5 công trình độc lập (Khu A, B, C, D, F):
// - Khu A: Trụ sở Hành chính 2 tầng mặt dựng kính chia đố nhôm tối, lam gỗ-trắng đứng, sảnh đón tam cấp +
//   mái hiên ốp gỗ trụ chrome chữ V, ban công tầng 2 lát gỗ lan can kính, giếng trời chóp kính 3D, vườn mái & cột AI.
// - Khu B: Nhà máy Thông minh khung thép chữ H lộ thiên có giằng chéo, ốp gân công nghiệp, phòng kính quan sát có lam che nắng,
//   cửa cuốn có cọc an toàn, cụm 3 bồn inox ngoài trời kèm sàn thao tác & thang leo, mái giật cấp 2 tầng + 4 quạt tuabin.
// - Khu C & D: Kho công nghiệp 2 tông màu có cột thép nổi, cửa sổ lấy sáng trên cao, cầu nối kính-thép liên thông với Nhà máy,
//   hệ thống 3 cửa Dock 01–03 có cáp treo mái, đệm cao su bảo vệ và đèn tín hiệu xuất hàng.
// - Khu F: Căn tin & Café Pavilion ốp gỗ & kính sát trần, hiên gỗ bao quanh có đèn dây ấm, 6 đèn thả trần, quầy Espresso & pergola mái.
// Tất cả phần kiến trúc tĩnh đều được gộp lưới tối ưu bằng kit.batch() để giữ 60 FPS ở mức 4K Sắc nét!
export function buildBuildings(world, kit) {
  const staticGroup = kit.group(world);
  const roofGroups = [];
  const roofFans = [];
  let heliGroup = null;
  let heliMainRotor = null;
  let heliTailRotor = null;
  let heliStrobeL = null;
  let heliStrobeR = null;
  let heliHomePos = new T.Vector3(-30.6, 21.8, 11.0);
  let glassElevatorCar = null;
  let elevatorFloorBadge = null;
  const snowCaps = [];
  const buildingLabels = [];
  const clickables = [];

  // Texture sân bãi đáp trực thăng chữ H siêu nét 512px cho đỉnh Tháp Trụ sở Khu A
  function createHelipadMat() {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#242e47";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(256, 256, 212, 0, PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 6;
    ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.arc(256, 256, 178, 0, PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Chữ H lớn chuẩn hàng không
    ctx.fillStyle = "#f8faff";
    ctx.fillRect(166, 134, 42, 244);
    ctx.fillRect(304, 134, 42, 244);
    ctx.fillRect(166, 235, 180, 42);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.08 });
  }
  const helipadMat = createHelipadMat();
  const towerWinMat = kit.mat(0x2a4068, {
    emissive: 0xffd27a,
    emissiveIntensity: 0.06,
    nightIntensity: 0.92,
    roughness: 0.2,
    metalness: 0.34,
    neon: true,
  });

  const solarTex = kit.surfaceTexture("#142b5e", "#4b7be5", "solar");
  const snowCapMat = kit.mat(0xf2f8ff, { roughness: 0.58, metalness: 0.03 });
  const warmTimber = 0xc9925d;
  const darkSlate = 0x26314d;
  const softLightWall = 0xeef3fb;
  const warmStoneWall = 0xefe9e0;
  const concreteBase = 0xb8c5da;

  function addSnowRoof(parent, x, y, z, w, d) {
    const cap = new T.Mesh(new T.BoxGeometry(w, 0.16, d), snowCapMat);
    cap.position.set(x, y, z);
    cap.visible = false;
    cap.userData.exempt = true;
    parent.add(cap);
    snowCaps.push(cap);
  }

  function addSolarArray(parent, cx, y, cz, cols, rows, panelW = 2.6, panelD = 1.65) {
    const tex = solarTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(cols, rows);
    const totalW = cols * (panelW + 0.35);
    const totalD = rows * (panelD + 0.45);
    for (let r = 0; r < rows; r++) {
      const pz = cz - totalD / 2 + (r + 0.5) * (panelD + 0.45);
      const panel = new T.Mesh(
        new T.BoxGeometry(totalW - 0.4, 0.1, panelD),
        new T.MeshStandardMaterial({ map: tex, roughness: 0.22, metalness: 0.65, envMapIntensity: 1.2 }),
      );
      panel.position.set(cx, y + 0.36, pz);
      panel.rotation.x = 0.22;
      panel.castShadow = true;
      panel.userData.exempt = true;
      parent.add(panel);
      kit.block(parent, cx, y + 0.16, pz, totalW - 0.8, 0.26, 0.18, kit.darkMetalMat);
    }
  }

  function addHvacUnit(parent, x, y, z) {
    kit.block(parent, x, y + 0.55, z, 2.2, 1.1, 1.5, PALETTE.concrete, 0.08);
    kit.block(parent, x, y + 0.55, z + 0.76, 1.8, 0.7, 0.05, darkSlate, 0.02);
    kit.tube(parent, x - 0.5, y + 1.15, z, 0.42, 0.12, PALETTE.navyMid);
    kit.tube(parent, x + 0.5, y + 1.15, z, 0.42, 0.12, PALETTE.navyMid);
  }

  function addParapet(parent, cx, y, cz, w, d, h = 0.52, thick = 0.34, col = PALETTE.white) {
    kit.block(parent, cx, y, cz + d / 2 - thick / 2, w, h, thick, col, 0.04);
    kit.block(parent, cx, y, cz - d / 2 + thick / 2, w, h, thick, col, 0.04);
    kit.block(parent, cx - w / 2 + thick / 2, y, cz, thick, h, d - thick * 2, col, 0.04);
    kit.block(parent, cx + w / 2 - thick / 2, y, cz, thick, h, d - thick * 2, col, 0.04);
  }

  function addBuildingBanner(x, y, z, text, sub, accentHex, w = 12.2, h = 2.2, kind = "") {
    const sign = kit.makeSign(world, text, x, y, z, w, h, {
      bg: "#121A35",
      fg: "#F8FAFF",
      accent: accentHex,
      sub,
      glow: true,
    });
    sign.userData.bannerKind = kind;
    buildingLabels.push(sign);
    return sign;
  }

  // =========================================================================
  // KHU A: TÒA NHÀ TRỤ SỞ HÀNH CHÍNH 2 TẦNG CAO CẤP (X: -44..-12, Z: +2..+20)
  // =========================================================================
  let adminFloor2Slab = null;
  let adminFloor3Group = null;
  let adminFloor4Group = null;
  let adminFloor5Group = null;
  let adminCrownGroup = null;
  let adminFacadeGroup = null;
  let splitGuides = null;
  {
    const a = ZONES.admin;
    const w = a.x2 - a.x1; // 32
    const d = a.z2 - a.z1; // 18
    const cx = (a.x1 + a.x2) / 2; // -28
    const cz = (a.z1 + a.z2) / 2; // 11

    // 1. NỀN ĐẾ ĐÁ GRANITE GIẬT CẤP + TAM CẤP SẢNH ĐÓN + 2 BỒN CÂY ĐỐI XỨNG (rộng 10.2m, tách gọn ban công 2 bên)
    kit.block(staticGroup, cx, 0.14, cz, w + 1.1, 0.28, d + 1.1, concreteBase, 0.08);
    kit.block(staticGroup, cx, 0.26, cz, w + 0.5, 0.08, d + 0.5, PALETTE.white, 0.04);
    kit.block(staticGroup, cx, 0.16, a.z2 + 0.85, 10.0, 0.18, 1.3, PALETTE.plazaTile, 0.04);
    kit.block(staticGroup, cx, 0.08, a.z2 + 1.72, 10.8, 0.14, 1.0, concreteBase, 0.04);
    for (const side of [-1, 1]) {
      const px = cx + side * 6.05;
      kit.block(staticGroup, px, 0.38, a.z2 + 1.4, 1.9, 0.54, 1.3, PALETTE.navyMid, 0.07);
      kit.block(staticGroup, px, 0.67, a.z2 + 1.4, 1.66, 0.08, 1.06, PALETTE.grassDark, 0.02);
      kit.sphere(staticGroup, px - 0.38, 0.98, a.z2 + 1.4, 0.34, PALETTE.grassLight, 10);
      kit.sphere(staticGroup, px + 0.38, 1.06, a.z2 + 1.4, 0.38, PALETTE.grass, 10);
      kit.block(staticGroup, px, 0.68, a.z2 + 2.06, 1.4, 0.05, 0.05, kit.ledWarm, 0.01, {
        castShadow: false,
        exempt: true,
      });
    }

    // 2. SÀN TẦNG 2 + 2 BAN CÔNG CÁNH ĐỐI XỨNG (tách hẳn 1.2m so với mái hiên sảnh giữa -> tuyệt đối không đè cắt!)
    adminFloor2Slab = kit.group(world);
    kit.block(adminFloor2Slab, cx, 4.28, cz - 1.8, w - 0.1, 0.34, d - 3.8, PALETTE.white, 0.05);
    kit.block(adminFloor2Slab, a.x1 + 5.8, 4.28, a.z2 - 1.9, 11.2, 0.34, 3.8, PALETTE.white, 0.05);
    kit.block(adminFloor2Slab, a.x2 - 5.8, 4.28, a.z2 - 1.9, 11.2, 0.34, 3.8, PALETTE.white, 0.05);
    // Dải ốp diềm phân tầng nhôm navy + phào trắng mảnh ôm khít 4 mặt (cao hơn mái hiên sảnh -> không Z-fighting!)
    kit.block(adminFloor2Slab, cx, 4.32, a.z2 + 0.08, w + 0.68, 0.42, 0.26, PALETTE.navy, 0.04);
    kit.block(adminFloor2Slab, cx, 4.56, a.z2 + 0.12, w + 0.78, 0.12, 0.32, PALETTE.white, 0.03);
    kit.block(adminFloor2Slab, cx, 4.32, a.z1 - 0.08, w + 0.62, 0.4, 0.22, PALETTE.navyMid, 0.04);
    for (const sx of [a.x1 - 0.08, a.x2 + 0.08]) {
      kit.block(adminFloor2Slab, sx, 4.32, cz, 0.24, 0.4, d + 0.62, PALETTE.navyMid, 0.04);
      kit.block(adminFloor2Slab, sx, 4.55, cz, 0.3, 0.1, d + 0.72, PALETTE.white, 0.02);
    }
    // 2 Ban công tầng 2 lát gỗ ấm + lan can kính trụ inox đứng + bồn cây dài gọn ở góc ngoài (X: ±6.3..±15.1)
    for (const side of [-1, 1]) {
      const bx = cx + side * 10.7;
      kit.block(adminFloor2Slab, bx, 4.3, a.z2 + 0.72, 8.8, 0.24, 1.36, PALETTE.white, 0.04);
      kit.block(adminFloor2Slab, bx, 4.22, a.z2 + 0.72, 8.65, 0.12, 1.24, darkSlate, 0.02);
      kit.block(adminFloor2Slab, bx, 4.44, a.z2 + 0.72, 8.45, 0.05, 1.16, warmTimber, 0.02);
      // Lan can kính mặt trước & cạnh hồi + tay vịn inox + 5 trụ đứng sắc nét
      const railF = new T.Mesh(new T.BoxGeometry(8.65, 0.92, 0.06), kit.facadeGlassMat);
      railF.position.set(bx, 4.92, a.z2 + 1.35);
      railF.userData.exempt = true;
      adminFloor2Slab.add(railF);
      kit.block(adminFloor2Slab, bx, 5.4, a.z2 + 1.35, 8.76, 0.06, 0.08, kit.chromeMat);
      for (const sx of [-4.3, -2.15, 0, 2.15, 4.3]) {
        kit.block(adminFloor2Slab, bx + sx, 4.92, a.z2 + 1.35, 0.06, 0.96, 0.08, darkSlate);
      }
      for (const endS of [-4.3, 4.3]) {
        const railS = new T.Mesh(new T.BoxGeometry(0.06, 0.92, 1.2), kit.facadeGlassMat);
        railS.position.set(bx + endS, 4.92, a.z2 + 0.75);
        railS.userData.exempt = true;
        adminFloor2Slab.add(railS);
        kit.block(adminFloor2Slab, bx + endS, 5.4, a.z2 + 0.75, 0.08, 0.06, 1.25, kit.chromeMat);
      }
      // Bồn cây xanh dài tối giản đặt gọn ở góc ngoài ban công
      const plX = bx + side * 2.55;
      kit.block(adminFloor2Slab, plX, 4.64, a.z2 + 0.86, 2.5, 0.36, 0.46, PALETTE.navyMid, 0.04);
      kit.block(adminFloor2Slab, plX, 4.92, a.z2 + 0.86, 2.25, 0.28, 0.34, PALETTE.grass, 0.08);
      kit.sphere(adminFloor2Slab, plX - 0.65, 5.06, a.z2 + 0.86, 0.24, PALETTE.grassLight, 8);
      kit.sphere(adminFloor2Slab, plX + 0.65, 5.08, a.z2 + 0.86, 0.25, PALETTE.grassLight, 8);
    }
    kit.batch(adminFloor2Slab);

    // 4 tia dẫn hướng hologram cyan suốt 5 tầng khi Tách 5 tầng (5-Floor Exploded View)
    splitGuides = kit.group(world);
    for (const gx of [a.x1 + 0.35, a.x2 - 0.35]) {
      for (const gz of [a.z1 + 0.35, a.z2 - 0.35]) {
        kit.tube(splitGuides, gx, 18.5, gz, 0.09, 36.0, kit.ledCyan, 0.09, 8, {
          castShadow: false,
          exempt: true,
        });
      }
    }
    splitGuides.visible = false;

    // 3. HỆ CỘT KIẾN TRÚC GÓC & NHỊP CỘT CHU VI ĐỒNG BỘ 6.4M + TƯỜNG HẬU & CHÂN TƯỜNG HÔNG
    for (const gx of [a.x1 + 0.34, a.x2 - 0.34]) {
      for (const gz of [a.z1 + 0.34, a.z2 - 0.34]) {
        kit.block(staticGroup, gx, 4.38, gz, 0.88, 8.52, 0.88, PALETTE.navyMid, 0.07);
        kit.block(staticGroup, gx, 4.38, gz, 0.96, 0.16, 0.96, PALETTE.white, 0.03);
      }
    }
    // 2 Trụ khung cổng sảnh chính đối xứng tại cx ± 5.2 tạo điểm nhấn đứng thẳng suốt 2 tầng
    for (const side of [-1, 1]) {
      kit.block(staticGroup, cx + side * 5.2, 4.38, a.z2 - 0.24, 0.56, 8.5, 0.62, PALETTE.navyMid, 0.05);
    }
    for (const x of [a.x1 + 6.4, a.x2 - 6.4]) {
      kit.block(staticGroup, x, 4.35, a.z1 + 0.32, 0.52, 8.46, 0.52, PALETTE.white, 0.05);
      kit.block(staticGroup, x, 4.35, a.z2 - 0.32, 0.52, 8.46, 0.52, PALETTE.white, 0.05);
    }
    for (const x of [a.x1 + 12.8, a.x2 - 12.8]) {
      kit.block(staticGroup, x, 4.35, a.z1 + 0.32, 0.52, 8.46, 0.52, PALETTE.white, 0.05);
    }
    for (const z of [a.z1 + 6, a.z1 + 12]) {
      kit.block(staticGroup, a.x1 + 0.32, 4.35, z, 0.52, 8.46, 0.52, PALETTE.white, 0.05);
      kit.block(staticGroup, a.x2 - 0.32, 4.35, z, 0.52, 8.46, 0.52, PALETTE.white, 0.05);
    }
    // Tường sau mặt Bắc có 2 băng cửa sổ dài chia đố & chân đá
    kit.block(staticGroup, cx, 4.35, a.z1 + 0.2, w - 0.4, 8.3, 0.4, softLightWall, 0.04);
    kit.block(staticGroup, cx, 1.15, a.z1 + 0.02, w - 0.4, 1.5, 0.14, concreteBase, 0.02);
    for (const wy of [2.5, 6.45]) {
      const bWin = new T.Mesh(new T.BoxGeometry(w - 5.2, 1.65, 0.12), kit.facadeGlassMat);
      bWin.position.set(cx, wy, a.z1 - 0.02);
      bWin.userData.exempt = true;
      staticGroup.add(bWin);
      kit.block(staticGroup, cx, wy + 0.88, a.z1 - 0.08, w - 4.8, 0.12, 0.24, PALETTE.navyMid);
      kit.block(staticGroup, cx, wy - 0.86, a.z1 - 0.06, w - 4.8, 0.1, 0.2, PALETTE.navyMid);
    }
    // Tường chân hai bên Đông & Tây (chừa rộng cửa hông Đông Z=9.5..13.5 đi sang Công viên!)
    kit.block(staticGroup, a.x1 + 0.2, 0.9, cz, 0.38, 1.45, d - 0.6, softLightWall);
    kit.block(staticGroup, a.x2 - 0.2, 0.9, a.z1 + 3.6, 0.38, 1.45, 7.0, softLightWall);
    kit.block(staticGroup, a.x2 - 0.2, 0.9, a.z2 - 3.2, 0.38, 1.45, 6.2, softLightWall);

    // 4. MẶT DỰNG KÍNH CHIA Ô ĐỒNG BỘ 2 TẦNG + LAM GỖ KIẾN TRÚC GỌN 2 CÁNH NGOÀI (ẩn khi Mở mái / Cắt tầng!)
    const facadeGroup = kit.group(world);
    adminFacadeGroup = facadeGroup;
    // Kính mặt tiền Tầng 1 (2 cánh hai bên cửa tự động trung tâm) & Tầng 2 (3 khoang cân đối)
    for (const [sx, sw] of [[cx - 10.4, 10.0], [cx + 10.4, 10.0]]) {
      const g1 = new T.Mesh(new T.BoxGeometry(sw, 3.65, 0.08), kit.facadeGlassMat);
      g1.position.set(sx, 2.15, a.z2 - 0.18);
      facadeGroup.add(g1);
      kit.block(facadeGroup, sx, 3.05, a.z2 - 0.14, sw, 0.07, 0.12, darkSlate);
      kit.block(facadeGroup, sx, 1.15, a.z2 - 0.14, sw, 0.07, 0.12, darkSlate);
    }
    const g2 = new T.Mesh(new T.BoxGeometry(w - 1.4, 3.7, 0.08), kit.facadeGlassMat);
    g2.position.set(cx, 6.5, a.z2 - 0.18);
    facadeGroup.add(g2);
    kit.block(facadeGroup, cx, 7.5, a.z2 - 0.14, w - 1.4, 0.07, 0.12, darkSlate);
    kit.block(facadeGroup, cx, 5.55, a.z2 - 0.14, w - 1.4, 0.07, 0.12, darkSlate);

    // Thanh đố nhôm đứng thẳng hàng từ Tầng 1 lên Tầng 2 theo lưới chuẩn 3.2m
    for (const mx of [cx - 12.8, cx - 9.6, cx - 6.4, cx + 6.4, cx + 9.6, cx + 12.8]) {
      kit.block(facadeGroup, mx, 2.15, a.z2 - 0.14, 0.1, 3.72, 0.14, darkSlate);
      kit.block(facadeGroup, mx, 6.5, a.z2 - 0.14, 0.1, 3.72, 0.14, darkSlate);
    }
    // Khoang kính trung tâm Tầng 2 trên sảnh chính chia 3 ô tinh tế
    for (const mx of [cx - 1.75, cx + 1.75]) {
      kit.block(facadeGroup, mx, 6.5, a.z2 - 0.14, 0.09, 3.72, 0.14, darkSlate);
    }
    // Cụm lam gỗ kiến trúc tinh tế đặt gọn sát 2 khoang ngoài cùng (không thò ra vướng ban công!)
    for (const side of [-1, 1]) {
      const startX = cx + side * 13.1;
      for (let k = 0; k < 4; k++) {
        const lx = startX + side * k * 0.56;
        kit.block(facadeGroup, lx, 6.5, a.z2 - 0.04, 0.11, 3.74, 0.24, warmTimber, 0.01);
        kit.block(facadeGroup, lx, 2.15, a.z2 - 0.04, 0.11, 3.72, 0.24, warmTimber, 0.01);
      }
    }

    // Kính 2 mặt hông Đông & Tây chia lưới nhôm gọn gàng
    for (const sx of [a.x1 + 0.18, a.x2 - 0.18]) {
      const gs = new T.Mesh(new T.BoxGeometry(0.08, 6.65, d - 1.4), kit.facadeGlassMat);
      gs.position.set(sx, 5.02, cz);
      facadeGroup.add(gs);
      for (let z = a.z1 + 3.0; z <= a.z2 - 3.0; z += 3.0) {
        kit.block(facadeGroup, sx, 5.02, z, 0.14, 6.72, 0.1, darkSlate);
      }
      kit.block(facadeGroup, sx, 6.45, cz, 0.14, 0.09, d - 1.4, darkSlate);
    }
    kit.batch(facadeGroup);

    // 5. MÁI HIÊN SẢNH ĐÓN KHÁCH HIỆN ĐẠI (Rộng 10.2m, cao 3.84m — tách gọn ban công, có ô kính giếng trời trên mái hiên!)
    kit.block(staticGroup, cx, 3.84, a.z2 + 1.85, 10.2, 0.34, 3.7, PALETTE.navy, 0.08);
    // Viền bo nhôm sáng 4 cạnh mái hiên + lòng kính lấy sáng ở giữa để nhìn từ trên xuống cực sang
    kit.block(staticGroup, cx, 4.02, a.z2 + 3.55, 10.2, 0.09, 0.34, PALETTE.white, 0.02);
    kit.block(staticGroup, cx, 4.02, a.z2 + 0.2, 10.2, 0.09, 0.34, PALETTE.white, 0.02);
    kit.block(staticGroup, cx - 4.92, 4.02, a.z2 + 1.85, 0.36, 0.09, 3.6, PALETTE.white, 0.02);
    kit.block(staticGroup, cx + 4.92, 4.02, a.z2 + 1.85, 0.36, 0.09, 3.6, PALETTE.white, 0.02);
    const canopyGlass = new T.Mesh(new T.BoxGeometry(7.6, 0.06, 2.2), kit.facadeGlassMat);
    canopyGlass.position.set(cx, 4.03, a.z2 + 1.88);
    canopyGlass.userData.exempt = true;
    staticGroup.add(canopyGlass);
    for (const mx of [-2.4, 0, 2.4]) {
      kit.block(staticGroup, cx + mx, 4.04, a.z2 + 1.88, 0.1, 0.08, 2.3, darkSlate);
    }
    kit.block(staticGroup, cx, 3.65, a.z2 + 1.85, 9.5, 0.06, 3.2, warmTimber);
    kit.block(staticGroup, cx, 3.92, a.z2 + 3.72, 9.8, 0.08, 0.06, kit.ledCyan, 0.01, {
      castShadow: false,
      exempt: true,
    });
    kit.makeSign(staticGroup, "NOVAPOP · SẢNH TRỤ SỞ CHÍNH", cx, 3.84, a.z2 + 3.75, 5.4, 0.36, {
      bg: "#121A35",
      fg: "#F8FAFF",
      accent: "#00D9FF",
      glow: true,
    });
    for (const dx of [-3.6, -1.8, 0, 1.8, 3.6]) {
      kit.tube(staticGroup, cx + dx, 3.59, a.z2 + 1.95, 0.14, 0.05, kit.ledWarm, 0.14, 10, {
        castShadow: false,
        exempt: true,
      });
    }
    // Cặp cột trụ kép inox mảnh đặt trên bệ đá granite gọn gàng (hoàn toàn thoáng lối đi & cách xa cột cờ!)
    for (const side of [-1, 1]) {
      const bx = cx + side * 4.35;
      kit.block(staticGroup, bx, 0.22, a.z2 + 3.1, 0.62, 0.44, 0.62, PALETTE.navyMid, 0.05);
      kit.rod(staticGroup, [bx, 0.42, a.z2 + 3.1], [bx - side * 0.4, 3.68, a.z2 + 3.1], 0.13, kit.chromeMat);
      kit.rod(staticGroup, [bx, 0.42, a.z2 + 3.1], [bx + side * 0.32, 3.68, a.z2 + 3.1], 0.13, kit.chromeMat);
    }

    // 6. KHỐI THÁP TRỤ SỞ TẬP ĐOÀN NOVAPOP 5 TẦNG TÁCH BIỆT TỪNG TẦNG (T3 / T4 / T5 / Đỉnh Crown):
    //    Hỗ trợ chọn cắt riêng từng tầng T1..T5, Tách 5 tầng thẳng đứng (5-Floor Exploded View),
    //    Thang máy kính chạy lên xuống thật T1 ↔ T5 & Trực thăng NovaPop cất cánh bay tuần tra 7 phân khu!
    adminFloor3Group = kit.group(world);
    adminFloor4Group = kit.group(world);
    adminFloor5Group = kit.group(world);
    adminCrownGroup = kit.group(world);
    const deckY = a.roofY + 0.24; // 8.84

    // Hàm dựng 1 tầng đơn lẻ xuyên kính (độc lập trong group riêng để nâng/ẩn mượt từng tầng!)
    function buildSingleTowerFloor(targetGroup, yBot, floorH, tw, td, mullionStep = 2.7, isBottomTier = false) {
      const yMid = yBot + floorH / 2;
      const x1 = cx - tw / 2;
      const x2 = cx + tw / 2;
      const z1 = cz - td / 2;
      const z2 = cz + td / 2;

      // Sàn trắng sáng + dải diềm phân tầng nhôm navy-trắng
      if (isBottomTier) {
        kit.block(targetGroup, cx, yBot + 0.06, cz, tw - 0.4, 0.1, td - 0.4, PALETTE.white, 0.02);
      } else {
        kit.block(targetGroup, cx, yBot, cz, tw - 0.2, 0.24, td - 0.2, PALETTE.white, 0.02);
        kit.block(targetGroup, cx, yBot, z2 + 0.04, tw + 0.42, 0.34, 0.24, PALETTE.navyMid, 0.04);
        kit.block(targetGroup, cx, yBot + 0.2, z2 + 0.08, tw + 0.5, 0.1, 0.3, PALETTE.white, 0.02);
        kit.block(targetGroup, cx, yBot, z1 - 0.04, tw + 0.36, 0.32, 0.2, PALETTE.navyMid, 0.03);
        for (const sx of [x1 - 0.04, x2 + 0.04]) {
          kit.block(targetGroup, sx, yBot, cz, 0.22, 0.32, td + 0.36, PALETTE.navyMid, 0.03);
        }
      }

      // Tường hậu sáng treo Dashboard + Khung giếng thang máy KÍNH phía sau (mở mặt Nam cho cabin thang máy chạy thật!)
      kit.block(targetGroup, cx, yMid, z1 + 0.18, tw - 0.5, floorH - 0.12, 0.3, softLightWall, 0.03);
      for (const sx of [-1.85, 1.85]) {
        kit.block(targetGroup, cx + sx, yMid, z1 + 1.55, 0.18, floorH - 0.1, 2.5, PALETTE.navyMid, 0.02);
      }
      // Cổng viền inox mặt trước giếng thang máy (lộ rỗng kính để thấy cabin thang máy sáng đèn đi qua!)
      kit.block(targetGroup, cx, yBot + floorH - 0.62, z1 + 2.78, 3.8, 0.9, 0.14, PALETTE.navyMid, 0.02);
      kit.block(targetGroup, cx, yBot + 2.9, z1 + 2.86, 0.92, 0.14, 0.05, kit.ledCyan, 0.01, {
        castShadow: false,
        exempt: true,
      });

      // 3 dải đèn trần LED tuyến tính ấm áp chiếu sáng nội thất tầng cao cả ngày lẫn đêm
      for (const lx of [cx - tw * 0.28, cx, cx + tw * 0.28]) {
        kit.block(targetGroup, lx, yBot + floorH - 0.18, cz + 1.2, 3.6, 0.08, 0.22, kit.ledWarm, 0.02, {
          castShadow: false,
          exempt: true,
        });
      }

      // Lớp vỏ kính mặt dựng TRONG SUỐT 3 mặt Nam-Đông-Tây để nhìn rõ nhân viên & bàn ghế bên trong!
      const gFront = new T.Mesh(new T.BoxGeometry(tw - 0.5, floorH - 0.24, 0.06), kit.innerGlassMat);
      gFront.position.set(cx, yMid, z2 - 0.04);
      gFront.userData.exempt = true;
      targetGroup.add(gFront);
      for (const gx of [x1 + 0.04, x2 - 0.04]) {
        const gSide = new T.Mesh(new T.BoxGeometry(0.06, floorH - 0.24, td - 0.5), kit.innerGlassMat);
        gSide.position.set(gx, yMid, cz);
        gSide.userData.exempt = true;
        targetGroup.add(gSide);
      }

      // 4 Cột góc ốp trắng-navy vát nổi + lưới thanh đố đứng mảnh
      for (const gx of [x1 + 0.28, x2 - 0.28]) {
        for (const gz of [z1 + 0.28, z2 - 0.28]) {
          kit.block(targetGroup, gx, yMid, gz, 0.86, floorH + 0.04, 0.86, PALETTE.white, 0.07);
          kit.block(targetGroup, gx, yMid, gz, 0.58, floorH + 0.08, 0.96, PALETTE.navyMid, 0.04);
        }
      }
      for (let x = x1 + mullionStep; x <= x2 - mullionStep + 0.1; x += mullionStep) {
        kit.block(targetGroup, x, yMid, z2 + 0.02, 0.09, floorH, 0.14, darkSlate);
        kit.block(targetGroup, x, yMid, z1 - 0.02, 0.12, floorH, 0.16, darkSlate);
      }
      for (let z = z1 + mullionStep; z <= z2 - mullionStep + 0.1; z += mullionStep) {
        kit.block(targetGroup, x1 - 0.02, yMid, z, 0.14, floorH, 0.09, darkSlate);
        kit.block(targetGroup, x2 + 0.02, yMid, z, 0.14, floorH, 0.09, darkSlate);
      }
      // Điểm nhấn viền LED dọc thương hiệu tím-cyan ôm 2 sườn mặt tiền tháp
      for (const side of [-1, 1]) {
        kit.block(
          targetGroup,
          cx + side * (tw / 2 - 0.06),
          yMid,
          z2 + 0.12,
          0.12,
          floorH - 0.3,
          0.08,
          side < 0 ? kit.ledViolet : kit.ledCyan,
          0.02,
          { castShadow: false, exempt: true },
        );
      }
      return yBot + floorH;
    }

    // (a) TẦNG 3 (adminFloor3Group): Nền sân khối đế + 2 Sân vườn treo Sky Terrace + Khối kính Tầng 3
    kit.block(adminFloor3Group, cx, a.roofY, cz, w + 1.6, 0.42, d + 1.6, PALETTE.white, 0.12);
    kit.block(adminFloor3Group, cx, a.roofY + 0.22, cz, w + 0.4, 0.08, d + 0.4, 0xd8e2f2, 0.02);
    addParapet(adminFloor3Group, cx, a.roofY + 0.56, cz, w + 1.25, d + 1.25, 0.54, 0.34, PALETTE.white);
    addParapet(adminFloor3Group, cx, a.roofY + 0.86, cz, w + 1.32, d + 1.32, 0.08, 0.38, PALETTE.navyMid);
    kit.block(adminFloor3Group, cx, a.roofY - 0.14, a.z2 + 0.82, w + 1.1, 0.08, 0.07, kit.ledCyan, 0.02, {
      castShadow: false,
      exempt: true,
    });
    for (const [rx, rz, rw, rd] of [
      [cx, a.z2 + 0.44, w + 0.6, 0.06],
      [a.x1 - 0.44, cz, 0.06, d + 0.6],
      [a.x2 + 0.44, cz, 0.06, d + 0.6],
    ]) {
      const pRail = new T.Mesh(new T.BoxGeometry(rw, 0.62, rd), kit.facadeGlassMat);
      pRail.position.set(rx, a.roofY + 1.2, rz);
      pRail.userData.exempt = true;
      adminFloor3Group.add(pRail);
    }
    for (const side of [-1, 1]) {
      const tx = cx + side * 13.4;
      kit.block(adminFloor3Group, tx, deckY + 0.07, cz, 4.4, 0.12, 14.2, warmTimber, 0.04);
      kit.block(adminFloor3Group, tx + side * 1.45, deckY + 0.34, cz, 1.15, 0.44, 13.4, PALETTE.navyMid, 0.05);
      kit.block(adminFloor3Group, tx + side * 1.45, deckY + 0.6, cz, 0.86, 0.22, 12.9, PALETTE.grassDark, 0.06);
      for (const oz of [-5.2, -2.6, 0, 2.6, 5.2]) {
        const isTall = Math.abs(oz) === 2.6;
        kit.sphere(
          adminFloor3Group,
          tx + side * 1.45,
          deckY + (isTall ? 1.05 : 0.88),
          cz + oz,
          isTall ? 0.56 : 0.42,
          isTall ? PALETTE.grassLight : PALETTE.grass,
          10,
        );
      }
      for (const bz of [-3.2, 3.2]) {
        kit.block(adminFloor3Group, tx - side * 0.72, deckY + 0.36, cz + bz, 0.72, 0.1, 2.5, PALETTE.white, 0.03);
        kit.block(adminFloor3Group, tx - side * 0.72, deckY + 0.2, cz + bz - 0.85, 0.56, 0.3, 0.14, darkSlate);
        kit.block(adminFloor3Group, tx - side * 0.72, deckY + 0.2, cz + bz + 0.85, 0.56, 0.3, 0.14, darkSlate);
      }
      for (const lz of [-6.0, 0, 6.0]) {
        kit.tube(adminFloor3Group, tx - side * 0.8, deckY + 0.42, cz + lz, 0.06, 0.72, PALETTE.navyMid);
        kit.tube(adminFloor3Group, tx - side * 0.8, deckY + 0.82, cz + lz, 0.09, 0.14, kit.ledWarm, 0.09, 8, {
          castShadow: false,
          exempt: true,
        });
      }
    }
    const f3TopY = buildSingleTowerFloor(adminFloor3Group, deckY, 4.0, 21.6, 13.6, 2.7, true); // 12.84
    addSnowRoof(adminFloor3Group, cx, a.roofY + 0.94, a.z1 - 0.44, w + 1.2, 0.38);
    addSnowRoof(adminFloor3Group, cx, a.roofY + 0.94, a.z2 + 0.44, w + 1.2, 0.38);
    addSnowRoof(adminFloor3Group, a.x1 - 0.44, a.roofY + 0.94, cz, 0.38, d + 0.4);
    addSnowRoof(adminFloor3Group, a.x2 + 0.44, a.roofY + 0.94, cz, 0.38, d + 0.4);
    kit.batch(adminFloor3Group);

    // (b) TẦNG 4 (adminFloor4Group): Khối kính Tầng 4 (Y = 12.84 .. 16.84)
    const f4TopY = buildSingleTowerFloor(adminFloor4Group, f3TopY, 4.0, 21.6, 13.6, 2.7, false); // 16.84
    kit.batch(adminFloor4Group);

    // (c) TẦNG 5 (adminFloor5Group): Sàn giật cấp + Ban công kính bao quanh + Khối Penthouse Tầng 5 (Y = 16.84 .. 21.15)
    kit.block(adminFloor5Group, cx, f4TopY + 0.14, cz, 21.6 + 0.72, 0.34, 13.6 + 0.72, PALETTE.white, 0.08);
    kit.block(adminFloor5Group, cx, f4TopY - 0.06, cz, 21.6 + 0.42, 0.16, 13.6 + 0.42, PALETTE.navyMid, 0.04);
    const t34TopY = f4TopY + 0.31; // 17.15
    addParapet(adminFloor5Group, cx, t34TopY + 0.28, cz, 21.8, 13.8, 0.44, 0.24, PALETTE.white);
    for (const [rx, rz, rw, rd] of [
      [cx, cz + 6.78, 21.4, 0.06],
      [cx - 10.78, cz, 0.06, 13.4],
      [cx + 10.78, cz, 0.06, 13.4],
    ]) {
      const b5Rail = new T.Mesh(new T.BoxGeometry(rw, 0.65, rd), kit.facadeGlassMat);
      b5Rail.position.set(rx, t34TopY + 0.72, rz);
      b5Rail.userData.exempt = true;
      adminFloor5Group.add(b5Rail);
    }
    for (const side of [-1, 1]) {
      for (const pz of [-4.2, 4.2]) {
        kit.block(adminFloor5Group, cx + side * 9.95, t34TopY + 0.32, cz + pz, 0.85, 0.44, 1.35, PALETTE.navyMid, 0.04);
        kit.sphere(adminFloor5Group, cx + side * 9.95, t34TopY + 0.82, cz + pz, 0.42, PALETTE.grassLight, 10);
      }
    }
    const f5TopY = buildSingleTowerFloor(adminFloor5Group, t34TopY, 4.0, 18.4, 12.4, 2.3, true); // 21.15
    kit.batch(adminFloor5Group);

    // (d) ĐỈNH VƯƠNG MIỆN THÁP (adminCrownGroup): Mái Tầng 5 + Logo NOVAPOP 2 mặt + Bãi Trực thăng H + HVAC + Cột AI
    kit.block(adminCrownGroup, cx, f5TopY + 0.14, cz, 18.4 + 0.72, 0.34, 12.4 + 0.72, PALETTE.white, 0.08);
    kit.block(adminCrownGroup, cx, f5TopY - 0.06, cz, 18.4 + 0.42, 0.16, 12.4 + 0.42, PALETTE.navyMid, 0.04);
    const towerRoofY = f5TopY + 0.31; // 21.46
    kit.block(adminCrownGroup, cx, towerRoofY + 0.04, cz, 17.8, 0.08, 11.8, 0xd1dcef, 0.02);
    addParapet(adminCrownGroup, cx, towerRoofY + 0.38, cz, 18.8, 12.8, 0.66, 0.36, PALETTE.white);
    addParapet(adminCrownGroup, cx, towerRoofY + 0.74, cz, 18.92, 12.92, 0.1, 0.4, PALETTE.navyMid);
    kit.block(adminCrownGroup, cx, towerRoofY - 0.12, cz + 6.55, 18.6, 0.09, 0.08, kit.ledCyan, 0.02, {
      castShadow: false,
      exempt: true,
    });

    const crownZFront = cz + 6.32;
    const crownZBack = cz - 6.32;
    kit.block(adminCrownGroup, cx, towerRoofY + 1.56, crownZFront, 13.4, 2.24, 0.52, PALETTE.navy, 0.12);
    kit.block(adminCrownGroup, cx, towerRoofY + 2.74, crownZFront, 13.8, 0.14, 0.62, PALETTE.white, 0.04);
    kit.block(adminCrownGroup, cx, towerRoofY + 0.42, crownZFront, 13.8, 0.12, 0.58, PALETTE.white, 0.03);
    for (const s of [-1, 1]) {
      kit.block(adminCrownGroup, cx + s * 6.76, towerRoofY + 1.56, crownZFront, 0.18, 2.26, 0.58, kit.chromeMat, 0.02);
    }
    kit.makeSign(adminCrownGroup, "NovaPop", cx, towerRoofY + 1.58, crownZFront + 0.29, 12.8, 2.02, {
      bg: "#121A35",
      fg: "#FFFFFF",
      accent: "#7047EB",
      sub: "TẬP ĐOÀN NƯỚC GIẢI KHÁT · HEADQUARTERS",
      italic: true,
      glow: true,
    });
    kit.makeSign(adminCrownGroup, "NovaPop HQ", cx, towerRoofY + 1.12, crownZBack - 0.22, 9.6, 1.35, {
      bg: "#121A35",
      fg: "#FFFFFF",
      accent: "#00D9FF",
      rotY: PI,
      italic: true,
      glow: true,
    });

    // Bãi đáp trực thăng chữ H trên đỉnh tháp
    const heliX = cx - 2.6;
    const heliZ = cz;
    const heliPadY = towerRoofY + 0.22;
    heliHomePos.set(heliX, heliPadY + 0.08, heliZ);
    kit.tube(adminCrownGroup, heliX, towerRoofY + 0.12, heliZ, 3.85, 0.24, PALETTE.navyMid, 4.05, 28);
    const heliDisc = new T.Mesh(new T.CylinderGeometry(3.62, 3.62, 0.08, 32), helipadMat);
    heliDisc.position.set(heliX, heliPadY + 0.04, heliZ);
    heliDisc.receiveShadow = true;
    heliDisc.userData.exempt = true;
    adminCrownGroup.add(heliDisc);
    for (let i = 0; i < 8; i++) {
      const ang = (i * PI) / 4;
      kit.sphere(
        adminCrownGroup,
        heliX + Math.cos(ang) * 3.78,
        heliPadY + 0.1,
        heliZ + Math.sin(ang) * 3.78,
        0.1,
        kit.ledCyan,
        8,
        { castShadow: false, exempt: true },
      );
    }

    // Khu kỹ thuật HVAC & Cột viễn thông AI
    const mechX = cx + 5.2;
    const mechZ = cz - 0.4;
    kit.block(adminCrownGroup, mechX, towerRoofY + 0.08, mechZ, 5.8, 0.1, 7.6, concreteBase, 0.02);
    addParapet(adminCrownGroup, mechX, towerRoofY + 0.68, mechZ, 5.5, 7.3, 1.2, 0.16, darkSlate);
    addParapet(adminCrownGroup, mechX, towerRoofY + 1.3, mechZ, 5.6, 7.4, 0.1, 0.2, PALETTE.white);
    addHvacUnit(adminCrownGroup, mechX, towerRoofY + 0.12, mechZ - 1.8);
    addHvacUnit(adminCrownGroup, mechX, towerRoofY + 0.12, mechZ + 1.4);
    kit.tube(adminCrownGroup, mechX + 2.1, towerRoofY + 2.75, mechZ - 2.8, 0.1, 3.8, kit.chromeMat);
    kit.tube(adminCrownGroup, mechX + 2.1, towerRoofY + 3.4, mechZ - 2.8, 0.48, 0.07, kit.ledCyan, 0.48, 16, {
      castShadow: false,
      exempt: true,
    });
    kit.tube(adminCrownGroup, mechX + 2.1, towerRoofY + 4.1, mechZ - 2.8, 0.32, 0.06, kit.ledViolet, 0.32, 16, {
      castShadow: false,
      exempt: true,
    });
    kit.sphere(adminCrownGroup, mechX + 2.1, towerRoofY + 4.72, mechZ - 2.8, 0.16, kit.ledPink, 10, {
      castShadow: false,
      exempt: true,
    });
    addSnowRoof(adminCrownGroup, cx, towerRoofY + 0.82, cz - 6.26, 18.6, 0.38);
    addSnowRoof(adminCrownGroup, cx - 9.26, towerRoofY + 0.82, cz, 0.38, 12.2);
    addSnowRoof(adminCrownGroup, cx + 9.26, towerRoofY + 0.82, cz, 0.38, 12.2);
    kit.batch(adminCrownGroup);

    // (e) CABIN THANG MÁY KÍNH CHẠY LÊN XUỐNG THẬT TẦNG 1 ↔ TẦNG 5 BÊN TRONG GIẾNG THANG MÁY THÁP KHU A!
    glassElevatorCar = kit.group(world, cx, a.floor1Y + 0.1, 5.95);
    kit.block(glassElevatorCar, 0, 0.1, 0, 2.7, 0.18, 1.85, PALETTE.navy, 0.03);
    kit.block(glassElevatorCar, 0, 2.48, 0, 2.7, 0.18, 1.85, PALETTE.navy, 0.03);
    kit.block(glassElevatorCar, 0, 2.34, 0, 2.2, 0.08, 1.4, kit.ledWarm, 0.02, {
      castShadow: false,
      exempt: true,
    });
    kit.block(glassElevatorCar, 0, 2.58, 0.94, 2.4, 0.09, 0.06, kit.ledCyan, 0.01, {
      castShadow: false,
      exempt: true,
    });
    kit.block(glassElevatorCar, 0, 0.14, 0.94, 2.4, 0.08, 0.06, kit.ledViolet, 0.01, {
      castShadow: false,
      exempt: true,
    });
    // Khung kính trong suốt 3 mặt & thanh tay vịn inox + đèn sàn nội thất cabin
    for (const sx of [-1.26, 1.26]) {
      kit.block(glassElevatorCar, sx, 1.3, 0.84, 0.1, 2.32, 0.1, kit.chromeMat);
      kit.block(glassElevatorCar, sx, 1.3, -0.84, 0.1, 2.32, 0.1, kit.chromeMat);
    }
    const cabGlass = new T.Mesh(new T.BoxGeometry(2.48, 2.18, 1.66), kit.innerGlassMat);
    cabGlass.position.set(0, 1.3, 0);
    cabGlass.userData.exempt = true;
    glassElevatorCar.add(cabGlass);
    // Cáp kéo thang máy inox xuyên thẳng từ nóc cabin lên đỉnh giếng
    for (const sx of [-0.45, 0.45]) {
      kit.tube(glassElevatorCar, sx, 4.4, 0, 0.028, 3.8, kit.chromeMat);
    }
    elevatorFloorBadge = kit.block(glassElevatorCar, 0, 1.3, -0.78, 1.4, 1.6, 0.06, kit.ledWarm, 0.02, {
      castShadow: false,
      exempt: true,
    });

    // (f) TRỰC THĂNG DOANH NGHIỆP NOVAPOP (đặt trực tiếp trong world -> có thể cất cánh bay tuần tra 7 phân khu!)
    heliGroup = kit.group(world, heliHomePos.x, heliHomePos.y, heliHomePos.z);
    heliGroup.rotation.y = 0.55;
    for (const sx of [-0.62, 0.62]) {
      kit.tube(heliGroup, sx, 0.12, 0, 0.055, 2.3, kit.chromeMat).rotation.x = PI / 2;
      kit.rod(heliGroup, [sx, 0.14, 0.55], [sx * 0.68, 0.56, 0.45], 0.045, kit.darkMetalMat);
      kit.rod(heliGroup, [sx, 0.14, -0.55], [sx * 0.68, 0.56, -0.45], 0.045, kit.darkMetalMat);
    }
    kit.block(heliGroup, 0, 0.88, 0.15, 1.38, 1.02, 2.55, PALETTE.white, 0.38);
    kit.block(heliGroup, 0, 0.64, 0.15, 1.42, 0.28, 2.45, PALETTE.violet, 0.12);
    kit.block(heliGroup, 0, 0.8, 0.15, 1.44, 0.08, 2.38, kit.ledCyan, 0.02, { castShadow: false, exempt: true });
    kit.block(heliGroup, 0, 1.0, 0.92, 1.24, 0.56, 1.12, 0x172b4d, 0.24);
    kit.block(heliGroup, 0, 0.98, -1.78, 0.28, 0.32, 2.05, PALETTE.white, 0.1);
    kit.block(heliGroup, 0, 1.28, -2.72, 0.12, 0.95, 0.56, PALETTE.violet, 0.05);
    kit.block(heliGroup, 0, 0.96, -2.05, 0.92, 0.08, 0.28, PALETTE.navyMid, 0.02);
    // Đèn báo hàng không đỏ & xanh nhấp nháy 2 bên thân trực thăng
    heliStrobeL = kit.sphere(heliGroup, -0.78, 0.72, 0.2, 0.09, kit.ledPink, 8, { castShadow: false, exempt: true });
    heliStrobeR = kit.sphere(heliGroup, 0.78, 0.72, 0.2, 0.09, kit.ledCyan, 8, { castShadow: false, exempt: true });
    heliTailRotor = kit.group(heliGroup, 0.12, 1.35, -2.72);
    kit.block(heliTailRotor, 0, 0, 0, 0.04, 0.62, 0.09, kit.chromeMat);
    kit.block(heliTailRotor, 0, 0, 0, 0.04, 0.09, 0.62, kit.chromeMat);
    kit.tube(heliGroup, 0, 1.56, 0.1, 0.14, 0.34, kit.darkMetalMat);
    heliMainRotor = kit.group(heliGroup, 0, 1.76, 0.1);
    kit.tube(heliMainRotor, 0, 0, 0, 0.18, 0.1, PALETTE.navy);
    kit.block(heliMainRotor, 0, 0.02, 0, 4.6, 0.04, 0.18, darkSlate, 0.01);
    kit.block(heliMainRotor, 0, 0.02, 0, 0.18, 0.04, 4.6, darkSlate, 0.01);
    const heliHit = new T.Mesh(
      new T.BoxGeometry(3.2, 2.2, 4.8),
      new T.MeshBasicMaterial({ visible: false }),
    );
    heliHit.position.set(0, 1.0, -0.4);
    heliHit.userData = { pickType: "heli" };
    heliGroup.add(heliHit);
    clickables.push(heliHit);

    // Biển tên KHU A đặt thoáng trên đỉnh sau Tháp 5 tầng (tự hạ xuống y = 12.6 khi Mở mái!)
    addBuildingBanner(cx, 25.8, cz - 5.2, "KHU A · TRỤ SỞ TẬP ĐOÀN NOVAPOP", "THÁP 5 TẦNG · 19 PHÒNG & BÃI TRỰC THĂNG", "#7047EB", 14.4, 2.3, "admin");
  }

  // =========================================================================
  // KHU B: NHÀ MÁY SẢN XUẤT THÔNG MINH KẾT CẤU THÉP (X: -20..+14, Z: -34..-11)
  // =========================================================================
  {
    const b = ZONES.factory;
    const w = b.x2 - b.x1; // 34
    const d = b.z2 - b.z1; // 23
    const cx = (b.x1 + b.x2) / 2; // -3
    const cz = (b.z1 + b.z2) / 2; // -22.5

    kit.block(staticGroup, cx, 0.14, cz, w + 0.8, 0.28, d + 0.8, concreteBase, 0.06);

    // Khung cột thép chữ H lộ thiên + chân đế thép + giằng chéo công nghiệp
    for (let x = b.x1 + 0.4; x <= b.x2 - 0.3; x += 5.5) {
      kit.block(staticGroup, x, 4.9, b.z1 + 0.25, 0.56, 9.6, 0.62, darkSlate, 0.04);
      kit.block(staticGroup, x, 4.9, b.z2 - 0.25, 0.56, 9.6, 0.62, darkSlate, 0.04);
      kit.block(staticGroup, x, 0.4, b.z2 + 0.08, 0.78, 0.5, 0.78, PALETTE.navy, 0.04);
    }
    // Tường Bắc & tường 2 hông 2 tông màu: chân bê tông chịu lực + thân ốp gân ngang hiện đại
    kit.block(staticGroup, cx, 4.85, b.z1 + 0.2, w, 9.4, 0.38, softLightWall);
    kit.block(staticGroup, cx, 0.9, b.z1 - 0.02, w + 0.2, 1.5, 0.16, concreteBase);
    for (const ry of [2.6, 4.4, 6.2, 8.0]) {
      kit.block(staticGroup, cx, ry, b.z1 - 0.04, w, 0.1, 0.1, PALETTE.concreteDark);
    }
    for (const sx of [b.x1 + 0.2, b.x2 - 0.2]) {
      kit.block(staticGroup, sx, 4.85, -29.2, 0.38, 9.4, 9.6, softLightWall);
      kit.block(staticGroup, sx, 4.85, -14.8, 0.38, 9.4, 7.6, softLightWall);
      kit.block(staticGroup, sx, 7.6, -21.5, 0.38, 3.8, 5.8, softLightWall);
      // Chân tường bê tông hai bên hông
      kit.block(staticGroup, sx + (sx < cx ? -0.08 : 0.08), 0.9, -29.2, 0.16, 1.5, 9.6, concreteBase);
      kit.block(staticGroup, sx + (sx < cx ? -0.08 : 0.08), 0.9, -14.8, 0.16, 1.5, 7.6, concreteBase);
    }

    // Mặt tiền Nam Nhà máy: Dải diềm navy nổi khối + Viền LED cyan + 2 Cửa cuốn có ray & cọc an toàn + Kính quan sát chia đố!
    kit.block(staticGroup, cx, 8.15, b.z2 - 0.16, w + 0.4, 3.2, 0.48, PALETTE.navy, 0.08);
    kit.block(staticGroup, cx, 9.65, b.z2 + 0.1, w + 0.6, 0.26, 0.36, PALETTE.white, 0.04);
    kit.block(staticGroup, cx, 6.52, b.z2 + 0.04, w + 0.1, 0.16, 0.14, kit.ledCyan, 0.02, {
      castShadow: false,
      exempt: true,
    });
    // Mái che nắng thép đua ra chạy dọc trên cửa cuốn & kính quan sát
    kit.block(staticGroup, cx, 5.75, b.z2 + 1.05, w - 0.8, 0.22, 2.1, darkSlate, 0.05);
    for (let x = b.x1 + 2.5; x <= b.x2 - 2.5; x += 6.2) {
      kit.rod(staticGroup, [x, 5.8, b.z2 + 1.9], [x, 7.4, b.z2 + 0.1], 0.06, kit.chromeMat);
    }
    // 2 Cửa cuốn công nghiệp chi tiết + hộp kỹ thuật + cọc bảo vệ vàng-đen + đèn trạng thái
    for (const dx of [-11.5, 5.5]) {
      kit.block(staticGroup, dx, 2.6, b.z2 - 0.15, 5.4, 4.8, 0.22, PALETTE.steel, 0.03);
      kit.block(staticGroup, dx, 5.15, b.z2 + 0.05, 5.8, 0.42, 0.36, darkSlate, 0.04);
      for (const s of [-2.85, 2.85]) {
        kit.block(staticGroup, dx + s, 2.6, b.z2 - 0.02, 0.22, 4.9, 0.22, darkSlate);
        // Cọc chống va vàng-đen bảo vệ khung cửa cuốn
        kit.tube(staticGroup, dx + s * 1.08, 0.48, b.z2 + 0.55, 0.12, 0.96, PALETTE.amber);
        kit.tube(staticGroup, dx + s * 1.08, 0.68, b.z2 + 0.55, 0.126, 0.18, PALETTE.navy);
      }
      for (let ry = 0.8; ry < 4.6; ry += 0.52) {
        kit.block(staticGroup, dx, ry, b.z2 - 0.02, 5.15, 0.05, 0.05, darkSlate);
      }
      kit.block(staticGroup, dx + 2.95, 4.6, b.z2 + 0.14, 0.18, 0.32, 0.12, kit.ledCyan, 0.02, {
        castShadow: false,
        exempt: true,
      });
    }
    // Kính toàn cảnh trung tâm xưởng chia ô đố thép hiện đại
    const fWin = new T.Mesh(new T.BoxGeometry(10.6, 5.0, 0.1), kit.facadeGlassMat);
    fWin.position.set(cx, 3.65, b.z2 - 0.16);
    fWin.userData.exempt = true;
    staticGroup.add(fWin);
    for (const mx of [cx - 3.5, cx, cx + 3.5]) {
      kit.block(staticGroup, mx, 3.65, b.z2 - 0.08, 0.14, 5.1, 0.16, darkSlate);
    }
    kit.block(staticGroup, cx, 3.65, b.z2 - 0.08, 10.7, 0.12, 0.16, darkSlate);

    // Cụm 3 bồn inox CO2 & nước tinh khiết ngoài trời mặt Bắc + chóp vòm + sàn thao tác + cầu ống dẫn!
    kit.block(staticGroup, -13.2, 0.18, b.z1 - 1.6, 10.6, 0.36, 3.4, concreteBase, 0.06);
    for (const [idx, bx] of [-16.6, -13.2, -9.8].entries()) {
      kit.tube(staticGroup, bx, 0.65, b.z1 - 1.6, 1.16, 0.65, darkSlate, 1.24, 18);
      kit.tube(staticGroup, bx, 3.7, b.z1 - 1.6, 1.08, 5.6, kit.chromeMat, 1.08, 22);
      kit.sphere(staticGroup, bx, 6.5, b.z1 - 1.6, 1.08, kit.chromeMat, 16);
      kit.tube(staticGroup, bx, 3.6, b.z1 - 1.6, 1.12, 0.72, idx === 1 ? PALETTE.violet : PALETTE.cyan, 1.12, 22);
      kit.rod(staticGroup, [bx, 6.9, b.z1 - 1.6], [bx, 6.9, b.z1 + 0.2], 0.15, kit.metalMat);
    }
    // Sàn thao tác trên cao nối 3 bồn inox & lan can an toàn
    kit.block(staticGroup, -13.2, 6.1, b.z1 - 2.65, 9.6, 0.14, 0.9, darkSlate);
    kit.block(staticGroup, -13.2, 6.95, b.z1 - 3.05, 9.6, 0.08, 0.08, PALETTE.amber);

    kit.block(staticGroup, cx, 8.2, b.z2 + 0.12, 20.0, 2.15, 0.12, PALETTE.navy, 0.04);
    kit.makeSign(staticGroup, "NHÀ MÁY SẢN XUẤT NƯỚC GIẢI KHÁT NOVAPOP", cx, 8.2, b.z2 + 0.2, 19.6, 2.0, {
      bg: "#121A35",
      accent: "#00D9FF",
      sub: "SMART FACTORY · 3 DÂY CHUYỀN & ROBOT TỰ ĐỘNG",
    });

    // MÁI NHÀ MÁY GIẬT CẤP HI-TECH: Diềm mái parapet, cửa trời lấy sáng 2 tầng, pin mặt trời & 4 quạt tuabin inox
    const factoryRoof = kit.group(world);
    kit.block(factoryRoof, cx, b.roofY, cz, w + 1.5, 0.48, d + 1.5, 0xdce6f7, 0.12);
    addParapet(factoryRoof, cx, b.roofY + 0.45, cz, w + 1.3, d + 1.3, 0.56, 0.34, PALETTE.navyMid);
    addSnowRoof(factoryRoof, cx, b.roofY + 0.32, cz, w + 0.8, d + 0.8);
    // Cụm cửa trời Monitor giật cấp 2 lớp có lam thông gió & kính sáng
    kit.block(factoryRoof, cx, b.roofY + 0.95, cz, w - 3.2, 1.25, 6.4, PALETTE.navyMid, 0.12);
    kit.block(factoryRoof, cx, b.roofY + 1.65, cz, w - 2.4, 0.24, 7.1, PALETTE.white, 0.08);
    const monitorGlass = new T.Mesh(new T.BoxGeometry(w - 3.8, 0.72, 6.55), kit.facadeGlassMat);
    monitorGlass.position.set(cx, b.roofY + 0.95, cz);
    monitorGlass.userData.exempt = true;
    factoryRoof.add(monitorGlass);
    kit.block(factoryRoof, cx, b.roofY + 1.72, cz + 3.55, w - 2.8, 0.08, 0.08, kit.ledCyan, 0.01, {
      castShadow: false,
      exempt: true,
    });
    addSolarArray(factoryRoof, cx, b.roofY + 0.34, cz - 7.1, 9, 2, 2.8, 1.65);
    addSolarArray(factoryRoof, cx, b.roofY + 0.34, cz + 7.1, 9, 2, 2.8, 1.65);
    kit.batch(factoryRoof);
    // 4 Quạt thông gió tuabin inox quay liên tục (thêm SAU kit.batch để giữ nguyên hoạt ảnh quay!)
    for (const fx of [-13, -6, 1, 8]) {
      kit.tube(factoryRoof, fx, b.roofY + 1.98, cz, 0.76, 0.48, kit.metalMat);
      const fan = kit.group(factoryRoof, fx, b.roofY + 2.28, cz);
      kit.block(fan, 0, 0, 0, 1.32, 0.08, 0.22, kit.chromeMat);
      kit.block(fan, 0, 0, 0, 0.22, 0.08, 1.32, kit.chromeMat);
      roofFans.push(fan);
    }
    roofGroups.push({ group: factoryRoof, kind: "factory" });

    addBuildingBanner(cx, 14.2, cz, "KHU B · NHÀ MÁY SẢN XUẤT", "3 DÂY CHUYỀN · ROBOT · QC · R&D", "#00D9FF", 14.2, 2.4, "factory");
  }

  // =========================================================================
  // KHU C: KHO NGUYÊN VẬT LIỆU CÔNG NGHIỆP (X: -54..-26, Z: -34..-12)
  // =========================================================================
  {
    const c = ZONES.rawWarehouse;
    const w = c.x2 - c.x1; // 28
    const d = c.z2 - c.z1; // 22
    const cx = (c.x1 + c.x2) / 2; // -40
    const cz = (c.z1 + c.z2) / 2; // -23

    kit.block(staticGroup, cx, 0.14, cz, w + 0.7, 0.28, d + 0.7, concreteBase, 0.06);
    // Tường chính 2 tông màu: chân bê tông chịu lực + thân sáng + hệ cột thép nổi bên ngoài
    kit.block(staticGroup, cx, 4.0, c.z1 + 0.2, w, 7.8, 0.36, warmStoneWall);
    kit.block(staticGroup, cx, 4.0, c.z2 - 0.2, w, 7.8, 0.36, warmStoneWall);
    kit.block(staticGroup, c.x1 + 0.2, 4.0, cz, 0.36, 7.8, d, warmStoneWall);
    kit.block(staticGroup, c.x2 - 0.2, 4.0, -29.2, 0.36, 7.8, 9.6, warmStoneWall);
    kit.block(staticGroup, c.x2 - 0.2, 4.0, -15.4, 0.36, 7.8, 6.8, warmStoneWall);

    // Chân tường bảo vệ màu ghi đậm & hệ cột thép phân nhịp
    kit.block(staticGroup, cx, 0.82, c.z2 + 0.02, w + 0.16, 1.4, 0.14, concreteBase);
    kit.block(staticGroup, c.x1 - 0.02, 0.82, cz, 0.14, 1.4, d + 0.16, concreteBase);
    for (let x = c.x1 + 0.4; x <= c.x2 - 0.3; x += 4.5) {
      kit.block(staticGroup, x, 4.05, c.z2 + 0.02, 0.44, 7.9, 0.46, darkSlate, 0.04);
      kit.block(staticGroup, x, 4.05, c.z1 - 0.02, 0.44, 7.9, 0.46, darkSlate, 0.04);
    }
    for (let z = c.z1 + 4.4; z <= c.z2 - 4.4; z += 4.4) {
      kit.block(staticGroup, c.x1 - 0.02, 4.05, z, 0.46, 7.9, 0.44, darkSlate, 0.04);
    }
    // Dải băng thương hiệu cam-navy + cửa sổ lấy sáng trên cao mặt Nam & Tây
    kit.block(staticGroup, cx, 7.35, c.z2 + 0.08, w + 0.4, 0.82, 0.22, PALETTE.navyMid, 0.04);
    kit.block(staticGroup, cx, 6.86, c.z2 + 0.1, w + 0.35, 0.24, 0.16, PALETTE.amber, 0.02);
    const rawClereS = new T.Mesh(new T.BoxGeometry(w - 4.0, 1.05, 0.1), kit.facadeGlassMat);
    rawClereS.position.set(cx, 4.4, c.z2 + 0.03);
    rawClereS.userData.exempt = true;
    staticGroup.add(rawClereS);
    const rawClereW = new T.Mesh(new T.BoxGeometry(0.1, 1.05, d - 4.5), kit.facadeGlassMat);
    rawClereW.position.set(c.x1 - 0.03, 5.4, cz);
    rawClereW.userData.exempt = true;
    staticGroup.add(rawClereW);

    // Cửa tiếp nhận nguyên liệu mặt Bắc có mái che cáp treo, đệm cao su & cọc vàng an toàn
    kit.block(staticGroup, cx - 4, 2.3, c.z1 - 0.05, 5.4, 4.4, 0.22, PALETTE.steel);
    kit.block(staticGroup, cx - 4, 4.95, c.z1 - 1.55, 7.8, 0.28, 3.1, darkSlate, 0.06);
    kit.rod(staticGroup, [cx - 7.4, 5.0, c.z1 - 2.8], [cx - 7.4, 7.2, c.z1 - 0.1], 0.06, kit.chromeMat);
    kit.rod(staticGroup, [cx - 0.6, 5.0, c.z1 - 2.8], [cx - 0.6, 7.2, c.z1 - 0.1], 0.06, kit.chromeMat);
    for (const s of [-2.85, 2.85]) {
      kit.tube(staticGroup, cx - 4 + s, 0.48, c.z1 - 0.55, 0.12, 0.96, PALETTE.amber);
    }

    // Khung bảng hộp nổi hoàn toàn phía trước hệ cột thép mặt tiền (trụ thép chạm z2+0.25 -> biển tại z2+0.37)
    kit.block(staticGroup, cx, 6.1, c.z2 + 0.29, 14.2, 1.82, 0.12, PALETTE.navy, 0.04);
    kit.makeSign(staticGroup, "KHO NGUYÊN VẬT LIỆU", cx, 6.1, c.z2 + 0.37, 13.8, 1.65, {
      bg: "#121A35",
      accent: "#FF9F2E",
      sub: "TIẾP NHẬN & LƯU TRỮ NGUYÊN LIỆU BOM",
    });

    // Cầu nối kính & khung thép liên thông Khu C <-> Nhà máy Khu B (X: -26..-20, Z = -21.5)
    kit.block(staticGroup, -23, 0.16, -21.5, 6.4, 0.32, 5.2, concreteBase, 0.04);
    kit.block(staticGroup, -23, 4.68, -21.5, 6.6, 0.36, 5.4, darkSlate, 0.08);
    kit.block(staticGroup, -23, 4.9, -21.5, 6.7, 0.16, 5.5, PALETTE.amber, 0.03);
    for (const bx of [-25.6, -23.0, -20.4]) {
      for (const bz of [-23.9, -19.1]) {
        kit.block(staticGroup, bx, 2.45, bz, 0.26, 4.5, 0.26, darkSlate);
      }
    }
    for (const bz of [-23.9, -19.1]) {
      const brG = new T.Mesh(new T.BoxGeometry(5.6, 3.6, 0.08), kit.facadeGlassMat);
      brG.position.set(-23, 2.55, bz);
      brG.userData.exempt = true;
      staticGroup.add(brG);
    }

    // Mái Kho Nguyên vật liệu có viền parapet, cửa trời lấy sáng & pin mặt trời
    const rawRoof = kit.group(world);
    kit.block(rawRoof, cx, c.roofY, cz, w + 1.2, 0.42, d + 1.2, 0xe2e8f5, 0.1);
    addParapet(rawRoof, cx, c.roofY + 0.38, cz, w + 1.0, d + 1.0, 0.48, 0.3, PALETTE.navyMid);
    addSnowRoof(rawRoof, cx, c.roofY + 0.28, cz, w + 0.6, d + 0.6);
    addSolarArray(rawRoof, cx, c.roofY + 0.3, cz, 7, 3, 2.6, 1.6);
    kit.batch(rawRoof);
    roofGroups.push({ group: rawRoof, kind: "rawWarehouse" });

    addBuildingBanner(cx, 11.6, cz, "KHU C · KHO NGUYÊN VẬT LIỆU", "SIRO · VỎ LON · HƯƠNG LIỆU", "#FF9F2E", 12.8, 2.3, "rawWarehouse");
  }

  // =========================================================================
  // KHU D: KHO THÀNH PHẨM 4 TẦNG & 3 CỬA DOCK (X: +19..+39, Z: -34..-12)
  // =========================================================================
  {
    const dZone = ZONES.finishedWarehouse;
    const w = dZone.x2 - dZone.x1; // 20
    const d = dZone.z2 - dZone.z1; // 22
    const cx = (dZone.x1 + dZone.x2) / 2; // 29
    const cz = (dZone.z1 + dZone.z2) / 2; // -23

    kit.block(staticGroup, cx, 0.14, cz, w + 0.7, 0.28, d + 0.7, concreteBase, 0.06);
    kit.block(staticGroup, cx, 4.1, dZone.z1 + 0.2, w, 8.0, 0.36, softLightWall);
    kit.block(staticGroup, cx, 4.1, dZone.z2 - 0.2, w, 8.0, 0.36, softLightWall);
    kit.block(staticGroup, dZone.x1 + 0.2, 4.1, -29.2, 0.36, 8.0, 9.6, softLightWall);
    kit.block(staticGroup, dZone.x1 + 0.2, 4.1, -15.4, 0.36, 8.0, 6.8, softLightWall);

    // Chân tường bê tông + Cột thép nổi phân nhịp + Dải băng xanh ngọc thương hiệu Kho Thành phẩm
    kit.block(staticGroup, cx, 0.82, dZone.z2 + 0.02, w + 0.16, 1.4, 0.14, concreteBase);
    for (let x = dZone.x1 + 0.4; x <= dZone.x2 - 0.3; x += 4.8) {
      kit.block(staticGroup, x, 4.15, dZone.z2 + 0.02, 0.44, 8.1, 0.46, darkSlate, 0.04);
      kit.block(staticGroup, x, 4.15, dZone.z1 - 0.02, 0.44, 8.1, 0.46, darkSlate, 0.04);
    }
    kit.block(staticGroup, cx, 7.55, dZone.z2 + 0.08, w + 0.4, 0.85, 0.22, PALETTE.navyMid, 0.04);
    kit.block(staticGroup, cx, 7.05, dZone.z2 + 0.1, w + 0.35, 0.24, 0.16, PALETTE.green, 0.02);
    const finClereS = new T.Mesh(new T.BoxGeometry(w - 3.6, 1.05, 0.1), kit.facadeGlassMat);
    finClereS.position.set(cx, 4.4, dZone.z2 + 0.03);
    finClereS.userData.exempt = true;
    staticGroup.add(finClereS);

    // Hệ thống 3 cửa xuất hàng DOCK 01–03 mặt Đông có mái che cáp treo, đệm cao su đen & đèn tín hiệu!
    kit.block(staticGroup, dZone.x2 - 0.2, 6.45, cz, 0.38, 3.4, d, PALETTE.navyMid);
    for (const dz of [-32.5, -26.0, -20.0, -13.5]) {
      kit.block(staticGroup, dZone.x2 - 0.2, 2.4, dz, 0.46, 4.8, 1.4, PALETTE.white, 0.04);
    }
    // Mái che Dock đua rộng với cáp thép neo lên mái & dải LED cyan dẫn hướng xe tải
    kit.block(staticGroup, dZone.x2 + 2.1, 5.3, cz, 4.5, 0.34, d - 0.6, darkSlate, 0.07);
    kit.block(staticGroup, dZone.x2 + 4.3, 5.3, cz, 0.12, 0.14, d - 0.9, kit.ledCyan, 0.01, {
      castShadow: false,
      exempt: true,
    });
    for (const rz of [-31.5, -25.5, -19.5, -14.5]) {
      kit.rod(staticGroup, [dZone.x2 + 4.0, 5.4, rz], [dZone.x2 + 0.1, 7.6, rz], 0.06, kit.chromeMat);
    }
    for (const [idx, dz] of [-29.0, -23.0, -17.0].entries()) {
      // Khung đệm cao su đen ôm cửa Dock + cọc chống va + đèn tín hiệu xuất hàng
      kit.block(staticGroup, dZone.x2 + 0.12, 2.35, dz - 2.1, 0.26, 4.2, 0.28, PALETTE.navy);
      kit.block(staticGroup, dZone.x2 + 0.12, 2.35, dz + 2.1, 0.26, 4.2, 0.28, PALETTE.navy);
      kit.block(staticGroup, dZone.x2 + 0.12, 4.35, dz, 0.28, 0.36, 4.4, PALETTE.navy);
      kit.block(staticGroup, dZone.x2 + 0.22, 4.35, dz + 2.35, 0.16, 0.32, 0.16, idx === 0 ? kit.ledCyan : kit.ledWarm, 0.02, {
        castShadow: false,
        exempt: true,
      });
      kit.makeSign(staticGroup, `DOCK 0${idx + 1}`, dZone.x2 + 4.4, 5.32, dz, 2.85, 0.58, {
        bg: "#121A35",
        accent: "#10B981",
        rotY: PI / 2,
      });
    }

    // Khung bảng hộp nổi hoàn toàn phía trước hệ cột thép mặt tiền (trụ thép chạm z2+0.25 -> biển tại z2+0.37)
    kit.block(staticGroup, cx, 6.25, dZone.z2 + 0.29, 13.0, 1.82, 0.12, PALETTE.navy, 0.04);
    kit.makeSign(staticGroup, "KHO THÀNH PHẨM", cx, 6.25, dZone.z2 + 0.37, 12.6, 1.65, {
      bg: "#121A35",
      accent: "#10B981",
      sub: "KỆ 4 TẦNG A01–D02 · 2 XE NÂNG",
    });

    // Cầu nối kính & khung thép liên thông Nhà máy Khu B <-> Kho Thành phẩm Khu D (X: +14..+19, Z = -21.5)
    kit.block(staticGroup, 16.5, 0.16, -21.5, 5.4, 0.32, 5.2, concreteBase, 0.04);
    kit.block(staticGroup, 16.5, 4.68, -21.5, 5.6, 0.36, 5.4, darkSlate, 0.08);
    kit.block(staticGroup, 16.5, 4.9, -21.5, 5.7, 0.16, 5.5, PALETTE.green, 0.03);
    for (const bx of [14.4, 16.5, 18.6]) {
      for (const bz of [-23.9, -19.1]) {
        kit.block(staticGroup, bx, 2.45, bz, 0.26, 4.5, 0.26, darkSlate);
      }
    }
    for (const bz of [-23.9, -19.1]) {
      const brG = new T.Mesh(new T.BoxGeometry(4.6, 3.6, 0.08), kit.facadeGlassMat);
      brG.position.set(16.5, 2.55, bz);
      brG.userData.exempt = true;
      staticGroup.add(brG);
    }

    // Mái Kho Thành phẩm có parapet bo viền & pin năng lượng mặt trời
    const finRoof = kit.group(world);
    kit.block(finRoof, cx, dZone.roofY, cz, w + 1.2, 0.42, d + 1.2, 0xe2e8f5, 0.1);
    addParapet(finRoof, cx, dZone.roofY + 0.38, cz, w + 1.0, d + 1.0, 0.48, 0.3, PALETTE.navyMid);
    addSnowRoof(finRoof, cx, dZone.roofY + 0.28, cz, w + 0.6, d + 0.6);
    addSolarArray(finRoof, cx, dZone.roofY + 0.3, cz, 5, 3, 2.6, 1.6);
    kit.batch(finRoof);
    roofGroups.push({ group: finRoof, kind: "finishedWarehouse" });

    addBuildingBanner(cx, 11.8, cz, "KHU D · KHO THÀNH PHẨM", "4 DÃY KỆ 4 TẦNG · XE NÂNG", "#10B981", 12.5, 2.3, "finishedWarehouse");
  }

  // =========================================================================
  // KHU F: CĂN TIN & CAFÉ PAVILION GỖ - KÍNH THẲNG HÀNG VỚI KHU A (X: +10..+26, Z: +2..+20)
  // =========================================================================
  {
    const c = ZONES.amenity.canteen;
    const w = c.x2 - c.x1; // 16
    const d = c.z2 - c.z1; // 18 (bằng đúng chiều sâu & thẳng hàng mặt tiền Z=+20 và mặt hậu Z=+2 với Khu A!)
    const cx = (c.x1 + c.x2) / 2; // 18
    const cz = (c.z1 + c.z2) / 2; // 11 (đồng trục Z=11 với Tòa nhà Hành chính Khu A!)

    // Sàn gỗ Pavilion căn giữa chuẩn đồng bộ với chân đế Khu A + 2 bồn hoa đối xứng hai góc trước
    kit.block(staticGroup, cx, 0.14, cz, w + 1.2, 0.28, d + 1.1, warmTimber, 0.08);
    kit.block(staticGroup, cx, 0.26, cz, w + 0.4, 0.08, d + 0.4, PALETTE.woodWarm, 0.04);
    for (const side of [-1, 1]) {
      const fx = cx + side * (w / 2 - 1.2);
      const fz = c.z2 + 0.95;
      kit.block(staticGroup, fx, 0.44, fz, 1.5, 0.5, 1.1, PALETTE.navyMid, 0.06);
      kit.sphere(staticGroup, fx - 0.25, 0.92, fz, 0.36, PALETTE.grassLight, 10);
      kit.sphere(staticGroup, fx + 0.28, 0.96, fz, 0.28, PALETTE.pink, 8);
    }

    // Hệ cột thép đen đối xứng + vách kính khung nhôm chia đố sát trần + lam gỗ mặt Đông
    for (const sx of [c.x1 + 0.28, cx - 3.8, cx + 3.8, c.x2 - 0.28]) {
      kit.block(staticGroup, sx, 2.45, c.z1 + 0.28, 0.34, 4.65, 0.34, darkSlate, 0.03);
      kit.block(staticGroup, sx, 2.45, c.z2 - 0.28, 0.34, 4.65, 0.34, darkSlate, 0.03);
    }
    kit.block(staticGroup, cx, 2.45, c.z1 + 0.2, w, 4.65, 0.32, PALETTE.white);
    kit.block(staticGroup, c.x2 - 0.2, 2.45, cz, 0.32, 4.65, d, PALETTE.white);
    // Lam gỗ trang trí đều nhịp bên ngoài tường Đông Căn tin
    for (let z = c.z1 + 1.4; z <= c.z2 - 1.4; z += 1.4) {
      kit.block(staticGroup, c.x2 + 0.02, 2.45, z, 0.12, 4.2, 0.16, warmTimber, 0.02);
    }

    const cGlassFront = new T.Mesh(new T.BoxGeometry(w - 0.8, 4.0, 0.08), kit.facadeGlassMat);
    cGlassFront.position.set(cx, 2.4, c.z2 - 0.2);
    cGlassFront.userData.exempt = true;
    staticGroup.add(cGlassFront);
    const cGlassWest = new T.Mesh(new T.BoxGeometry(0.08, 4.0, d - 0.8), kit.facadeGlassMat);
    cGlassWest.position.set(c.x1 + 0.2, 2.4, cz);
    cGlassWest.userData.exempt = true;
    staticGroup.add(cGlassWest);
    // Đố ngang kính mặt tiền & mặt Tây café
    kit.block(staticGroup, cx, 3.65, c.z2 - 0.18, w - 0.6, 0.08, 0.12, darkSlate);
    kit.block(staticGroup, c.x1 + 0.18, 3.65, cz, 0.12, 0.08, d - 0.6, darkSlate);

    // Quầy bar Espresso + tủ bánh kính + bảng thực đơn + 2 máy bán nước thông minh NovaPop
    kit.block(staticGroup, cx - 1.2, 0.68, c.z1 + 2.0, 9.6, 1.12, 1.2, PALETTE.white, 0.08);
    kit.block(staticGroup, cx - 1.2, 1.26, c.z1 + 2.0, 9.95, 0.12, 1.34, PALETTE.pink, 0.03);
    kit.block(staticGroup, cx - 3.6, 1.62, c.z1 + 2.0, 1.2, 0.6, 0.72, kit.chromeMat, 0.06);
    const pastryGlass = new T.Mesh(new T.BoxGeometry(2.2, 0.68, 0.85), kit.innerGlassMat);
    pastryGlass.position.set(cx + 0.4, 1.66, c.z1 + 2.0);
    pastryGlass.userData.exempt = true;
    staticGroup.add(pastryGlass);
    kit.makeSign(staticGroup, "CAFÉ & THỰC ĐƠN NOVAPOP", cx - 1.2, 3.35, c.z1 + 0.42, 6.2, 1.05, {
      bg: "#121A35",
      accent: "#FF4D9D",
      sub: "ESPRESSO · TRÀ TRÁI CÂY · CƠM TRƯA",
    });
    for (const vx of [c.x2 - 2.6, c.x2 - 1.0]) {
      kit.block(staticGroup, vx, 1.38, c.z1 + 2.0, 1.32, 2.25, 0.88, PALETTE.violet, 0.08);
      kit.block(staticGroup, vx, 1.52, c.z1 + 2.46, 0.88, 1.12, 0.06, kit.ledCyan, 0.02, {
        castShadow: false,
        exempt: true,
      });
    }
    // 6 bàn ăn gỗ + ghế ngồi + 6 đèn thả trần ấm áp bố trí đối xứng đều bên trong Pavilion
    for (const tx of [13.2, 18.0, 22.8]) {
      for (const tz of [9.6, 15.2]) {
        kit.block(staticGroup, tx, 0.95, tz, 2.4, 0.1, 1.2, PALETTE.woodWarm, 0.04);
        kit.block(staticGroup, tx, 0.56, tz, 0.35, 0.72, 0.35, darkSlate);
        for (const s of [-0.9, 0.9]) {
          kit.block(staticGroup, tx, 0.52, tz + s, 1.6, 0.1, 0.38, PALETTE.navyLight, 0.03);
        }
        kit.tube(staticGroup, tx, 3.85, tz, 0.025, 1.5, darkSlate);
        kit.sphere(staticGroup, tx, 3.02, tz, 0.22, kit.ledWarm, 10, { castShadow: false, exempt: true });
      }
    }

    // MÁI PAVILION 2 LỚP CĂN ĐỐI XỨNG TUYỆT ĐỐI VỚI THÂN NHÀ & THẲNG HÀNG MÁI KHU A!
    const cantRoof = kit.group(world);
    kit.block(cantRoof, cx, c.roofY, cz, w + 1.8, 0.36, d + 1.8, PALETTE.white, 0.14);
    kit.block(cantRoof, cx, c.roofY - 0.19, cz, w + 1.4, 0.06, d + 1.4, warmTimber, 0.02);
    kit.block(cantRoof, cx, c.roofY + 0.3, cz, w + 1.1, 0.26, d + 1.1, PALETTE.navyMid, 0.08);
    // Giàn lam gỗ Pergola đối xứng đều trên mái café
    for (let px = c.x1 + 1.0; px <= c.x2 - 1.0; px += 1.6) {
      kit.block(cantRoof, px, c.roofY + 0.56, cz, 0.16, 0.18, d - 0.2, warmTimber, 0.02);
    }
    addSnowRoof(cantRoof, cx, c.roofY + 0.48, cz, w + 0.9, d + 0.9);
    kit.block(cantRoof, cx, c.roofY + 0.18, c.z2 + 0.92, w + 1.6, 0.1, 0.1, kit.ledPink, 0.02, {
      castShadow: false,
      exempt: true,
    });
    // Chuỗi bóng đèn Bistro ấm chạy thẳng dọc hiên Tây nhìn ra Công viên
    for (let bz = c.z1 + 0.6; bz <= c.z2 - 0.6; bz += 2.4) {
      kit.sphere(cantRoof, c.x1 - 0.72, c.roofY - 0.32, bz, 0.14, kit.ledWarm, 8, {
        castShadow: false,
        exempt: true,
      });
    }
    // Biển mái căn chính giữa trục tòa nhà & thẳng hàng mặt tiền với đài Logo Khu A!
    kit.block(cantRoof, cx, c.roofY + 1.12, c.z2 + 0.3, 10.2, 1.5, 0.38, PALETTE.navy, 0.1);
    kit.makeSign(cantRoof, "CĂN TIN & CAFÉ NOVAPOP", cx, c.roofY + 1.12, c.z2 + 0.52, 9.6, 1.32, {
      bg: "#121A35",
      accent: "#FF4D9D",
      sub: "KHU SINH HOẠT NHÂN VIÊN · PAVILION",
    });
    kit.batch(cantRoof);
    roofGroups.push({ group: cantRoof, kind: "canteen" });

    // Biển tên KHU F đặt ĐÚNG CHÍNH GIỮA tòa nhà Căn tin (cx=18, cz=11) & thẳng hàng Z=11 với biển KHU A!
    addBuildingBanner(cx, 8.8, cz, "KHU F · SINH HOẠT & CĂN TIN", "CÔNG VIÊN · CAFÉ · MÁY BÁN NƯỚC", "#FF4D9D", 12.2, 2.2, "canteen");
  }

  addBuildingBanner(47.5, 8.4, 16, "KHU E · TRUNG TÂM VẬN CHUYỂN", "SÂN QUAY ĐẦU · DOCK XUẤT HÀNG · XE TẢI", "#00D9FF", 13.0, 2.3, "logistics");

  kit.batch(staticGroup);

  let roofsHidden = false;
  let showLabels = true;
  let floorFilter = "all"; // all | f1 | f2 | f3 | f4 | f5 | split
  const floorLifts = { f2: 0, f3: 0, f4: 0, f5: 0, crown: 0 };

  // Thang máy kính chạy lên xuống thật Tầng 1 ↔ Tầng 5 (dừng 1.4s mỗi tầng!)
  const ELEV_FLOORS = [
    ZONES.admin.floor1Y + 0.06,
    ZONES.admin.floor2Y + 0.06,
    ZONES.admin.floor3Y + 0.06,
    ZONES.admin.floor4Y + 0.06,
    ZONES.admin.floor5Y + 0.06,
  ];
  let elevIdx = 0;
  let elevDir = 1;
  let elevY = ELEV_FLOORS[0];
  let elevPause = 1.2;

  // Chế độ bay tuần tra của Trực thăng NovaPop (Cất cánh -> Bay vòng 7 phân khu -> Hạ cánh êm!)
  const heliPatrol = {
    active: false,
    phase: "parked", // parked | takeoff | cruise | landing
    t: 0,
    angle: 0,
    rotorSpeed: 5.2,
    strobeClock: 0,
  };
  const HELI_CRUISE_Y = 34.5;

  function getVisibleFloors() {
    if (floorFilter === "split") {
      return { f1: true, f2: true, f3: true, f4: true, f5: true, crown: false };
    }
    if (floorFilter === "f1") return { f1: true, f2: false, f3: false, f4: false, f5: false, crown: false };
    if (floorFilter === "f2") return { f1: true, f2: true, f3: false, f4: false, f5: false, crown: false };
    if (floorFilter === "f3") return { f1: true, f2: true, f3: true, f4: false, f5: false, crown: false };
    if (floorFilter === "f4") return { f1: true, f2: true, f3: true, f4: true, f5: false, crown: false };
    if (floorFilter === "f5") return { f1: true, f2: true, f3: true, f4: true, f5: true, crown: false };
    // floorFilter === "all"
    const showUpper = !roofsHidden;
    return { f1: true, f2: true, f3: showUpper, f4: showUpper, f5: showUpper, crown: showUpper };
  }

  function applyFloorFilter() {
    const vis = getVisibleFloors();
    if (adminFloor2Slab) adminFloor2Slab.visible = vis.f2;
    if (adminFloor3Group) adminFloor3Group.visible = vis.f3;
    if (adminFloor4Group) adminFloor4Group.visible = vis.f4;
    if (adminFloor5Group) adminFloor5Group.visible = vis.f5;
    if (adminCrownGroup) adminCrownGroup.visible = vis.crown;
    if (adminFacadeGroup) adminFacadeGroup.visible = !roofsHidden && floorFilter === "all";
    if (glassElevatorCar) glassElevatorCar.visible = !roofsHidden && floorFilter === "all";
    if (splitGuides) splitGuides.visible = floorFilter === "split";
    if (heliGroup && heliPatrol.phase === "parked") {
      heliGroup.visible = vis.crown;
    }
  }

  function setRoofsHidden(hide) {
    roofsHidden = !!hide;
    for (const r of roofGroups) {
      r.group.visible = !roofsHidden;
      if (r.facadeGroup) r.facadeGroup.visible = !roofsHidden;
    }
    applyFloorFilter();
  }

  function setFloorFilter(mode) {
    floorFilter = ["f1", "f2", "f3", "f4", "f5", "split"].includes(mode) ? mode : "all";
    if (floorFilter === "split" && !roofsHidden) {
      setRoofsHidden(true);
    }
    applyFloorFilter();
  }

  function setHeliPatrol(on) {
    const want = !!on;
    if (want) {
      heliPatrol.active = true;
      if (heliGroup) heliGroup.visible = true;
      if (heliPatrol.phase === "parked" || heliPatrol.phase === "landing") {
        heliPatrol.phase = "takeoff";
        heliPatrol.t = 0;
      }
    } else {
      heliPatrol.active = false;
      if (heliPatrol.phase !== "parked") {
        heliPatrol.phase = "landing";
        heliPatrol.t = 0;
      }
    }
  }

  function setLabelsVisible(on) {
    showLabels = !!on;
  }

  function setSeason(seasonId) {
    const winter = seasonId === "winter";
    for (const cap of snowCaps) cap.visible = winter;
  }

  function update(dt, zoom) {
    const safeDt = Math.min(0.1, Math.max(0.001, dt));
    for (const fan of roofFans) fan.rotation.y += safeDt * 3.8;

    // 1. Nâng mượt 5 tầng cho chế độ Tách 5 tầng (5-Floor Exploded View)
    const isSplit = floorFilter === "split";
    const goals = isSplit
      ? { f2: 3.4, f3: 7.4, f4: 11.4, f5: 15.4, crown: 19.6 }
      : { f2: 0, f3: 0, f4: 0, f5: 0, crown: 0 };
    const kLerp = Math.min(1, safeDt * 6.0);
    for (const k of ["f2", "f3", "f4", "f5", "crown"]) {
      floorLifts[k] += (goals[k] - floorLifts[k]) * kLerp;
    }
    if (adminFloor2Slab) adminFloor2Slab.position.y = floorLifts.f2;
    if (adminFloor3Group) adminFloor3Group.position.y = floorLifts.f3;
    if (adminFloor4Group) adminFloor4Group.position.y = floorLifts.f4;
    if (adminFloor5Group) adminFloor5Group.position.y = floorLifts.f5;
    if (adminCrownGroup) adminCrownGroup.position.y = floorLifts.crown;

    // 2. Chuyển động Thang máy kính Tầng 1 ↔ Tầng 5 mượt mà kèm dừng đón nhân sự ở mỗi tầng
    if (glassElevatorCar && glassElevatorCar.visible) {
      const targetY = ELEV_FLOORS[elevIdx];
      const diff = targetY - elevY;
      if (Math.abs(diff) < 0.05) {
        elevY = targetY;
        elevPause -= safeDt;
        if (elevPause <= 0) {
          elevPause = 1.45;
          elevIdx += elevDir;
          if (elevIdx >= ELEV_FLOORS.length - 1) {
            elevIdx = ELEV_FLOORS.length - 1;
            elevDir = -1;
          } else if (elevIdx <= 0) {
            elevIdx = 0;
            elevDir = 1;
          }
        }
      } else {
        const step = Math.sign(diff) * Math.min(Math.abs(diff), safeDt * 2.85);
        elevY += step;
      }
      glassElevatorCar.position.y = elevY;
    }

    // 3. Hoạt ảnh Trực thăng Doanh nghiệp NovaPop: Cất cánh -> Bay tuần tra 7 phân khu -> Hạ cánh!
    if (heliGroup) {
      heliPatrol.strobeClock += safeDt;
      const blinkOn = Math.sin(heliPatrol.strobeClock * 9.5) > 0;
      if (heliStrobeL) heliStrobeL.visible = heliPatrol.phase !== "parked" ? blinkOn : true;
      if (heliStrobeR) heliStrobeR.visible = heliPatrol.phase !== "parked" ? !blinkOn : true;

      const targetRpm = heliPatrol.phase === "parked" ? 5.2 : 21.0;
      heliPatrol.rotorSpeed += (targetRpm - heliPatrol.rotorSpeed) * Math.min(1, safeDt * 3.5);
      if (heliMainRotor) heliMainRotor.rotation.y += safeDt * heliPatrol.rotorSpeed;
      if (heliTailRotor) heliTailRotor.rotation.x += safeDt * heliPatrol.rotorSpeed * 2.4;

      if (heliPatrol.phase === "parked") {
        heliGroup.visible = getVisibleFloors().crown;
        heliGroup.position.set(heliHomePos.x, heliHomePos.y + floorLifts.crown, heliHomePos.z);
        heliGroup.rotation.set(0, 0.55, 0);
      } else if (heliPatrol.phase === "takeoff") {
        heliGroup.visible = true;
        heliPatrol.t += safeDt;
        const p = Math.min(1, heliPatrol.t / 3.2);
        const ease = 1 - Math.pow(1 - p, 3);
        const y = heliHomePos.y + (HELI_CRUISE_Y - heliHomePos.y) * ease;
        heliGroup.position.set(heliHomePos.x, y, heliHomePos.z);
        heliGroup.rotation.set(0.06 * ease, 0.55 + ease * 0.6, 0);
        if (p >= 1) {
          heliPatrol.phase = "cruise";
          heliPatrol.angle = Math.atan2(heliHomePos.z - 2, heliHomePos.x - 0);
        }
      } else if (heliPatrol.phase === "cruise") {
        heliGroup.visible = true;
        heliPatrol.angle += safeDt * 0.24;
        // Quỹ đạo elip mượt bao trọn 7 phân khu (A -> G -> F -> E -> D -> B -> C -> A)
        const rx = 44.0;
        const rz = 29.0;
        const nx = Math.cos(heliPatrol.angle) * rx;
        const nz = 1.5 + Math.sin(heliPatrol.angle) * rz;
        const ny = HELI_CRUISE_Y + Math.sin(heliPatrol.angle * 2) * 2.2;
        const dx = nx - heliGroup.position.x;
        const dz = nz - heliGroup.position.z;
        heliGroup.position.set(nx, ny, nz);
        if (Math.hypot(dx, dz) > 0.001) {
          const desiredYaw = Math.atan2(dx, dz);
          const diffY = desiredYaw - heliGroup.rotation.y;
          heliGroup.rotation.y += Math.atan2(Math.sin(diffY), Math.cos(diffY)) * Math.min(1, safeDt * 4.5);
        }
        heliGroup.rotation.x = 0.14; // Chúi mũi nhẹ khi bay tiến
        heliGroup.rotation.z = -0.18; // Nghiêng cánh nhẹ theo vòng cua!
      } else if (heliPatrol.phase === "landing") {
        heliGroup.visible = true;
        const goal = new T.Vector3(heliHomePos.x, heliHomePos.y + floorLifts.crown, heliHomePos.z);
        const horizDist = Math.hypot(goal.x - heliGroup.position.x, goal.z - heliGroup.position.z);
        if (horizDist > 0.65) {
          const step = Math.min(horizDist, safeDt * 18.0);
          const dx = goal.x - heliGroup.position.x;
          const dz = goal.z - heliGroup.position.z;
          heliGroup.position.x += (dx / horizDist) * step;
          heliGroup.position.z += (dz / horizDist) * step;
          heliGroup.position.y += (HELI_CRUISE_Y - heliGroup.position.y) * Math.min(1, safeDt * 2.5);
          const desiredYaw = Math.atan2(dx, dz);
          const diffY = desiredYaw - heliGroup.rotation.y;
          heliGroup.rotation.y += Math.atan2(Math.sin(diffY), Math.cos(diffY)) * Math.min(1, safeDt * 5.0);
          heliGroup.rotation.x += (0.1 - heliGroup.rotation.x) * Math.min(1, safeDt * 4);
          heliGroup.rotation.z += (0 - heliGroup.rotation.z) * Math.min(1, safeDt * 4);
        } else {
          // Hạ cánh thẳng đứng êm xuống bãi đáp chữ H
          heliGroup.position.x += (goal.x - heliGroup.position.x) * Math.min(1, safeDt * 5);
          heliGroup.position.z += (goal.z - heliGroup.position.z) * Math.min(1, safeDt * 5);
          const dy = goal.y - heliGroup.position.y;
          heliGroup.position.y += Math.sign(dy) * Math.min(Math.abs(dy), safeDt * 4.8);
          const diffY = 0.55 - heliGroup.rotation.y;
          heliGroup.rotation.y += Math.atan2(Math.sin(diffY), Math.cos(diffY)) * Math.min(1, safeDt * 4);
          heliGroup.rotation.x *= 1 - Math.min(1, safeDt * 5);
          heliGroup.rotation.z *= 1 - Math.min(1, safeDt * 5);
          if (Math.abs(goal.y - heliGroup.position.y) < 0.08) {
            heliGroup.position.copy(goal);
            heliGroup.rotation.set(0, 0.55, 0);
            heliPatrol.phase = "parked";
            applyFloorFilter();
          }
        }
      }
    }

    // 4. Biển tòa nhà thông minh
    const zoomLimit = roofsHidden ? 1.38 : 2.6;
    const allowBigBanner = showLabels && zoom < zoomLimit;
    const vis = getVisibleFloors();
    for (const s of buildingLabels) {
      if (s.userData.bannerKind === "admin") {
        s.position.y = vis.crown ? 25.8 + floorLifts.crown : vis.f5 ? 21.8 + floorLifts.f5 : 12.6 + floorLifts.f2;
      }
      const hideAdmin = (roofsHidden || floorFilter !== "all") && s.userData.bannerKind === "admin";
      s.visible = allowBigBanner && !hideAdmin;
    }
  }

  return {
    staticGroup,
    clickables,
    setRoofsHidden,
    areRoofsHidden: () => roofsHidden,
    setFloorFilter,
    getFloorFilter: () => floorFilter,
    getF2LiftOffset: () => floorLifts.f2,
    getFloorLifts: () => ({ ...floorLifts }),
    getVisibleFloors,
    setHeliPatrol,
    isHeliPatrolling: () => heliPatrol.active || heliPatrol.phase !== "parked",
    getHeliPosition: () => (heliGroup ? heliGroup.position.clone() : heliHomePos.clone()),
    getElevatorFloor: () => elevIdx + 1,
    setLabelsVisible,
    areLabelsVisible: () => showLabels,
    setSeason,
    update,
  };
}
