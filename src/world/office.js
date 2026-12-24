import * as T from "three";
import { MEETING_MODES, MEETING_SEATS, MEETING_STAGE_Y, PALETTE, PI, ZONES } from "./campus.js";
import {
  active,
  bomCapacity,
  collectionRate,
  debtTotal,
  done,
  money,
  number,
  products,
  rawMaterials,
  revenue,
  total,
} from "../model.js";

// Nội thất đầy đủ 2 tầng của Khu A (Tòa nhà Hành chính):
// - Tầng 1 (10 khu): Sảnh chính, Quầy lễ tân, Tiếp khách VIP, Showroom 4 vị, Kinh doanh, CSKH,
//   Khu chờ, Máy bán nước tự động, Thang máy + Cầu thang bộ, Khu Nhà vệ sinh.
// - Tầng 2 (9 khu): Tổng Giám đốc, Phó Giám đốc, Phòng Họp 10 ghế + máy chiếu, Nhân sự,
//   Tài chính Kế toán + photocopy, Marketing, Phòng IT + Server, Trung tâm Điều hành AI (Dashboard thật), Khu nghỉ ngơi.
export function buildAdminOffice(world, kit, glbKit) {
  const f1Group = kit.group(world);
  const f2Group = kit.group(world);
  const f3Group = kit.group(world);
  const f4Group = kit.group(world);
  const f5Group = kit.group(world);
  const roomSignList = [];
  const a = ZONES.admin;
  const cx = (a.x1 + a.x2) / 2; // -28

  // Texture màn hình máy tính sắc nét có biểu đồ ERP & KPI thật thay vì ô màu phẳng!
  function createMonitorScreenMat() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0e1733";
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = "#1b2954";
    ctx.fillRect(0, 0, 256, 22);
    ctx.fillStyle = "#00D9FF";
    ctx.fillRect(8, 7, 56, 8);
    ctx.fillStyle = "#FF4D9D";
    ctx.fillRect(228, 7, 18, 8);
    // 3 thẻ nhỏ KPI
    ["#7047EB", "#00D9FF", "#10B981"].forEach((col, i) => {
      ctx.fillStyle = "#18244a";
      ctx.fillRect(10 + i * 80, 32, 72, 34);
      ctx.fillStyle = col;
      ctx.fillRect(10 + i * 80, 32, 72, 4);
      ctx.fillStyle = "#e2eeff";
      ctx.fillRect(16 + i * 80, 46, 46, 8);
    });
    // Biểu đồ cột tăng trưởng
    ctx.fillStyle = "#152044";
    ctx.fillRect(10, 76, 152, 72);
    [28, 42, 36, 54, 48, 60].forEach((h, i) => {
      ctx.fillStyle = i % 2 === 0 ? "#00D9FF" : "#7047EB";
      ctx.fillRect(20 + i * 22, 140 - h, 14, h);
    });
    // Mini donut bên phải
    ctx.fillStyle = "#152044";
    ctx.fillRect(170, 76, 76, 72);
    ctx.strokeStyle = "#FF4D9D";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(208, 112, 20, 0, PI * 1.4);
    ctx.stroke();
    ctx.strokeStyle = "#10B981";
    ctx.beginPath();
    ctx.arc(208, 112, 20, PI * 1.4, PI * 2);
    ctx.stroke();

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    return new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.25,
    });
  }
  const monitorScreenMat = createMonitorScreenMat();

  function addRoomSign(parent, text, x, y, z, accent = "#00D9FF", w = 2.6) {
    const s = kit.makeSign(parent, text, x, y, z, w, 0.42, {
      bg: "#121A35",
      fg: "#F8FAFF",
      accent,
      glow: true,
    });
    roomSignList.push(s);
    return s;
  }

  // Phụ kiện văn phòng cao cấp tái sử dụng khắp 5 tầng: Cây nước, Bảng kế hoạch, Tủ tài liệu, Cây cảnh, Laptop
  function addWaterCooler(parent, x, y, z) {
    kit.block(parent, x, y + 0.52, z, 0.46, 1.04, 0.46, PALETTE.white, 0.04);
    kit.block(parent, x, y + 0.68, z + 0.22, 0.3, 0.26, 0.06, PALETTE.navyMid, 0.02);
    kit.block(parent, x - 0.07, y + 0.74, z + 0.26, 0.05, 0.05, 0.05, PALETTE.red);
    kit.block(parent, x + 0.07, y + 0.74, z + 0.26, 0.05, 0.05, 0.05, PALETTE.cyan);
    const jug = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.48, 12), kit.facadeGlassMat);
    jug.position.set(x, y + 1.28, z);
    jug.userData.exempt = true;
    parent.add(jug);
  }

  function addWhiteboard(parent, x, y, z, w = 2.4, rotY = 0) {
    const g = kit.group(parent, x, y + 1.65, z);
    g.rotation.y = rotY;
    kit.block(g, 0, 0, 0, w, 1.25, 0.06, PALETTE.navyMid, 0.02);
    kit.block(g, 0, 0, 0.035, w - 0.14, 1.12, 0.02, PALETTE.pureWhite);
    kit.block(g, -w * 0.22, 0.24, 0.05, w * 0.36, 0.07, 0.01, PALETTE.violet);
    kit.block(g, -w * 0.16, 0.04, 0.05, w * 0.46, 0.06, 0.01, PALETTE.cyan);
    kit.block(g, -w * 0.2, -0.16, 0.05, w * 0.38, 0.06, 0.01, PALETTE.pink);
    kit.block(g, w * 0.24, -0.05, 0.05, 0.32, 0.48, 0.01, PALETTE.amber);
    kit.block(g, 0, -0.62, 0.08, w - 0.3, 0.05, 0.1, kit.chromeMat);
  }

  function addOfficeBookshelf(parent, x, y, z, rotY = 0) {
    const g = kit.group(parent, x, y, z);
    g.rotation.y = rotY;
    kit.block(g, 0, 0.92, 0, 1.45, 1.84, 0.46, PALETTE.white, 0.04);
    kit.block(g, 0, 0.92, -0.18, 1.38, 1.76, 0.08, PALETTE.navyMid);
    const binderCols = [PALETTE.violet, PALETTE.cyan, PALETTE.pink, PALETTE.amber, PALETTE.green];
    for (let row = 0; row < 3; row++) {
      const sy = 0.44 + row * 0.54;
      kit.block(g, 0, sy - 0.14, 0.02, 1.36, 0.05, 0.4, PALETTE.woodWarm);
      for (let k = 0; k < 5; k++) {
        kit.block(g, -0.46 + k * 0.22, sy + 0.04, 0.02, 0.12, 0.3, 0.28, binderCols[(row + k) % 5], 0.01);
      }
    }
  }

  function addOfficePlant(parent, x, y, z, sc = 1) {
    kit.tube(parent, x, y + 0.22 * sc, z, 0.22 * sc, 0.44 * sc, PALETTE.white, 0.16 * sc, 10);
    kit.tube(parent, x, y + 0.45 * sc, z, 0.19 * sc, 0.06 * sc, 0x5c3d28, 0.19 * sc, 10);
    kit.tube(parent, x, y + 0.72 * sc, z, 0.04 * sc, 0.54 * sc, 0x6b472f, 0.05 * sc, 8);
    kit.sphere(parent, x, y + 1.05 * sc, z, 0.32 * sc, PALETTE.grass, 10);
    kit.sphere(parent, x + 0.14 * sc, y + 1.2 * sc, z + 0.08 * sc, 0.22 * sc, PALETTE.grassLight, 8);
    kit.sphere(parent, x - 0.14 * sc, y + 0.96 * sc, z - 0.08 * sc, 0.22 * sc, PALETTE.grassDark, 8);
  }

  function addLaptop(parent, x, y, z, rotY = 0) {
    const g = kit.group(parent, x, y, z);
    g.rotation.y = rotY;
    kit.block(g, 0, 0.02, 0, 0.42, 0.03, 0.28, kit.chromeMat, 0.01);
    const lid = kit.group(g, 0, 0.04, -0.13);
    lid.rotation.x = -0.3;
    kit.block(lid, 0, 0.14, 0, 0.42, 0.27, 0.02, PALETTE.navy, 0.01);
    const scr = new T.Mesh(new T.PlaneGeometry(0.37, 0.22), monitorScreenMat);
    scr.position.set(0, 0.14, 0.013);
    scr.userData.exempt = true;
    lid.add(scr);
  }

  // NÂNG CẤP TRẠM LÀM VIỆC CAO CẤP: Mặt bàn bo cạnh, lót chuột lớn, màn hình đôi/cong có biểu đồ thật,
  // thùng PC có đèn LED, bàn phím cơ + chuột, đèn bàn ấm, cốc cà phê/lon NovaPop, tập hồ sơ & ghế công thái học!
  function addDeskUnit(
    parent,
    x,
    y,
    z,
    rotY = 0,
    { dual = false, triple = false, exec = false, chairColor = PALETTE.violet, hasLamp = true } = {},
  ) {
    const d = kit.group(parent, x, y, z);
    d.rotation.y = rotY;
    const w = triple ? 3.5 : exec ? 3.15 : 2.15;
    const dep = exec || triple ? 1.32 : 0.98;

    // Mặt bàn bo cạnh + tấm chắn trước (modesty panel) + khung chân thép thanh mảnh + hộc tủ di động
    kit.block(d, 0, 0.78, 0, w, 0.09, dep, exec || triple ? PALETTE.woodExec : PALETTE.white, 0.04);
    kit.block(d, 0, 0.56, dep / 2 - 0.12, w - 0.34, 0.36, 0.05, exec ? PALETTE.navy : PALETTE.concrete, 0.01);
    for (const sx of [-w / 2 + 0.14, w / 2 - 0.14]) {
      kit.block(d, sx, 0.38, dep / 2 - 0.14, 0.08, 0.74, 0.08, PALETTE.navyMid);
      kit.block(d, sx, 0.38, -dep / 2 + 0.14, 0.08, 0.74, 0.08, PALETTE.navyMid);
      kit.block(d, sx, 0.05, 0, 0.08, 0.06, dep - 0.24, PALETTE.navyMid);
    }
    // Hộc tủ tài liệu 3 ngăn gọn dưới gầm bàn bên trái
    kit.block(d, -w / 2 + 0.42, 0.36, -0.02, 0.44, 0.64, dep - 0.28, PALETTE.ice, 0.03);
    for (const dy of [0.2, 0.36, 0.52]) {
      kit.block(d, -w / 2 + 0.42, dy, -dep / 2 + 0.13, 0.22, 0.025, 0.03, kit.chromeMat);
    }

    // Thùng máy tính PC Desktop có dải LED cyan mặt trước đặt bên phải gầm bàn
    kit.block(d, w / 2 - 0.38, 0.28, 0.08, 0.24, 0.48, 0.46, PALETTE.navy, 0.03);
    kit.block(d, w / 2 - 0.38, 0.28, -0.155, 0.035, 0.34, 0.02, kit.ledCyan, 0, {
      castShadow: false,
      exempt: true,
    });

    // Tấm lót chuột bàn làm việc (Desk Mat) tối sang trọng + Bàn phím cơ + Chuột không dây
    kit.block(d, 0, 0.832, -0.16, Math.min(1.18, w * 0.58), 0.014, 0.42, 0x1e293b, 0.005);
    kit.block(d, -0.08, 0.85, -0.18, 0.52, 0.026, 0.16, PALETTE.navyLight, 0.006);
    kit.block(d, -0.08, 0.864, -0.18, 0.46, 0.008, 0.11, PALETTE.white);
    kit.block(d, 0.34, 0.85, -0.18, 0.09, 0.028, 0.13, PALETTE.white, 0.02);

    // Màn hình máy tính viền mỏng có biểu đồ thật + chân đế chữ Y kim loại (hỗ trợ 1 / 2 / 3 màn hình cong!)
    const addMon = (mx, mz = 0.22, yaw = 0, mw = 0.68) => {
      const mg = kit.group(d, mx, 0.83, mz);
      mg.rotation.y = yaw;
      kit.block(mg, 0, 0.02, 0, 0.26, 0.025, 0.18, kit.chromeMat, 0.008);
      kit.block(mg, 0, 0.14, 0.03, 0.06, 0.24, 0.05, kit.darkMetalMat);
      kit.block(mg, 0, 0.32, 0, mw, 0.42, 0.04, PALETTE.navy, 0.016);
      const scr = new T.Mesh(new T.PlaneGeometry(mw - 0.06, 0.35), monitorScreenMat);
      scr.position.set(0, 0.32, -0.024);
      scr.rotation.y = PI;
      scr.userData.exempt = true;
      mg.add(scr);
    };
    if (triple) {
      addMon(0, 0.26, 0, 0.78);
      addMon(-0.76, 0.16, -0.28, 0.68);
      addMon(0.76, 0.16, 0.28, 0.68);
    } else if (dual) {
      addMon(-0.37, 0.22, -0.16, 0.66);
      addMon(0.37, 0.22, 0.16, 0.66);
    } else {
      addMon(0, 0.22, 0, 0.72);
    }

    // Đèn bàn làm việc hiện đại ánh sáng ấm + tập hồ sơ + lon nước / cốc cà phê trên mặt bàn
    if (hasLamp) {
      const lx = -w / 2 + 0.28;
      const lz = 0.2;
      kit.tube(d, lx, 0.85, lz, 0.11, 0.04, PALETTE.navyMid);
      kit.rod(d, [lx, 0.87, lz], [lx + 0.06, 1.18, lz - 0.05], 0.022, kit.chromeMat);
      kit.rod(d, [lx + 0.06, 1.18, lz - 0.05], [lx + 0.22, 1.24, lz - 0.14], 0.02, kit.chromeMat);
      kit.tube(d, lx + 0.24, 1.2, lz - 0.16, 0.05, 0.12, PALETTE.navy, 0.12, 10);
      kit.sphere(d, lx + 0.24, 1.14, lz - 0.16, 0.055, kit.ledWarm, 8, { castShadow: false, exempt: true });
    }
    // Tập hồ sơ + Lon nước ngọt NovaPop nhỏ góc phải bàn
    kit.block(d, w / 2 - 0.34, 0.85, 0.18, 0.3, 0.045, 0.38, PALETTE.pureWhite, 0.008);
    kit.block(d, w / 2 - 0.34, 0.88, 0.18, 0.26, 0.025, 0.34, chairColor, 0.006);
    kit.tube(d, w / 2 - 0.24, 0.9, -0.22, 0.052, 0.14, PALETTE.cyan, 0.052, 10);

    // Ghế văn phòng công thái học nâng cấp (ghế giám đốc có tựa đầu & chân xoay inox, hoặc GLB ghế chuẩn)
    if (exec || triple) {
      const ch = kit.group(d, 0, 0, -0.84);
      kit.tube(ch, 0, 0.22, 0, 0.05, 0.38, kit.chromeMat);
      for (let i = 0; i < 5; i++) {
        const ang = (i * PI * 2) / 5;
        kit.rod(ch, [0, 0.07, 0], [Math.cos(ang) * 0.34, 0.05, Math.sin(ang) * 0.34], 0.026, kit.chromeMat);
      }
      kit.block(ch, 0, 0.44, 0, 0.62, 0.12, 0.58, chairColor, 0.05);
      kit.block(ch, 0, 0.86, -0.25, 0.58, 0.78, 0.12, chairColor, 0.05);
      kit.block(ch, 0, 1.32, -0.24, 0.36, 0.18, 0.1, PALETTE.navy, 0.04); // Tựa đầu ghế lãnh đạo
      for (const s of [-0.32, 0.32]) {
        kit.block(ch, s, 0.62, -0.02, 0.07, 0.06, 0.4, PALETTE.navyMid, 0.02);
        kit.block(ch, s, 0.52, -0.1, 0.05, 0.18, 0.06, kit.chromeMat);
      }
    } else if (glbKit) {
      glbKit.place("seat", d, 0, 0, -0.84, 1.06, 0, { carpet: chairColor });
    }
  }

  function addGlassDivider(parent, x, y, z, w, d, h = 2.6) {
    kit.block(parent, x, y + 0.22, z, w, 0.44, d, PALETTE.white, 0.02);
    const gl = new T.Mesh(new T.BoxGeometry(w, h - 0.5, d), kit.innerGlassMat);
    gl.position.set(x, y + 0.45 + (h - 0.5) / 2, z);
    gl.userData.exempt = true;
    parent.add(gl);
    kit.block(parent, x, y + h, z, w + 0.04, 0.08, d + 0.04, kit.darkMetalMat);
  }

  // =========================================================================
  // TẦNG 1 — 10 KHU CHỨC NĂNG (Y = 0.24)
  // =========================================================================
  const y1 = a.floor1Y;
  // Thảm sảnh chính & vách kính chia phòng Tầng 1
  kit.block(f1Group, cx, y1 + 0.02, 13.5, 9.4, 0.03, 9.2, PALETTE.violetSoft);
  addGlassDivider(f1Group, -22.2, y1, 10.5, 0.12, 14.5); // Ngăn Sảnh với Kinh doanh / CSKH
  addGlassDivider(f1Group, -33.8, y1, 10.5, 0.12, 14.5); // Ngăn Sảnh với Showroom / WC
  addGlassDivider(f1Group, -17.2, y1, 11.4, 9.6, 0.12); // Ngăn Kinh doanh & CSKH

  // 1 & 2. Sảnh chính + Quầy lễ tân bo cong có 2 màn hình
  kit.block(f1Group, cx, y1 + 0.56, 17.5, 5.4, 1.12, 1.05, PALETTE.white, 0.1);
  kit.block(f1Group, cx, y1 + 1.14, 17.5, 5.6, 0.08, 1.18, PALETTE.violet, 0.04);
  kit.block(f1Group, cx, y1 + 0.58, 18.04, 4.8, 0.08, 0.04, kit.ledCyan, 0.01, { castShadow: false, exempt: true });
  kit.block(f1Group, cx - 1.1, y1 + 1.42, 17.4, 0.62, 0.38, 0.05, PALETTE.navy);
  kit.block(f1Group, cx + 1.1, y1 + 1.42, 17.4, 0.62, 0.38, 0.05, PALETTE.navy);
  addRoomSign(f1Group, "SẢNH & LỄ TÂN", cx, y1 + 2.75, 17.5, "#7047EB", 2.9);

  // Cửa kính trượt tự động đôi lối vào Sảnh chính
  const doorPivot = kit.group(world, cx, y1, a.z2 - 0.15);
  const leafW = 2.4;
  const makeLeaf = (side) => {
    const lf = kit.group(doorPivot, side * (leafW / 2 + 0.02), 0, 0);
    const gl = new T.Mesh(new T.BoxGeometry(leafW, 3.2, 0.06), kit.doorGlassMat);
    gl.position.y = 1.6;
    lf.add(gl);
    kit.block(lf, 0, 0.09, 0, leafW, 0.16, 0.09, kit.metalMat, 0, { castShadow: false, exempt: true });
    kit.block(lf, 0, 3.15, 0, leafW, 0.14, 0.09, kit.metalMat, 0, { castShadow: false, exempt: true });
    return lf;
  };
  const doorL = makeLeaf(-1);
  const doorR = makeLeaf(1);
  let doorOpen = 0;

  // 3. Khu tiếp khách VIP & 7. Khu chờ khách
  if (glbKit) {
    glbKit.place("sofa", f1Group, -24.2, y1, 15.8, 1.0, -PI / 2, { carpet: PALETTE.violet, wood: PALETTE.navy });
    glbKit.place("table", f1Group, -25.4, y1, 15.8, 0.48, 0, { wood: PALETTE.woodWarm });
    glbKit.place("sofa", f1Group, -31.8, y1, 15.8, 1.0, PI / 2, { carpet: PALETTE.cyan, wood: PALETTE.navy });
    glbKit.place("shrub", f1Group, -23.2, y1, 18.6, 1.5, 0);
    glbKit.place("shrub", f1Group, -32.8, y1, 18.6, 1.5, 0);
  }

  // 4. Showroom nước giải khát NovaPop (cánh Tây Nam Tầng 1)
  kit.block(f1Group, -38.8, y1 + 0.48, 15.8, 7.2, 0.96, 1.5, PALETTE.navyMid, 0.08);
  kit.block(f1Group, -38.8, y1 + 0.98, 15.8, 7.3, 0.06, 1.55, kit.ledCyan, 0.01, { castShadow: false, exempt: true });
  products.forEach((p, idx) => {
    const px = -41.4 + idx * 1.72;
    kit.tube(f1Group, px, y1 + 1.42, 15.8, 0.28, 0.84, new T.Color(p.color).getHex(), 0.28, 16);
    kit.tube(f1Group, px, y1 + 1.88, 15.8, 0.24, 0.08, kit.chromeMat, 0.28, 16);
  });
  addRoomSign(f1Group, "SHOWROOM NOVAPOP", -38.8, y1 + 2.75, 13.8, "#FF4D9D", 3.1);

  // 5. Phòng Kinh doanh (cánh Đông Nam Tầng 1) + Bảng KPI & Cây nước + Tủ tài liệu
  addDeskUnit(f1Group, -17.5, y1, 15.2, 0, { dual: true, chairColor: PALETTE.violet });
  addDeskUnit(f1Group, -14.8, y1, 15.2, 0, { dual: true, chairColor: PALETTE.violet });
  addWhiteboard(f1Group, -16.2, y1, 11.6, 2.8, 0);
  addOfficeBookshelf(f1Group, -12.9, y1, 17.8, -PI / 2);
  addWaterCooler(f1Group, -21.5, y1, 12.6);
  addOfficePlant(f1Group, -12.8, y1, 12.4, 1.05);
  addRoomSign(f1Group, "PHÒNG KINH DOANH", -16.8, y1 + 2.75, 12.2, "#7047EB", 2.9);

  // 6. Phòng Chăm sóc khách hàng (cánh Đông Bắc Tầng 1)
  addDeskUnit(f1Group, -17.5, y1, 7.8, 0, { dual: true, chairColor: PALETTE.pink });
  addDeskUnit(f1Group, -14.8, y1, 7.8, 0, { dual: false, chairColor: PALETTE.pink });
  addOfficeBookshelf(f1Group, -13.2, y1, 4.2, 0);
  addOfficePlant(f1Group, -20.8, y1, 3.6, 0.95);
  addRoomSign(f1Group, "PHÒNG CSKH", -16.8, y1 + 2.75, 5.2, "#FF4D9D", 2.4);

  // 8. Khu máy bán nước tự động NovaPop (gần sảnh & cầu thang)
  kit.block(f1Group, -32.2, y1 + 1.15, 9.6, 1.35, 2.3, 0.9, PALETTE.violet, 0.08);
  kit.block(f1Group, -32.2, y1 + 1.32, 10.08, 0.92, 1.15, 0.06, kit.ledCyan, 0.02, { castShadow: false, exempt: true });

  // 9. Lõi Thang máy kính & Cầu thang bộ nối Tầng 2
  kit.block(f1Group, -28.0, y1 + 2.0, 4.8, 3.4, 4.0, 3.2, PALETTE.navyMid, 0.08);
  kit.block(f1Group, -28.0, y1 + 1.6, 6.44, 2.2, 2.8, 0.08, kit.chromeMat);
  addRoomSign(f1Group, "THANG MÁY", -28.0, y1 + 3.45, 6.5, "#00D9FF", 2.2);
  for (let i = 0; i < 12; i++) {
    kit.block(f1Group, -24.2, y1 + 0.18 + i * 0.34, 4.0 + i * 0.42, 2.2, 0.18, 0.46, PALETTE.concrete, 0.02);
  }

  // 10. Khu Nhà vệ sinh (góc Tây Bắc Tầng 1)
  kit.block(f1Group, -39.0, y1 + 1.4, 6.2, 8.8, 2.8, 6.4, PALETTE.ice, 0.06);
  addRoomSign(f1Group, "KHU VỆ SINH WC", -39.0, y1 + 2.75, 9.5, "#00D9FF", 2.6);

  // =========================================================================
  // TẦNG 2 — 9 KHU CHỨC NĂNG (Y = 4.4, tự nâng lên khi bật chế độ Tách tầng!)
  // =========================================================================
  const y2 = a.floor2Y;
  // Vách kính chia 9 khu Tầng 2
  addGlassDivider(f2Group, -34.2, y2, 11.0, 0.12, 15.8); // Cột Tây: TGĐ & PGĐ
  addGlassDivider(f2Group, -21.8, y2, 11.0, 0.12, 15.8); // Cột Đông: AI, IT, Kế toán
  addGlassDivider(f2Group, -39.0, y2, 12.0, 9.4, 0.12); // Ngăn TGĐ & PGĐ
  addGlassDivider(f2Group, -28.0, y2, 13.5, 12.2, 0.12); // Ngăn Phòng Họp & Nhân sự/Marketing
  addGlassDivider(f2Group, -17.0, y2, 12.4, 9.4, 0.12); // Ngăn AI/IT & Kế toán

  // 1. Phòng Tổng Giám đốc (Tây Bắc Tầng 2 — sang trọng)
  addDeskUnit(f2Group, -39.0, y2, 8.4, 0, { dual: true, exec: true, chairColor: PALETTE.violet });
  const execDash = kit.createLiveDashboard("DOANH THU & KPI TỔNG GIÁM ĐỐC", "#FF4D9D");
  kit.block(f2Group, -39.0, y2 + 2.2, 3.0, 5.2, 2.4, 0.18, PALETTE.navy, 0.06);
  const eMesh = new T.Mesh(new T.PlaneGeometry(4.8, 2.1), execDash.material);
  eMesh.position.set(-39.0, y2 + 2.2, 3.12);
  eMesh.userData.exempt = true;
  f2Group.add(eMesh);
  if (glbKit) {
    glbKit.place("sofa", f2Group, -41.5, y2, 10.6, 0.96, PI / 2, { carpet: PALETTE.pink, wood: PALETTE.navy });
    glbKit.place("shelf", f2Group, -42.8, y2, 6.2, 1.8, PI / 2, { wood: PALETTE.woodExec });
  }
  addRoomSign(f2Group, "PHÒNG TỔNG GIÁM ĐỐC", -39.0, y2 + 2.8, 11.8, "#7047EB", 3.4);

  // 2. Phòng Phó Giám đốc (Tây Nam Tầng 2)
  addDeskUnit(f2Group, -39.0, y2, 16.0, 0, { dual: true, exec: true, chairColor: PALETTE.cyan });
  addRoomSign(f2Group, "PHÒNG PHÓ GIÁM ĐỐC", -39.0, y2 + 2.8, 13.0, "#00D9FF", 3.3);

  // 3. Phòng Họp Ban Điều Hành & Hội Trường VIP 40 Chỗ — Sân Khấu 2 Bậc Nâng Cao + Tường Lam Gỗ Tiêu Âm + Cờ & Loa Hội Trường!
  const clickables = [];
  const stageTopY = y2 + MEETING_STAGE_Y; // +0.78m cao hơn mặt sàn để người phát biểu đứng cao nổi bật hơn nhân viên!

  // 3a. Thảm Hội trường 2 tông sang trọng (Navy trầm + viền khung Indigo + lối đi thảm đỏ-tím VIP dẫn lên sân khấu)
  kit.block(f2Group, -28.0, y2 + 0.014, 8.25, 12.1, 0.025, 10.2, 0x1a2342, 0.01);
  kit.block(f2Group, -28.0, y2 + 0.022, 8.25, 11.4, 0.018, 9.5, 0x222f58, 0.01);
  kit.block(f2Group, -28.0, y2 + 0.028, 7.6, 2.2, 0.016, 8.0, 0x35246b, 0.01);
  // 2 dải viền LED cyan mảnh dọc 2 bên vách kính hội trường tạo chiều sâu kiến trúc
  for (const sx of [-33.92, -22.08]) {
    kit.block(f2Group, sx, y2 + 0.04, 8.25, 0.08, 0.025, 9.8, kit.ledCyan, 0, { castShadow: false, exempt: true });
  }

  // 3b. Tường Hậu Cảnh Lam Gỗ Tiêu Âm Cao Cấp (che kín mảng tường trắng phía sau + 2 cột LED kiến trúc đối xứng)
  kit.block(f2Group, -28.0, y2 + 2.04, 3.04, 12.16, 4.02, 0.08, 0x131b36, 0.01);
  // Lam gỗ óc chó dọc ở hai cánh trái & phải màn hình + mảng ốp thấp dưới màn hình sau lưng diễn giả
  for (let i = 0; i < 9; i++) {
    const lx = -33.75 + i * 0.25;
    const rx = -22.25 - i * 0.25;
    kit.block(f2Group, lx, y2 + 2.04, 3.1, 0.12, 3.92, 0.06, PALETTE.woodExec, 0.01);
    kit.block(f2Group, rx, y2 + 2.04, 3.1, 0.12, 3.92, 0.06, PALETTE.woodExec, 0.01);
  }
  for (let i = 0; i < 19; i++) {
    const mx = -31.15 + i * 0.35;
    kit.block(f2Group, mx, y2 + 0.9, 3.1, 0.14, 1.68, 0.06, 0x6f4b2f, 0.01);
  }
  // 2 dải đèn LED dọc kiến trúc màu Cyan & Tím ốp khung sân khấu + phào trần ánh kim
  kit.block(f2Group, -31.48, y2 + 2.04, 3.12, 0.07, 3.88, 0.05, kit.ledCyan, 0, { castShadow: false, exempt: true });
  kit.block(f2Group, -24.52, y2 + 2.04, 3.12, 0.07, 3.88, 0.05, kit.ledViolet, 0, { castShadow: false, exempt: true });
  kit.block(f2Group, -28.0, y2 + 4.06, 3.14, 12.1, 0.08, 0.12, 0xd4a94e, 0.01);

  // 3c. SÂN KHẤU DIỄN GIẢ VIP 2 BẬC NÂNG CAO (+0.78m) có bậc bước hai bên & dải LED chân bậc!
  // Bậc 1 (rộng 6.6m, cao +0.38m)
  kit.block(f2Group, -28.0, y2 + 0.19, 4.35, 6.6, 0.38, 2.4, PALETTE.navy, 0.03);
  kit.block(f2Group, -28.0, y2 + 0.385, 4.35, 6.46, 0.03, 2.28, 0x26205a, 0.01);
  kit.block(f2Group, -28.0, y2 + 0.36, 5.56, 6.52, 0.045, 0.03, kit.ledCyan, 0, { castShadow: false, exempt: true });
  kit.block(f2Group, -28.0, y2 + 0.05, 5.56, 6.58, 0.06, 0.03, 0xd4a94e, 0);
  // Bậc 2 (Sàn VIP chính rộng 5.4m, cao +0.78m — Tổng Giám đốc đứng cao nổi bật hơn hẳn toàn hội trường!)
  kit.block(f2Group, -28.0, y2 + 0.58, 4.22, 5.4, 0.4, 2.08, PALETTE.navyMid, 0.03);
  kit.block(f2Group, -28.0, stageTopY + 0.012, 4.22, 5.2, 0.025, 1.92, 0x3b2278, 0.01);
  kit.block(f2Group, -28.0, stageTopY - 0.02, 5.27, 5.36, 0.045, 0.03, kit.ledViolet, 0, { castShadow: false, exempt: true });
  kit.block(f2Group, -28.0, stageTopY + 0.026, 4.22, 4.86, 0.012, 1.62, 0x4f309e, 0.01);
  // Bậc thang trung gian gọn gàng hai bên hông sân khấu + trụ LED ánh kim góc sân khấu
  for (const side of [-1, 1]) {
    kit.block(f2Group, -28.0 + side * 3.0, y2 + 0.54, 4.42, 0.54, 0.16, 1.32, PALETTE.navyLight, 0.02);
    kit.block(f2Group, -28.0 + side * 3.0, y2 + 0.625, 4.42, 0.52, 0.025, 0.03, kit.ledCyan, 0, { castShadow: false, exempt: true });
    // Trụ đèn chào khách góc trước sân khấu
    const px = -28.0 + side * 2.52;
    kit.tube(f2Group, px, stageTopY + 0.22, 5.12, 0.045, 0.44, 0xd4a94e, 0.06, 10);
    kit.sphere(f2Group, px, stageTopY + 0.46, 5.12, 0.055, kit.ledCyan, 8, { castShadow: false, exempt: true });
  }

  // 3d. BỤC PHÁT BIỂU CAO CẤP TRÊN SÂN KHẤU (chiều cao 0.64m tinh tế ngang ngực diễn giả -> lộ trọn gương mặt đáng yêu!)
  const lecX = -28.0;
  const lecZ = 5.04;
  kit.block(f2Group, lecX, stageTopY + 0.05, lecZ, 1.18, 0.1, 0.56, 0xd4a94e, 0.02);
  kit.block(f2Group, lecX, stageTopY + 0.34, lecZ, 1.02, 0.52, 0.46, PALETTE.navy, 0.04);
  kit.block(f2Group, lecX, stageTopY + 0.36, lecZ + 0.24, 0.82, 0.34, 0.03, PALETTE.woodExec, 0.02);
  kit.block(f2Group, lecX, stageTopY + 0.38, lecZ + 0.26, 0.66, 0.07, 0.02, kit.ledCyan, 0, { castShadow: false, exempt: true });
  kit.block(f2Group, lecX, stageTopY + 0.27, lecZ + 0.26, 0.5, 0.045, 0.02, kit.ledViolet, 0, { castShadow: false, exempt: true });
  const lecTop = kit.group(f2Group, lecX, stageTopY + 0.63, lecZ);
  lecTop.rotation.x = 0.16;
  kit.block(lecTop, 0, 0, 0, 1.24, 0.065, 0.62, PALETTE.woodExec, 0.025);
  kit.block(lecTop, 0, 0.038, -0.02, 0.5, 0.015, 0.32, PALETTE.navyMid, 0.01); // Máy tính bảng ghi chú diễn văn
  kit.block(lecTop, 0, 0.048, -0.02, 0.42, 0.008, 0.24, kit.ledCyan, 0, { castShadow: false, exempt: true });
  // Đôi micro cổ ngỗng mảnh hai bên góc bục phát biểu (không che mặt diễn giả!)
  for (const s of [-1, 1]) {
    kit.rod(
      f2Group,
      [lecX + s * 0.46, stageTopY + 0.66, lecZ - 0.14],
      [lecX + s * 0.32, stageTopY + 0.86, lecZ - 0.28],
      0.014,
      kit.chromeMat,
    );
    kit.sphere(f2Group, lecX + s * 0.32, stageTopY + 0.87, lecZ - 0.28, 0.035, PALETTE.navy, 8);
  }

  // 3e. Cờ Tổ Quốc Việt Nam & Cờ Tập đoàn NovaPop đặt trang trọng hai bên sân khấu + Cặp Loa Cột PA & Cây Xanh VIP
  function makeMeetingFlagMat(isVietnam) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 172;
    const ctx = c.getContext("2d");
    if (isVietnam) {
      ctx.fillStyle = "#DA251D";
      ctx.fillRect(0, 0, 256, 172);
      ctx.fillStyle = "#FFDE00";
      ctx.beginPath();
      const cxF = 128;
      const cyF = 86;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 46 : 19;
        const ang = -PI / 2 + (i * PI) / 5;
        const px = cxF + Math.cos(ang) * r;
        const py = cyF + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      const gr = ctx.createLinearGradient(0, 0, 256, 172);
      gr.addColorStop(0, "#4323A6");
      gr.addColorStop(0.55, "#7047EB");
      gr.addColorStop(1, "#00B4D8");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 256, 172);
      ctx.fillStyle = "#00D9FF";
      ctx.fillRect(0, 146, 256, 14);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 42px Inter, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("NOVAPOP", 128, 76);
      ctx.fillStyle = "#E0F7FF";
      ctx.font = "700 18px Inter, Arial, sans-serif";
      ctx.fillText("SMART CAMPUS", 128, 118);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({ map: tex, roughness: 0.55, side: T.DoubleSide });
  }
  const vnFlagMat = makeMeetingFlagMat(true);
  const corpFlagMat = makeMeetingFlagMat(false);
  // Đặt đôi Cờ Tổ quốc & Cờ Tập đoàn đối xứng 2 bên ngoài viền màn hình LED (không che chữ trên màn hình!)
  [
    { x: -31.95, mat: vnFlagMat, dir: -1 },
    { x: -24.05, mat: corpFlagMat, dir: 1 },
  ].forEach(({ x, mat, dir }) => {
    const fg = kit.group(f2Group, x, y2, 3.65);
    kit.tube(fg, 0, 0.08, 0, 0.24, 0.16, 0xd4a94e, 0.3, 12);
    kit.tube(fg, 0, 1.72, 0, 0.032, 3.32, 0xe8c56b, 0.036, 10);
    kit.sphere(fg, 0, 3.42, 0, 0.075, 0xffd76a, 10);
    const cloth = new T.Mesh(new T.PlaneGeometry(0.96, 0.64), mat);
    cloth.position.set(dir * 0.5, 2.98, 0.06);
    cloth.rotation.y = dir * 0.24;
    cloth.userData.exempt = true;
    fg.add(cloth);
  });

  // Đôi loa cột hội trường PA công suất cao & 2 chậu cây nội thất xanh mát đối xứng 2 bên cánh sân khấu
  for (const side of [-1, 1]) {
    const sx = -28.0 + side * 5.45;
    kit.block(f2Group, sx, y2 + 0.14, 3.55, 0.5, 0.28, 0.46, PALETTE.navy, 0.03);
    kit.block(f2Group, sx, y2 + 1.35, 3.55, 0.34, 2.15, 0.32, 0x18213e, 0.04);
    kit.block(f2Group, sx, y2 + 1.35, 3.72, 0.26, 1.88, 0.03, PALETTE.steelDark, 0.01);
    kit.block(f2Group, sx, y2 + 2.32, 3.73, 0.2, 0.04, 0.02, kit.ledCyan, 0, { castShadow: false, exempt: true });
    addOfficePlant(f2Group, -28.0 + side * 5.25, y2, 4.48, 1.08);
  }

  // 3f. Bàn Họp Ban Điều Hành mặt gỗ óc chó + kính đen trung tâm, viền LED, micro hội nghị, 4 Laptop & 4 lon NovaPop
  kit.block(f2Group, -28.0, y2 + 0.78, 7.15, 6.4, 0.1, 1.65, PALETTE.woodExec, 0.12);
  kit.block(f2Group, -28.0, y2 + 0.835, 7.15, 5.2, 0.02, 0.92, PALETTE.navy, 0.04);
  kit.block(f2Group, -28.0, y2 + 0.39, 7.15, 4.6, 0.72, 0.9, PALETTE.navyMid, 0.06);
  kit.block(f2Group, -28.0, y2 + 0.85, 7.15, 4.4, 0.018, 0.1, kit.ledCyan, 0, { castShadow: false, exempt: true });
  kit.tube(f2Group, -28.0, y2 + 0.88, 7.15, 0.24, 0.06, PALETTE.navy, 0.28, 12);
  kit.tube(f2Group, -28.0, y2 + 0.92, 7.15, 0.1, 0.02, kit.ledCyan, 0.1, 10, { castShadow: false, exempt: true });
  for (const lx of [-30.3, -28.8, -27.2, -25.7]) {
    addLaptop(f2Group, lx, y2 + 0.84, 7.62, PI);
  }
  products.forEach((p, idx) => {
    const cxCan = -29.8 + idx * 1.2;
    kit.tube(f2Group, cxCan, y2 + 0.93, 6.72, 0.055, 0.17, new T.Color(p.color).getHex(), 0.055, 10);
  });

  // 12 Ghế Ban Điều Hành đặt đúng khớp tọa độ MEETING_SEATS[1..12]
  if (glbKit) {
    for (let i = 1; i <= 12; i++) {
      const st = MEETING_SEATS[i];
      glbKit.place("seat", f2Group, st.x, y2, st.z, 0.94, st.yaw, {
        carpet: i <= 6 ? PALETTE.violet : PALETTE.cyan,
      });
    }
  }
  // 3 Dãy Ghế Hội Trường Bọc Đệm Nhung Xanh-Tím có tựa lưng thấp & thanh gỗ sang trọng (cho đủ 40/40 nhân sự!)
  for (const bz of [10.08, 11.38, 12.68]) {
    kit.block(f2Group, -28.0, y2 + 0.4, bz, 11.2, 0.08, 0.48, PALETTE.woodExec, 0.03);
    kit.block(f2Group, -28.0, y2 + 0.47, bz - 0.02, 11.0, 0.07, 0.4, 0x2a3b74, 0.03);
    kit.block(f2Group, -28.0, y2 + 0.66, bz + 0.22, 11.1, 0.34, 0.07, 0x1f2d59, 0.025);
    kit.block(f2Group, -28.0, y2 + 0.84, bz + 0.22, 11.16, 0.035, 0.08, 0xd4a94e, 0.01);
    for (const lx of [-33.3, -29.8, -26.2, -22.7]) {
      kit.block(f2Group, lx, y2 + 0.2, bz, 0.12, 0.4, 0.38, PALETTE.navy);
    }
    // Đèn chỉ lối nhỏ 2 đầu dãy ghế
    for (const side of [-1, 1]) {
      kit.block(f2Group, -28.0 + side * 5.62, y2 + 0.42, bz, 0.04, 0.12, 0.32, kit.ledCyan, 0, {
        castShadow: false,
        exempt: true,
      });
    }
  }

  // MÀN HÌNH LED HỘI TRƯỜNG TRỰC TIẾP 1024×512 (đặt cao chuẩn tỷ lệ phía trên sân khấu -> KHÔNG bị diễn giả che chữ!)
  const meetCanvas = document.createElement("canvas");
  meetCanvas.width = 1024;
  meetCanvas.height = 512;
  const mctx = meetCanvas.getContext("2d");
  const meetTex = new T.CanvasTexture(meetCanvas);
  meetTex.colorSpace = T.SRGBColorSpace;
  meetTex.anisotropy = 8;
  const meetScreenMat = new T.MeshStandardMaterial({
    map: meetTex,
    emissiveMap: meetTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.38,
    roughness: 0.26,
  });

  const screenCenterY = y2 + 2.9; // Từ y2 + 1.72 đến y2 + 4.08 — nổi cao hẳn phía trên đầu diễn giả!
  kit.block(f2Group, -28.0, screenCenterY, 3.12, 6.44, 2.38, 0.16, PALETTE.navy, 0.05);
  kit.block(f2Group, -28.0, screenCenterY + 1.2, 3.18, 6.38, 0.04, 0.04, kit.ledCyan, 0, { castShadow: false, exempt: true });
  kit.block(f2Group, -28.0, screenCenterY - 1.2, 3.18, 6.38, 0.04, 0.04, kit.ledViolet, 0, { castShadow: false, exempt: true });
  const meetScreenMesh = new T.Mesh(new T.PlaneGeometry(6.08, 2.18), meetScreenMat);
  meetScreenMesh.position.set(-28.0, screenCenterY, 3.22);
  meetScreenMesh.userData.exempt = true;
  f2Group.add(meetScreenMesh);

  // Hệ đèn Spotlight chiếu thẳng xuống Sân khấu VIP khi đang họp (KHÔNG chắn ngang màn hình như hộp máy chiếu cũ!)
  kit.block(f2Group, -28.0, y2 + 4.08, 4.45, 3.6, 0.08, 0.22, PALETTE.navy, 0.02);
  for (const sx of [-29.2, -28.0, -26.8]) {
    kit.tube(f2Group, sx, y2 + 4.02, 4.45, 0.08, 0.1, kit.ledCyan, 0.1, 10, { castShadow: false, exempt: true });
  }
  const beamGeo = new T.ConeGeometry(1.45, 3.2, 20, 1, true);
  const beamMat = new T.MeshBasicMaterial({
    color: 0x8beeff,
    transparent: true,
    opacity: 0.055,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const projectorBeam = new T.Mesh(beamGeo, beamMat);
  projectorBeam.position.set(-28.0, y2 + 2.42, 4.45);
  projectorBeam.visible = false;
  projectorBeam.userData.exempt = true;
  projectorBeam.userData.noAO = true;
  f2Group.add(projectorBeam);

  // Hitbox nhấn trực tiếp vào Bàn Họp / Màn hình để mở nhanh chế độ Họp công ty
  const meetHit = new T.Mesh(
    new T.BoxGeometry(7.2, 2.6, 5.2),
    new T.MeshBasicMaterial({ visible: false }),
  );
  meetHit.position.set(-28.0, y2 + 1.3, 6.8);
  meetHit.userData = { pickType: "meeting", label: "Phòng Họp Ban Điều Hành · Nhấn để triệu tập họp" };
  meetHit.userData.exempt = true;
  f2Group.add(meetHit);
  clickables.push(meetHit);

  let lastMeetKey = "";
  function redrawMeetingScreen(meetingInfo, state, timeNow = 0) {
    const isActive = !!meetingInfo?.active;
    const modeCfg = MEETING_MODES[meetingInfo?.mode || "allHands"] || MEETING_MODES.allHands;
    const arrived = meetingInfo?.arrivedCount ?? 0;
    const totalP = meetingInfo?.totalCount ?? 32;
    const speakerName = meetingInfo?.speakerName || "Tổng Giám đốc Lê Hải Anh";
    const tickSlot = isActive ? Math.floor(timeNow / 4) % 3 : 0;
    const rev = state ? revenue(state) : 22440000;
    const stockTotal = state ? state.stock.reduce((sum, v) => sum + v, 0) : 160;
    const doneCnt = state ? done(state).length : 6;
    const syncCnt = state?.syncLogs?.length ?? 0;
    const key = `${isActive}_${modeCfg.id}_${arrived}_${totalP}_${speakerName}_${rev}_${stockTotal}_${doneCnt}_${syncCnt}_${tickSlot}`;
    if (key === lastMeetKey) return;
    lastMeetKey = key;

    mctx.fillStyle = "#0e1530";
    mctx.fillRect(0, 0, 1024, 512);

    if (!isActive) {
      // Màn hình chờ sang trọng khi chưa họp
      const gr = mctx.createLinearGradient(0, 0, 1024, 512);
      gr.addColorStop(0, "#121a38");
      gr.addColorStop(1, "#1e1648");
      mctx.fillStyle = gr;
      mctx.fillRect(0, 0, 1024, 512);
      mctx.fillStyle = "#00D9FF";
      mctx.fillRect(0, 0, 1024, 12);
      mctx.fillStyle = "#7047EB";
      mctx.fillRect(0, 500, 1024, 12);

      mctx.textAlign = "center";
      mctx.textBaseline = "middle";
      mctx.fillStyle = "#F8FAFF";
      mctx.font = "900 54px Inter, Arial, sans-serif";
      mctx.fillText("PHÒNG HỌP BAN ĐIỀU HÀNH", 512, 168);
      mctx.fillStyle = "#00D9FF";
      mctx.font = "800 28px Inter, Arial, sans-serif";
      mctx.fillText("8 KỊCH BẢN HỌP DOANH NGHIỆP · 40 CHỖ · MÁY CHIẾU LIVE", 512, 240);

      mctx.fillStyle = "rgba(112,71,235,0.28)";
      mctx.fillRect(162, 310, 700, 82);
      mctx.strokeStyle = "#00D9FF";
      mctx.lineWidth = 3;
      mctx.strokeRect(162, 310, 700, 82);
      mctx.fillStyle = "#FFFFFF";
      mctx.font = "700 26px Inter, Arial, sans-serif";
      mctx.fillText("Nhấn 'Họp công ty' để TGĐ Lê Hải Anh triệu tập cuộc họp", 512, 352);
    } else {
      // Slide Họp Trực tiếp đồng bộ dữ liệu ERP theo ĐÚNG từng kịch bản trong 8 kịch bản!
      const accent = modeCfg.accent || "#7047EB";
      mctx.fillStyle = "#17224a";
      mctx.fillRect(0, 0, 1024, 92);
      mctx.fillStyle = accent;
      mctx.fillRect(0, 0, 1024, 10);

      mctx.textAlign = "left";
      mctx.textBaseline = "middle";
      mctx.fillStyle = "#F8FAFF";
      mctx.font = "900 31px Inter, Arial, sans-serif";
      mctx.fillText(modeCfg.title, 28, 38, 690);
      mctx.fillStyle = "#9fdfff";
      mctx.font = "700 18px Inter, Arial, sans-serif";
      mctx.fillText("Đang phát biểu: " + speakerName, 28, 72, 690);

      // Badge điểm danh trực tiếp góc phải trên
      const pct = Math.round((arrived / Math.max(1, totalP)) * 100);
      mctx.fillStyle = arrived >= totalP ? "#10B981" : accent;
      mctx.fillRect(740, 18, 256, 56);
      mctx.textAlign = "center";
      mctx.fillStyle = "#FFFFFF";
      mctx.font = "900 24px Inter, Arial, sans-serif";
      mctx.fillText(`CÓ MẶT: ${arrived}/${totalP} (${pct}%)`, 868, 46);

      // 3 Thẻ chỉ số ERP trực tiếp tùy biến theo chuyên đề họp
      const curOrd = state ? active(state) : null;
      const cap = state ? bomCapacity(state) : { maxCases: 65, bottleneck: { name: "Vỏ lon" } };
      const debt = state ? debtTotal(state) : 0;
      const coll = state ? collectionRate(state) : 85;
      let kpis;
      if (modeCfg.id === "urgentErp" || modeCfg.id === "production") {
        kpis = [
          { k: "TỒN KHO THÀNH PHẨM", v: `${number(stockTotal)} thùng`, c: "#FF4D9D" },
          { k: "NĂNG LỰC BOM KHU C", v: `Tối đa ${number(cap.maxCases)} th`, c: "#FF9F2E" },
          { k: "ĐIỂM NGHẼN NVL", v: cap.bottleneck?.name || "Ổn định", c: "#00D9FF" },
        ];
      } else if (modeCfg.id === "financeN8n") {
        kpis = [
          { k: "DOANH THU LŨY KẾ", v: money(rev), c: "#10B981" },
          { k: "THU HỒI / CÔNG NỢ", v: `${coll}% · ${money(debt)}`, c: "#FF9F2E" },
          { k: "ĐỐI SOÁT ERP ↔ N8N", v: `${syncCnt} lượt · ${doneCnt} đơn`, c: "#38BDF8" },
        ];
      } else if (modeCfg.id === "hrKpi") {
        kpis = [
          { k: "QUÂN SỐ TOÀN CÔNG TY", v: "40 Nhân sự · 5 Tầng HQ", c: "#10B981" },
          { k: "KPI TRUNG BÌNH KHỐI", v: "95.6% · Xuất sắc", c: "#00D9FF" },
          { k: "ĐƠN HOÀN THÀNH KPI", v: `${doneCnt} đơn đạt chuẩn`, c: "#7047EB" },
        ];
      } else if (modeCfg.id === "customerSummit") {
        kpis = [
          { k: "ĐỐI TÁC ĐẠI LÝ THẬT", v: `${state?.clients?.length || 4} Đại lý mặt tiền`, c: "#F59E0B" },
          { k: "TỔNG DOANH SỐ KÊNH", v: money(rev), c: "#FF4D9D" },
          { k: "GIAO ĐÚNG HẠN KHU E", v: `${doneCnt} chuyến · 100%`, c: "#10B981" },
        ];
      } else {
        kpis = [
          { k: "DOANH THU LŨY KẾ", v: money(rev), c: "#FF4D9D" },
          { k: "TỒN KHO 4 HƯƠNG VỊ", v: `${number(stockTotal)} thùng`, c: "#00D9FF" },
          { k: "ĐƠN HOÀN THÀNH", v: `${doneCnt} đơn · ${curOrd ? "Đang chạy " + curOrd.id : "Sẵn sàng"}`, c: "#10B981" },
        ];
      }

      mctx.textAlign = "left";
      kpis.forEach((card, i) => {
        const bx = 28 + i * 328;
        mctx.fillStyle = "#152046";
        mctx.fillRect(bx, 114, 308, 122);
        mctx.fillStyle = card.c;
        mctx.fillRect(bx, 114, 308, 7);
        mctx.fillStyle = "#9fb2d9";
        mctx.font = "700 18px Inter, Arial, sans-serif";
        mctx.fillText(card.k, bx + 18, 148);
        mctx.fillStyle = "#FFFFFF";
        mctx.font = "900 28px Inter, Arial, sans-serif";
        mctx.fillText(card.v, bx + 18, 198, 272);
      });

      // 4 Thẻ biểu đồ phía dưới tùy biến theo chuyên đề (4 NVL BOM / 4 Đại lý / 4 Phòng ban KPI / 4 Hương vị NovaPop)
      let bars = [];
      if (modeCfg.id === "urgentErp" || modeCfg.id === "production") {
        const rawS = state?.rawStock || rawMaterials.map((m) => m.stock);
        const colors = ["#FF9F2E", "#00D9FF", "#FF4D9D", "#10B981"];
        bars = rawMaterials.slice(0, 4).map((m, i) => ({
          title: m.name,
          valText: `${number(rawS[i])} ${m.unit}`,
          ratio: Math.min(1, rawS[i] / Math.max(1, m.stock)),
          color: colors[i],
        }));
      } else if (modeCfg.id === "financeN8n" || modeCfg.id === "customerSummit") {
        const clients = state?.clients || [];
        const sold = state ? done(state) : [];
        const colors = ["#7047EB", "#00D9FF", "#10B981", "#FF4D9D"];
        const sums = clients.slice(0, 4).map((_, i) =>
          sold.filter((o) => o.client === i).reduce((acc, o) => acc + total(o), 0),
        );
        const maxC = Math.max(5000000, ...sums);
        bars = clients.slice(0, 4).map((c, i) => ({
          title: c.name,
          valText: money(sums[i] || 0),
          ratio: (sums[i] || 0) / maxC,
          color: colors[i],
        }));
      } else if (modeCfg.id === "hrKpi") {
        bars = [
          { title: "Tháp HQ 5 Tầng", valText: "97% KPI · 20 NV", ratio: 0.97, color: "#7047EB" },
          { title: "Nhà máy 3 Line", valText: "95% KPI · 7 NV", ratio: 0.95, color: "#00D9FF" },
          { title: "Kho C/D & Xe tải", valText: "94% KPI · 6 NV", ratio: 0.94, color: "#FF9F2E" },
          { title: "An ninh & Khu F", valText: "95% KPI · 7 NV", ratio: 0.95, color: "#10B981" },
        ];
      } else {
        const stocks = state ? state.stock : products.map((p) => p.stock);
        const maxS = Math.max(60, ...stocks);
        bars = products.map((p, i) => ({
          title: p.name,
          valText: `${stocks[i]} thùng`,
          ratio: stocks[i] / maxS,
          color: p.color,
        }));
      }

      bars.forEach((b, i) => {
        const bx = 28 + i * 246;
        mctx.fillStyle = "#141d3f";
        mctx.fillRect(bx, 256, 226, 174);
        mctx.fillStyle = "#F8FAFF";
        mctx.font = "800 21px Inter, Arial, sans-serif";
        mctx.fillText(b.title, bx + 16, 286, 194);
        mctx.fillStyle = "#b7c9ec";
        mctx.font = "800 25px Inter, Arial, sans-serif";
        mctx.fillText(b.valText, bx + 16, 330, 194);
        mctx.fillStyle = "#23305e";
        mctx.fillRect(bx + 16, 368, 194, 28);
        mctx.fillStyle = b.color;
        mctx.fillRect(bx + 16, 368, Math.max(16, Math.min(1, b.ratio) * 194), 28);
      });

      // Dòng nội dung chương trình họp theo đúng kịch bản
      const agendaLines = modeCfg.agenda || [
        "LƯỢT 1/3: TGĐ Lê Hải Anh báo cáo doanh thu, công nợ & KPI 32 nhân sự",
        "LƯỢT 2/3: Trưởng bộ phận báo cáo chỉ số vận hành thực tế",
        "LƯỢT 3/3: Phê duyệt Nghị quyết hành động & đồng bộ ERP ↔ n8n",
      ];
      mctx.fillStyle = "#18254d";
      mctx.fillRect(28, 448, 968, 46);
      mctx.fillStyle = accent;
      mctx.fillRect(28, 448, 8, 46);
      mctx.fillStyle = "#00D9FF";
      mctx.font = "800 20px Inter, Arial, sans-serif";
      mctx.fillText("▶ " + agendaLines[tickSlot % agendaLines.length], 48, 472, 932);
    }

    meetTex.needsUpdate = true;
  }
  redrawMeetingScreen(null, null, 0);
  addRoomSign(f2Group, "HỘI TRƯỜNG & PHÒNG HỌP VIP", -28.0, y2 + 3.56, 13.46, "#00D9FF", 3.6);

  // 4. Phòng Nhân sự & 6. Phòng Marketing & 9. Khu nghỉ ngơi T2 (Trung tâm Nam Tầng 2)
  addDeskUnit(f2Group, -31.8, y2, 16.4, 0, { chairColor: PALETTE.green });
  addRoomSign(f2Group, "PHÒNG NHÂN SỰ", -31.8, y2 + 2.8, 14.3, "#10B981", 2.5);
  addDeskUnit(f2Group, -25.4, y2, 16.4, 0, { dual: true, chairColor: PALETTE.pink });
  addDeskUnit(f2Group, -23.0, y2, 16.4, 0, { chairColor: PALETTE.pink });
  addRoomSign(f2Group, "PHÒNG MARKETING", -24.2, y2 + 2.8, 14.3, "#FF4D9D", 2.8);

  // 5. Phòng Tài chính Kế toán + Máy photocopy (Đông Nam Tầng 2)
  addDeskUnit(f2Group, -16.8, y2, 16.4, 0, { dual: true, chairColor: 0x0284c7 });
  addDeskUnit(f2Group, -14.0, y2, 16.4, 0, { chairColor: 0x0284c7 });
  kit.block(f2Group, -16.8, y2 + 0.56, 18.6, 1.15, 1.12, 0.78, PALETTE.white, 0.05); // Máy photocopy lớn
  kit.block(f2Group, -16.8, y2 + 1.14, 18.6, 1.18, 0.14, 0.8, PALETTE.navyMid, 0.03);
  addRoomSign(f2Group, "TÀI CHÍNH KẾ TOÁN", -16.0, y2 + 2.8, 13.2, "#38BDF8", 3.0);

  // 7. Phòng IT + Tủ Server & 8. Trung tâm Điều hành AI (Đông Bắc Tầng 2)
  const aiDash = kit.createLiveDashboard("TRUNG TÂM ĐIỀU HÀNH AI · NOVAPOP V3.0", "#00D9FF");
  kit.block(f2Group, -17.5, y2 + 2.25, 3.0, 7.6, 3.1, 0.22, PALETTE.navy, 0.06);
  const dashMesh = new T.Mesh(new T.PlaneGeometry(7.1, 2.75), aiDash.material);
  dashMesh.position.set(-17.5, y2 + 2.25, 3.14);
  dashMesh.userData.exempt = true;
  f2Group.add(dashMesh);
  addDeskUnit(f2Group, -17.5, y2, 8.0, PI, { dual: true, chairColor: PALETTE.cyan });
  addDeskUnit(f2Group, -14.8, y2, 10.6, PI, { dual: true, chairColor: 0x4338ca });
  // Bổ sung phụ kiện Tầng 2: Tủ tài liệu, Bảng kế hoạch, Cây nước nóng lạnh & Cây cảnh góc phòng
  addOfficeBookshelf(f2Group, -33.4, y2, 18.6, PI);
  addOfficeBookshelf(f2Group, -22.8, y2, 18.6, PI);
  addWhiteboard(f2Group, -25.4, y2, 13.7, 2.6, 0);
  addWaterCooler(f2Group, -33.5, y2, 14.4);
  addOfficePlant(f2Group, -42.8, y2, 18.4, 1.05);
  addOfficePlant(f2Group, -13.0, y2, 18.4, 1.05);
  // 2 Tủ rack Server LED cyan cho Phòng IT
  for (const sz of [5.0, 6.8]) {
    kit.block(f2Group, -13.0, y2 + 1.15, sz, 0.9, 2.3, 1.1, PALETTE.navy, 0.04);
    for (let k = 0; k < 5; k++) {
      kit.block(f2Group, -13.47, y2 + 0.45 + k * 0.36, sz, 0.04, 0.08, 0.78, k % 2 ? kit.ledCyan : kit.ledViolet, 0, {
        castShadow: false,
        exempt: true,
      });
    }
  }
  addRoomSign(f2Group, "TRUNG TÂM AI & IT", -17.2, y2 + 2.8, 11.8, "#00D9FF", 3.0);

  // =========================================================================
  // NỘI THẤT TẦNG 3, TẦNG 4 & TẦNG 5 TÁCH RIÊNG THEO TẦNG (Hỗ trợ Cắt tầng T3/T4/T5 & Tách 5 tầng!)
  // =========================================================================
  // --- TẦNG 3 (Y = 8.95): STUDIO MEDIA NOVAPOP & TRUNG TÂM DỮ LIỆU BI ---
  const y3 = a.floor3Y;
  kit.block(f3Group, -22.5, y3 + 0.02, 11.8, 9.2, 0.03, 9.6, PALETTE.violetSoft);
  // Cánh Tây Tầng 3: Studio Quay TVC Quảng cáo NovaPop (phông trắng, bục 4 lon phát sáng, 2 đèn Softbox, máy quay tripod!)
  kit.block(f3Group, -34.2, y3 + 1.55, 5.6, 6.4, 3.1, 0.22, PALETTE.pureWhite, 0.04);
  kit.block(f3Group, -34.2, y3 + 0.36, 7.2, 4.4, 0.72, 1.2, PALETTE.navyMid, 0.06);
  kit.block(f3Group, -34.2, y3 + 0.74, 7.2, 4.5, 0.05, 1.25, kit.ledPink, 0.01, { castShadow: false, exempt: true });
  products.forEach((p, idx) => {
    kit.tube(f3Group, -35.7 + idx * 1.0, y3 + 1.16, 7.2, 0.22, 0.76, new T.Color(p.color).getHex(), 0.22, 14);
    kit.tube(f3Group, -35.7 + idx * 1.0, y3 + 1.58, 7.2, 0.2, 0.06, kit.chromeMat, 0.22, 14);
  });
  // 2 Đèn Softbox chân 3 chạc + Máy quay phim Cinema trên chân máy
  for (const sx of [-36.6, -31.8]) {
    kit.tube(f3Group, sx, y3 + 1.0, 10.6, 0.04, 2.0, kit.darkMetalMat);
    kit.block(f3Group, sx, y3 + 2.05, 10.5, 0.72, 0.56, 0.26, PALETTE.navy, 0.03);
    kit.block(f3Group, sx, y3 + 2.05, 10.35, 0.62, 0.46, 0.04, kit.ledWarm, 0.01, { castShadow: false, exempt: true });
  }
  kit.tube(f3Group, -34.2, y3 + 0.75, 11.4, 0.05, 1.5, kit.darkMetalMat);
  kit.block(f3Group, -34.2, y3 + 1.58, 11.4, 0.42, 0.34, 0.64, PALETTE.navy, 0.04);
  kit.tube(f3Group, -34.2, y3 + 1.58, 10.96, 0.12, 0.28, kit.chromeMat).rotation.x = PI / 2;
  // Bàn dựng phim hậu kỳ màn hình đôi Tầng 3
  addDeskUnit(f3Group, -34.6, y3, 14.6, 0, { dual: true, chairColor: PALETTE.pink });
  // Cánh Đông Tầng 3: 4 Trạm làm việc Phân tích Dữ liệu BI & AI + Cụm tủ Server LED
  addDeskUnit(f3Group, -24.2, y3, 14.6, 0, { dual: true, chairColor: PALETTE.violet });
  addDeskUnit(f3Group, -20.8, y3, 14.6, 0, { dual: true, chairColor: PALETTE.cyan });
  addDeskUnit(f3Group, -24.2, y3, 10.6, PI, { dual: true, chairColor: PALETTE.violet });
  addDeskUnit(f3Group, -20.8, y3, 10.6, PI, { dual: true, chairColor: 0x0ea5e9 });
  addWhiteboard(f3Group, -22.5, y3, 4.9, 3.6, 0);
  addWaterCooler(f3Group, -29.8, y3, 15.8);
  addOfficePlant(f3Group, -18.2, y3, 16.4, 1.05);
  addOfficePlant(f3Group, -37.6, y3, 16.4, 1.05);
  for (const sx of [-19.4, -18.1]) {
    kit.block(f3Group, sx, y3 + 1.15, 5.4, 0.9, 2.3, 0.95, PALETTE.navy, 0.04);
    for (let k = 0; k < 5; k++) {
      kit.block(f3Group, sx, y3 + 0.42 + k * 0.36, 5.9, 0.68, 0.08, 0.04, k % 2 ? kit.ledCyan : kit.ledPink, 0, {
        castShadow: false,
        exempt: true,
      });
    }
  }
  addRoomSign(f3Group, "TẦNG 3 · STUDIO MEDIA & BI", cx, y3 + 2.95, 16.5, "#FF4D9D", 4.2);

  // --- TẦNG 4 (Y = 13.05): CHUỖI CUNG ỨNG QUỐC TẾ & ĐỐI TÁC B2B ---
  const y4 = a.floor4Y;
  kit.block(f4Group, cx, y4 + 0.02, 11.4, 18.8, 0.03, 9.8, 0xe8f3ff);
  // 4 Trạm làm việc cao cấp 2 cánh Đông & Tây
  addDeskUnit(f4Group, -34.4, y4, 14.6, 0, { dual: true, chairColor: 0x0284c7 });
  addDeskUnit(f4Group, -34.4, y4, 10.2, PI, { dual: true, chairColor: PALETTE.green });
  addDeskUnit(f4Group, -21.6, y4, 14.6, 0, { dual: true, chairColor: 0x4f46e5 });
  addDeskUnit(f4Group, -21.6, y4, 10.2, PI, { dual: true, chairColor: PALETTE.cyan });
  // Bàn tròn họp đối tác B2B ngay trung tâm Tầng 4 + 4 ghế + 2 Laptop
  kit.tube(f4Group, cx, y4 + 0.78, 12.0, 1.65, 0.1, PALETTE.white, 1.65, 24);
  kit.tube(f4Group, cx, y4 + 0.39, 12.0, 0.48, 0.74, PALETTE.navyMid, 0.62, 18);
  addLaptop(f4Group, cx - 0.65, y4 + 0.84, 11.8, 0.4);
  addLaptop(f4Group, cx + 0.65, y4 + 0.84, 12.2, PI + 0.4);
  if (glbKit) {
    for (const [gx, gz, gy] of [
      [cx - 2.1, 12.0, PI / 2],
      [cx + 2.1, 12.0, -PI / 2],
      [cx, 14.1, PI],
      [cx, 9.9, 0],
    ]) {
      glbKit.place("seat", f4Group, gx, y4, gz, 0.98, gy, { carpet: PALETTE.cyan });
    }
  }
  // Bảng bản đồ phân phối & Quầy Pantry Cà phê mini Tầng 4
  kit.makeSign(f4Group, "MẠNG LƯỚI CHUỖI CUNG ỨNG & B2B TOÀN QUỐC", -33.2, y4 + 2.05, 4.9, 6.4, 1.85, {
    bg: "#121A35",
    fg: "#F8FAFF",
    accent: "#00D9FF",
    sub: "XUẤT KHẨU · ĐỐI TÁC SIÊU THỊ · LOGISTICS 4.0",
  });
  kit.block(f4Group, -21.8, y4 + 0.52, 5.5, 4.2, 1.04, 0.9, PALETTE.white, 0.06);
  kit.block(f4Group, -21.8, y4 + 1.06, 5.5, 4.3, 0.08, 0.98, PALETTE.woodWarm, 0.02);
  kit.block(f4Group, -22.8, y4 + 1.38, 5.5, 0.68, 0.56, 0.48, kit.chromeMat, 0.04); // Máy pha cà phê Espresso
  addOfficeBookshelf(f4Group, -37.6, y4, 12.2, PI / 2);
  addOfficeBookshelf(f4Group, -18.4, y4, 12.2, -PI / 2);
  addOfficePlant(f4Group, -37.4, y4, 16.4, 1.05);
  addOfficePlant(f4Group, -18.6, y4, 16.4, 1.05);
  addRoomSign(f4Group, "TẦNG 4 · CHUỖI CUNG ỨNG & B2B", cx, y4 + 2.95, 16.5, "#00D9FF", 4.4);

  // --- TẦNG 5 (Y = 17.36): PHÒNG PHÓ CHỦ TỊCH HĐQT (BÙI DUY KHÁNH) & EXECUTIVE SKY LOUNGE ---
  const y5 = a.floor5Y;
  kit.block(f5Group, cx, y5 + 0.02, 11.4, 15.8, 0.03, 9.4, 0xf3ecff);
  // Bàn lãnh đạo gỗ óc chó siêu rộng + 3 màn hình cong + ghế da chủ tịch (Cánh Tây Tầng 5)
  addDeskUnit(f5Group, -32.2, y5, 13.0, 0, { triple: true, exec: true, chairColor: PALETTE.navy });
  // Bàn thư ký điều hành cao cấp (Cánh Đông Bắc)
  addDeskUnit(f5Group, -23.0, y5, 9.6, PI, { dual: true, chairColor: PALETTE.violet });
  // Màn hình Dashboard Điều hành Toàn cảnh Tầng 5 cập nhật trực tiếp từ ERP!
  const boardDash = kit.createLiveDashboard("HỘI ĐỒNG QUẢN TRỊ · NOVAPOP HEADQUARTERS", "#7047EB");
  kit.block(f5Group, -32.4, y5 + 2.1, 5.4, 5.4, 2.25, 0.18, PALETTE.navy, 0.06);
  const bDashMesh = new T.Mesh(new T.PlaneGeometry(5.0, 1.98), boardDash.material);
  bDashMesh.position.set(-32.4, y5 + 2.1, 5.52);
  bDashMesh.userData.exempt = true;
  f5Group.add(bDashMesh);
  // Executive Sky Lounge góc Đông Nam Tầng 5: Thảm kem + Sofa chữ L tím-navy + Bàn trà kính + Quầy Mini Bar!
  kit.block(f5Group, -23.2, y5 + 0.04, 13.8, 5.2, 0.04, 4.2, PALETTE.white, 0.06);
  if (glbKit) {
    glbKit.place("sofa", f5Group, -21.2, y5, 13.8, 1.04, -PI / 2, { carpet: PALETTE.violet, wood: PALETTE.navy });
    glbKit.place("sofa", f5Group, -23.4, y5, 15.4, 1.04, PI, { carpet: PALETTE.navyMid, wood: PALETTE.navy });
    glbKit.place("table", f5Group, -23.2, y5, 13.6, 0.48, 0, { wood: PALETTE.woodWarm });
  }
  products.forEach((p, idx) => {
    kit.tube(f5Group, -23.65 + idx * 0.3, y5 + 0.56, 13.6, 0.05, 0.16, new T.Color(p.color).getHex(), 0.05, 10);
  });
  addOfficeBookshelf(f5Group, -36.0, y5, 9.6, PI / 2);
  addOfficePlant(f5Group, -35.8, y5, 15.8, 1.15);
  addOfficePlant(f5Group, -20.0, y5, 15.8, 1.15);
  addOfficePlant(f5Group, -20.0, y5, 7.6, 1.0);
  addRoomSign(f5Group, "TẦNG 5 · HĐQT & SKY LOUNGE", cx, y5 + 2.95, 15.8, "#7047EB", 4.2);

  kit.batch(f1Group);
  kit.batch(f2Group);
  kit.batch(f3Group);
  kit.batch(f4Group);
  kit.batch(f5Group);

  function setVisibleFloors(vis) {
    if (!vis) return;
    f1Group.visible = !!vis.f1;
    f2Group.visible = !!vis.f2;
    f3Group.visible = !!vis.f3;
    f4Group.visible = !!vis.f4;
    f5Group.visible = !!vis.f5;
  }

  function setFloorFilter(mode) {
    if (mode === "f1") setVisibleFloors({ f1: true, f2: false, f3: false, f4: false, f5: false });
    else if (mode === "f2") setVisibleFloors({ f1: true, f2: true, f3: false, f4: false, f5: false });
    else if (mode === "f3") setVisibleFloors({ f1: true, f2: true, f3: true, f4: false, f5: false });
    else if (mode === "f4") setVisibleFloors({ f1: true, f2: true, f3: true, f4: true, f5: false });
    else if (mode === "f5" || mode === "split") setVisibleFloors({ f1: true, f2: true, f3: true, f4: true, f5: true });
    else setVisibleFloors({ f1: true, f2: true, f3: true, f4: true, f5: true });
  }

  function setTowerVisible(on) {
    const v = !!on;
    f3Group.visible = v;
    f4Group.visible = v;
    f5Group.visible = v;
  }

  function update(dt, actors, floorLifts = null, showInnerLabels = false, meetingInfo = null, state = null, simTime = 0) {
    const lifts =
      typeof floorLifts === "number"
        ? { f2: floorLifts, f3: 0, f4: 0, f5: 0 }
        : floorLifts || { f2: 0, f3: 0, f4: 0, f5: 0 };
    f2Group.position.y = lifts.f2 || 0;
    f3Group.position.y = lifts.f3 || 0;
    f4Group.position.y = lifts.f4 || 0;
    f5Group.position.y = lifts.f5 || 0;
    for (const s of roomSignList) s.visible = showInnerLabels;

    // Bật ánh sáng Spotlight Sân khấu VIP & cập nhật slide Phòng Họp theo thời gian thực khi đang họp!
    const meetingOn = !!meetingInfo?.active;
    projectorBeam.visible = meetingOn;
    if (meetingOn) {
      beamMat.opacity = 0.048 + 0.018 * Math.sin(simTime * 3.2);
      meetScreenMat.emissiveIntensity = 0.72;
    } else {
      meetScreenMat.emissiveIntensity = 0.34;
    }
    redrawMeetingScreen(meetingInfo, state, simTime);

    let near = false;
    for (const emp of actors) {
      if (Math.hypot(emp.actor.position.x - cx, emp.actor.position.z - a.z2) < 4.5) {
        near = true;
        break;
      }
    }
    doorOpen += ((near ? 1 : 0) - doorOpen) * Math.min(1, dt * 4.5);
    const shift = leafW / 2 + 0.02 + doorOpen * 1.9;
    doorL.position.x = -shift;
    doorR.position.x = shift;
  }

  return { f1Group, f2Group, f3Group, f4Group, f5Group, clickables, setFloorFilter, setVisibleFloors, setTowerVisible, update };
}
