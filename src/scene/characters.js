import * as T from "three";
import { astar } from "../navigation.ts";
import { startBlink, tickBlink } from "../blink.ts";
import {
  CREW_DATA,
  NAV_GRID,
  PALETTE,
  PI,
  WORLD_BOUNDS,
  gridToWorld,
  worldToGrid,
} from "./constants.js";
import { done } from "../model.js";

// Nhiệm vụ người dùng có thể giao trực tiếp cho nhân viên từ giao diện 3D
export const ASSIGNABLE_TASKS = {
  desk: {
    label: "Làm việc tại bàn chuyên môn",
    getSpot: (cfg) => cfg.workPoints[0],
  },
  meeting: {
    label: "Họp nhóm tại Phòng Họp",
    getSpot: (cfg) => ({
      x: -9.5 + (cfg.id % 4) * 1.0,
      z: cfg.id % 2 === 0 ? -7.0 : -10.0,
      action: "meeting",
      facing: cfg.id % 2 === 0 ? PI : 0,
      label: "Đang họp nhóm tại Phòng Họp",
    }),
  },
  factory: {
    label: "Kiểm tra dây chuyền Nhà máy",
    getSpot: (cfg) => ({
      x: 5.2 + (cfg.id % 4) * 1.2,
      z: 1.4,
      action: "inspect",
      facing: PI,
      label: "Kiểm tra tiến độ dây chuyền sản xuất",
    }),
  },
  warehouse: {
    label: "Kiểm kê tồn kho tại Kho hàng",
    getSpot: (cfg) => ({
      x: 13.0 + (cfg.id % 3) * 0.95,
      z: -3.2 + (cfg.id % 2) * 1.1,
      action: "document",
      facing: PI,
      label: "Kiểm kê số lượng thùng thực tế tại kho",
    }),
  },
  lounge: {
    label: "Nghỉ giải lao uống nước NovaPop",
    getSpot: (cfg) => ({
      x: -5.4 + (cfg.id % 4) * 1.3,
      z: 3.9,
      action: "drink",
      facing: PI,
      label: "Nghỉ giải lao uống nước NovaPop tại Lounge",
    }),
  },
};

