import * as T from "three";
import { PALETTE, PI, WORLD_BOUNDS } from "./constants.js";

// Giai đoạn 1: Môi trường Diorama, hệ thống ánh sáng đa lớp, chế độ Ngày/Đêm & Chất lượng đồ họa Thấp/Trung bình/Cao.
export function createEnvironment(world, renderer, kit) {
  const envGroup = kit.group(world);

  // Thiết lập tone mapping chuyên nghiệp, hoàn toàn cục bộ không phụ thuộc HDR/CDN
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  // Hệ thống ánh sáng đa lớp
  const ambient = new T.AmbientLight(0xdce8ff, 0.48);
  world.add(ambient);

  const hemi = new T.HemisphereLight(0xf6f9ff, 0x9aa8d9, 1.05);
  world.add(hemi);

  const sun = new T.DirectionalLight(0xfff4e4, 1.85);
  sun.position.set(16, 28, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -26,
    right: 26,
    top: 22,
    bottom: -22,
    near: 2,
    far: 78,
  });
  sun.shadow.normalBias = 0.032;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 2.4;
  world.add(sun);

  // Rim light tạo chiều sâu góc cạnh Voxel Diorama
  const rim = new T.DirectionalLight(0x8fd6ff, 0.65);
  rim.position.set(-18, 14, -14);
  world.add(rim);

  // Đèn điểm nhấn LED Neon nội khu (bật rõ khi chuyển Ban đêm & ở mức đồ họa Trung bình/Cao)
  const accentLights = [
    { pos: [-12.8, 3.0, 4.0], color: PALETTE.violet, day: 0.15, night: 3.4, dist: 12 },
    { pos: [-8.0, 3.0, -8.5], color: PALETTE.cyan, day: 0.12, night: 2.8, dist: 11 },
    { pos: [-0.8, 3.0, -8.5], color: PALETTE.cyan, day: 0.15, night: 3.2, dist: 11 },
    { pos: [-2.4, 2.8, 4.2], color: PALETTE.pink, day: 0.12, night: 3.0, dist: 11 },
    { pos: [7.2, 3.6, -2.5], color: PALETTE.cyan, day: 0.18, night: 3.8, dist: 14 },
    { pos: [14.5, 3.4, -1.5], color: PALETTE.amber, day: 0.12, night: 2.8, dist: 13 },
  ].map((cfg) => {
    const l = new T.PointLight(cfg.color, cfg.day, cfg.dist, 1.6);
    l.position.set(...cfg.pos);
    l.userData = cfg;
    world.add(l);
    return l;
  });

  // Đế đảo Diorama nhiều tầng bo cạnh sang trọng
  const W = WORLD_BOUNDS.width;
  const D = WORLD_BOUNDS.depth;

  // Tầng đáy navy đậm
  kit.block(envGroup, 0, -0.82, 0, W + 1.4, 0.85, D + 1.4, PALETTE.navy, 0.36, {
    roughness: 0.55,
    metalness: 0.25,
  });
  // Dải viền LED Neon chạy quanh cạnh đế Diorama (tạo chất Futuristic Smart Factory)
  const trimNeonMat = kit.mat(PALETTE.cyan, {
    emissive: PALETTE.cyan,
    emissiveIntensity: 0.65,
    nightIntensity: 2.1,
    roughness: 0.2,
    neon: true,
  });
  // 4 dải viền LED quanh chu vi đế
  kit.block(envGroup, 0, -0.36, D / 2 + 0.58, W + 1.0, 0.08, 0.08, trimNeonMat, 0.02, {
    castShadow: false,
    exempt: true,
  });
  kit.block(envGroup, 0, -0.36, -(D / 2 + 0.58), W + 1.0, 0.08, 0.08, trimNeonMat, 0.02, {
    castShadow: false,
    exempt: true,
  });
  kit.block(envGroup, W / 2 + 0.58, -0.36, 0, 0.08, 0.08, D + 1.0, trimNeonMat, 0.02, {
    castShadow: false,
    exempt: true,
  });
  kit.block(envGroup, -(W / 2 + 0.58), -0.36, 0, 0.08, 0.08, D + 1.0, trimNeonMat, 0.02, {
    castShadow: false,
    exempt: true,
  });

  // Tầng đệm trắng xanh
  kit.block(envGroup, 0, -0.24, 0, W + 0.9, 0.34, D + 0.9, PALETTE.whiteBlue, 0.22, {
    roughness: 0.5,
  });
  // Tầng mặt sàn khuôn viên
  kit.block(envGroup, 0, -0.08, 0, W + 0.3, 0.16, D + 0.3, 0xd8e2fa, 0.08, {
    roughness: 0.6,
  });

  // Viền xanh cây cảnh ngoài mép Tây và Bắc khuôn viên (InstancedMesh tối ưu)
  const treeCount = 14;
  const trunkGeo = new T.CylinderGeometry(0.11, 0.15, 0.72, 8);
  const crownGeo = new T.DodecahedronGeometry(0.56, 1);
  const potGeo = new T.CylinderGeometry(0.32, 0.26, 0.36, 10);
  const trunkInst = new T.InstancedMesh(trunkGeo, kit.mat(0x7c5338, { roughness: 0.85 }), treeCount);
  const crownInst = new T.InstancedMesh(crownGeo, kit.mat(PALETTE.greenLeaf, { roughness: 0.68 }), treeCount);
  const potInst = new T.InstancedMesh(potGeo, kit.mat(PALETTE.navyMid, { roughness: 0.5 }), treeCount);
  trunkInst.castShadow = crownInst.castShadow = potInst.castShadow = true;
  crownInst.receiveShadow = potInst.receiveShadow = true;

  const treeSpots = [
    [-18.55, -11.4], [-18.55, -7.2], [-18.55, -2.5], [-18.55, 2.2], [-18.55, 6.0],
    [-15.0, -12.45], [-9.2, -12.45], [-3.0, -12.45], [3.2, -12.45], [9.8, -12.45], [16.2, -12.45],
    [18.55, -8.5], [18.55, -1.8], [18.55, 4.8],
  ];
  const dummy = new T.Object3D();
  treeSpots.forEach(([tx, tz], idx) => {
    const s = 0.86 + (idx % 3) * 0.14;
    dummy.position.set(tx, 0.18, tz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    potInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 0.66, tz);
    dummy.scale.set(1, s, 1);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 1.15 + s * 0.16, tz);
    dummy.scale.set(s, s * 1.06, s);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);
  });
  envGroup.add(potInst, trunkInst, crownInst);

  // Đèn cột đường ngoài sân vận chuyển (phát sáng vào ban đêm)
  const lampHeadMat = kit.mat(0xfff7d6, {
    emissive: 0xffe9a6,
    emissiveIntensity: 0.35,
    nightIntensity: 2.3,
    neon: true,
  });
  for (const lx of [-15.8, -7.8, 0.2, 8.2, 16.0]) {
    kit.tube(envGroup, lx, 1.35, 12.15, 0.075, 2.7, PALETTE.navyLight, 0.1, 10);
    kit.block(envGroup, lx, 2.72, 11.82, 0.16, 0.12, 0.78, PALETTE.navyMid, 0.03);
    kit.block(envGroup, lx, 2.64, 11.62, 0.24, 0.08, 0.44, lampHeadMat, 0.02, {
      castShadow: false,
      exempt: true,
    });
  }

  let isNight = false;
  let quality = "medium"; // low | medium | high

  function applyTheme(night) {
    isNight = !!night;
    if (isNight) {
      ambient.color.set(0x283566);
      ambient.intensity = 0.42;
      hemi.color.set(0x4c5fa3);
      hemi.groundColor.set(0x10152b);
      hemi.intensity = 0.58;
      sun.color.set(0x88b4ff);
      sun.intensity = 0.68;
      sun.position.set(-14, 24, 14);
      rim.color.set(0xc084fc);
      rim.intensity = 0.55;
      renderer.toneMappingExposure = 1.12;
    } else {
      ambient.color.set(0xdce8ff);
      ambient.intensity = 0.5;
      hemi.color.set(0xf6f9ff);
      hemi.groundColor.set(0x9aa8d9);
      hemi.intensity = 1.08;
      sun.color.set(0xfff4e4);
      sun.intensity = 1.85;
      sun.position.set(16, 28, 18);
      rim.color.set(0x8fd6ff);
      rim.intensity = 0.65;
      renderer.toneMappingExposure = 1.06;
    }
    kit.updateNeonTheme(isNight);
    updateAccentLights();
  }

  function updateAccentLights() {
    const allowLights = quality !== "low";
    for (const l of accentLights) {
      l.visible = allowLights;
      if (allowLights) {
        l.intensity = isNight
          ? l.userData.night * (quality === "high" ? 1.15 : 0.9)
          : l.userData.day;
      }
    }
  }

  function setQuality(level) {
    quality = level === "low" || level === "high" ? level : "medium";
    const dpr = devicePixelRatio || 1;
    if (quality === "low") {
      renderer.setPixelRatio(Math.min(1.0, dpr));
      renderer.shadowMap.enabled = false;
      sun.castShadow = false;
    } else if (quality === "medium") {
      renderer.setPixelRatio(Math.min(1.5, dpr));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    } else {
      renderer.setPixelRatio(Math.min(2.0, dpr));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
    updateAccentLights();
  }

  // Khởi tạo mặc định
  applyTheme(false);
  setQuality("medium");

  return {
    envGroup,
    setNight: applyTheme,
    isNight: () => isNight,
    setQuality,
    getQuality: () => quality,
  };
}
