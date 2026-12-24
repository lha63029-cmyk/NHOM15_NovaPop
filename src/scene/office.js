import * as T from "three";
import { PALETTE, PI, ROOMS } from "./constants.js";
import { products } from "../model.js";

// Giai đoạn 2: Xây dựng 9 khu vực văn phòng NovaPop V2, vách kính trong suốt, cửa trượt tự động,
// Logo phát sáng, màn hình Dashboard dữ liệu thật, máy bán nước NovaPop và biển tên tiếng Việt.
export function buildOffice(world, kit, glbKit) {
  const officeGroup = kit.group(world);
  const obstacles = []; // [x1, x2, z1, z2] cho lưới tìm đường A*
  const doors = []; // Danh sách cửa kính trượt tự động

  const addObstacle = (x1, x2, z1, z2) => obstacles.push([x1, x2, z1, z2]);

  // Vật liệu LED trang trí
  const ledCyan = kit.mat(PALETTE.cyan, {
    emissive: PALETTE.cyan,
    emissiveIntensity: 0.75,
    nightIntensity: 2.2,
    roughness: 0.2,
    neon: true,
  });
  const ledViolet = kit.mat(PALETTE.violet, {
    emissive: PALETTE.violet,
    emissiveIntensity: 0.7,
    nightIntensity: 2.1,
    roughness: 0.2,
    neon: true,
  });
  const ledPink = kit.mat(PALETTE.pink, {
    emissive: PALETTE.pink,
    emissiveIntensity: 0.72,
    nightIntensity: 2.1,
    roughness: 0.2,
    neon: true,
  });

  // 1. SÀN PHÂN VÙNG CHO 9 PHÒNG BAN + HÀNH LANG CHÍNH
  const floorSpecs = [
    { r: ROOMS.director, base: "#ecd4b4", line: "#c29c70", style: "wood" },
    { r: ROOMS.meeting, base: "#e5e6fa", line: "#b5b8ea", style: "tile" },
    { r: ROOMS.opsControl, base: "#d8ebff", line: "#8bc0ee", style: "tech" },
    { r: ROOMS.hr, base: "#e4f5f0", line: "#9fd8c9", style: "tile" },
    { r: ROOMS.accounting, base: "#e2efff", line: "#9ec2f2", style: "tile" },
    { r: ROOMS.sales, base: "#ece7ff", line: "#b8a8f6", style: "tile" },
    { r: ROOMS.marketing, base: "#ffe8f3", line: "#f5a5cd", style: "tile" },
    { r: ROOMS.reception, base: "#f4f7ff", line: "#c4d1ef", style: "tile" },
    { r: ROOMS.lounge, base: "#f3e3cc", line: "#cfb18a", style: "wood" },
  ];

  for (const spec of floorSpecs) {
    const { r, base, line, style } = spec;
    const w = r.x2 - r.x1;
    const d = r.z2 - r.z1;
    const cx = (r.x1 + r.x2) / 2;
    const cz = (r.z1 + r.z2) / 2;
    const tex = kit.floorTileTexture(base, line, style).clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, w / 2.2), Math.max(1, d / 2.2));
    const floorMat = new T.MeshStandardMaterial({
      map: tex,
      roughness: style === "wood" ? 0.56 : 0.44,
      metalness: style === "tech" ? 0.14 : 0.06,
    });
    const m = new T.Mesh(new T.BoxGeometry(w, 0.08, d), floorMat);
    m.position.set(cx, -0.02, cz);
    m.receiveShadow = true;
    m.castShadow = false;
    m.userData.exempt = true;
    officeGroup.add(m);
  }

  // Hành lang chính trung tâm (Z: -5.4 .. -2.8, chạy dài từ X = -18.0 .. +3.1)
  {
    const tex = kit.floorTileTexture("#f4f7ff", "#c8d5f5", "tile").clone();
    tex.needsUpdate = true;
    tex.repeat.set(10, 1.3);
    const corrMat = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.36,
      metalness: 0.08,
    });
    const corr = new T.Mesh(new T.BoxGeometry(21.1, 0.08, 2.6), corrMat);
    corr.position.set(-7.45, -0.02, -4.1);
    corr.receiveShadow = true;
    corr.userData.exempt = true;
    officeGroup.add(corr);

    // Hai dải đèn LED mảnh âm sàn dẫn hướng dọc hành lang
    kit.block(officeGroup, -7.45, 0.024, -4.95, 20.6, 0.012, 0.055, ledCyan, 0, {
      castShadow: false,
      exempt: true,
    });
    kit.block(officeGroup, -7.45, 0.024, -3.25, 20.6, 0.012, 0.055, ledViolet, 0, {
      castShadow: false,
      exempt: true,
    });
  }

  // 2. TƯỜNG NGOÀI BẮC & TÂY CAO (không che hướng nhìn Isometric từ phía Nam-Đông)
  // Tường Bắc toàn bộ khối văn phòng (Z = -11.92, X = -18.0 .. +3.0)
  kit.block(officeGroup, -7.5, 1.72, -11.92, 21.1, 3.44, 0.24, PALETTE.whiteBlue, 0.04);
  kit.block(officeGroup, -7.5, 3.46, -11.92, 21.2, 0.14, 0.34, PALETTE.navyMid, 0.03);
  kit.block(officeGroup, -7.5, 3.32, -11.76, 20.8, 0.06, 0.06, ledCyan, 0.01, {
    castShadow: false,
    exempt: true,
  });
  kit.block(officeGroup, -7.5, 0.14, -11.77, 21.0, 0.24, 0.08, PALETTE.navyLight);
  addObstacle(-18.2, 3.1, -12.15, -11.65);

  // Cửa sổ kính hiện đại trên tường Bắc (Phòng Giám đốc & Phòng Điều hành)
  for (const wx of [-16.3, -13.4, 1.3]) {
    kit.block(officeGroup, wx, 2.05, -11.78, 2.05, 1.75, 0.09, PALETTE.navyMid, 0.02);
    const pane = new T.Mesh(new T.BoxGeometry(1.86, 1.56, 0.05), kit.glassMat);
    pane.position.set(wx, 2.05, -11.77);
    pane.userData.exempt = true;
    officeGroup.add(pane);
    kit.block(officeGroup, wx, 1.16, -11.72, 2.12, 0.08, 0.2, PALETTE.steel);
  }

  // Tường Tây (X = -18.08, cao 2.4m ở nửa Bắc, hạ thấp dần 1.35m ở giữa & 0.65m ở sảnh để không che tầm nhìn)
  kit.block(officeGroup, -18.08, 1.3, -8.6, 0.18, 2.6, 6.6, PALETTE.whiteBlue, 0.03);
  kit.block(officeGroup, -18.08, 2.62, -8.6, 0.24, 0.1, 6.7, PALETTE.violet, 0.02);
  kit.block(officeGroup, -18.08, 0.72, -1.8, 0.16, 1.44, 7.2, PALETTE.whiteBlue, 0.02);
  kit.block(officeGroup, -18.08, 1.46, -1.8, 0.22, 0.08, 7.25, PALETTE.navyLight);
  kit.block(officeGroup, -18.08, 0.34, 4.1, 0.16, 0.68, 4.7, PALETTE.whiteBlue, 0.02);
  kit.block(officeGroup, -18.08, 0.7, 4.1, 0.22, 0.07, 4.75, PALETTE.violet);
  addObstacle(-18.3, -17.85, -12.0, 6.5);

  // 3. HÀM DỰNG VÁCH KÍNH TRONG SUỐT & CỬA KÍNH TỰ ĐỘNG TRƯỢT 2 CÁNH
  function buildGlassWall(x1, z1, x2, z2, height = 1.45, doorSpec = null, accentColor = PALETTE.cyan) {
    const isX = Math.abs(z2 - z1) < 0.01;
    const totalLen = isX ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const start = isX ? Math.min(x1, x2) : Math.min(z1, z2);
    const fixedCoord = isX ? z1 : x1;

    const segments = [];
    if (doorSpec) {
      const doorCenter = isX ? doorSpec.x : doorSpec.z;
      const halfDoor = doorSpec.width / 2;
      if (doorCenter - halfDoor > start + 0.15) {
        segments.push([start, doorCenter - halfDoor]);
      }
      if (doorCenter + halfDoor < start + totalLen - 0.15) {
        segments.push([doorCenter + halfDoor, start + totalLen]);
      }
      // Tạo cửa kính trượt tự động 2 cánh!
      const doorHeight = Math.min(height, 2.25);
      const leafWidth = doorSpec.width / 2 - 0.04;
      const dGroup = kit.group(
        officeGroup,
        isX ? doorCenter : fixedCoord,
        0,
        isX ? fixedCoord : doorCenter,
      );
      if (!isX) dGroup.rotation.y = PI / 2;

      // Khung cổng trên & 2 trụ đứng
      kit.block(dGroup, -doorSpec.width / 2 - 0.05, doorHeight / 2, 0, 0.09, doorHeight, 0.14, kit.darkMetalMat);
      kit.block(dGroup, doorSpec.width / 2 + 0.05, doorHeight / 2, 0, 0.09, doorHeight, 0.14, kit.darkMetalMat);
      kit.block(dGroup, 0, doorHeight + 0.05, 0, doorSpec.width + 0.22, 0.11, 0.18, kit.darkMetalMat, 0.02);

      // Cảm biến mở cửa LED nhỏ trên thanh cửa
      const sensorMat = new T.MeshStandardMaterial({
        color: PALETTE.cyan,
        emissive: PALETTE.cyan,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      });
      const sensor = new T.Mesh(new T.BoxGeometry(0.36, 0.05, 0.2), sensorMat);
      sensor.position.set(0, doorHeight + 0.05, 0);
      sensor.userData.exempt = true;
      dGroup.add(sensor);

      // Hai cánh cửa trượt
      const makeLeaf = (side) => {
        const leaf = kit.group(dGroup, side * (leafWidth / 2 + 0.015), 0, 0);
        const glass = new T.Mesh(
          new T.BoxGeometry(leafWidth, doorHeight - 0.14, 0.045),
          kit.doorGlassMat,
        );
        glass.position.set(0, doorHeight / 2, 0);
        glass.userData.exempt = true;
        leaf.add(glass);
        // Viền nhôm trên dưới & tay nắm
        kit.block(leaf, 0, 0.07, 0, leafWidth, 0.12, 0.07, kit.metalMat, 0, { castShadow: false, exempt: true });
        kit.block(leaf, 0, doorHeight - 0.06, 0, leafWidth, 0.09, 0.07, kit.metalMat, 0, { castShadow: false, exempt: true });
        kit.block(leaf, -side * (leafWidth / 2 - 0.08), doorHeight * 0.48, 0, 0.035, 0.38, 0.09, kit.chromeMat, 0, {
          castShadow: false,
          exempt: true,
        });
        return leaf;
      };
      const leftLeaf = makeLeaf(-1);
      const rightLeaf = makeLeaf(1);

      doors.push({
        x: isX ? doorCenter : fixedCoord,
        z: isX ? fixedCoord : doorCenter,
        leftLeaf,
        rightLeaf,
        closedOffset: leafWidth / 2 + 0.015,
        slideDist: leafWidth * 0.86,
        openAmt: 0,
        sensorMat,
      });
    } else {
      segments.push([start, start + totalLen]);
    }

    const baseH = height > 2.0 ? 0.42 : 0.32;
    const glassH = Math.max(0.25, height - baseH - 0.07);

    for (const [sA, sB] of segments) {
      const len = sB - sA;
      if (len < 0.08) continue;
      const mid = (sA + sB) / 2;
      const px = isX ? mid : fixedCoord;
      const pz = isX ? fixedCoord : mid;
      const w = isX ? len : 0.12;
      const d = isX ? 0.12 : len;

      // Chân tường lửng bo cạnh
      kit.block(officeGroup, px, baseH / 2, pz, w, baseH, d, PALETTE.whiteBlue, 0.02);
      // Thanh kẹp kính dưới & trên
      kit.block(officeGroup, px, baseH + 0.025, pz, isX ? len : 0.14, 0.05, isX ? 0.14 : len, kit.darkMetalMat);
      kit.block(officeGroup, px, height - 0.035, pz, isX ? len : 0.14, 0.07, isX ? 0.14 : len, kit.darkMetalMat);
      // Tấm kính trong suốt
      const glass = new T.Mesh(
        new T.BoxGeometry(isX ? len - 0.04 : 0.045, glassH, isX ? 0.045 : len - 0.04),
        kit.glassMat,
      );
      glass.position.set(px, baseH + 0.04 + glassH / 2, pz);
      glass.userData.exempt = true;
      officeGroup.add(glass);

      // Thanh LED nhấn mảnh trên nóc vách kính
      const ledMat = accentColor === PALETTE.pink ? ledPink : accentColor === PALETTE.violet ? ledViolet : ledCyan;
      kit.block(
        officeGroup,
        px,
        height + 0.015,
        pz,
        isX ? len - 0.06 : 0.04,
        0.028,
        isX ? 0.04 : len - 0.06,
        ledMat,
        0,
        { castShadow: false, exempt: true },
      );

      // Trụ nhôm đứng chia ô kính
      const posts = Math.max(2, Math.round(len / 2.2) + 1);
      for (let i = 0; i < posts; i++) {
        const t = posts === 1 ? 0.5 : i / (posts - 1);
        const cPos = sA + t * len;
        kit.block(
          officeGroup,
          isX ? cPos : fixedCoord,
          height / 2,
          isX ? fixedCoord : cPos,
          0.07,
          height,
          0.07,
          kit.metalMat,
        );
      }

      // Đưa đoạn vách kính vào danh sách vật cản A* (để hở hoàn toàn tại cửa tự động!)
      if (isX) addObstacle(sA, sB, fixedCoord - 0.12, fixedCoord + 0.12);
      else addObstacle(fixedCoord - 0.12, fixedCoord + 0.12, sA, sB);
    }
  }

  // Dựng vách kính ngăn các phòng hàng Bắc (Z = -5.4, cao 2.35m, có 3 cửa tự động)
  buildGlassWall(-18.0, -5.4, -11.6, -5.4, 2.35, ROOMS.director.door, PALETTE.violet);
  buildGlassWall(-11.6, -5.4, -4.4, -5.4, 2.35, ROOMS.meeting.door, PALETTE.cyan);
  buildGlassWall(-4.4, -5.4, 2.8, -5.4, 2.35, ROOMS.opsControl.door, PALETTE.cyan);
  // Vách kính dọc ngăn giữa Giám đốc | Phòng Họp | Điều hành SX
  buildGlassWall(-11.6, -11.8, -11.6, -5.4, 2.45, null, PALETTE.violet);
  buildGlassWall(-4.4, -11.8, -4.4, -5.4, 2.45, null, PALETTE.cyan);

  // Vách kính mặt Đông ngăn Văn phòng với Nhà máy (X = +2.85, có cửa kính tự động tại hành lang & điều hành SX!)
  buildGlassWall(2.85, -11.8, 2.85, -5.4, 2.45, { x: 2.85, z: -8.6, width: 1.7 }, PALETTE.cyan);
  buildGlassWall(2.85, -5.4, 2.85, -2.8, 2.35, { x: 2.85, z: -4.1, width: 2.0 }, PALETTE.cyan);
  buildGlassWall(2.85, -2.8, 2.85, 6.4, 1.55, { x: 2.85, z: 4.1, width: 1.8 }, PALETTE.violet);

  // Vách kính lửng cho 4 phòng Hàng Giữa (cao 1.35m để không che khuất tầm nhìn!)
  buildGlassWall(-18.0, -2.8, -12.8, -2.8, 1.35, ROOMS.hr.door, PALETTE.cyan);
  buildGlassWall(-12.8, -2.8, -7.6, -2.8, 1.35, ROOMS.accounting.door, PALETTE.cyan);
  buildGlassWall(-7.6, -2.8, -2.4, -2.8, 1.35, ROOMS.sales.door, PALETTE.violet);
  buildGlassWall(-2.4, -2.8, 2.8, -2.8, 1.35, ROOMS.marketing.door, PALETTE.pink);

  // Vách ngăn dọc giữa 4 phòng hàng giữa
  buildGlassWall(-12.8, -2.8, -12.8, 1.8, 1.35, null, PALETTE.cyan);
  buildGlassWall(-7.6, -2.8, -7.6, 1.8, 1.35, null, PALETTE.violet);
  buildGlassWall(-2.4, -2.8, -2.4, 1.8, 1.35, null, PALETTE.pink);

  // Vách kính lửng giữa Hàng Giữa và Hàng Nam (Z = +1.8), mở 2 cửa thông tự động rộng rãi!
  buildGlassWall(-18.0, 1.8, -7.6, 1.8, 1.35, { x: -10.2, z: 1.8, width: 1.8 }, PALETTE.violet);
  buildGlassWall(-7.6, 1.8, 2.8, 1.8, 1.35, { x: -1.1, z: 1.8, width: 1.8 }, PALETTE.pink);

  // Vách ngăn mở rộng giữa Quầy Lễ tân và Khu Nghỉ ngơi (để lối thông rộng 2.2m ở giữa!)
  buildGlassWall(-7.6, 1.8, -7.6, 6.4, 1.25, { x: -7.6, z: 4.1, width: 2.2 }, PALETTE.violet);

  // Mặt tiền Nam văn phòng (Z = +6.4, lan can kính thấp 0.85m + cửa tự động lối vào chính!)
  buildGlassWall(-18.0, 6.4, -7.6, 6.4, 1.65, ROOMS.reception.door, PALETTE.violet);
  buildGlassWall(-7.6, 6.4, 2.8, 6.4, 0.72, null, PALETTE.pink);

  // 4. BIỂN TÊN 9 PHÒNG BAN BẰNG TIẾNG VIỆT (gắn rõ ràng phía trên cửa/mép kính)
  const roomSigns = [
    { r: ROOMS.director, x: -14.8, y: 2.66, z: -5.3, w: 2.75, h: 0.5 },
    { r: ROOMS.meeting, x: -8.0, y: 2.66, z: -5.3, w: 2.45, h: 0.5 },
    { r: ROOMS.opsControl, x: -0.8, y: 2.66, z: -5.3, w: 3.1, h: 0.5 },
    { r: ROOMS.hr, x: -15.4, y: 1.62, z: -2.72, w: 2.35, h: 0.42 },
    { r: ROOMS.accounting, x: -10.2, y: 1.62, z: -2.72, w: 2.35, h: 0.42 },
    { r: ROOMS.sales, x: -5.0, y: 1.62, z: -2.72, w: 2.55, h: 0.42 },
    { r: ROOMS.marketing, x: 0.2, y: 1.62, z: -2.72, w: 2.45, h: 0.42 },
    { r: ROOMS.reception, x: -12.8, y: 2.0, z: 6.48, w: 2.7, h: 0.48 },
    { r: ROOMS.lounge, x: -2.4, y: 1.05, z: 6.48, w: 2.9, h: 0.46 },
  ];
  for (const s of roomSigns) {
    kit.makeSign(officeGroup, s.r.name.toUpperCase(), s.x, s.y, s.z, s.w, s.h, {
      bg: "#10152B",
      fg: "#F4F7FF",
      accent: s.r.accentHex,
      glow: true,
    });
  }

  // 5. LOGO NOVAPOP PHÁT SÁNG 3D (Trên đỉnh tường Bắc & Sau Quầy Lễ tân)
  function buildNovaLogoBackdrop(x, y, z, scale = 1) {
    const lg = kit.group(officeGroup, x, y, z);
    lg.scale.setScalar(scale);
    kit.block(lg, 0, 0, 0, 5.2, 1.35, 0.18, PALETTE.navy, 0.12);
    kit.block(lg, 0, 0.68, 0.04, 5.1, 0.07, 0.07, ledCyan, 0.02, { castShadow: false, exempt: true });
    kit.block(lg, 0, -0.68, 0.04, 5.1, 0.07, 0.07, ledPink, 0.02, { castShadow: false, exempt: true });
    kit.makeSign(lg, "NovaPop", 0, 0.05, 0.11, 3.8, 0.96, {
      bg: "#171f42",
      fg: "#ffffff",
      accent: "#7C3AED",
      sub: "SMART BEVERAGE AI OFFICE",
      italic: true,
      glow: true,
    });
    // Các thanh tia năng lượng 3 màu thương hiệu hai bên logo
    for (const side of [-1, 1]) {
      [ledCyan, ledViolet, ledPink].forEach((m, i) => {
        const bar = kit.block(lg, side * (2.06 + i * 0.2), 0, 0.11, 0.11, 0.62 - i * 0.1, 0.05, m, 0.02, {
          castShadow: false,
          exempt: true,
        });
        bar.rotation.z = -0.28 * side;
      });
    }
  }
  buildNovaLogoBackdrop(-8.0, 4.18, -11.9, 1.15);

  // 6. MÀN HÌNH DASHBOARD LỚN TRÊN TƯỜNG (Cập nhật trực tiếp dữ liệu thật từ state!)
  const meetingDash = kit.createLiveDashboard("NOVAPOP · BẢNG ĐIỀU HÀNH DOANH NGHIỆP", "#7C3AED");
  const opsDash = kit.createLiveDashboard("SCADA · ĐIỀU HÀNH SẢN XUẤT & TỒN KHO", "#00D9FF");
  const dirDash = kit.createLiveDashboard("KPI GIÁM ĐỐC · DOANH THU & HIỆU SUẤT", "#FF4DA6");

  function mountWallDashboard(dash, x, y, z, w, h) {
    kit.block(officeGroup, x, y, z, w + 0.24, h + 0.24, 0.14, PALETTE.navy, 0.05);
    const scr = new T.Mesh(new T.PlaneGeometry(w, h), dash.material);
    scr.position.set(x, y, z + 0.08);
    scr.userData.exempt = true;
    officeGroup.add(scr);
    kit.block(officeGroup, x, y - h / 2 - 0.14, z + 0.05, w * 0.7, 0.04, 0.04, ledCyan, 0.01, {
      castShadow: false,
      exempt: true,
    });
  }
  mountWallDashboard(meetingDash, -8.0, 2.05, -11.74, 3.8, 1.82);
  mountWallDashboard(opsDash, -1.2, 2.05, -11.74, 3.6, 1.76);
  mountWallDashboard(dirDash, -14.8, 2.05, -11.74, 2.6, 1.35);

  // 7. TIỆN ÍCH DỰNG NỘI THẤT HIỆN ĐẠI (Bàn + Máy tính màn hình biểu đồ + Bàn phím + Chuột + Laptop + Máy in + Tủ tài liệu)
  let screenIdx = 0;

  function placeWorkstation(x, z, rotY = 0, { executive = false, dualScreen = false, hasLaptop = false } = {}) {
    const ws = kit.group(officeGroup, x, 0, z);
    ws.rotation.y = rotY;
    kit.shade(ws, 0, 0, executive ? 3.2 : 2.35, 1.85);

    const w = executive ? 2.45 : 1.75;
    const d = executive ? 1.08 : 0.86;
    const topCol = executive ? PALETTE.woodExec : PALETTE.whiteBlue;
    const legCol = executive ? PALETTE.navy : PALETTE.navyLight;

    // Mặt bàn bo cạnh + khung chân kim loại hiện đại
    kit.block(ws, 0, 0.78, 0, w, 0.075, d, topCol, 0.03);
    kit.block(ws, -w / 2 + 0.12, 0.39, 0, 0.08, 0.76, d - 0.14, legCol, 0.02);
    kit.block(ws, w / 2 - 0.12, 0.39, 0, 0.08, 0.76, d - 0.14, legCol, 0.02);
    // Tủ hộc nhỏ dưới gầm bàn
    kit.block(ws, w / 2 - 0.34, 0.34, 0, 0.42, 0.62, d - 0.18, PALETTE.navyMid, 0.03);
    kit.block(ws, w / 2 - 0.34, 0.52, -d / 2 + 0.09, 0.24, 0.03, 0.03, kit.chromeMat);
    kit.block(ws, w / 2 - 0.34, 0.28, -d / 2 + 0.09, 0.24, 0.03, 0.03, kit.chromeMat);
    // Dải đèn LED mảnh mép trước bàn
    kit.block(ws, 0, 0.74, d / 2 + 0.005, w - 0.24, 0.024, 0.02, executive ? ledViolet : ledCyan, 0, {
      castShadow: false,
      exempt: true,
    });

    // Ghế văn phòng GLB xoay hướng vào bàn (nhân viên ngồi phía -Z nhìn về +Z)
    if (glbKit) {
      glbKit.place("seat", ws, 0, 0, -0.68, 1.08, 0, {
        carpet: executive ? PALETTE.violet : 0x4f5d8c,
        metal: PALETTE.navy,
      });
    }

    // Màn hình máy tính hiển thị biểu đồ dữ liệu thật
    const buildMonitor = (mx, mz, ry = 0) => {
      const mg = kit.group(ws, mx, 0.82, mz);
      mg.rotation.y = ry;
      kit.block(mg, 0, 0.02, 0, 0.28, 0.03, 0.2, kit.darkMetalMat, 0.01);
      kit.block(mg, 0, 0.16, 0.03, 0.06, 0.26, 0.05, kit.darkMetalMat);
      kit.block(mg, 0, 0.36, 0.01, 0.66, 0.4, 0.04, PALETTE.navy, 0.025);
      const scrMesh = new T.Mesh(
        new T.PlaneGeometry(0.6, 0.34),
        kit.monitorScreenMat(screenIdx++),
      );
      scrMesh.position.set(0, 0.36, -0.015);
      scrMesh.rotation.y = PI;
      scrMesh.userData.exempt = true;
      mg.add(scrMesh);
    };

    if (dualScreen) {
      buildMonitor(-0.36, 0.16, 0.16);
      buildMonitor(0.36, 0.16, -0.16);
    } else {
      buildMonitor(0, 0.16, 0);
    }

    // Bàn phím & chuột
    kit.block(ws, -0.04, 0.835, -0.16, 0.44, 0.028, 0.15, PALETTE.navyMid, 0.01);
    kit.block(ws, -0.04, 0.85, -0.16, 0.4, 0.008, 0.11, 0xc7d6f5);
    kit.block(ws, 0.3, 0.835, -0.16, 0.085, 0.032, 0.13, PALETTE.whiteBlue, 0.015);

    // Laptop mở gập nếu có
    if (hasLaptop) {
      const lp = kit.group(ws, -0.62, 0.82, -0.04);
      lp.rotation.y = 0.28;
      kit.block(lp, 0, 0.012, 0, 0.34, 0.02, 0.24, kit.metalMat, 0.008);
      const lid = kit.group(lp, 0, 0.02, 0.11);
      lid.rotation.x = -0.32;
      kit.block(lid, 0, 0.11, 0, 0.34, 0.22, 0.018, kit.metalMat, 0.008);
      const lpScr = new T.Mesh(new T.PlaneGeometry(0.3, 0.18), kit.monitorScreenMat(screenIdx++));
      lpScr.position.set(0, 0.11, -0.012);
      lpScr.rotation.y = PI;
      lpScr.userData.exempt = true;
      lid.add(lpScr);
    }

    // Lon nước NovaPop nhỏ hoặc ly nước trên bàn
    const cupColor = [PALETTE.violet, PALETTE.orange, PALETTE.green, PALETTE.pink][screenIdx % 4];
    kit.tube(ws, w / 2 - 0.22, 0.91, -0.05, 0.048, 0.15, cupColor, 0.048, 12);
    kit.tube(ws, w / 2 - 0.22, 0.99, -0.05, 0.046, 0.015, kit.chromeMat, 0.046, 12);

    // Chỉ block phần thân bàn (để chừa vị trí ghế ngồi cho nhân viên bước vào ngồi tự nhiên)
    const halfX = Math.abs(Math.cos(rotY)) * (w / 2 + 0.06) + Math.abs(Math.sin(rotY)) * (d / 2);
    const halfZ = Math.abs(Math.sin(rotY)) * (w / 2 + 0.06) + Math.abs(Math.cos(rotY)) * (d / 2);
    addObstacle(x - halfX, x + halfX, z - halfZ, z + halfZ);
  }

  function placePrinter(x, z, rotY = 0) {
    const pr = kit.group(officeGroup, x, 0, z);
    pr.rotation.y = rotY;
    kit.shade(pr, 0, 0, 1.0, 0.9);
    kit.block(pr, 0, 0.34, 0, 0.72, 0.68, 0.62, PALETTE.whiteBlue, 0.04);
    kit.block(pr, 0, 0.79, 0, 0.74, 0.26, 0.64, PALETTE.navyMid, 0.04);
    kit.block(pr, 0, 0.95, -0.04, 0.68, 0.06, 0.54, PALETTE.whiteBlue, 0.02);
    kit.block(pr, 0, 0.56, 0.32, 0.46, 0.04, 0.18, 0xdbe7ff); // Khay giấy
    kit.block(pr, 0.2, 0.82, 0.33, 0.14, 0.07, 0.02, ledCyan, 0, { castShadow: false, exempt: true });
    addObstacle(x - 0.45, x + 0.45, z - 0.42, z + 0.42);
  }

  function placeFileCabinet(x, z, rotY = 0, accent = PALETTE.violet) {
    const fc = kit.group(officeGroup, x, 0, z);
    fc.rotation.y = rotY;
    kit.shade(fc, 0, 0, 1.05, 0.7);
    kit.block(fc, 0, 0.78, 0, 0.92, 1.56, 0.52, PALETTE.whiteBlue, 0.04);
    kit.block(fc, 0, 1.58, 0, 0.96, 0.07, 0.56, accent, 0.02);
    for (let i = 0; i < 4; i++) {
      kit.block(fc, 0, 0.24 + i * 0.36, 0.265, 0.8, 0.3, 0.03, PALETTE.ice, 0.015);
      kit.block(fc, 0, 0.28 + i * 0.36, 0.29, 0.22, 0.035, 0.025, kit.darkMetalMat);
    }
    addObstacle(x - 0.52, x + 0.52, z - 0.35, z + 0.35);
  }

  function placePlant(x, z, h = 1.35) {
    kit.shade(officeGroup, x, z, 0.95, 0.95);
    if (glbKit) {
      glbKit.place("shrub", officeGroup, x, 0, z, h, 0, {
        wood: PALETTE.whiteBlue,
        woodDark: PALETTE.navyLight,
        plant: PALETTE.greenLeaf,
      });
    } else {
      kit.tube(officeGroup, x, 0.22, z, 0.24, 0.44, PALETTE.whiteBlue);
      kit.sphere(officeGroup, x, 0.78, z, 0.36, PALETTE.greenLeaf);
    }
    addObstacle(x - 0.36, x + 0.36, z - 0.36, z + 0.36);
  }

  // 8. NỘI THẤT CHI TIẾT CHO TỪNG KHU VỰC TRONG 9 KHU VĂN PHÒNG

  // --- (1) PHÒNG GIÁM ĐỐC (X: -18.0..-11.6, Z: -11.8..-5.4) ---
  placeWorkstation(-15.0, -8.5, 0, { executive: true, dualScreen: true, hasLaptop: true });
  // Kệ sách & tủ cúp giám đốc
  if (glbKit) {
    glbKit.place("shelf", officeGroup, -17.3, 0, -10.8, 1.75, PI / 2, { wood: PALETTE.woodExec });
    glbKit.place("sofa", officeGroup, -12.6, 0, -9.8, 0.96, -PI / 2, { carpet: PALETTE.violet, wood: PALETTE.navy });
    glbKit.place("table", officeGroup, -13.6, 0, -9.8, 0.46, 0, { wood: PALETTE.woodWarm });
  }
  addObstacle(-17.8, -16.7, -11.5, -10.0);
  addObstacle(-14.1, -12.0, -10.8, -8.8);
  placePlant(-17.2, -6.2, 1.65);
  placePlant(-12.3, -11.1, 1.45);

  // --- (2) PHÒNG HỌP (X: -11.6..-4.4, Z: -11.8..-5.4) ---
  {
    const mx = -8.0;
    const mz = -8.55;
    kit.shade(officeGroup, mx, mz, 4.6, 2.7);
    // Bàn họp bo góc lớn sang trọng có dải LED trung tâm
    kit.block(officeGroup, mx, 0.78, mz, 3.8, 0.08, 1.75, PALETTE.whiteBlue, 0.14);
    kit.block(officeGroup, mx, 0.825, mz, 2.4, 0.015, 0.36, PALETTE.navyMid, 0.04);
    kit.block(officeGroup, mx, 0.835, mz, 2.1, 0.012, 0.08, ledCyan, 0, { castShadow: false, exempt: true });
    kit.block(officeGroup, mx - 1.25, 0.39, mz, 0.24, 0.74, 1.0, PALETTE.navyMid, 0.04);
    kit.block(officeGroup, mx + 1.25, 0.39, mz, 0.24, 0.74, 1.0, PALETTE.navyMid, 0.04);
    // Laptop & cốc nước trên bàn họp
    for (const lx of [-1.1, 0, 1.1]) {
      kit.block(officeGroup, mx + lx, 0.83, mz + 0.5, 0.32, 0.02, 0.22, kit.metalMat, 0.008);
      kit.block(officeGroup, mx + lx, 0.83, mz - 0.5, 0.32, 0.02, 0.22, kit.metalMat, 0.008);
    }
    // 6 ghế quanh bàn họp
    if (glbKit) {
      for (const cx of [-1.2, 0, 1.2]) {
        glbKit.place("seat", officeGroup, mx + cx, 0, mz + 1.22, 1.0, PI, { carpet: PALETTE.violet });
        glbKit.place("seat", officeGroup, mx + cx, 0, mz - 1.22, 1.0, 0, { carpet: PALETTE.violet });
      }
    }
    addObstacle(mx - 1.92, mx + 1.92, mz - 0.88, mz + 0.88);
    placePlant(-10.9, -11.0, 1.4);
    placePlant(-5.1, -11.0, 1.4);
  }

  // --- (3) PHÒNG ĐIỀU HÀNH SẢN XUẤT (X: -4.4..+2.8, Z: -11.8..-5.4) ---
  placeWorkstation(-2.4, -9.4, PI, { dualScreen: true, hasLaptop: true });
  placeWorkstation(0.8, -9.4, PI, { dualScreen: true });
  placeFileCabinet(-3.7, -6.2, PI / 2, PALETTE.cyan);
  placePrinter(-3.6, -11.0, 0);
  // Tủ server / bảng điều khiển PLC góc Đông Bắc
  kit.block(officeGroup, 2.15, 0.95, -11.0, 0.78, 1.9, 0.62, PALETTE.navy, 0.04);
  for (let i = 0; i < 6; i++) {
    kit.block(officeGroup, 2.15, 0.35 + i * 0.26, -10.68, 0.58, 0.08, 0.03, i % 2 ? ledCyan : ledViolet, 0, {
      castShadow: false,
      exempt: true,
    });
  }
  addObstacle(1.65, 2.65, -11.45, -10.55);

  // --- (4) PHÒNG NHÂN SỰ (X: -18.0..-12.8, Z: -2.8..+1.8) ---
  placeWorkstation(-16.1, 0.25, 0, { hasLaptop: true });
  placeFileCabinet(-13.6, 1.2, PI, PALETTE.green);
  placePrinter(-17.3, -1.9, PI / 2);
  placePlant(-17.3, 1.15, 1.15);

  // --- (5) PHÒNG KẾ TOÁN (X: -12.8..-7.6, Z: -2.8..+1.8) ---
  placeWorkstation(-10.8, 0.25, 0, { dualScreen: true });
  placeFileCabinet(-8.35, -1.9, -PI / 2, 0x3b82f6);
  placePrinter(-12.1, -1.9, PI / 2);

  // --- (6) PHÒNG KINH DOANH (X: -7.6..-2.4, Z: -2.8..+1.8) ---
  placeWorkstation(-5.8, 0.25, 0, { dualScreen: true, hasLaptop: true });
  placeFileCabinet(-3.15, 1.2, PI, PALETTE.violet);
  placePrinter(-6.9, -1.9, PI / 2);
  // Bảng chỉ tiêu doanh số
  kit.makeSign(officeGroup, "MỤC TIÊU KINH DOANH", -5.0, 0.95, 1.72, 1.8, 0.5, {
    bg: "#171f42",
    accent: "#7C3AED",
    sub: "NOVAPOP SALES KPI",
    rotY: PI,
  });

  // --- (7) PHÒNG MARKETING (X: -2.4..+2.8, Z: -2.8..+1.8) ---
  placeWorkstation(-1.05, 0.25, 0, { dualScreen: true, hasLaptop: true });
  // Kệ trưng bày 4 mẫu lon nước NovaPop cỡ lớn cực bắt mắt!
  {
    const sx = 2.25;
    const sz = -0.35;
    kit.block(officeGroup, sx, 0.45, sz, 0.64, 0.9, 2.4, PALETTE.navyMid, 0.05);
    kit.block(officeGroup, sx, 0.92, sz, 0.68, 0.05, 2.44, ledPink, 0.01, { castShadow: false, exempt: true });
    products.forEach((p, idx) => {
      const cz = sz - 0.84 + idx * 0.56;
      kit.tube(officeGroup, sx, 1.18, cz, 0.13, 0.42, new T.Color(p.color).getHex(), 0.13, 16);
      kit.tube(officeGroup, sx, 1.4, cz, 0.11, 0.04, kit.chromeMat, 0.13, 16);
    });
    addObstacle(sx - 0.36, sx + 0.36, sz - 1.25, sz + 1.25);
  }
  placePlant(-1.75, 1.15, 1.1);

  // --- (8) QUẦY LỄ TÂN (X: -18.0..-7.6, Z: +1.8..+6.4) ---
  {
    // Quầy lễ tân bo cong hiện đại có đèn LED tím-cyan
    const rx = -13.2;
    const rz = 4.25;
    kit.shade(officeGroup, rx, rz, 4.4, 1.8);
    kit.block(officeGroup, rx, 0.54, rz, 3.6, 1.08, 0.92, PALETTE.whiteBlue, 0.1);
    kit.block(officeGroup, rx, 1.1, rz, 3.74, 0.08, 1.04, PALETTE.violet, 0.04);
    kit.block(officeGroup, rx, 0.56, rz + 0.47, 3.25, 0.08, 0.05, ledCyan, 0.02, {
      castShadow: false,
      exempt: true,
    });
    kit.block(officeGroup, rx, 0.15, rz + 0.46, 3.4, 0.12, 0.04, ledViolet, 0.01, {
      castShadow: false,
      exempt: true,
    });
    kit.makeSign(officeGroup, "NOVAPOP", rx, 0.82, rz + 0.49, 1.85, 0.34, {
      bg: "#10152B",
      fg: "#FFFFFF",
      accent: "#00D9FF",
      italic: true,
    });
    // Máy tính lễ tân
    kit.block(officeGroup, rx - 0.6, 1.32, rz - 0.05, 0.52, 0.32, 0.04, PALETTE.navy, 0.02);
    const rScr = new T.Mesh(new T.PlaneGeometry(0.46, 0.26), kit.monitorScreenMat(0));
    rScr.position.set(rx - 0.6, 1.32, rz - 0.08);
    rScr.rotation.y = PI;
    rScr.userData.exempt = true;
    officeGroup.add(rScr);
    if (glbKit) {
      glbKit.place("seat", officeGroup, rx, 0, rz - 0.96, 1.0, 0, { carpet: PALETTE.pink });
    }
    addObstacle(rx - 1.88, rx + 1.88, rz - 0.48, rz + 0.52);

    // Logo NovaPop phát sáng sau quầy lễ tân (gắn trên vách ngăn Bắc của sảnh)
    buildNovaLogoBackdrop(-13.8, 1.35, 1.94, 0.62);

    // Khu sofa chờ khách bên Tây Quầy lễ tân
    if (glbKit) {
      glbKit.place("sofa", officeGroup, -16.8, 0, 4.1, 0.98, PI / 2, { carpet: PALETTE.violet, wood: PALETTE.navy });
      glbKit.place("table", officeGroup, -15.75, 0, 4.1, 0.44, 0, { wood: PALETTE.woodWarm });
      glbKit.place("fern", officeGroup, -15.75, 0.45, 4.1, 0.34);
    }
    addObstacle(-17.6, -15.2, 3.0, 5.2);
    placePlant(-17.2, 2.4, 1.45);
    placePlant(-8.5, 5.6, 1.45);
  }

  // --- (9) KHU VỰC NGHỈ NGƠI / PANTRY & LOUNGE (X: -7.6..+2.8, Z: +1.8..+6.4) ---
  {
    // MÁY BÁN NƯỚC NGỌT NOVAPOP TỰ ĐỘNG PHÁT SÁNG (đặt sát vách Bắc của Lounge)
    const vx = -5.0;
    const vz = 2.45;
    kit.shade(officeGroup, vx, vz, 1.75, 1.25);
    kit.block(officeGroup, vx, 1.06, vz, 1.34, 2.12, 0.86, PALETTE.violet, 0.08);
    kit.block(officeGroup, vx, 1.96, vz + 0.44, 1.2, 0.28, 0.04, PALETTE.navy, 0.02);
    kit.makeSign(officeGroup, "NOVAPOP", vx, 1.96, vz + 0.47, 1.12, 0.24, {
      bg: "#10152B",
      accent: "#FF4DA6",
      italic: true,
    });
    // Khoang tủ kính trưng bày 4 hàng lon 4 vị nước!
    kit.block(officeGroup, vx - 0.14, 1.18, vz + 0.34, 0.86, 1.12, 0.26, PALETTE.navy, 0.02);
    const vGlass = new T.Mesh(new T.BoxGeometry(0.84, 1.1, 0.03), kit.glassMat);
    vGlass.position.set(vx - 0.14, 1.18, vz + 0.46);
    vGlass.userData.exempt = true;
    officeGroup.add(vGlass);
    products.forEach((p, row) => {
      const py = 1.56 - row * 0.25;
      kit.block(officeGroup, vx - 0.14, py - 0.09, vz + 0.36, 0.78, 0.025, 0.2, kit.chromeMat);
      for (let col = 0; col < 4; col++) {
        kit.tube(
          officeGroup,
          vx - 0.41 + col * 0.18,
          py,
          vz + 0.37,
          0.048,
          0.14,
          new T.Color(p.color).getHex(),
          0.048,
          10,
        );
      }
    });
    // Bảng nút bấm phát sáng + khe lấy lon
    kit.block(officeGroup, vx + 0.46, 1.28, vz + 0.44, 0.22, 0.48, 0.04, PALETTE.navyMid, 0.01);
    kit.block(officeGroup, vx + 0.46, 1.38, vz + 0.47, 0.14, 0.12, 0.02, ledCyan, 0, { castShadow: false, exempt: true });
    kit.block(officeGroup, vx - 0.08, 0.36, vz + 0.42, 0.88, 0.32, 0.14, PALETTE.navy, 0.02);
    addObstacle(vx - 0.78, vx + 0.78, vz - 0.52, vz + 0.52);

    // Quầy bar pha chế & máy cà phê cạnh máy bán nước
    const bx = -3.05;
    const bz = 2.48;
    kit.block(officeGroup, bx, 0.48, bz, 1.75, 0.96, 0.76, PALETTE.whiteBlue, 0.04);
    kit.block(officeGroup, bx, 0.98, bz, 1.82, 0.06, 0.82, PALETTE.woodWarm, 0.02);
    kit.block(officeGroup, bx - 0.35, 1.22, bz, 0.42, 0.42, 0.36, PALETTE.navyMid, 0.04); // Máy cà phê
    kit.block(officeGroup, bx - 0.35, 1.28, bz + 0.19, 0.14, 0.08, 0.02, ledPink, 0, { castShadow: false, exempt: true });
    kit.tube(officeGroup, bx + 0.42, 1.12, bz, 0.12, 0.24, kit.chromeMat); // Bình nước lọc
    addObstacle(bx - 0.98, bx + 0.98, bz - 0.48, bz + 0.48);

    // Bộ sofa êm ái & bàn uống nước thư giãn ở phía Đông Lounge
    if (glbKit) {
      glbKit.place("sofa", officeGroup, 1.5, 0, 5.25, 0.96, PI, { carpet: PALETTE.pink, wood: PALETTE.navy });
      glbKit.place("table", officeGroup, 0.25, 0, 5.25, 0.46, 0, { wood: PALETTE.woodWarm });
      glbKit.place("fern", officeGroup, 0.25, 0.47, 5.25, 0.32);
    }
    addObstacle(-0.4, 2.35, 4.55, 5.95);

    // Bàn tròn thưởng thức nước NovaPop
    kit.tube(officeGroup, -4.4, 0.38, 5.15, 0.06, 0.74, kit.darkMetalMat);
    kit.tube(officeGroup, -4.4, 0.77, 5.15, 0.58, 0.06, PALETTE.whiteBlue, 0.58, 20);
    kit.tube(officeGroup, -4.4, 0.04, 5.15, 0.34, 0.06, kit.darkMetalMat);
    addObstacle(-5.1, -3.7, 4.5, 5.8);

    placePlant(-6.9, 2.45, 1.35);
    placePlant(2.15, 2.45, 1.4);
  }

  // Cây xanh trang trí dọc hành lang chính (sát tường không cản đường đi!)
  placePlant(-17.4, -4.85, 1.2);
  placePlant(-11.6, -4.85, 1.15);
  placePlant(-4.4, -4.85, 1.15);

  // Tối ưu batching hình học tĩnh của văn phòng (giữ nguyên cửa động, kính, đèn LED và màn hình!)
  kit.batch(officeGroup);

  // Hàm cập nhật cửa kính tự động trượt mở khi bất kỳ nhân viên nào tiến lại gần!
  function updateDoors(actors, dt) {
    for (const d of doors) {
      let triggered = false;
      for (const a of actors) {
        if (!a.actor.visible) continue;
        const dist = Math.hypot(a.actor.position.x - d.x, a.actor.position.z - d.z);
        if (dist < 2.2) {
          triggered = true;
          break;
        }
      }
      const target = triggered ? 1 : 0;
      const speed = triggered ? 5.2 : 3.1;
      d.openAmt += (target - d.openAmt) * Math.min(1, dt * speed);
      const shift = d.closedOffset + d.openAmt * d.slideDist;
      d.leftLeaf.position.x = -shift;
      d.rightLeaf.position.x = shift;
      d.sensorMat.color.setHex(triggered ? PALETTE.green : PALETTE.cyan);
      d.sensorMat.emissive.setHex(triggered ? PALETTE.green : PALETTE.cyan);
    }
  }

  return {
    officeGroup,
    obstacles,
    doors,
    updateDoors,
  };
}
