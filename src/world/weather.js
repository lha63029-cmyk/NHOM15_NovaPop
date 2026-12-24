import * as T from "three";
import { CAMPUS, PI } from "./campus.js";

// Hệ thống Thời tiết & 4 Mùa (Xuân, Hạ, Thu, Đông) + Mưa rào cho khuôn viên 120m x 90m.
// Sử dụng InstancedMesh (1 draw call cho hạt mùa + 1 draw call cho hạt mưa) để giữ 30–60 FPS ổn định.

export const SEASONS = {
  spring: {
    id: "spring",
    name: "Mùa Xuân",
    short: "Xuân",
    desc: "Nắng dịu ấm áp, cây xanh non điểm hoa đào và cánh hoa anh đào bay trong gió.",
    grassTint: 0xb7ffd0,
    treeColors: [0x4cd97b, 0x62e690, 0xffa6d0, 0xffc4e1, 0x3ec46e],
    sunColorDay: 0xfff3ec,
    sunIntensityDay: 1.78,
    ambientDay: 0xe6f0ff,
    hemiSkyDay: 0xfff5fa,
    hemiGroundDay: 0x90b5a4,
    fogDay: 0xeef3ff,
    fogDensityDay: 0.0018,
    particleKind: "petal",
    particleColors: [0xffb7d9, 0xff8ec4, 0xffe4f0, 0xffffff],
  },
  summer: {
    id: "summer",
    name: "Mùa Hạ",
    short: "Hạ",
    desc: "Nắng vàng rực rỡ, bầu trời trong xanh, cây cối xanh thẫm sức sống và có thể bật mưa rào.",
    grassTint: 0xffffff,
    treeColors: [0x2eb35e, 0x3bc76e, 0x24964d, 0x45d178, 0x2aa356],
    sunColorDay: 0xfff6dc,
    sunIntensityDay: 2.08,
    ambientDay: 0xdceeff,
    hemiSkyDay: 0xeaf6ff,
    hemiGroundDay: 0x8ea3cf,
    fogDay: 0xe3f1ff,
    fogDensityDay: 0.0011,
    particleKind: "sunmote",
    particleColors: [0xfff4b0, 0x99f0ff, 0xffffff, 0xffe082],
  },
  autumn: {
    id: "autumn",
    name: "Mùa Thu",
    short: "Thu",
    desc: "Ánh nắng vàng mật ong dịu nhẹ, hàng cây chuyển lá vàng-cam-đỏ và lá phong rơi theo gió.",
    grassTint: 0xe8d58c,
    treeColors: [0xf59e0b, 0xea580c, 0xd97706, 0xef4444, 0xfbbf24],
    sunColorDay: 0xffd7a3,
    sunIntensityDay: 1.75,
    ambientDay: 0xf7e1c6,
    hemiSkyDay: 0xfff0db,
    hemiGroundDay: 0x9c8265,
    fogDay: 0xf6e9d8,
    fogDensityDay: 0.0021,
    particleKind: "leaf",
    particleColors: [0xf59e0b, 0xea580c, 0xdc2626, 0xfacc15],
  },
  winter: {
    id: "winter",
    name: "Mùa Đông",
    short: "Đông",
    desc: "Không khí lạnh băng giá, thảm cỏ & tán cây phủ tuyết trắng, bông tuyết rơi nhẹ toàn khuôn viên.",
    grassTint: 0xf0f8ff,
    treeColors: [0xe6f3ff, 0xcbe5ff, 0x5c7f99, 0xdceeff, 0x7a9cb5],
    sunColorDay: 0xe3f0ff,
    sunIntensityDay: 1.48,
    ambientDay: 0xcfe2ff,
    hemiSkyDay: 0xe6f2ff,
    hemiGroundDay: 0x8da6c9,
    fogDay: 0xe2eefc,
    fogDensityDay: 0.0028,
    particleKind: "snow",
    particleColors: [0xffffff, 0xe0f2ff, 0xf0f9ff, 0xd4ebff],
  },
};

export const SEASON_ORDER = ["spring", "summer", "autumn", "winter"];