// Giai đoạn 2: Xây dựng 12 nhân vật Cartoon Voxel 3D có cá tính riêng, hoạt ảnh phong phú & tìm đường A* tránh va chạm.
export function buildCharacters(world, kit, obstacles) {
  // 1. DỰNG LƯỚI TÌM ĐƯỜNG A* (114 x 78 ô)
  const { cols, rows, cellSize } = NAV_GRID;
  const grid = new Uint8Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [wx, wz] = gridToWorld((c + 0.5) * cellSize, (r + 0.5) * cellSize);
      const outOfBounds =
        wx < WORLD_BOUNDS.minX + 1.2 ||
        wx > WORLD_BOUNDS.maxX - 1.2 ||
        wz < WORLD_BOUNDS.minZ + 1.3 ||
        wz > 6.1;
      const blocked =
        outOfBounds ||
        obstacles.some(
          ([x1, x2, z1, z2]) =>
            wx > x1 - 0.24 && wx < x2 + 0.24 && wz > z1 - 0.24 && wz < z2 + 0.24,
        );
      if (blocked) grid[r * cols + c] = 1;
    }
  }

  function isWalkable(wx, wz) {
    const [gx, gz] = worldToGrid(wx, wz);
    const c = Math.floor(gx / cellSize);
    const r = Math.floor(gz / cellSize);
    if (c < 0 || c >= cols || r < 0 || r >= rows) return false;
    return grid[r * cols + c] === 0;
  }

  function findPath(sx, sz, tx, tz) {
    const [gsx, gsz] = worldToGrid(sx, sz);
    const [gtx, gtz] = worldToGrid(tx, tz);
    return astar(gsx, gsz, gtx, gtz, grid, cols, rows, cellSize).map((pt) =>
      gridToWorld(pt.x, pt.y),
    );
  }

  // 2. DỰNG MÔ HÌNH CARTOON VOXEL 3D CHO 12 NHÂN VIÊN
  const actors = [];
  const clickables = [];

  CREW_DATA.forEach((cfg) => {
    const startPt = cfg.workPoints[0];
    const actor = kit.group(world, startPt.x, 0, startPt.z);
    actor.rotation.y = startPt.facing ?? 0;

    kit.shade(actor, 0, 0, 1.18, 0.86);

    const body = kit.group(actor);
    const torso = kit.group(body);

    // Thân áo đồng phục bo tròn + cổ áo sơ mi + logo NovaPop mini + dây thẻ nhân viên
    kit.block(torso, 0, 0.72, 0, 0.48, 0.52, 0.32, cfg.uniform, 0.065);
    // Viền vai / điểm nhấn màu phòng ban
    kit.block(torso, 0, 0.94, 0, 0.5, 0.09, 0.33, cfg.accent, 0.03);
    // Cổ áo & cổ
    kit.block(torso, 0, 0.97, 0.01, 0.24, 0.12, 0.23, PALETTE.whiteBlue, 0.025);
    kit.block(torso, 0, 1.02, 0, 0.2, 0.11, 0.2, cfg.skin, 0.025);
    // Logo NovaPop mini bên ngực trái
    kit.block(torso, -0.11, 0.82, 0.165, 0.11, 0.11, 0.02, PALETTE.navy, 0.02);
    kit.block(torso, -0.11, 0.82, 0.178, 0.055, 0.055, 0.012, PALETTE.cyan, 0.01);
    // Thẻ nhân viên & dây đeo lanyard trước ngực
    kit.block(torso, 0.09, 0.88, 0.162, 0.025, 0.16, 0.014, cfg.accent);
    kit.block(torso, 0.09, 0.74, 0.17, 0.11, 0.135, 0.02, PALETTE.white, 0.012);
    kit.block(torso, 0.09, 0.77, 0.184, 0.075, 0.032, 0.01, cfg.uniform);
    kit.block(torso, 0.09, 0.71, 0.184, 0.07, 0.022, 0.01, PALETTE.navyLight);
    // Thắt lưng gọn gàng
    kit.block(torso, 0, 0.48, 0, 0.49, 0.065, 0.33, PALETTE.navy, 0.02);

    // Đầu Cartoon Voxel 3D dễ thương
    const head = kit.group(body, 0, 1.29, 0);
    kit.block(head, 0, 0, 0, 0.64, 0.59, 0.57, cfg.skin, 0.1);
    // Tai 2 bên, má hồng, mũi nhỏ & miệng cười
    for (const s of [-1, 1]) {
      kit.block(head, s * 0.325, -0.03, 0, 0.08, 0.15, 0.13, cfg.skin, 0.03);
      kit.block(head, s * 0.22, -0.095, 0.282, 0.09, 0.038, 0.015, 0xf28482, 0.01);
      // Lông mày
      kit.block(head, s * 0.135, 0.095, 0.285, 0.105, 0.025, 0.015, cfg.hairColor, 0.008);
    }
    kit.block(head, 0, -0.055, 0.295, 0.05, 0.04, 0.035, cfg.skin, 0.015);
    kit.block(head, 0, -0.145, 0.288, 0.11, 0.028, 0.02, 0xa84a55, 0.01);

    // Kính cận cho nhân vật có glasses
    if (cfg.glasses) {
      for (const s of [-1, 1]) {
        kit.block(head, s * 0.135, -0.005, 0.302, 0.165, 0.12, 0.022, PALETTE.navy, 0.018);
        kit.block(head, s * 0.135, -0.005, 0.308, 0.12, 0.075, 0.016, 0xc9f1ff, 0.01);
      }
      kit.block(head, 0, 0.01, 0.305, 0.08, 0.02, 0.02, PALETTE.navy);
    }

    // Kiểu tóc riêng biệt theo cá tính
    const hCol = cfg.hairColor;
    kit.block(head, 0, 0.255, -0.02, 0.71, 0.18, 0.64, hCol, 0.07);
    kit.block(head, 0, 0.07, -0.23, 0.69, 0.42, 0.2, hCol, 0.05);
    kit.block(head, -0.295, 0.11, 0.02, 0.11, 0.25, 0.46, hCol, 0.04);
    kit.block(head, 0.295, 0.11, 0.02, 0.11, 0.25, 0.46, hCol, 0.04);

    if (cfg.hairStyle === "bun") {
      kit.block(head, -0.12, 0.19, 0.27, 0.35, 0.15, 0.1, hCol, 0.03);
      kit.sphere(head, 0, 0.37, -0.22, 0.18, hCol, 12);
      kit.tube(head, 0, 0.33, -0.19, 0.13, 0.04, cfg.accent);
    } else if (cfg.hairStyle === "ponytail") {
      kit.block(head, 0.1, 0.2, 0.27, 0.38, 0.14, 0.1, hCol, 0.03);
      kit.block(head, 0, 0.08, -0.4, 0.22, 0.36, 0.2, hCol, 0.08);
      kit.block(head, 0, 0.22, -0.34, 0.14, 0.07, 0.08, cfg.accent, 0.02);
    } else if (cfg.hairStyle === "bob") {
      kit.block(head, 0, 0.19, 0.27, 0.56, 0.13, 0.09, hCol, 0.03);
      kit.block(head, -0.31, -0.06, -0.02, 0.11, 0.32, 0.42, hCol, 0.04);
      kit.block(head, 0.31, -0.06, -0.02, 0.11, 0.32, 0.42, hCol, 0.04);
    } else if (cfg.hairStyle === "long") {
      kit.block(head, 0, 0.19, 0.27, 0.52, 0.13, 0.09, hCol, 0.03);
      kit.block(head, 0, -0.16, -0.26, 0.66, 0.4, 0.16, hCol, 0.05);
      kit.block(head, 0.24, 0.23, 0.24, 0.12, 0.06, 0.05, PALETTE.pink, 0.02);
    } else if (cfg.hairStyle === "spiky") {
      for (const sx of [-0.18, 0, 0.18]) {
        const sp = kit.block(head, sx, 0.36, 0.08, 0.16, 0.16, 0.2, hCol, 0.04);
        sp.rotation.z = sx * 0.6;
      }
    } else if (cfg.hairStyle === "wavy") {
      kit.block(head, -0.1, 0.23, 0.26, 0.36, 0.16, 0.14, hCol, 0.05);
      kit.block(head, 0.15, 0.28, 0.15, 0.24, 0.14, 0.22, hCol, 0.05);
    } else {
      // sidePart / short
      kit.block(head, -0.12, 0.2, 0.27, 0.38, 0.13, 0.1, hCol, 0.03);
    }

    // Mũ bảo hộ / mũ lưỡi trai cho nhân sự Nhà máy, Kho, Tài xế
    if (cfg.hat) {
      const hatCol =
        cfg.hat === "helmetWhite"
          ? PALETTE.white
          : cfg.hat === "helmetOrange"
            ? PALETTE.orange
            : cfg.hat === "cap"
              ? PALETTE.navyMid
              : 0x2563eb;
      kit.block(head, 0, 0.34, 0, 0.74, 0.17, 0.69, hatCol, 0.07);
      kit.block(head, 0, 0.27, 0.34, 0.66, 0.07, 0.28, hatCol, 0.025);
      kit.block(head, 0, 0.34, 0.35, 0.16, 0.07, 0.03, cfg.hat === "helmetWhite" ? PALETTE.cyan : PALETTE.white);
    }

    kit.batch(head);
    kit.batch(torso);

    // Đôi mắt lấp lánh (tách riêng khỏi batch để scaleY chớp mắt bằng blink.ts)
    const eyes = kit.group(head, 0, -0.008, 0.295);
    for (const s of [-1, 1]) {
      kit.block(eyes, s * 0.135, 0, 0, 0.068, 0.102, 0.03, PALETTE.navy, 0.015);
      kit.block(eyes, s * 0.135 + 0.014, 0.024, 0.018, 0.024, 0.028, 0.01, PALETTE.white);
    }
    kit.batch(eyes);

    // Tay và chân có khớp xoay tự nhiên
    const limbs = [-1, 1].map((side) => {
      const leg = kit.group(body, side * 0.135, 0.49, 0);
      const arm = kit.group(body, side * 0.315, 0.9, 0);

      kit.block(leg, 0, -0.18, 0, 0.2, 0.36, 0.23, 0x26355d, 0.03);
      kit.block(leg, 0, -0.41, 0.045, 0.21, 0.145, 0.31, PALETTE.navy, 0.04);
      kit.block(leg, 0, -0.46, 0.052, 0.22, 0.055, 0.32, PALETTE.whiteBlue, 0.018);

      kit.block(arm, 0, -0.1, 0, 0.17, 0.26, 0.22, cfg.uniform, 0.05);
      kit.block(arm, 0, -0.31, 0.01, 0.16, 0.21, 0.18, cfg.skin, 0.045);

      kit.batch(leg);
      kit.batch(arm);
      return { arm, leg, side };
    });

    // Phụ kiện cầm tay động (ẩn/hiện theo công việc đang làm!)
    const rightArm = limbs[1].arm;
    const leftArm = limbs[0].arm;

    // 1. Điện thoại di động
    const propPhone = kit.group(rightArm, 0, -0.38, 0.08);
    kit.block(propPhone, 0, 0, 0, 0.06, 0.14, 0.025, PALETTE.navy, 0.008);
    kit.block(propPhone, 0, 0, -0.015, 0.048, 0.11, 0.008, PALETTE.cyan);
    propPhone.visible = false;

    // 2. Tập tài liệu / bảng kẹp hồ sơ
    const propDoc = kit.group(leftArm, 0, -0.36, 0.14);
    kit.block(propDoc, 0, 0, 0, 0.24, 0.03, 0.3, PALETTE.whiteBlue, 0.008);
    kit.block(propDoc, 0, 0.02, -0.03, 0.16, 0.01, 0.03, cfg.accent);
    propDoc.visible = false;

    // 3. Lon nước NovaPop (khi nghỉ ngơi uống nước)
    const propDrink = kit.group(rightArm, 0, -0.38, 0.1);
    kit.tube(propDrink, 0, 0, 0, 0.048, 0.15, [PALETTE.violet, PALETTE.orange, PALETTE.green, PALETTE.pink][cfg.id % 4], 0.048, 12);
    kit.tube(propDrink, 0, 0.08, 0, 0.044, 0.018, kit.chromeMat);
    propDrink.visible = false;

    // 4. Thùng hàng NovaPop (khi thủ kho/tài xế bê thùng hàng!)
    const propBox = kit.group(body, 0, 0.82, 0.42);
    kit.block(propBox, 0, 0, 0, 0.48, 0.36, 0.4, 0xf2b576, 0.025);
    kit.block(propBox, 0.06, 0, 0.205, 0.22, 0.12, 0.012, PALETTE.violet);
    propBox.visible = false;

    // Vòng sáng neon công nghệ dưới chân (hiện khi bận xử lý đơn hoặc đang được chọn/theo dõi)
    const ringMat = new T.MeshBasicMaterial({
      color: cfg.accent,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const ring = new T.Mesh(new T.RingGeometry(0.42, 0.52, 28), ringMat);
    ring.rotation.x = -PI / 2;
    ring.position.y = 0.035;
    ring.visible = false;
    actor.add(ring);

    // Hitbox click tương tác
    const hit = new T.Mesh(
      new T.BoxGeometry(0.96, 1.85, 0.86),
      new T.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(0, 0.92, 0);
    hit.userData = {
      pickType: "actor",
      actorId: cfg.id,
      label: `${cfg.name} · ${cfg.role}`,
    };
    actor.add(hit);
    clickables.push(hit);

    actors.push({
      id: cfg.id,
      cfg,
      actor,
      body,
      head,
      eyes,
      limbs,
      ring,
      props: { phone: propPhone, doc: propDoc, drink: propDrink, box: propBox },
      blink: startBlink(),
      points: [],
      wpIndex: 0,
      currentSpot: startPt,
      customTask: null, // Nếu người dùng giao nhiệm vụ trực tiếp
      delay: 1.5 + (cfg.id % 5) * 0.65,
      phase: cfg.id * 0.75,
      taskProgress: 35 + ((cfg.id * 17) % 45),
      busy: false,
      stateLabel: "Đang làm việc",
      taskLabel: startPt.label,
      sitBlend: 0,
    });
  });

  // Giao nhiệm vụ trực tiếp từ bảng thông tin nhân viên
  function assignTask(actorId, taskKey) {
    const a = actors.find((x) => x.id === actorId);
    const task = ASSIGNABLE_TASKS[taskKey];
    if (!a || !task) return false;
    const spot = task.getSpot(a.cfg);
    a.customTask = { key: taskKey, spot, until: performance.now() + 26000 };
    a.currentSpot = spot;
    a.taskLabel = spot.label;
    a.taskProgress = 12;
    a.delay = 0;
    a.points = findPath(a.actor.position.x, a.actor.position.z, spot.x, spot.z);
    return true;
  }

  // Lấy thông tin trực tiếp của 1 nhân viên (gắn với dữ liệu hệ thống thật!)
  function getActorInfo(actorId, state, activeOrder) {
    const a = actors.find((x) => x.id === actorId);
    if (!a) return null;
    const deliveredCount = state ? done(state).length : 6;
    const kpi = Math.min(100, a.cfg.kpiBase + Math.min(4, Math.floor((deliveredCount - 6) * 0.8)));
    const orderActive = activeOrder && a.cfg.stages.includes(activeOrder.stage);
    return {
      id: a.id,
      name: a.cfg.name,
      role: a.cfg.role,
      dept: a.cfg.dept,
      room: a.cfg.room,
      job: a.cfg.job,
      status: orderActive
        ? `Đang xử lý đơn ${activeOrder.id}`
        : a.points.length
          ? "Đang di chuyển"
          : a.stateLabel,
      task: orderActive ? `${a.taskLabel} (${activeOrder.id})` : a.taskLabel,
      progress: Math.round(a.taskProgress),
      kpi,
      busy: a.busy || !!a.customTask,
    };
  }

  // 3. CẬP NHẬT CHUYỂN ĐỘNG & HOẠT ẢNH THEO DELTA TIME
  function update(dt, time, order, highlightedActorId = null) {
    const now = performance.now();
    const stage = order?.stage || 0;
    const stageActors = {
      1: [0, 2],
      2: [1, 2, 5],
      3: [3, 4],
      4: [5, 6],
      5: [6],
    }[stage] || [];

    for (const a of actors) {
      // Xử lý tài xế Nguyễn Văn Minh (id = 6) lên xe khi xe tải xuất phát (stage === 5)
      if (a.id === 6 && stage === 5) {
        a.actor.visible = false;
        a.busy = true;
        a.stateLabel = "Đang lái xe tải giao hàng";
        a.taskLabel = `Lái xe giao đơn ${order.id}`;
        a.taskProgress = Math.min(100, Math.round((order.elapsed / 7) * 100));
        continue;
      } else if (!a.actor.visible) {
        a.actor.visible = true;
      }

      const orderBusy = stageActors.includes(a.id);
      if (a.customTask && now > a.customTask.until) {
        a.customTask = null;
      }

      // Khi đơn hàng bước vào giai đoạn nhân viên này phụ trách -> di chuyển ngay tới điểm làm việc chính
      if (orderBusy && !a.busy) {
        a.customTask = null;
        a.wpIndex = 0;
        const spot = a.cfg.workPoints[0];
        a.currentSpot = spot;
        a.taskLabel = spot.label;
        a.points = findPath(a.actor.position.x, a.actor.position.z, spot.x, spot.z);
        a.delay = 0;
      }
      a.busy = orderBusy;

      // Vòng sáng dưới chân
      const showRing = orderBusy || !!a.customTask || highlightedActorId === a.id;
      a.ring.visible = showRing;
      if (showRing) {
        a.ring.scale.setScalar(1 + 0.1 * Math.sin(time * 5.2 + a.id));
      }

      // Lên lịch chuyển điểm công việc / nghỉ ngơi có mục đích
      a.delay -= dt;
      if (!a.points.length && a.delay <= 0 && dt > 0 && !a.customTask) {
        // Nếu đang bận đơn hàng thì ưu tiên qua lại giữa 2 điểm chuyên môn đầu tiên
        const maxWp = orderBusy ? Math.min(2, a.cfg.workPoints.length) : a.cfg.workPoints.length;
        a.wpIndex = (a.wpIndex + 1) % maxWp;
        const nextSpot = a.cfg.workPoints[a.wpIndex];
        a.currentSpot = nextSpot;
        a.taskLabel = nextSpot.label;
        a.taskProgress = 10;
        a.points = findPath(a.actor.position.x, a.actor.position.z, nextSpot.x, nextSpot.z);
        a.delay = 1.0;
      }

      const pos = a.actor.position;
      const walking = a.points.length > 0;
      let moveStep = 0;

      if (walking) {
        const [tx, tz] = a.points[0];
        const dx = tx - pos.x;
        const dz = tz - pos.z;
        const dist = Math.hypot(dx, dz);
        const walkSpeed = orderBusy || a.customTask ? 2.35 : 1.48;
        moveStep = Math.min(dist, walkSpeed * dt);

        if (dist > 0.001) {
          let nx = pos.x + (dx / dist) * moveStep;
          let nz = pos.z + (dz / dist) * moveStep;

          // Lực tách nhẹ tránh đi xuyên qua đồng nghiệp (Agent Separation)
          let sepX = 0;
          let sepZ = 0;
          for (const other of actors) {
            if (other.id === a.id || !other.actor.visible) continue;
            const ox = pos.x - other.actor.position.x;
            const oz = pos.z - other.actor.position.z;
            const od = Math.hypot(ox, oz);
            if (od > 0.001 && od < 0.88) {
              const push = ((0.88 - od) / 0.88) * 0.9 * dt;
              sepX += (ox / od) * push;
              sepZ += (oz / od) * push;
            }
          }
          if ((sepX || sepZ) && isWalkable(nx + sepX, nz + sepZ)) {
            nx += sepX;
            nz += sepZ;
          }

          pos.x = nx;
          pos.z = nz;

          // Xoay thân mềm theo hướng đi
          const targetAngle = Math.atan2(dx, dz);
          const diff = targetAngle - a.actor.rotation.y;
          a.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 10);
        }

        if (dist < 0.06 || moveStep >= dist) {
          a.points.shift();
          if (!a.points.length) {
            a.delay = orderBusy ? 2.4 : 4.2 + ((a.id + a.wpIndex) % 3) * 1.4;
          }
        }
        a.phase += moveStep * 7.2;
        a.stateLabel = "Đang di chuyển";
        a.taskProgress = Math.min(96, a.taskProgress + dt * 4);
      } else {
        // Đã tới nơi -> xoay về hướng nhìn tự nhiên của công việc
        const wantYaw = a.currentSpot?.facing ?? 0;
        const diff = wantYaw - a.actor.rotation.y;
        a.actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 6);
        a.taskProgress = Math.min(100, a.taskProgress + dt * (orderBusy ? 14 : 6.5));
      }

      // Xác định hoạt ảnh theo hành động hiện tại
      const action = walking ? "walk" : a.currentSpot?.action || "idle";
      const isSitting = !walking && (action === "type" || (action === "meeting" && a.cfg.deskSeat));
      a.sitBlend += ((isSitting ? 1 : 0) - a.sitBlend) * Math.min(1, dt * 7);

      // Hiện phụ kiện cầm tay phù hợp
      a.props.phone.visible = !walking && action === "phone";
      a.props.doc.visible = !walking && (action === "document" || action === "meeting" || action === "inspect");
      a.props.drink.visible = !walking && action === "drink";
      a.props.box.visible = action === "carry" || (walking && a.currentSpot?.action === "carry");

      // Cập nhật nhãn trạng thái tiếng Việt
      if (!walking) {
        a.stateLabel =
          {
            type: "Đang làm việc trên máy tính",
            phone: "Đang gọi điện trao đổi",
            meeting: "Đang họp nhóm",
            document: "Đang trao đổi hồ sơ",
            drink: "Đang nghỉ ngơi uống nước",
            operate: "Đang vận hành máy móc",
            inspect: "Đang kiểm tra giám sát",
            carry: "Đang vận chuyển thùng hàng",
          }[action] || "Đang trực tại vị trí";
      }

      // Chớp mắt độc lập (Pixel Agents blink.ts)
      if (dt > 0) {
        a.eyes.scale.y = tickBlink(a.blink, dt, orderBusy || action === "type") ? 0.08 : 1;
      }

      const gait = walking ? Math.sin(a.phase) : 0;
      const sitDrop = -0.22 * a.sitBlend;
      a.body.position.y = sitDrop + (walking ? Math.abs(gait) * 0.05 : 0.012 * Math.sin(2.4 * time + a.id));

      // Quay đầu quan sát tự nhiên
      if (walking) {
        a.head.rotation.y += (0 - a.head.rotation.y) * Math.min(1, dt * 6);
        a.head.rotation.z = 0;
      } else if (action === "phone") {
        a.head.rotation.y = 0.16 * Math.sin(time * 2.2 + a.id);
        a.head.rotation.z = -0.14;
      } else if (action === "type") {
        a.head.rotation.y = 0.14 * Math.sin(time * 1.4 + a.id);
        a.head.rotation.z = 0;
      } else {
        a.head.rotation.y = 0.28 * Math.sin(time * 1.6 + a.id);
        a.head.rotation.z = 0;
      }

      // Khớp tay chân theo từng hành động
      const [left, right] = a.limbs;
      if (walking) {
        if (a.props.box.visible) {
          // Bê thùng hàng khi đi bộ
          left.arm.rotation.set(-1.15, 0.22, 0);
          right.arm.rotation.set(-1.15, -0.22, 0);
        } else {
          left.arm.rotation.set(gait * 0.56, 0, 0);
          right.arm.rotation.set(-gait * 0.56, 0, 0);
        }
        left.leg.rotation.x = -gait * 0.52;
        right.leg.rotation.x = gait * 0.52;
      } else {
        // Chân khi ngồi gập về phía trước, khi đứng thẳng tự nhiên
        left.leg.rotation.x = -1.25 * a.sitBlend;
        right.leg.rotation.x = -1.25 * a.sitBlend;

        if (action === "type") {
          // Gõ bàn phím nhịp nhàng
          left.arm.rotation.set(-1.05 + 0.12 * Math.sin(time * 14 + a.id), 0.15, 0);
          right.arm.rotation.set(-1.05 + 0.12 * Math.cos(time * 14 + a.id), -0.15, 0);
        } else if (action === "phone") {
          // Cầm điện thoại lên tai
          left.arm.rotation.set(-0.15, 0, 0.08);
          right.arm.rotation.set(-2.05, -0.25, -0.25);
        } else if (action === "drink") {
          // Nâng lon nước uống định kỳ
          const sip = Math.max(0, Math.sin(time * 1.6 + a.id));
          left.arm.rotation.set(-0.12, 0, 0);
          right.arm.rotation.set(-0.8 - sip * 0.95, -0.2, -0.1);
        } else if (action === "carry") {
          left.arm.rotation.set(-1.18, 0.24, 0);
          right.arm.rotation.set(-1.18, -0.24, 0);
        } else if (action === "operate") {
          // Vận hành máy móc trên dây chuyền
          left.arm.rotation.set(-0.95 + 0.2 * Math.sin(time * 7 + a.id), 0.1, 0);
          right.arm.rotation.set(-0.95 + 0.2 * Math.cos(time * 7 + a.id), -0.1, 0);
        } else if (action === "document" || action === "meeting" || action === "inspect") {
          // Cầm hồ sơ & cử chỉ trao đổi
          left.arm.rotation.set(-0.92, 0.18, 0);
          right.arm.rotation.set(-0.55 + 0.28 * Math.sin(time * 3.8 + a.id), -0.12, -0.08);
        } else {
          left.arm.rotation.set(-0.08, 0, 0);
          right.arm.rotation.set(-0.08, 0, 0);
        }
      }
    }
  }

  return {
    actors,
    clickables,
    assignTask,
    getActorInfo,
    getActorPosition: (id) => actors.find((x) => x.id === id)?.actor.position.clone() || null,
    update,
  };
}
