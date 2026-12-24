import * as T from "three";
import { PALETTE, PI } from "./campus.js";
import { products } from "../model.js";

// Tọa độ X mặt tiền của 4 Đại lý thật trên Phố Nhà ống Việt Nam (Z = +55) khớp với city.js & model.js!
export const CLIENT_SHOP_X = [-54, -21, 1, 34];

// Đội 4 xe tải NovaPop tại Khu E (Trung tâm Vận chuyển & Logistics):
// - Khi có đơn giao hàng (stage === 5), xe chính 65C-150.26 chạy từ Dock 01 -> Trục Đông -> vòng ngoài Bùng binh ->
//   qua Barrier Cổng Logistics -> rẽ ra Đại lộ Thành phố VN -> dừng ĐÚNG trước cửa hàng Đại lý của đơn hàng đó!
// - Nâng cấp: Vệt đường GPS 3D phát sáng, thùng hàng đổi đúng màu hương vị đơn hàng, xi-nhan, đèn phanh,
//   luồng đèn pha ban đêm, tài xế ngồi cabin & xuất góc lái/tốc độ cho Camera Theo đuôi (Chase) & Cabin Tài xế (Dashcam)!
export function buildVehicles(world, kit) {
  const clickables = [];
  let isNightNow = false;

  function createTruck({ plate, x, z, rotY = 0, primary = false }) {
    const root = kit.group(world, x, 0.08, z);
    root.rotation.y = rotY;
    kit.shade(root, 0, 0, 3.4, 8.6, 0.02);

    const staticBody = kit.group(root);
    kit.block(staticBody, 0, 0.8, -0.2, 2.35, 0.42, 7.6, PALETTE.navy, 0.1);
    // Vỏ thùng xe có khoang rỗng phía sau để khi mở 2 cánh cửa nhìn thấy rõ kiện hàng NovaPop bên trong!
    kit.block(staticBody, 0, 2.05, -1.25, 2.45, 2.45, 5.2, PALETTE.violet, 0.14);

    for (const s of [-1, 1]) {
      const side = kit.makeSign(root, "NovaPop", s * 1.25, 2.1, -1.25, 4.7, 1.28, {
        bg: "#5b21b6",
        fg: "#FFFFFF",
        accent: "#00D9FF",
        sub: "GIAO HÀNG NHANH · " + plate,
        italic: true,
        rotY: s > 0 ? PI / 2 : -PI / 2,
      });
      side.userData.exempt = true;
      kit.block(staticBody, s * 1.24, 1.05, -1.25, 0.06, 0.12, 5.1, PALETTE.cyan);
    }

    // Cabin xe tải & tài xế ngồi trong buồng lái kính
    kit.block(staticBody, 0, 1.25, 2.55, 2.32, 1.05, 2.05, 0x06b6d4, 0.16);
    kit.block(staticBody, 0, 2.2, 2.45, 2.22, 1.18, 1.78, PALETTE.cyan, 0.15);
    kit.block(staticBody, 0, 2.24, 2.48, 2.26, 0.72, 1.84, 0x1c3a5e, 0.09);
    kit.block(staticBody, 0, 2.8, 2.45, 2.34, 0.22, 1.95, PALETTE.white, 0.08);
    kit.block(staticBody, 0, 0.78, 3.65, 2.38, 0.28, 0.22, PALETTE.white, 0.05);
    kit.makeSign(root, plate, 0, 0.78, 3.78, 1.1, 0.28, {
      bg: "#FFFFFF",
      fg: "#121A35",
      accent: "#121A35",
      glow: false,
    });

    // Kiện hàng nước giải khát NovaPop xếp ngay cửa sau thùng (hiện rõ khi mở cửa tại Dock 01 & cửa Đại lý!)
    let cargoGroup = null;
    let cargoMat = null;
    if (primary) {
      cargoGroup = kit.group(root, 0, 1.05, -3.52);
      cargoMat = new T.MeshStandardMaterial({
        color: PALETTE.violet,
        roughness: 0.48,
        metalness: 0.08,
      });
      // Pallet gỗ đáy
      const pal = new T.Mesh(new T.BoxGeometry(1.9, 0.14, 0.8), kit.mat(PALETTE.woodWarm));
      pal.position.set(0, 0.07, 0);
      cargoGroup.add(pal);
      const boxGeo = new T.BoxGeometry(0.56, 0.42, 0.56);
      for (let row = 0; row < 3; row++) {
        for (const cx of [-0.6, 0, 0.6]) {
          const crate = new T.Mesh(boxGeo, cargoMat);
          crate.position.set(cx, 0.36 + row * 0.44, 0);
          cargoGroup.add(crate);
        }
      }
    }

    // Đèn pha trước + Luồng sáng đèn pha ban đêm + Đèn phanh đỏ + Xi-nhan vàng
    const blinkers = [];
    const brakeLights = [];
    const headBeams = [];
    const beamMat = new T.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.16,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const blinkerMat = new T.MeshBasicMaterial({ color: 0xffb703 });
    const brakeMat = new T.MeshBasicMaterial({ color: 0xff2a3b });

    for (const s of [-1, 1]) {
      kit.block(root, s * 0.82, 1.25, 3.6, 0.44, 0.22, 0.08, kit.ledWarm, 0.02, {
        castShadow: false,
        exempt: true,
      });
      // Xi-nhan trước & sau
      const fBlink = new T.Mesh(new T.BoxGeometry(0.24, 0.18, 0.1), blinkerMat);
      fBlink.position.set(s * 1.12, 1.24, 3.58);
      fBlink.visible = false;
      root.add(fBlink);
      const rBlink = new T.Mesh(new T.BoxGeometry(0.26, 0.2, 0.1), blinkerMat);
      rBlink.position.set(s * 1.06, 0.88, -4.04);
      rBlink.visible = false;
      root.add(rBlink);
      blinkers.push(fBlink, rBlink);

      // Đèn phanh hậu
      const brk = new T.Mesh(new T.BoxGeometry(0.46, 0.24, 0.1), brakeMat);
      brk.position.set(s * 0.72, 0.88, -4.04);
      brk.visible = false;
      root.add(brk);
      brakeLights.push(brk);

      kit.block(staticBody, s * 0.72, 0.88, -4.02, 0.42, 0.22, 0.08, PALETTE.red);

      if (primary) {
        const cone = new T.Mesh(new T.ConeGeometry(1.45, 7.5, 14, 1, true), beamMat);
        cone.rotation.x = -PI / 2;
        cone.position.set(s * 0.78, 0.92, 7.3);
        cone.visible = false;
        cone.userData.noAO = true;
        root.add(cone);
        headBeams.push(cone);
      }
    }

    kit.batch(staticBody);

    const makeRearDoor = (side) => {
      const p = kit.group(root, side * 1.18, 2.05, -3.96);
      kit.block(p, -side * 0.56, 0, 0, 1.1, 2.28, 0.1, 0x5d2ec4, 0.03);
      kit.block(p, -side * 0.96, 0, -0.06, 0.06, 0.75, 0.06, kit.chromeMat);
      return p;
    };
    const doorL = makeRearDoor(-1);
    const doorR = makeRearDoor(1);

    const wheels = [];
    for (const wz of [2.5, -1.8, -2.9]) {
      for (const s of [-1, 1]) {
        const wg = kit.group(root, s * 1.12, 0.48, wz);
        const tire = kit.tube(wg, 0, 0, 0, 0.48, 0.26, 0x1a2238, 0.48, 14);
        tire.rotation.z = PI / 2;
        const rim = kit.tube(wg, s * 0.14, 0, 0, 0.24, 0.04, PALETTE.ice, 0.24, 10);
        rim.rotation.z = PI / 2;
        kit.block(wg, s * 0.16, 0, 0, 0.02, 0.36, 0.07, PALETTE.navy);
        kit.block(wg, s * 0.16, 0, 0, 0.02, 0.07, 0.36, PALETTE.navy);
        wheels.push(wg);
      }
    }

    const hit = new T.Mesh(
      new T.BoxGeometry(3.0, 3.4, 8.2),
      new T.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(0, 1.7, -0.2);
    hit.userData = {
      pickType: "truck",
      plate,
      label: `Xe tải NovaPop · ${plate}`,
    };
    root.add(hit);
    clickables.push(hit);

    return {
      root,
      doorL,
      doorR,
      wheels,
      wheelAngle: 0,
      plate,
      primary,
      cargoGroup,
      cargoMat,
      blinkers,
      brakeLights,
      headBeams,
    };
  }

  const mainTruck = createTruck({ plate: "65C-150.26", x: 43.2, z: -17.0, rotY: PI / 2, primary: true });
  createTruck({ plate: "65C-150.28", x: 43.2, z: -23.0, rotY: PI / 2 });
  createTruck({ plate: "65C-150.31", x: 43.2, z: -29.0, rotY: PI / 2 });
  createTruck({ plate: "65C-150.35", x: 52.8, z: -2.0, rotY: 0 });

  // Cột tín hiệu giao hàng sáng cyan trên cửa hàng Đại lý đích trong lúc chuẩn bị & giao hàng!
  const deliveryPin = kit.group(world, -54, 0, 64);
  const pinMat = new T.MeshBasicMaterial({
    color: PALETTE.cyan,
    transparent: true,
    opacity: 0.72,
    side: T.DoubleSide,
  });
  const pinRing = new T.Mesh(new T.RingGeometry(2.6, 3.4, 28), pinMat);
  pinRing.rotation.x = -PI / 2;
  pinRing.position.set(0, 0.15, -9.8);
  deliveryPin.add(pinRing);
  const pinBeam = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 18, 12), pinMat);
  pinBeam.position.set(0, 14, 0);
  deliveryPin.add(pinBeam);
  deliveryPin.visible = false;

  // Vệt đường dẫn GPS 3D phát sáng nối từ Dock 01 tới đúng cửa hàng Đại lý!
  const gpsMat = new T.MeshBasicMaterial({
    color: PALETTE.cyan,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  let gpsMesh = null;
  let gpsSlot = -1;

  // Xây đường cong giao hàng động dẫn tới đúng cửa hàng Đại lý (Minh Phát / Hồng Hà / An Nhiên / Tây Đô)!
  const routeCache = new Map();
  function getRouteForClient(clientIndex) {
    const slot = Math.abs(clientIndex || 0) % CLIENT_SHOP_X.length;
    if (!routeCache.has(slot)) {
      const targetX = CLIENT_SHOP_X[slot];
      const midX = (45 + targetX) / 2;
      const pts = [
        new T.Vector3(43.2, 0.08, -17.0), // Dock 01
        new T.Vector3(50.2, 0.08, -17.0),
        new T.Vector3(52.0, 0.08, -11.5),
        new T.Vector3(52.2, 0.08, 6.0),
        new T.Vector3(53.4, 0.08, 16.0), // Vòng ngoài Bùng binh
        new T.Vector3(51.4, 0.08, 25.0),
        new T.Vector3(46.2, 0.08, 34.5), // Qua Barrier Cổng Logistics
        new T.Vector3(46.0, -0.22, 44.6), // Nhập Đại lộ Thành phố
        new T.Vector3(midX, -0.22, 45.2), // Chạy trên làn hướng Tây
        new T.Vector3(targetX + 4.5, -0.22, 52.8), // Rẽ áp lề cửa hàng Đại lý đích!
        new T.Vector3(targetX, -0.22, 54.4), // Dừng ĐÚNG trước cửa hàng Đại lý!
      ];
      const curve = new T.CatmullRomCurve3(pts, false, "catmullrom", 0.22);
      const gpsPts = curve.getPoints(72).map((pt) => new T.Vector3(pt.x, pt.y + 0.14, pt.z));
      const gpsCurve = new T.CatmullRomCurve3(gpsPts);
      const gpsGeo = new T.TubeGeometry(gpsCurve, 72, 0.22, 6, false);
      routeCache.set(slot, {
        curve,
        gpsGeo,
        targetX,
        slot,
      });
    }
    return routeCache.get(slot);
  }

  let truckBack = 0;
  let priorStage = 0;
  let lastClient = 0;
  let lastSpeedKmh = 0;
  let lastProgressPct = 0;
  const prevPos = mainTruck.root.position.clone();

  function setNight(on) {
    isNightNow = !!on;
  }

  function update(dt, order) {
    const stage = order?.stage || 0;
    if (order && Number.isInteger(order.client)) lastClient = order.client;
    const { curve, gpsGeo, targetX, slot } = getRouteForClient(lastClient);
    const p = order && stage === 5 ? Math.min(order.elapsed / 7, 1) : 0;

    // Đổi màu kiện nước trong thùng xe đúng màu hương vị sản phẩm của đơn hàng!
    if (mainTruck.cargoMat && order && products[order.sku]) {
      mainTruck.cargoMat.color.set(products[order.sku].color);
    }

    // Hiện vệt đường dẫn GPS 3D phát sáng & cột mốc khi đang bốc hàng (stage 4) hoặc đang giao hàng (stage 5)!
    const showGps = stage === 4 || stage === 5;
    if (showGps && gpsSlot !== slot) {
      if (gpsMesh) world.remove(gpsMesh);
      gpsMesh = new T.Mesh(gpsGeo, gpsMat);
      gpsMesh.userData.noAO = true;
      world.add(gpsMesh);
      gpsSlot = slot;
    }
    if (gpsMesh) {
      gpsMesh.visible = showGps;
      if (showGps) {
        gpsMat.opacity = 0.42 + 0.2 * Math.sin(performance.now() * 0.006);
      }
    }

    // Hiển thị beacon giao hàng trên cửa hàng Đại lý đích khi chuẩn bị & đang giao!
    deliveryPin.visible = showGps;
    if (showGps) {
      deliveryPin.position.set(targetX, 0, 64);
      const pulse = 1 + 0.18 * Math.sin(performance.now() * 0.008);
      pinRing.scale.setScalar(pulse);
    }

    // Cửa thùng mở khi bốc hàng tại Dock 01 (stage === 4) hoặc lúc dừng giao tại cửa hàng Đại lý (p > 0.85)
    const doorGoal = stage === 4 || (stage === 5 && p > 0.85) ? 1.85 : 0;
    mainTruck.doorL.rotation.y += (-doorGoal - mainTruck.doorL.rotation.y) * Math.min(1, dt * 6);
    mainTruck.doorR.rotation.y += (doorGoal - mainTruck.doorR.rotation.y) * Math.min(1, dt * 6);

    // Kiện hàng trượt nhẹ ra ngoài khi đang dỡ hàng tại cửa Đại lý!
    if (mainTruck.cargoGroup) {
      const cargoVisible = stage >= 4 && stage <= 5;
      mainTruck.cargoGroup.visible = cargoVisible;
      if (cargoVisible) {
        const unloadSlide = stage === 5 && p > 0.86 ? -0.45 * Math.min(1, (p - 0.86) / 0.12) : 0;
        mainTruck.cargoGroup.position.z = -3.46 + unloadSlide;
      }
    }

    if (priorStage === 5 && stage !== 5) truckBack = 1;
    truckBack = Math.max(0, truckBack - dt / 6.5);

    // Ở đoạn cuối stage 5 (p từ 0.84 -> 1.0) xe dừng êm trước cửa Đại lý để dỡ thùng hàng
    const travelP = stage === 5 ? Math.min(1, p / 0.84) : truckBack;
    lastProgressPct = stage === 5 ? Math.round(travelP * 100) : truckBack > 0.02 ? Math.round((1 - truckBack) * 100) : 0;

    if (travelP > 0.001) {
      const pos = curve.getPointAt(Math.min(1, Math.max(0, travelP)));
      const tan = curve.getTangentAt(Math.min(1, Math.max(0, travelP)));
      mainTruck.root.position.copy(pos);
      const dirSign = stage === 5 ? 1 : -1;
      const targetYaw = Math.atan2(tan.x * dirSign, tan.z * dirSign);
      const diff = targetYaw - mainTruck.root.rotation.y;
      mainTruck.root.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 8);
    } else {
      mainTruck.root.position.set(43.2, 0.08, -17.0);
      const diff = PI / 2 - mainTruck.root.rotation.y;
      mainTruck.root.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 6);
    }

    const distMoved = mainTruck.root.position.distanceTo(prevPos);
    prevPos.copy(mainTruck.root.position);
    if (distMoved > 0.0005) {
      mainTruck.wheelAngle += distMoved / 0.48;
      for (const wg of mainTruck.wheels) wg.rotation.x = mainTruck.wheelAngle;
      const rawSpeed = dt > 0.0001 ? (distMoved / dt) * 1.95 : 0;
      lastSpeedKmh += (Math.min(52, Math.max(12, rawSpeed)) - lastSpeedKmh) * Math.min(1, dt * 6);
    } else {
      lastSpeedKmh += (0 - lastSpeedKmh) * Math.min(1, dt * 8);
    }

    // Xi-nhan nhấp nháy lúc bốc hàng, dừng đỗ giao hàng hoặc khi vào cua; đèn phanh đỏ lúc giảm tốc; đèn pha sáng ban đêm!
    const blinkOn = Math.floor(performance.now() / 360) % 2 === 0;
    const showHazard = stage === 4 || (stage === 5 && p > 0.78);
    for (const b of mainTruck.blinkers) b.visible = showHazard && blinkOn;
    const braking = stage === 5 && p > 0.8 && p < 0.98;
    for (const br of mainTruck.brakeLights) br.visible = braking || stage === 4;
    const showHeadlights = isNightNow || stage === 5 || truckBack > 0.02;
    for (const hb of mainTruck.headBeams) hb.visible = showHeadlights && isNightNow;

    priorStage = stage;
  }

  return {
    clickables,
    setNight,
    update,
    getTruckPosition: () => mainTruck.root.position.clone(),
    getTruckHeading: () => mainTruck.root.rotation.y,
    getTruckTelemetry: (order) => ({
      plate: mainTruck.plate,
      speedKmh: Math.round(lastSpeedKmh),
      progressPct: lastProgressPct,
      stage: order?.stage || 0,
      returning: truckBack > 0.02,
    }),
    getTruckStatus: (order) => {
      if (order?.stage === 4) return "Đang bốc hàng tại Dock 01";
      if (order?.stage === 5) return "Đang giao thẳng tới cửa hàng Đại lý trên Phố VN";
      if (truckBack > 0.02) return "Đang quay về Kho Thành phẩm";
      return "Đang đỗ sẵn sàng tại Dock 01";
    },
  };
}
