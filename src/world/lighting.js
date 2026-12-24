import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { PALETTE, PI } from "./campus.js";

// Hệ thống Ánh sáng & Bầu trời ArchViz 4K (Chống chói lóa, chuẩn AgX ToneMapping):
// - Bầu trời Sky Dome GLSL cân bằng phơi sáng tuyến tính (0.35..0.88) có mây FBM trôi mượt,
//   tuyệt đối KHÔNG bị chói lóa trắng hay kích hoạt Bloom ban ngày.
// - Ban đêm: Bầu trời sao 420 điểm + Mặt trăng + đèn Neon nổi khối.
// - IBL phản chiếu môi trường cục bộ PMREMGenerator + RoomEnvironment mức dịu tự nhiên (không tải HDR Internet).
// - Đổ bóng siêu nét 4096×4096 (Ultra 4K) / 2048×2048 (Full HD) + độ phân giải supersampling sắc nét.
export function createLighting(world, renderer, kit) {
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 0.94;

  // 1. BẦU TRỜI SKY DOME GLSL CÂN BẰNG PHƠI SÁNG + MÂY VOLUMETRIC FBM TRÔI THẬT
  const skyUniforms = {
    uZenith: { value: new T.Color(0x2867cc) },
    uHorizon: { value: new T.Color(0x9bc8f2) },
    uGround: { value: new T.Color(0x527d63) },
    uSunDir: { value: new T.Vector3(0.45, 0.72, 0.52).normalize() },
    uSunColor: { value: new T.Color(0xfff1d6) },
    uCloudColor: { value: new T.Color(0xf0f6ff) },
    uCloudCover: { value: 0.42 },
    uSunStrength: { value: 0.28 },
    uTime: { value: 0 },
  };

  const skyMat = new T.ShaderMaterial({
    uniforms: skyUniforms,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform float uCloudCover;
      uniform float uSunStrength;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.03 + vec2(13.1, 7.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;
        // Chuyển sắc mượt từ chân trời lên đỉnh trời (tông màu trong trẻo, dịu mắt, không chói trắng)
        vec3 skyCol = h >= 0.0
          ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.56))
          : mix(uHorizon, uGround, pow(clamp(-h * 3.0, 0.0, 1.0), 0.7));

        // Quầng nắng dịu nhẹ theo hướng Mặt trời (giới hạn biên độ để tuyệt đối không chói)
        float sunCos = max(0.0, dot(dir, normalize(uSunDir)));
        float sunGlow = pow(sunCos, 16.0) * uSunStrength + pow(sunCos, 240.0) * (uSunStrength * 0.85);
        skyCol += uSunColor * sunGlow * smoothstep(-0.05, 0.12, h);

        // Mây FBM mềm trôi tự nhiên trên bầu trời
        if (h > 0.01 && uCloudCover > 0.01) {
          vec2 uv = dir.xz / (h + 0.16) * 0.95 + vec2(uTime * 0.014, uTime * 0.005);
          float n = fbm(uv * 2.2);
          float n2 = fbm(uv * 4.5 + vec2(4.2, -2.1));
          float cloud = smoothstep(1.0 - uCloudCover, 1.0 - uCloudCover + 0.34, n * 0.72 + n2 * 0.28);
          float fade = smoothstep(0.01, 0.22, h) * (1.0 - smoothstep(0.75, 0.98, h) * 0.35);
          vec3 litCloud = mix(uCloudColor * 0.84, uCloudColor, 0.45 + 0.55 * sunCos);
          skyCol = mix(skyCol, litCloud, cloud * fade * 0.72);
        }

        // Khóa độ sáng tuyến tính tối đa dưới ngưỡng Bloom ban ngày để bầu trời luôn trong trẻo!
        skyCol = min(skyCol, vec3(0.88));
        gl_FragColor = vec4(skyCol, 1.0);
      }
    `,
  });

  const skyGeo = new T.SphereGeometry(1400, 32, 20);
  const skyDome = new T.Mesh(skyGeo, skyMat);
  skyDome.userData.noAO = true;
  world.add(skyDome);

  const sunVec = new T.Vector3();

  // 2. BẦU TRỜI SAO & MẶT TRĂNG BAN ĐÊM (đặt ở r = 1250 & góc cao > 18° để sao chỉ hiện trên trời, KHÔNG loang xuống đất!)
  const starGeo = new T.BufferGeometry();
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.5) % 360) * (PI / 180);
    const phi = 0.08 + ((i * 0.6180339) % 1) * 1.1; // Luôn nằm cao hơn đường chân trời (y > 460m)
    const r = 1250;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi));
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute("position", new T.BufferAttribute(starPos, 3));
  const starMat = new T.PointsMaterial({
    color: 0xdde8ff,
    size: 4.2,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    fog: false,
  });
  const stars = new T.Points(starGeo, starMat);
  stars.visible = false;
  stars.userData.noAO = true;
  world.add(stars);

  const moonMat = new T.MeshBasicMaterial({ color: 0xffeec4, fog: false });
  const moon = new T.Mesh(new T.SphereGeometry(9.5, 20, 20), moonMat);
  moon.position.set(-190, 165, -240);
  moon.visible = false;
  moon.userData.noAO = true;
  world.add(moon);

  // 3. MẶT ĐẤT CHÂN TRỜI HÒA SƯƠNG MỀM (mở rộng bán kính 1200m ôm trọn toàn bộ Thành phố Việt Nam!)
  const horizonGeo = new T.CircleGeometry(1200, 48);
  horizonGeo.rotateX(-PI / 2);
  const horizonMat = new T.MeshStandardMaterial({
    color: 0x4f9167,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });
  const horizonPlane = new T.Mesh(horizonGeo, horizonMat);
  horizonPlane.position.y = -0.58;
  horizonPlane.receiveShadow = false;
  horizonPlane.userData.noAO = true;
  world.add(horizonPlane);

  // 4. PHẢN CHIẾU MÔI TRƯỜNG THỰC IBL CỤC BỘ (dịu vừa phải để nổi khối kính & inox mà không chói tường trắng)
  const pmrem = new T.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const roomEnvScene = new RoomEnvironment();
  let envRT = null;

  function rebuildEnvMap(isNightNow) {
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(roomEnvScene, 0.04);
    world.environment = envRT.texture;
    world.environmentIntensity = isNightNow ? 0.16 : 0.26;
  }

  // 5. HỆ THỐNG ÁNH SÁNG VẬT LÝ CÂN BẰNG — GIÀU TƯƠNG PHẢN, SẮC NÉT, KHÔNG CHÓI
  const ambient = new T.AmbientLight(0xd8e6ff, 0.16);
  world.add(ambient);

  const hemi = new T.HemisphereLight(0xeef6ff, 0x4d5d7a, 0.44);
  world.add(hemi);

  const sun = new T.DirectionalLight(0xfff4e2, 1.48);
  sun.position.set(58, 76, 56);
  sun.castShadow = true;
  const maxTex = renderer.capabilities?.maxTextureSize || 2048;
  const ultraShadowSize = Math.min(4096, maxTex);
  sun.shadow.mapSize.set(ultraShadowSize, ultraShadowSize);
  Object.assign(sun.shadow.camera, {
    left: -78,
    right: 78,
    top: 68,
    bottom: -68,
    near: 12,
    far: 260,
  });
  sun.shadow.normalBias = 0.036;
  sun.shadow.bias = -0.00025;
  sun.shadow.radius = 1.65;
  world.add(sun);

  // Đèn tách viền dịu phía ngược nắng
  const rim = new T.DirectionalLight(0x8cc9ff, 0.22);
  rim.position.set(-64, 34, -48);
  world.add(rim);

  // Đèn điểm nhấn Ban đêm & Mưa rào
  const nightLights = [
    { pos: [-28, 7.5, 30], color: PALETTE.violet, night: 40, dist: 42 },
    { pos: [-28, 7.5, 11], color: PALETTE.cyan, night: 34, dist: 38 },
    { pos: [-3, 9.0, -22], color: PALETTE.cyan, night: 42, dist: 46 },
    { pos: [29, 8.0, -22], color: PALETTE.amber, night: 30, dist: 38 },
    { pos: [46, 8.0, 16], color: 0xffe494, night: 38, dist: 46 },
    { pos: [12, 6.5, 11], color: PALETTE.pink, night: 28, dist: 36 },
  ].map((cfg) => {
    const l = new T.PointLight(cfg.color, 0, cfg.dist, 1.5);
    l.position.set(...cfg.pos);
    l.userData = cfg;
    world.add(l);
    return l;
  });

  let isNight = false;
  let quality = "ultra";
  let simMinutes = 9 * 60 + 15;
  let currentSeasonCfg = null;
  let isRainingNow = false;

  function updateNightLights() {
    const allow = quality !== "low";
    for (const l of nightLights) {
      l.visible = allow && (isNight || isRainingNow);
      if (l.visible) {
        const base = isNight ? l.userData.night : l.userData.night * 0.28;
        l.intensity = base * (quality === "ultra" || quality === "high" ? 1.05 : 0.85);
      }
    }
  }

  function applyAtmosphere() {
    const sid = currentSeasonCfg?.id || "summer";

    if (isNight) {
      const winterNight = sid === "winter";
      skyUniforms.uZenith.value.setHex(winterNight ? 0x091128 : 0x060b1c);
      skyUniforms.uHorizon.value.setHex(winterNight ? 0x1c2b52 : 0x131d40);
      skyUniforms.uGround.value.setHex(winterNight ? 0x192642 : 0x0d152c);
      skyUniforms.uCloudColor.value.setHex(winterNight ? 0x263966 : 0x1c294f);
      skyUniforms.uCloudCover.value = isRainingNow ? 0.62 : 0.25;
      skyUniforms.uSunStrength.value = 0.0;
      stars.visible = true;
      moon.visible = true;
      // Nền chân trời đêm Mùa Đông mang ánh trăng xanh dịu để hòa quyện tự nhiên với tuyết khuôn viên
      horizonMat.color.setHex(winterNight ? 0x1c2a46 : 0x0f1730);

      ambient.color.set(0x28366b);
      ambient.intensity = isRainingNow ? 0.22 : 0.26;
      hemi.color.set(0x4a60a8);
      hemi.groundColor.set(winterNight ? 0x1a2644 : 0x0e152b);
      hemi.intensity = 0.36;
      sun.color.set(0x88b4ff);
      sun.intensity = isRainingNow ? 0.38 : 0.56;
      sun.position.set(-54, 68, 48);
      rim.color.set(0xa57cff);
      rim.intensity = 0.34;
      renderer.toneMappingExposure = 1.0;
      world.fog = new T.FogExp2(winterNight ? 0x14203b : 0x0d1530, isRainingNow ? 0.002 : winterNight ? 0.0014 : 0.0011);
      world.environmentIntensity = 0.16;
    } else {
      stars.visible = false;
      moon.visible = false;

      // Góc mặt trời chuẩn từng mùa (Mùa Thu nắng chiều thấp ấm vàng dịu)
      const elevationDeg = isRainingNow
        ? 36
        : sid === "autumn"
          ? 24
          : sid === "winter"
            ? 32
            : sid === "spring"
              ? 40
              : 48;
      const azimuthDeg = sid === "autumn" ? 52 : 36;
      const phi = T.MathUtils.degToRad(90 - elevationDeg);
      const theta = T.MathUtils.degToRad(azimuthDeg);
      sunVec.setFromSphericalCoords(1, phi, theta);
      skyUniforms.uSunDir.value.copy(sunVec);
      sun.position.copy(sunVec).multiplyScalar(115);

      if (isRainingNow) {
        skyUniforms.uZenith.value.setHex(0x3f506b);
        skyUniforms.uHorizon.value.setHex(0x8295ae);
        skyUniforms.uCloudColor.value.setHex(0x6d7f99);
        skyUniforms.uCloudCover.value = 0.78;
        skyUniforms.uSunStrength.value = 0.04;
      } else if (sid === "autumn") {
        skyUniforms.uZenith.value.setHex(0x375da1);
        skyUniforms.uHorizon.value.setHex(0xdcb78d);
        skyUniforms.uSunColor.value.setHex(0xffc985);
        skyUniforms.uCloudColor.value.setHex(0xf2dec4);
        skyUniforms.uCloudCover.value = 0.44;
        skyUniforms.uSunStrength.value = 0.32;
      } else if (sid === "winter") {
        skyUniforms.uZenith.value.setHex(0x4a73a8);
        skyUniforms.uHorizon.value.setHex(0xb8d1eb);
        skyUniforms.uSunColor.value.setHex(0xeaf4ff);
        skyUniforms.uCloudColor.value.setHex(0xdde8f5);
        skyUniforms.uCloudCover.value = 0.5;
        skyUniforms.uSunStrength.value = 0.16;
      } else if (sid === "spring") {
        skyUniforms.uZenith.value.setHex(0x3578d4);
        skyUniforms.uHorizon.value.setHex(0xb2d5f5);
        skyUniforms.uSunColor.value.setHex(0xfff0e0);
        skyUniforms.uCloudColor.value.setHex(0xf2edf5);
        skyUniforms.uCloudCover.value = 0.4;
        skyUniforms.uSunStrength.value = 0.22;
      } else {
        // Mùa Hạ: Trời xanh trong trẻo, tương phản cao, dịu mắt
        skyUniforms.uZenith.value.setHex(0x2665c9);
        skyUniforms.uHorizon.value.setHex(0x9ac8f2);
        skyUniforms.uSunColor.value.setHex(0xfff3d9);
        skyUniforms.uCloudColor.value.setHex(0xeef5ff);
        skyUniforms.uCloudCover.value = 0.38;
        skyUniforms.uSunStrength.value = 0.24;
      }

      const groundHex =
        sid === "winter" ? 0xaec4dc : sid === "autumn" ? 0x7e764d : sid === "spring" ? 0x569b6c : 0x4c8c63;
      horizonMat.color.setHex(groundHex);
      skyUniforms.uGround.value.setHex(groundHex);

      const sc = currentSeasonCfg;
      const rainDim = isRainingNow ? 0.68 : 1.0;
      ambient.color.set(isRainingNow ? 0x8ea3bf : (sc?.ambientDay ?? 0xd8e6ff));
      ambient.intensity = 0.16;
      hemi.color.set(isRainingNow ? 0x9cb1cc : (sc?.hemiSkyDay ?? 0xeef6ff));
      hemi.groundColor.set(sc?.hemiGroundDay ?? 0x526382);
      hemi.intensity = 0.44 * rainDim;
      sun.color.set(isRainingNow ? 0xbcd0eb : (sc?.sunColorDay ?? 0xfff4e0));
      sun.intensity = (sc?.sunIntensityDay ?? 1.95) * 0.72 * rainDim;
      rim.color.set(sid === "autumn" ? 0xffcfa0 : 0x8cc9ff);
      rim.intensity = 0.22;
      renderer.toneMappingExposure = isRainingNow ? 0.88 : sid === "autumn" ? 0.92 : 0.94;

      const fogCol = isRainingNow
        ? 0x8ca0ba
        : sid === "autumn"
          ? 0xd9bf9e
          : sid === "winter"
            ? 0xc2d7ec
            : sid === "spring"
              ? 0xc2dbf5
              : 0xb0d3f2;
      // Sương cực mảnh để cảnh công ty & toàn cảnh Thành phố Việt Nam 380×320m luôn sắc nét 4K!
      const fogDen = isRainingNow ? 0.0013 : sid === "winter" ? 0.00095 : 0.00052;
      world.fog = new T.FogExp2(fogCol, fogDen);
      world.environmentIntensity = isRainingNow ? 0.18 : 0.26;
    }

    kit.updateNeonTheme(isNight || isRainingNow);
    updateNightLights();
  }

  function setNight(night) {
    isNight = !!night;
    if (isNight) {
      if (simMinutes >= 6 * 60 && simMinutes < 18 * 60) simMinutes = 20 * 60;
    } else {
      if (simMinutes < 6 * 60 || simMinutes >= 18 * 60) simMinutes = 9 * 60 + 15;
    }
    rebuildEnvMap(isNight);
    applyAtmosphere();
  }

  function setSeason(seasonCfg, raining = false) {
    currentSeasonCfg = seasonCfg;
    isRainingNow = !!raining;
    applyAtmosphere();
  }

  function setQuality(level) {
    quality = ["low", "medium", "high", "ultra"].includes(level) ? level : "ultra";
    const dpr = devicePixelRatio || 1;
    if (quality === "low") {
      renderer.setPixelRatio(Math.min(1.0, dpr));
      renderer.shadowMap.enabled = false;
      sun.castShadow = false;
    } else if (quality === "medium") {
      renderer.setPixelRatio(Math.min(1.25, dpr));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    } else if (quality === "high") {
      // Full HD sắc nét (1.25x–1.75x DPI + bóng mềm 2048)
      renderer.setPixelRatio(Math.min(1.75, Math.max(dpr, 1.25)));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    } else {
      // Ultra 4K sắc nét (supersampling tới 2.25x DPI + bóng 4096×4096!)
      renderer.setPixelRatio(Math.min(2.25, Math.max(dpr, 1.5)));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      sun.castShadow = true;
      sun.shadow.mapSize.set(ultraShadowSize, ultraShadowSize);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
    updateNightLights();
  }

  function update(dt) {
    skyUniforms.uTime.value += dt;
  }

  function tickClock(dt) {
    simMinutes = (simMinutes + dt * 1.5) % (24 * 60);
  }

  function getClockString() {
    const h = Math.floor(simMinutes / 60) % 24;
    const m = Math.floor(simMinutes % 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  function dispose() {
    if (envRT) envRT.dispose();
    pmrem.dispose();
    skyGeo.dispose();
    skyMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    horizonGeo.dispose();
    horizonMat.dispose();
  }

  rebuildEnvMap(false);
  applyAtmosphere();
  setQuality("ultra");

  return {
    setNight,
    isNight: () => isNight,
    setSeason,
    setQuality,
    getQuality: () => quality,
    update,
    tickClock,
    getClockString,
    dispose,
  };
}
