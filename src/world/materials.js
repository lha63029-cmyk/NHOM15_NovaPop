import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { PALETTE, PI } from "./campus.js";
import { products, revenue, done, active, stages, number, money } from "../model.js";

// Quản lý tập trung vật liệu PBR độ nét 4K (Anisotropy 16x, texture 512/1024px, chống chói lóa), kính mặt dựng, kim loại & giải phóng GPU.
export function createMaterialKit(maxAnisotropy = 8) {
  const aniso = Math.max(4, Math.min(16, maxAnisotropy || 8));
  const matCache = new Map();
  const geomCache = new Map();
  const texCache = new Map();
  const neonMaterials = [];
  const dashboards = [];
  const disposableGeoms = [];
  const disposableMats = [];
  const disposableTexs = [];

  // Tạo procedural micro-bump texture dùng chung cho vật liệu PBR (bê tông, nhựa đường, tường, cỏ)
  function createNoiseBumpTexture(scale = 1, contrast = 1) {
    const key = `bump_${scale}_${contrast}`;
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(128, 128);
    let seed = 1337;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = Math.min(255, Math.max(0, Math.round(128 + ((seed / 2147483647) - 0.5) * 140 * contrast)));
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(scale, scale);
    tex.anisotropy = aniso;
    texCache.set(key, tex);
    disposableTexs.push(tex);
    return tex;
  }
  const fineBumpTex = createNoiseBumpTexture(2, 0.75);
  const roadBumpTex = createNoiseBumpTexture(12, 1.25);

  function mat(c, opts = null) {
    if (c?.isMaterial) return c;
    const key = opts ? `${c}_${JSON.stringify(opts)}` : String(c);
    if (!matCache.has(key)) {
      const m = new T.MeshStandardMaterial({
        color: c,
        roughness: opts?.roughness ?? 0.68,
        metalness: opts?.metalness ?? 0.08,
        envMapIntensity: opts?.envMapIntensity ?? 0.55,
        emissive: opts?.emissive ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        transparent: opts?.transparent ?? false,
        opacity: opts?.opacity ?? 1,
        side: opts?.side ?? T.FrontSide,
        depthWrite: opts?.depthWrite ?? !opts?.transparent,
        bumpMap: opts?.bump ? fineBumpTex : null,
        bumpScale: opts?.bump ? 0.02 : 0,
      });
      if (opts?.neon) {
        m.userData.neonDay = opts.emissiveIntensity ?? 0.55;
        m.userData.neonNight = opts.nightIntensity ?? 2.1;
        neonMaterials.push(m);
      }
      matCache.set(key, m);
      disposableMats.push(m);
    }
    return matCache.get(key);
  }

  // Kính mặt dựng tòa nhà PBR chân thực có lớp phủ Clearcoat phản chiếu dịu không chói
  const facadeGlassMat = new T.MeshPhysicalMaterial({
    color: 0x89d4fa,
    transparent: true,
    opacity: 0.44,
    roughness: 0.08,
    metalness: 0.12,
    ior: 1.5,
    reflectivity: 0.85,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35,
    emissive: 0x164e82,
    emissiveIntensity: 0.04,
    depthWrite: false,
    side: T.DoubleSide,
  });
  facadeGlassMat.userData.neonDay = 0.04;
  facadeGlassMat.userData.neonNight = 0.48;
  neonMaterials.push(facadeGlassMat);
  disposableMats.push(facadeGlassMat);

  // Kính nội thất trong suốt hơn để nhìn rõ bên trong
  const innerGlassMat = new T.MeshPhysicalMaterial({
    color: 0xb5eaff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.1,
    metalness: 0.08,
    clearcoat: 0.7,
    envMapIntensity: 1.0,
    depthWrite: false,
    side: T.DoubleSide,
  });
  disposableMats.push(innerGlassMat);

  // Kính cửa trượt tự động
  const doorGlassMat = new T.MeshPhysicalMaterial({
    color: 0x62d9f7,
    transparent: true,
    opacity: 0.38,
    roughness: 0.08,
    metalness: 0.14,
    clearcoat: 0.85,
    envMapIntensity: 1.25,
    emissive: 0x006b8f,
    emissiveIntensity: 0.08,
    depthWrite: false,
    side: T.DoubleSide,
  });
  doorGlassMat.userData.neonDay = 0.08;
  doorGlassMat.userData.neonNight = 0.52;
  neonMaterials.push(doorGlassMat);
  disposableMats.push(doorGlassMat);

  const metalMat = mat(0x90a8cc, { roughness: 0.24, metalness: 0.78, envMapIntensity: 1.15 });
  const darkMetalMat = mat(0x1b2442, { roughness: 0.34, metalness: 0.68, envMapIntensity: 0.95 });
  const chromeMat = mat(0xdde8f8, { roughness: 0.15, metalness: 0.9, envMapIntensity: 1.3 });
  const solarMat = mat(0x16295a, { roughness: 0.2, metalness: 0.65, envMapIntensity: 1.15 });

  const ledCyan = mat(PALETTE.cyan, {
    emissive: PALETTE.cyan,
    emissiveIntensity: 0.48,
    nightIntensity: 1.32,
    roughness: 0.22,
    neon: true,
  });
  const ledViolet = mat(PALETTE.violet, {
    emissive: PALETTE.violet,
    emissiveIntensity: 0.48,
    nightIntensity: 1.42,
    roughness: 0.22,
    neon: true,
  });
  const ledPink = mat(PALETTE.pink, {
    emissive: PALETTE.pink,
    emissiveIntensity: 0.48,
    nightIntensity: 1.38,
    roughness: 0.22,
    neon: true,
  });
  const ledWarm = mat(0xfff1bf, {
    emissive: 0xffe082,
    emissiveIntensity: 0.16,
    nightIntensity: 1.55,
    roughness: 0.26,
    neon: true,
  });

  function geom(key, factory) {
    if (!geomCache.has(key)) {
      const g = factory();
      geomCache.set(key, g);
      disposableGeoms.push(g);
    }
    return geomCache.get(key);
  }

  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    if (parent) parent.add(g);
    g.position.set(x, y, z);
    return g;
  }

  function obj(parent, shape, c, x, y, z, opts = null) {
    const m = new T.Mesh(shape, mat(c, opts));
    m.position.set(x, y, z);
    m.castShadow = opts?.castShadow ?? true;
    m.receiveShadow = opts?.receiveShadow ?? true;
    if (opts?.exempt) m.userData.exempt = true;
    parent.add(m);
    return m;
  }

  function block(parent, x, y, z, w, h, d, c, r = 0, opts = null) {
    const seg = r ? (opts?.seg ?? 2) : 1;
    const g = r
      ? geom(
          `rb_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}_${r.toFixed(2)}_${seg}`,
          () =>
            new RoundedBoxGeometry(
              w,
              h,
              d,
              seg,
              Math.min(r, w * 0.45, h * 0.45, d * 0.45),
            ),
        )
      : geom("unit_box", () => new T.BoxGeometry(1, 1, 1));
    const m = obj(parent, g, c, x, y, z, opts);
    if (!r) m.scale.set(w, h, d);
    return m;
  }

  function tube(parent, x, y, z, rTop, h, c, rBot = rTop, seg = 16, opts = null) {
    const g = geom(
      `cyl_${rTop.toFixed(2)}_${rBot.toFixed(2)}_${h.toFixed(2)}_${seg}`,
      () => new T.CylinderGeometry(rTop, rBot, h, seg),
    );
    return obj(parent, g, c, x, y, z, opts);
  }

  function sphere(parent, x, y, z, r, c, seg = 12, opts = null) {
    const g = geom(`sph_${r.toFixed(2)}_${seg}`, () => new T.SphereGeometry(r, seg, seg));
    return obj(parent, g, c, x, y, z, opts);
  }

  function rod(parent, a, b, r, c, opts = null) {
    const u = new T.Vector3(...a);
    const v = new T.Vector3(...b);
    const mid = u.clone().lerp(v, 0.5);
    const len = u.distanceTo(v);
    const m = tube(parent, mid.x, mid.y, mid.z, r, len, c, r, 10, opts);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize());
    return m;
  }

  // Bóng tiếp xúc mềm dưới vật thể/nhân vật
  const shCanvas = document.createElement("canvas");
  shCanvas.width = shCanvas.height = 128;
  const sctx = shCanvas.getContext("2d");
  const sgr = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sgr.addColorStop(0, "rgba(18,26,53,0.34)");
  sgr.addColorStop(0.65, "rgba(18,26,53,0.12)");
  sgr.addColorStop(1, "rgba(18,26,53,0)");
  sctx.fillStyle = sgr;
  sctx.fillRect(0, 0, 128, 128);
  const shTex = new T.CanvasTexture(shCanvas);
  disposableTexs.push(shTex);
  const contactShadowMat = new T.MeshBasicMaterial({
    transparent: true,
    map: shTex,
    depthWrite: false,
  });
  disposableMats.push(contactShadowMat);

  function shade(parent, x, z, w, d, y = 0.03) {
    const m = new T.Mesh(
      geom("unit_plane", () => new T.PlaneGeometry(1, 1)),
      contactShadowMat,
    );
    m.position.set(x, y, z);
    m.rotation.x = -PI / 2;
    m.scale.set(w, d, 1);
    m.userData.exempt = true;
    parent.add(m);
    return m;
  }

  // Texture mặt sàn / mặt cỏ / gạch quảng trường / nhựa đường siêu nét 512px + Anisotropy 16x
  function surfaceTexture(baseHex, accentHex, kind = "tile") {
    const key = `surf_${baseHex}_${accentHex}_${kind}`;
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    ctx.scale(2, 2);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    if (kind === "grass") {
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = i % 2 ? accentHex : "#2d9c5a";
        ctx.globalAlpha = 0.24;
        const gx = (i * 53) % 256;
        const gy = (i * 97) % 256;
        ctx.fillRect(gx, gy, 4 + (i % 5), 4 + (i % 4));
      }
      ctx.globalAlpha = 1;
    } else if (kind === "asphalt") {
      for (let i = 0; i < 500; i++) {
        ctx.fillStyle = i % 2 ? "#37415c" : "#1f273b";
        ctx.globalAlpha = 0.28;
        ctx.fillRect((i * 71) % 256, (i * 43) % 256, 3, 3);
      }
      ctx.globalAlpha = 1;
    } else if (kind === "plaza") {
      ctx.strokeStyle = accentHex;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 2;
      for (let k = 0; k < 256; k += 64) {
        ctx.strokeRect(k + 2, 2, 60, 60);
        ctx.strokeRect(k + 2, 66, 60, 60);
        ctx.strokeRect(k + 2, 130, 60, 60);
        ctx.strokeRect(k + 2, 194, 60, 60);
      }
      ctx.globalAlpha = 1;
    } else if (kind === "solar") {
      ctx.strokeStyle = "#4d78d6";
      ctx.lineWidth = 2;
      for (let x = 0; x < 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      for (let y = 0; y < 256; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
    } else if (kind === "wood") {
      ctx.fillStyle = accentHex;
      for (let y = 0; y < 256; y += 32) {
        ctx.globalAlpha = y % 64 === 0 ? 0.08 : 0.03;
        ctx.fillRect(0, y, 256, 30);
        ctx.globalAlpha = 0.22;
        ctx.fillRect(0, y, 256, 2);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = accentHex;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 124, 124);
      ctx.strokeRect(130, 2, 124, 124);
      ctx.strokeRect(2, 130, 124, 124);
      ctx.strokeRect(130, 130, 124, 124);
      ctx.globalAlpha = 1;
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = aniso;
    texCache.set(key, tex);
    disposableTexs.push(tex);
    return tex;
  }

  // Biển tên tòa nhà, cổng chính, chỉ dẫn giao thông bằng tiếng Việt
  function makeSign(
    parent,
    text,
    x,
    y,
    z,
    w,
    h,
    {
      bg = "#121A35",
      fg = "#F8FAFF",
      accent = "#00D9FF",
      sub = "",
      glow = true,
      italic = false,
      rotY = 0,
      rotX = 0,
    } = {},
  ) {
    const key = `sg3_${text}_${sub}_${bg}_${fg}_${accent}_${w.toFixed(1)}_${h.toFixed(1)}_${italic}`;
    if (!texCache.has(key)) {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = Math.max(180, Math.round((1024 * h) / w));
      const ctx = c.getContext("2d");

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.fillStyle = accent;
      const barH = Math.max(8, Math.round(c.height * 0.08));
      ctx.fillRect(0, 0, c.width, barH);
      ctx.fillRect(0, c.height - Math.round(barH * 0.75), c.width, Math.round(barH * 0.75));

      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const mainSize = Math.floor(c.height * (sub ? 0.36 : 0.45));
      ctx.font = `${italic ? "italic " : ""}800 ${mainSize}px Inter, Arial, sans-serif`;
      ctx.fillText(text, c.width / 2, sub ? c.height * 0.42 : c.height * 0.52, c.width - 52);

      if (sub) {
        ctx.fillStyle = accent;
        ctx.font = `700 ${Math.floor(c.height * 0.21)}px Inter, Arial, sans-serif`;
        ctx.fillText(sub, c.width / 2, c.height * 0.77, c.width - 52);
      }

      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = aniso;
      disposableTexs.push(tex);
      const m = new T.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new T.Color(glow ? 0xffffff : 0x222233),
        emissiveIntensity: glow ? 0.18 : 0.04,
        roughness: 0.42,
        metalness: 0.08,
        envMapIntensity: 0.45,
        side: T.DoubleSide,
      });
      if (glow) {
        m.userData.neonDay = 0.18;
        m.userData.neonNight = 0.78;
        neonMaterials.push(m);
      }
      disposableMats.push(m);
      texCache.set(key, m);
    }
    const g = new T.PlaneGeometry(w, h);
    disposableGeoms.push(g);
    const mesh = new T.Mesh(g, texCache.get(key));
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotX, rotY, 0);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData.exempt = true;
    parent.add(mesh);
    return mesh;
  }

  // Texture Cờ đỏ sao vàng Việt Nam
  function vietnamFlagMat() {
    const key = "vn_flag";
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = 360;
    c.height = 240;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#da251d";
    ctx.fillRect(0, 0, 360, 240);
    ctx.fillStyle = "#ffff00";
    ctx.beginPath();
    const cx = 180;
    const cy = 120;
    const outerR = 62;
    const innerR = 24;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -PI / 2 + (i * PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = aniso;
    disposableTexs.push(tex);
    const m = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.65,
      side: T.DoubleSide,
    });
    disposableMats.push(m);
    texCache.set(key, m);
    return m;
  }

  // Biển quảng cáo sản phẩm NovaPop (Billboard ngoài trời sắc nét 1024px)
  function productBillboardMat() {
    const key = "billboard_4sku";
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.scale(1024 / 768, 512 / 384);
    const bg = ctx.createLinearGradient(0, 0, 768, 384);
    bg.addColorStop(0, "#121A35");
    bg.addColorStop(0.55, "#2b1b6e");
    bg.addColorStop(1, "#121A35");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 384);

    ctx.fillStyle = "#00D9FF";
    ctx.fillRect(0, 0, 768, 10);
    ctx.fillStyle = "#FF4D9D";
    ctx.fillRect(0, 374, 768, 10);

    ctx.fillStyle = "#F8FAFF";
    ctx.font = "italic 900 54px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NOVAPOP · BẬT NĂNG LƯỢNG MỚI", 384, 68);

    ctx.fillStyle = "#9fdfff";
    ctx.font = "700 22px Inter, Arial, sans-serif";
    ctx.fillText("4 HƯƠNG VỊ NƯỚC GIẢI KHÁT ĐỘC QUYỀN", 384, 108);

    products.forEach((p, i) => {
      const bx = 46 + i * 176;
      ctx.fillStyle = "#192347";
      ctx.fillRect(bx, 136, 152, 212);
      ctx.fillStyle = p.color;
      ctx.fillRect(bx + 42, 158, 68, 118);
      ctx.fillStyle = "#e4eeff";
      ctx.fillRect(bx + 48, 150, 56, 10);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 18px Inter, Arial, sans-serif";
      ctx.fillText(p.name, bx + 76, 306, 140);
      ctx.fillStyle = "#00D9FF";
      ctx.font = "700 15px Inter, Arial, sans-serif";
      ctx.fillText(p.code, bx + 76, 330);
    });

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = aniso;
    disposableTexs.push(tex);
    const m = new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.18,
      roughness: 0.38,
      envMapIntensity: 0.45,
    });
    m.userData.neonDay = 0.18;
    m.userData.neonNight = 1.0;
    neonMaterials.push(m);
    disposableMats.push(m);
    texCache.set(key, m);
    return m;
  }

  // Texture nhãn lon NovaPop khổng lồ đặt tại quảng trường
  function giantCanLabelMat() {
    const key = "giant_can_label";
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");
    const gr = ctx.createLinearGradient(0, 0, 1024, 512);
    gr.addColorStop(0, "#7047EB");
    gr.addColorStop(0.5, "#4f26d4");
    gr.addColorStop(1, "#7047EB");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 1024, 512);

    // Dải sóng cyan & hồng neon
    ctx.fillStyle = "#00D9FF";
    ctx.fillRect(0, 48, 1024, 24);
    ctx.fillStyle = "#FF4D9D";
    ctx.fillRect(0, 436, 1024, 28);

    // Tia năng lượng chéo
    ctx.save();
    ctx.translate(512, 256);
    ctx.rotate(-0.18);
    ctx.fillStyle = "rgba(0,217,255,0.22)";
    ctx.fillRect(-540, -64, 1080, 128);
    ctx.restore();

    for (const cx of [256, 768]) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "italic 900 104px Inter, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("NovaPop", cx, 232);
      ctx.fillStyle = "#00D9FF";
      ctx.font = "800 32px Inter, Arial, sans-serif";
      ctx.fillText("COLA SPARKLING · 330ML", cx, 326);
    }

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = aniso;
    disposableTexs.push(tex);
    const m = new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.08,
      roughness: 0.28,
      metalness: 0.38,
      envMapIntensity: 0.9,
    });
    m.userData.neonDay = 0.08;
    m.userData.neonNight = 0.72;
    neonMaterials.push(m);
    disposableMats.push(m);
    texCache.set(key, m);
    return m;
  }

  // Dashboard trực tiếp cập nhật từ state thật của ứng dụng
  function createLiveDashboard(titleText, accentHex = "#00D9FF") {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.scale(2, 2);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = aniso;
    disposableTexs.push(tex);

    const material = new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.3,
      roughness: 0.3,
    });
    material.userData.neonDay = 0.3;
    material.userData.neonNight = 1.05;
    neonMaterials.push(material);
    disposableMats.push(material);

    function redraw(state) {
      ctx.fillStyle = "#0d132b";
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#182247";
      ctx.fillRect(0, 0, 512, 42);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 512, 5);
      ctx.fillStyle = "#F8FAFF";
      ctx.font = "800 19px Inter, Arial, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(titleText, 16, 24);

      const cur = state ? active(state) : null;
      const totalStock = state ? state.stock.reduce((a, b) => a + b, 0) : 160;
      const rev = state ? revenue(state) : 22440000;
      const doneCount = state ? done(state).length : 6;

      [
        { k: "DOANH THU", v: money(rev), col: "#FF4D9D" },
        { k: "TỒN KHO", v: `${number(totalStock)} thùng`, col: "#00D9FF" },
        { k: "ĐÃ GIAO", v: `${doneCount} đơn`, col: "#7047EB" },
      ].forEach((card, i) => {
        const bx = 16 + i * 164;
        ctx.fillStyle = "#151f40";
        ctx.fillRect(bx, 54, 152, 66);
        ctx.fillStyle = card.col;
        ctx.fillRect(bx, 54, 152, 4);
        ctx.fillStyle = "#94a3c8";
        ctx.font = "700 11px Inter, Arial, sans-serif";
        ctx.fillText(card.k, bx + 10, 72);
        ctx.fillStyle = "#F8FAFF";
        ctx.font = "800 17px Inter, Arial, sans-serif";
        ctx.fillText(card.v, bx + 10, 98, 134);
      });

      const stocks = state ? state.stock : products.map((p) => p.stock);
      const maxS = Math.max(80, ...stocks);
      products.forEach((p, i) => {
        const bx = 16 + i * 122;
        ctx.fillStyle = "#162044";
        ctx.fillRect(bx, 136, 110, 74);
        ctx.fillStyle = "#F8FAFF";
        ctx.font = "700 13px Inter, Arial, sans-serif";
        ctx.fillText(p.name, bx + 8, 154, 94);
        ctx.fillStyle = "#b8c7eb";
        ctx.font = "800 14px Inter, Arial, sans-serif";
        ctx.fillText(`${stocks[i]} th`, bx + 8, 174);
        ctx.fillStyle = p.color;
        ctx.fillRect(bx + 8, 188, Math.max(8, (stocks[i] / maxS) * 94), 12);
      });

      ctx.fillStyle = "#182348";
      ctx.fillRect(16, 222, 480, 24);
      ctx.fillStyle = cur ? "#00D9FF" : "#10B981";
      ctx.font = "700 12px Inter, Arial, sans-serif";
      ctx.fillText(
        cur
          ? `ĐANG ĐIỀU PHỐI ${cur.id} · ${stages[cur.stage].toUpperCase()} · ${cur.qty} THÙNG ${products[cur.sku].name.toUpperCase()}`
          : "NOVAPOP SMART INDUSTRIAL CAMPUS V3.0 · HỆ THỐNG SẴN SÀNG",
        24,
        235,
        464,
      );
      tex.needsUpdate = true;
    }

    redraw(null);
    const entry = { material, redraw };
    dashboards.push(entry);
    return entry;
  }

  // Gộp các khối màu tĩnh đồng nhất thành một BufferGeometry để giảm draw calls
  function batch(rootGroup) {
    rootGroup.updateWorldMatrix(true, true);
    const inverse = rootGroup.matrixWorld.clone().invert();
    const keep = [];
    const list = [];

    rootGroup.traverse((o) => {
      if (
        !o.isMesh ||
        o.isInstancedMesh ||
        o.material.map ||
        o.material.transparent ||
        o.material.emissive?.getHex() !== 0 ||
        o.material.metalness > 0.45 ||
        o.userData.exempt
      ) {
        return;
      }
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      for (const attr of Object.keys(geo.attributes)) {
        if (!["position", "normal"].includes(attr)) geo.deleteAttribute(attr);
      }
      const posAttr = geo.getAttribute("position");
      const count = posAttr.count;
      const col = new Float32Array(count * 3);
      const uv = new Float32Array(count * 2);
      for (let j = 0; j < count; j++) {
        o.material.color.toArray(col, j * 3);
        const px = posAttr.getX(j);
        const py = posAttr.getY(j);
        const pz = posAttr.getZ(j);
        uv[j * 2] = (px + pz) * 0.32;
        uv[j * 2 + 1] = (py + px * 0.25) * 0.32;
      }
      geo.setAttribute("color", new T.BufferAttribute(col, 3));
      geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
      list.push(geo);
      keep.push(o);
    });

    if (!list.length) return null;
    const combo = mergeGeometries(list);
    keep.forEach((o) => o.removeFromParent());
    list.forEach((g) => g.dispose());
    const mergedMat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.08,
      envMapIntensity: 0.5,
      bumpMap: fineBumpTex,
      bumpScale: 0.016,
    });
    disposableGeoms.push(combo);
    disposableMats.push(mergedMat);
    const merged = new T.Mesh(combo, mergedMat);
    merged.castShadow = true;
    merged.receiveShadow = true;
    rootGroup.add(merged);
    return merged;
  }

  function updateNeonTheme(isNight) {
    for (const m of neonMaterials) {
      m.emissiveIntensity = isNight
        ? (m.userData.neonNight ?? 1.6)
        : (m.userData.neonDay ?? 0.42);
    }
  }

  function updateDashboards(state) {
    for (const d of dashboards) d.redraw(state);
  }

  function disposeAll() {
    disposableGeoms.forEach((g) => g.dispose?.());
    disposableMats.forEach((m) => m.dispose?.());
    disposableTexs.forEach((t) => t.dispose?.());
  }

  return {
    mat,
    facadeGlassMat,
    innerGlassMat,
    doorGlassMat,
    metalMat,
    darkMetalMat,
    chromeMat,
    solarMat,
    ledCyan,
    ledViolet,
    ledPink,
    ledWarm,
    geom,
    group,
    obj,
    block,
    tube,
    sphere,
    rod,
    shade,
    surfaceTexture,
    makeSign,
    vietnamFlagMat,
    productBillboardMat,
    giantCanLabelMat,
    createLiveDashboard,
    fineBumpTex,
    roadBumpTex,
    batch,
    updateNeonTheme,
    updateDashboards,
    disposeAll,
  };
}
