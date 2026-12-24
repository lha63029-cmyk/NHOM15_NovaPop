import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { PALETTE, PI } from "./constants.js";
import { products, revenue, done, active, stages, number, money } from "../model.js";

// Quản lý tập trung vật liệu PBR, hình học dùng lại, canvas texture cục bộ và tối ưu batching.
export function createAssetKit() {
  const matCache = new Map();
  const geomCache = new Map();
  const texCache = new Map();
  const neonMaterials = []; // Danh sách vật liệu phát sáng tự động tăng cường vào ban đêm
  const screenTextures = [];

  function mat(c, opts = null) {
    if (c?.isMaterial) return c;
    const key = opts ? `${c}_${JSON.stringify(opts)}` : String(c);
    if (!matCache.has(key)) {
      const m = new T.MeshStandardMaterial({
        color: c,
        roughness: opts?.roughness ?? 0.62,
        metalness: opts?.metalness ?? 0.08,
        emissive: opts?.emissive ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        transparent: opts?.transparent ?? false,
        opacity: opts?.opacity ?? 1,
        side: opts?.side ?? T.FrontSide,
        depthWrite: opts?.depthWrite ?? !(opts?.transparent),
      });
      if (opts?.neon) {
        m.userData.neonDay = opts.emissiveIntensity ?? 0.55;
        m.userData.neonNight = opts.nightIntensity ?? 1.65;
        neonMaterials.push(m);
      }
      matCache.set(key, m);
    }
    return matCache.get(key);
  }

  // Vật liệu kính trong suốt hiện đại
  const glassMat = new T.MeshPhysicalMaterial({
    color: 0xb7ecff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.12,
    metalness: 0.15,
    reflectivity: 0.85,
    depthWrite: false,
    side: T.DoubleSide,
  });

  // Vật liệu kính cửa tự động sáng rõ hơn một chút
  const doorGlassMat = new T.MeshPhysicalMaterial({
    color: 0x7ce6ff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.2,
    emissive: 0x006688,
    emissiveIntensity: 0.12,
    depthWrite: false,
    side: T.DoubleSide,
  });
  doorGlassMat.userData.neonDay = 0.12;
  doorGlassMat.userData.neonNight = 0.45;
  neonMaterials.push(doorGlassMat);

  // Kim loại phay bóng cho viền vách kính, trụ máy móc, tay nắm
  const metalMat = mat(0x94a8cc, { roughness: 0.28, metalness: 0.72 });
  const darkMetalMat = mat(0x1f2a4a, { roughness: 0.34, metalness: 0.65 });
  const chromeMat = mat(0xe2edff, { roughness: 0.18, metalness: 0.88 });

  function geom(key, factory) {
    if (!geomCache.has(key)) geomCache.set(key, factory());
    return geomCache.get(key);
  }

  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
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
      ? geom(`rb_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${r.toFixed(3)}_${seg}`, () =>
          new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w * 0.45, h * 0.45, d * 0.45)),
        )
      : geom("unit_box", () => new T.BoxGeometry(1, 1, 1));
    const m = obj(parent, g, c, x, y, z, opts);
    if (!r) m.scale.set(w, h, d);
    return m;
  }

  function tube(parent, x, y, z, rTop, h, c, rBot = rTop, seg = 18, opts = null) {
    const g = geom(
      `cyl_${rTop.toFixed(3)}_${rBot.toFixed(3)}_${h.toFixed(3)}_${seg}`,
      () => new T.CylinderGeometry(rTop, rBot, h, seg),
    );
    return obj(parent, g, c, x, y, z, opts);
  }

  function sphere(parent, x, y, z, r, c, seg = 14, opts = null) {
    const g = geom(`sph_${r.toFixed(3)}_${seg}`, () => new T.SphereGeometry(r, seg, seg));
    return obj(parent, g, c, x, y, z, opts);
  }

  function rod(parent, a, b, r, c, opts = null) {
    const u = new T.Vector3(...a);
    const v = new T.Vector3(...b);
    const mid = u.clone().lerp(v, 0.5);
    const len = u.distanceTo(v);
    const m = tube(parent, mid.x, mid.y, mid.z, r, len, c, r, 12, opts);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize());
    return m;
  }

  // Bóng tiếp xúc mềm dưới đồ nội thất và nhân vật
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext("2d");
  const sgr = sctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  sgr.addColorStop(0, "rgba(16,21,43,0.36)");
  sgr.addColorStop(0.6, "rgba(25,30,68,0.14)");
  sgr.addColorStop(1, "rgba(16,21,43,0)");
  sctx.fillStyle = sgr;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadowMat = new T.MeshBasicMaterial({
    transparent: true,
    map: new T.CanvasTexture(shadowCanvas),
    depthWrite: false,
  });

  function shade(parent, x, z, w, d, y = 0.015) {
    const m = new T.Mesh(
      geom("unit_plane", () => new T.PlaneGeometry(1, 1)),
      contactShadowMat,
    );
    m.position.set(x, y, z);
    m.rotation.x = -PI / 2;
    m.scale.set(w, d, 1);
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData.exempt = true;
    parent.add(m);
    return m;
  }

  // Texture mặt sàn gỗ / gạch văn phòng procedural cục bộ
  function floorTileTexture(baseHex, gridHex, style = "tile") {
    const key = `fl_${baseHex}_${gridHex}_${style}`;
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    if (style === "wood") {
      ctx.fillStyle = gridHex;
      for (let y = 0; y < 256; y += 32) {
        ctx.globalAlpha = y % 64 === 0 ? 0.07 : 0.03;
        ctx.fillRect(0, y, 256, 30);
        ctx.globalAlpha = 0.22;
        ctx.fillRect(0, y, 256, 2);
      }
      ctx.globalAlpha = 0.16;
      for (let y = 0; y < 256; y += 32) {
        const offset = (y / 32) % 2 === 0 ? 96 : 210;
        ctx.fillRect(offset, y, 2, 32);
      }
    } else if (style === "tech") {
      ctx.strokeStyle = gridHex;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 124, 124);
      ctx.strokeRect(130, 2, 124, 124);
      ctx.strokeRect(2, 130, 124, 124);
      ctx.strokeRect(130, 130, 124, 124);
      ctx.fillStyle = "#00D9FF";
      ctx.globalAlpha = 0.28;
      ctx.fillRect(125, 125, 6, 6);
    } else {
      ctx.strokeStyle = gridHex;
      ctx.globalAlpha = 0.26;
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 126, 126);
      ctx.strokeRect(129, 1, 126, 126);
      ctx.strokeRect(1, 129, 126, 126);
      ctx.strokeRect(129, 129, 126, 126);
    }
    ctx.globalAlpha = 1;
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  // Biển tên phòng ban bằng tiếng Việt có khung hiện đại và điểm nhấn màu phòng ban
  function makeSign(
    parent,
    text,
    x,
    y,
    z,
    w,
    h,
    {
      bg = "#10152B",
      fg = "#F4F7FF",
      accent = "#00D9FF",
      sub = "",
      glow = true,
      italic = false,
      rotY = 0,
    } = {},
  ) {
    const key = `sg_${text}_${sub}_${bg}_${fg}_${accent}_${w.toFixed(2)}_${h.toFixed(2)}_${italic}`;
    if (!texCache.has(key)) {
      const c = document.createElement("canvas");
      c.width = 640;
      c.height = Math.max(120, Math.round((640 * h) / w));
      const ctx = c.getContext("2d");

      // Nền bo góc hiện đại
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, c.width, c.height);

      // Dải neon phía trên và dưới
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, c.width, Math.max(8, c.height * 0.08));
      ctx.fillRect(0, c.height - Math.max(6, c.height * 0.06), c.width, Math.max(6, c.height * 0.06));

      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const mainSize = Math.floor(c.height * (sub ? 0.36 : 0.46));
      ctx.font = `${italic ? "italic " : ""}800 ${mainSize}px Inter, Arial, sans-serif`;
      ctx.fillText(text, c.width / 2, sub ? c.height * 0.42 : c.height * 0.52, c.width - 44);

      if (sub) {
        ctx.fillStyle = accent;
        ctx.font = `700 ${Math.floor(c.height * 0.21)}px Inter, Arial, sans-serif`;
        ctx.fillText(sub, c.width / 2, c.height * 0.76, c.width - 44);
      }

      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      const m = new T.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new T.Color(glow ? 0xffffff : 0x222233),
        emissiveIntensity: glow ? 0.36 : 0.05,
        roughness: 0.35,
        metalness: 0.1,
        side: T.DoubleSide,
      });
      if (glow) {
        m.userData.neonDay = 0.36;
        m.userData.neonNight = 1.1;
        neonMaterials.push(m);
      }
      texCache.set(key, m);
    }
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), texCache.get(key));
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData.exempt = true;
    parent.add(mesh);
    return mesh;
  }

  // Texture màn hình máy tính hiển thị biểu đồ dữ liệu văn phòng
  function monitorScreenMat(variant = 0) {
    const key = `mon_${variant}`;
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 144;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0e1530";
    ctx.fillRect(0, 0, 256, 144);
    // Top bar
    ctx.fillStyle = "#1c284f";
    ctx.fillRect(0, 0, 256, 20);
    const colors = ["#7C3AED", "#00D9FF", "#FF4DA6", "#10B981"];
    ctx.fillStyle = colors[variant % colors.length];
    ctx.fillRect(8, 6, 46, 8);
    // Sidebar
    ctx.fillStyle = "#151f40";
    ctx.fillRect(0, 20, 44, 124);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === variant % 4 ? colors[i] : "#354575";
      ctx.fillRect(8, 32 + i * 20, 28, 8);
    }
    // Chart area
    if (variant % 3 === 0) {
      // Bar chart
      const vals = [44, 72, 58, 92, 65, 84];
      vals.forEach((v, i) => {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(60 + i * 30, 126 - v * 0.85, 18, v * 0.85);
      });
    } else if (variant % 3 === 1) {
      // Line chart
      ctx.strokeStyle = "#00D9FF";
      ctx.lineWidth = 4;
      ctx.beginPath();
      [110, 88, 95, 62, 70, 40, 48].forEach((y, i) => {
        const x = 58 + i * 30;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = "#FF4DA6";
      ctx.fillRect(58, 114, 76, 14);
      ctx.fillStyle = "#7C3AED";
      ctx.fillRect(146, 114, 88, 14);
    } else {
      // Data table + cards
      for (let r = 0; r < 4; r++) {
        ctx.fillStyle = r % 2 ? "#1a254d" : "#22305e";
        ctx.fillRect(56, 30 + r * 24, 186, 16);
        ctx.fillStyle = colors[(r + variant) % colors.length];
        ctx.fillRect(62, 34 + r * 24, 38, 8);
        ctx.fillStyle = "#9fb3df";
        ctx.fillRect(112, 35 + r * 24, 82, 6);
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.1,
    });
    m.userData.neonDay = 0.45;
    m.userData.neonNight = 1.15;
    neonMaterials.push(m);
    texCache.set(key, m);
    return m;
  }

  // Màn hình Dashboard lớn trên tường tự động vẽ lại dữ liệu thật từ state hệ thống!
  function createLiveDashboard(titleText, accentHex = "#00D9FF") {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;

    const material = new T.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.1,
    });
    material.userData.neonDay = 0.5;
    material.userData.neonNight = 1.25;
    neonMaterials.push(material);

    function redraw(state) {
      ctx.fillStyle = "#0c1228";
      ctx.fillRect(0, 0, 512, 256);

      // Header bar
      ctx.fillStyle = "#172042";
      ctx.fillRect(0, 0, 512, 44);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 512, 5);
      ctx.fillStyle = "#F4F7FF";
      ctx.font = "800 20px Inter, Arial, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(titleText, 18, 25);

      const cur = state ? active(state) : null;
      ctx.fillStyle = cur ? "#FF4DA6" : "#10B981";
      ctx.beginPath();
      ctx.arc(482, 24, 8, 0, PI * 2);
      ctx.fill();

      // KPI cards row
      const totalStock = state ? state.stock.reduce((a, b) => a + b, 0) : 160;
      const rev = state ? revenue(state) : 22440000;
      const doneCount = state ? done(state).length : 6;
      const cards = [
        { k: "DOANH THU", v: money(rev), c: "#FF4DA6" },
        { k: "TỔNG TỒN KHO", v: `${number(totalStock)} thùng`, c: "#00D9FF" },
        { k: "ĐƠN HOÀN TẤT", v: `${doneCount} đơn`, c: "#7C3AED" },
      ];
      cards.forEach((item, i) => {
        const bx = 16 + i * 164;
        ctx.fillStyle = "#141d3c";
        ctx.fillRect(bx, 56, 152, 64);
        ctx.fillStyle = item.c;
        ctx.fillRect(bx, 56, 152, 4);
        ctx.fillStyle = "#94a3c8";
        ctx.font = "700 11px Inter, Arial, sans-serif";
        ctx.fillText(item.k, bx + 10, 74);
        ctx.fillStyle = "#F4F7FF";
        ctx.font = "800 17px Inter, Arial, sans-serif";
        ctx.fillText(item.v, bx + 10, 100, 134);
      });

      // Stock bars cho 4 vị NovaPop
      const stocks = state ? state.stock : products.map((p) => p.stock);
      const maxStock = Math.max(80, ...stocks);
      ctx.fillStyle = "#94a3c8";
      ctx.font = "700 12px Inter, Arial, sans-serif";
      ctx.fillText("TỒN KHO 4 DÒNG NƯỚC NOVAPOP", 18, 140);

      products.forEach((p, i) => {
        const bx = 18 + i * 122;
        const pct = Math.min(1, stocks[i] / maxStock);
        ctx.fillStyle = "#162044";
        ctx.fillRect(bx, 154, 108, 66);
        ctx.fillStyle = p.color;
        ctx.fillRect(bx + 8, 198, Math.max(8, pct * 92), 12);
        ctx.fillStyle = "#F4F7FF";
        ctx.font = "700 13px Inter, Arial, sans-serif";
        ctx.fillText(p.name, bx + 8, 170, 94);
        ctx.fillStyle = "#b9c8ec";
        ctx.font = "800 14px Inter, Arial, sans-serif";
        ctx.fillText(`${stocks[i]} th`, bx + 8, 188);
      });

      // Footer trạng thái đơn hàng hiện tại
      ctx.fillStyle = "#161f42";
      ctx.fillRect(16, 226, 480, 22);
      ctx.fillStyle = cur ? "#00D9FF" : "#10B981";
      ctx.font = "700 12px Inter, Arial, sans-serif";
      ctx.fillText(
        cur
          ? `ĐANG ĐIỀU PHỐI ${cur.id} · ${stages[cur.stage].toUpperCase()} · ${cur.qty} THÙNG ${products[cur.sku].name.toUpperCase()}`
          : "HỆ THỐNG NOVAPOP AI OFFICE V2 · SẴN SÀNG TIẾP NHẬN ĐƠN HÀNG MỚI",
        24,
        238,
        464,
      );

      tex.needsUpdate = true;
    }

    redraw(null);
    const entry = { material, redraw };
    screenTextures.push(entry);
    return entry;
  }

  // Gom các khối tĩnh đồng dạng vật liệu màu để giảm số lượng draw call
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
      const geo = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      for (const attr of Object.keys(geo.attributes)) {
        if (!["position", "normal"].includes(attr)) geo.deleteAttribute(attr);
      }
      const count = geo.getAttribute("position").count;
      const col = new Float32Array(count * 3);
      for (let j = 0; j < count; j++) {
        o.material.color.toArray(col, j * 3);
      }
      geo.setAttribute("color", new T.BufferAttribute(col, 3));
      list.push(geo);
      keep.push(o);
    });

    if (!list.length) return null;
    const combo = mergeGeometries(list);
    keep.forEach((o) => o.removeFromParent());
    list.forEach((g) => g.dispose());
    const merged = new T.Mesh(
      combo,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.65,
        metalness: 0.08,
      }),
    );
    merged.castShadow = true;
    merged.receiveShadow = true;
    rootGroup.add(merged);
    return merged;
  }

  function updateNeonTheme(isNight) {
    for (const m of neonMaterials) {
      m.emissiveIntensity = isNight
        ? (m.userData.neonNight ?? 1.5)
        : (m.userData.neonDay ?? 0.45);
    }
  }

  function updateDashboards(state) {
    for (const d of screenTextures) d.redraw(state);
  }

  return {
    mat,
    glassMat,
    doorGlassMat,
    metalMat,
    darkMetalMat,
    chromeMat,
    geom,
    group,
    obj,
    block,
    tube,
    sphere,
    rod,
    shade,
    floorTileTexture,
    makeSign,
    monitorScreenMat,
    createLiveDashboard,
    batch,
    updateNeonTheme,
    updateDashboards,
  };
}