export function createWeatherSystem(world, { lighting, roads, landscape, buildings, city }) {
  const MAX_PARTICLES = 320;
  const MAX_RAIN = 360;
  const SPAN_X = 152;
  const SPAN_Z = 132;
  const MAX_Y = 36;

  // 1. HẠT MÙA (Cánh hoa đào Xuân / Hạt nắng Hạ / Lá phong Thu / Tuyết Đông)
  const particleGeo = new T.PlaneGeometry(0.42, 0.42);
  const particleMat = new T.MeshBasicMaterial({
    color: 0xffffff,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const particleInst = new T.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleInst.frustumCulled = false;
  world.add(particleInst);

  const particles = Array.from({ length: MAX_PARTICLES }, (_, i) => ({
    x: ((i * 37.3) % SPAN_X) - SPAN_X / 2,
    y: ((i * 19.7) % MAX_Y) + 1,
    z: ((i * 53.1) % SPAN_Z) - SPAN_Z / 2,
    vx: 0.8 + (i % 7) * 0.22,
    vy: 1.4 + (i % 5) * 0.35,
    vz: 0.3 + (i % 4) * 0.18,
    rx: i * 0.6,
    ry: i * 0.9,
    rz: i * 0.4,
    phase: i * 0.83,
    size: 0.72 + (i % 5) * 0.14,
  }));

  // 2. HẠT MƯA RÀO (Bật độc lập ở bất kỳ mùa nào, đặc biệt hợp Mùa Hạ & Xuân)
  const rainGeo = new T.BoxGeometry(0.05, 1.35, 0.05);
  const rainMat = new T.MeshBasicMaterial({
    color: 0xbfe8ff,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const rainInst = new T.InstancedMesh(rainGeo, rainMat, MAX_RAIN);
  rainInst.frustumCulled = false;
  rainInst.visible = false;
  world.add(rainInst);

  const raindrops = Array.from({ length: MAX_RAIN }, (_, i) => ({
    x: ((i * 41.9) % SPAN_X) - SPAN_X / 2,
    y: ((i * 23.3) % MAX_Y) + 1,
    z: ((i * 61.7) % SPAN_Z) - SPAN_Z / 2,
    speed: 24 + (i % 6) * 3.2,
  }));

  let seasonId = "summer";
  let raining = false;
  let autoCycle = false;
  let cycleTimer = 0;
  let activeCount = 220;
  let activeRainCount = 260;

  const dummy = new T.Object3D();
  const colorTmp = new T.Color();

  function applySeasonVisuals() {
    const cfg = SEASONS[seasonId] || SEASONS.summer;

    // Đổi màu thảm cỏ & mặt đường (bóng ướt khi mưa) theo mùa
    if (roads?.setSeason) roads.setSeason(seasonId, cfg, raining);
    // Đổi màu tán cây theo mùa (hoa đào Xuân / xanh Hạ / lá đỏ vàng Thu / phủ tuyết Đông)
    if (landscape?.setSeason) landscape.setSeason(seasonId, cfg);
    // Bật/tắt lớp tuyết phủ mái 5 tòa nhà khi chuyển sang Mùa Đông
    if (buildings?.setSeason) buildings.setSeason(seasonId);
    // Đồng bộ màu nền, đại lộ ướt khi mưa & hàng cây đệm xung quanh công ty
    if (city?.setSeason) city.setSeason(seasonId, cfg, raining);
    // Đổi ánh sáng mặt trời & sương mù hòa hợp Ngày/Đêm + Mưa
    if (lighting?.setSeason) lighting.setSeason(cfg, raining);

    // Đổi màu từng hạt trong InstancedMesh hạt mùa
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const hex = cfg.particleColors[i % cfg.particleColors.length];
      colorTmp.setHex(hex);
      particleInst.setColorAt(i, colorTmp);
    }
    if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;

    particleMat.opacity =
      cfg.particleKind === "sunmote" ? (raining ? 0.0 : 0.45) : 0.92;
    rainInst.visible = raining;
  }

  function setSeason(next) {
    if (!SEASONS[next]) return;
    seasonId = next;
    // Mùa Đông mặc định chuyển mưa sang tuyết rơi cho hợp lý tự nhiên
    if (seasonId === "winter" && raining) raining = false;
    applySeasonVisuals();
  }

  function setRaining(on) {
    raining = !!on;
    if (raining && seasonId === "winter") {
      // Nếu đang ở Mùa Đông mà bấm bật Mưa thì chuyển mưa băng nhẹ vẫn giữ mùa Đông
    }
    applySeasonVisuals();
  }

  function setAutoCycle(on) {
    autoCycle = !!on;
    cycleTimer = 0;
  }

  function setQuality(level) {
    if (level === "low") {
      activeCount = 90;
      activeRainCount = 120;
    } else if (level === "high" || level === "ultra") {
      activeCount = MAX_PARTICLES;
      activeRainCount = MAX_RAIN;
    } else {
      activeCount = 210;
      activeRainCount = 250;
    }
    particleInst.count = activeCount;
    rainInst.count = activeRainCount;
  }

  function update(dt, time, onSeasonAutoChange = null) {
    if (autoCycle && dt > 0) {
      cycleTimer += dt;
      if (cycleTimer >= 16) {
        cycleTimer = 0;
        const idx = (SEASON_ORDER.indexOf(seasonId) + 1) % SEASON_ORDER.length;
        setSeason(SEASON_ORDER[idx]);
        if (typeof onSeasonAutoChange === "function") onSeasonAutoChange(seasonId);
      }
    }

    const cfg = SEASONS[seasonId];
    const kind = cfg.particleKind;
    const hideSunMotes = kind === "sunmote" && raining;
    particleInst.visible = !hideSunMotes;

    if (!hideSunMotes) {
      const windX = kind === "leaf" ? 2.4 : kind === "petal" ? 1.8 : kind === "snow" ? 0.9 : 0.35;
      for (let i = 0; i < activeCount; i++) {
        const p = particles[i];
        if (kind === "sunmote") {
          // Hạt nắng hè lấp lánh trôi lơ lửng chậm rãi
          p.x += Math.sin(time * 0.5 + p.phase) * 0.4 * dt;
          p.y += Math.cos(time * 0.7 + p.phase) * 0.25 * dt;
          if (p.y < 1.5) p.y = 14;
          if (p.y > 22) p.y = 3;
        } else {
          const fallMul = kind === "snow" ? 1.15 : kind === "leaf" ? 1.55 : 1.05;
          p.x += (windX + Math.sin(time * 1.4 + p.phase) * 0.95) * dt;
          p.y -= p.vy * fallMul * dt;
          p.z += (p.vz + Math.cos(time * 1.1 + p.phase) * 0.65) * dt;

          if (p.y < 0.25) {
            p.y = MAX_Y;
            p.x = ((p.x + SPAN_X / 2 + 17) % SPAN_X) - SPAN_X / 2;
          }
          if (p.x > SPAN_X / 2) p.x -= SPAN_X;
          if (p.z > SPAN_Z / 2) p.z -= SPAN_Z;
        }

        dummy.position.set(p.x, p.y, p.z);
        if (kind === "leaf") {
          dummy.rotation.set(time * 1.8 + p.rx, time * 2.1 + p.ry, Math.sin(time * 2 + p.phase));
          dummy.scale.set(p.size * 1.25, p.size * 0.78, 1);
        } else if (kind === "petal") {
          dummy.rotation.set(time * 1.4 + p.rx, time * 1.7 + p.ry, p.rz + Math.sin(time + p.phase));
          dummy.scale.set(p.size * 0.9, p.size * 0.68, 1);
        } else if (kind === "snow") {
          dummy.rotation.set(0, time * 0.6 + p.ry, 0);
          dummy.scale.setScalar(p.size * 0.85);
        } else {
          dummy.rotation.set(0, time * 0.5, 0);
          const twinkle = 0.55 + 0.45 * Math.sin(time * 3 + p.phase);
          dummy.scale.setScalar(p.size * 0.65 * twinkle);
        }
        dummy.updateMatrix();
        particleInst.setMatrixAt(i, dummy.matrix);
      }
      particleInst.instanceMatrix.needsUpdate = true;
    }

    if (raining) {
      for (let i = 0; i < activeRainCount; i++) {
        const r = raindrops[i];
        r.y -= r.speed * dt;
        r.x += 4.2 * dt;
        if (r.y < 0.2) {
          r.y = MAX_Y;
          r.x = ((r.x + SPAN_X / 2 + 13) % SPAN_X) - SPAN_X / 2;
        }
        if (r.x > SPAN_X / 2) r.x -= SPAN_X;
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(0, 0, 0.16);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rainInst.setMatrixAt(i, dummy.matrix);
      }
      rainInst.instanceMatrix.needsUpdate = true;
    }
  }

  function dispose() {
    particleGeo.dispose();
    particleMat.dispose();
    rainGeo.dispose();
    rainMat.dispose();
  }

  setQuality("ultra");
  applySeasonVisuals();

  return {
    setSeason,
    getSeason: () => seasonId,
    setRaining,
    isRaining: () => raining,
    setAutoCycle,
    isAutoCycle: () => autoCycle,
    setQuality,
    update,
    dispose,
  };
}
