// Tầng mở rộng Digital Twin 3D V4.0: Bản đồ nhiệt hoạt động (Activity Heatmap 3D),
// Đèn cảnh báo sự cố/thiếu kho trực quan & Điểm bấm tương tác Phòng ban (Department Picker).
import * as T from "three";
import { ZONES } from "./campus.js";

export function buildDigitalTwinV4Layer(world) {
  const heatmapGroup = new T.Group();
  heatmapGroup.visible = false;
  world.add(heatmapGroup);

  const alertGroup = new T.Group();
  world.add(alertGroup);

  const clickables = [];

  // 1. Bản đồ nhiệt hoạt động cho 7 phân khu (độ đậm & màu biến thiên theo số liệu ERP thật!)
  const heatDefs = [
    { key: "admin", label: "Khu A · Hành chính & AI", x: -28, z: 11, w: 33, d: 19, y: 0.34 },
    { key: "factory", label: "Khu B · Nhà máy Sản xuất", x: -3, z: -22.5, w: 35, d: 24, y: 0.34 },
    { key: "rawWarehouse", label: "Khu C · Kho Nguyên liệu BOM", x: -40, z: -23, w: 29, d: 23, y: 0.34 },
    { key: "finishedWarehouse", label: "Khu D · Kho Thành phẩm", x: 29, z: -23, w: 21, d: 23, y: 0.34 },
    { key: "logistics", label: "Khu E · Logistics & Vận tải", x: 48, z: 1, w: 17, d: 70, y: 0.22 },
    { key: "amenity", label: "Khu F · Sinh hoạt & Căn tin", x: 11, z: 11, w: 34, d: 19, y: 0.26 },
    { key: "gates", label: "Khu G · Cổng & Bãi đỗ xe", x: -21, z: 30, w: 68, d: 14, y: 0.22 },
  ];

  const heatMeshes = {};
  for (const h of heatDefs) {
    const mat = new T.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(h.w, h.d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(h.x, h.y, h.z);
    mesh.userData = { exempt: true, pickType: "department", deptZone: h.key, label: `${h.label} · Xem nhiệm vụ phòng ban` };
    heatmapGroup.add(mesh);

    // Viền phát sáng quanh mỗi phân khu
    const edges = new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(h.w, 0.25, h.d)),
      new T.LineBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.8 }),
    );
    edges.position.set(h.x, h.y + 0.15, h.z);
    edges.userData.exempt = true;
    heatmapGroup.add(edges);

    heatMeshes[h.key] = { mesh, mat, edges, score: 0.35 };
    clickables.push(mesh);
  }

  // 2. Đèn cảnh báo 3D (hình kim cương quay + vòng sóng) khi Kho thiếu hàng hoặc Máy cần bảo trì/gặp sự cố!
  function createAlertBeacon(x, y, z, colorHex, pickType, label) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.visible = false;

    const mat = new T.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const gem = new T.Mesh(new T.OctahedronGeometry(1.05, 0), mat);
    gem.userData = { exempt: true, pickType, label };
    g.add(gem);
    clickables.push(gem);

    const ringMat = new T.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      side: T.DoubleSide,
    });
    const ring = new T.Mesh(new T.RingGeometry(1.35, 1.75, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.2;
    ring.userData.exempt = true;
    g.add(ring);

    alertGroup.add(g);
    return { group: g, gem, ring, ringMat, baseY: y };
  }

  const beacons = {
    factoryFault: createAlertBeacon(-3, 12.6, -22.5, 0xef4444, "machine", "Cảnh báo Khu B · Thiết bị cần bảo trì / gặp sự cố"),
    lowRaw: createAlertBeacon(-40, 10.8, -23, 0xf59e0b, "rawWarehouse", "Cảnh báo Khu C · Nguyên liệu BOM dưới ngưỡng an toàn"),
    lowStock: createAlertBeacon(29, 11.2, -23, 0xf43f5e, "warehouse", "Cảnh báo Khu D · Thành phẩm sắp hết hàng"),
  };

  let heatmapOn = false;
  let alertFlags = { factoryFault: false, lowRaw: false, lowStock: false };

  function setHeatmapVisible(on) {
    heatmapOn = !!on;
    heatmapGroup.visible = heatmapOn;
  }

  function setZoneHeatmap(scores = {}) {
    for (const [k, entry] of Object.entries(heatMeshes)) {
      const v = Math.max(0.1, Math.min(1, Number(scores[k] ?? entry.score)));
      entry.score = v;
      const col = v >= 0.72 ? 0xf43f5e : v >= 0.48 ? 0xf59e0b : 0x06b6d4;
      entry.mat.color.setHex(col);
      entry.edges.material.color.setHex(col);
    }
  }

  function setAlerts(flags = {}) {
    alertFlags = {
      factoryFault: Boolean(flags.factoryFault),
      lowRaw: Boolean(flags.lowRaw),
      lowStock: Boolean(flags.lowStock),
    };
    beacons.factoryFault.group.visible = alertFlags.factoryFault;
    beacons.lowRaw.group.visible = alertFlags.lowRaw;
    beacons.lowStock.group.visible = alertFlags.lowStock;
  }

  function update(dt, time) {
    if (heatmapOn) {
      for (const entry of Object.values(heatMeshes)) {
        entry.mat.opacity = 0.22 + entry.score * 0.24 + 0.05 * Math.sin(time * 3.0);
      }
    }
    for (const b of Object.values(beacons)) {
      if (!b.group.visible) continue;
      b.gem.rotation.y += dt * 2.6;
      b.group.position.y = b.baseY + Math.sin(time * 3.8) * 0.45;
      const pulse = 1 + 0.35 * ((time * 1.1) % 1);
      b.ring.scale.setScalar(pulse);
      b.ringMat.opacity = Math.max(0.1, 0.78 * (1 - ((time * 1.1) % 1)));
    }
  }

  return {
    clickables,
    setHeatmapVisible,
    isHeatmapVisible: () => heatmapOn,
    setZoneHeatmap,
    setAlerts,
    update,
  };
}
