import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CAMERA_VIEWS, TOUR_SEQUENCE } from "./campus.js";

// Camera kép 360° cho khuôn viên 120m x 90m:
// - Chế độ "perspective" (Mặc định — 3D Thật): Phối cảnh điện ảnh (FOV 38°) có chiều sâu thực, thấy rõ bầu trời vật lý Sky & mây 3D.
// - Chế độ "ortho" (Sa bàn Isometric): Phép chiếu song song cổ điển để quan sát quy hoạch phẳng.
// Hỗ trợ chuyển đổi mượt 1 chạm, theo dõi nhân vật / xe tải, Auto-Tour từ Cổng chính.
export function createCameraController(
  canvas,
  renderer,
  onStateChange = () => {},
  { onResize = () => {}, onCameraChange = () => {} } = {},
) {
  const FOV_DEG = 36;
  const HALF_FOV_TAN = Math.tan(T.MathUtils.degToRad(FOV_DEG / 2));

  const perspCam = new T.PerspectiveCamera(FOV_DEG, 1.5, 0.12, 2600);
  const orthoCam = new T.OrthographicCamera(-40, 40, 28, -28, 0.12, 1600);

  let projection = "perspective";
  let activeCam = perspCam;

  const orbit = new OrbitControls(activeCam, canvas);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.09;
  orbit.enableRotate = true;
  orbit.enablePan = true;
  orbit.screenSpacePanning = false;
  orbit.rotateSpeed = 0.68;
  orbit.panSpeed = 1.05;
  orbit.zoomSpeed = 1.45;
  orbit.minPolarAngle = 0.08;
  orbit.maxPolarAngle = 1.54; // Cho phép hạ thẳng tầm mắt bên trong từng phòng & ngắm sát nhân vật!
  orbit.minZoom = 0.08;
  orbit.maxZoom = 36.0;
  orbit.minDistance = 1.5;
  orbit.maxDistance = 680;

  let selection = "all";
  let aspect = 1.5;
  let w = 0;
  let h = 0;
  let flight = null;
  let zoomGoal = null;
  let distGoal = null;
  let followTarget = null;
  let followOffset = new T.Vector3(14, 10, 16);

  let tourActive = false;
  let tourIndex = 0;
  let tourTimer = 0;
  const TOUR_HOLD_SEC = 4.8;

  function emitState() {
    onStateChange({
      view: selection,
      projection,
      tour: tourActive,
      follow: followTarget
        ? {
            type: followTarget.type,
            id: followTarget.id,
            label: followTarget.label,
            mode: followTarget.mode || "free",
          }
        : null,
    });
  }

  function computePose(key, mode = projection) {
    const preset = CAMERA_VIEWS[key] || CAMERA_VIEWS.all;
    const [x, y, z, dx, dy, az, polar] = preset.params;
    const center =
      mode === "perspective" && key === "all"
        ? new T.Vector3(0, 2.5, 6.0)
        : new T.Vector3(x, y, z);

    if (mode === "ortho") {
      const span = Math.max(dx, dy * aspect);
      const zoom = 80 / span;
      const pos = new T.Vector3().setFromSphericalCoords(240, polar, az).add(center);
      return { center, pos, zoom };
    }

    // Chế độ Phối cảnh 3D thật: tính khoảng cách khớp chính xác cả chiều ngang & dọc theo tỷ lệ khung hình thực tế
    const perspAz = key === "all" ? 0.24 : az;
    const perspPolar =
      key === "firstPerson"
        ? 1.44
        : key === "topDown"
          ? 0.14
          : key === "gate"
            ? 1.18
            : key === "all"
              ? 1.0
              : Math.min(1.24, polar + 0.06);
    const elev = Math.PI / 2 - perspPolar;
    const cAz = Math.abs(Math.cos(perspAz));
    const sAz = Math.abs(Math.sin(perspAz));
    const projW = dx * cAz + dy * sAz;
    const projH = (dy * cAz + dx * sAz) * Math.sin(elev) + 12 * Math.cos(elev);
    const padW = key === "all" ? 0.49 : 0.52;
    const padH = key === "all" ? 0.54 : 0.56;
    const distW = (projW * padW) / (HALF_FOV_TAN * Math.max(aspect, 0.65));
    const distH = (projH * padH) / HALF_FOV_TAN;
    const dist = key === "firstPerson" ? 13.5 : T.MathUtils.clamp(Math.max(distW, distH), 16, 440);
    const pos = new T.Vector3().setFromSphericalCoords(dist, perspPolar, perspAz).add(center);
    return { center, pos, zoom: 1 };
  }

  function setProjection(mode) {
    const next = mode === "ortho" ? "ortho" : "perspective";
    if (next === projection) return;

    const target = orbit.target.clone();
    const offset = activeCam.position.clone().sub(target);
    const curDist = Math.max(8, offset.length());
    const dir = offset.normalize();

    flight = null;
    zoomGoal = null;
    distGoal = null;
    projection = next;

    if (projection === "ortho") {
      const equivSpan = (curDist * HALF_FOV_TAN) / 0.54;
      orthoCam.zoom = T.MathUtils.clamp(80 / Math.max(8, equivSpan), 0.18, 9.0);
      orthoCam.position.copy(target).addScaledVector(dir, 240);
      orthoCam.updateProjectionMatrix();
      activeCam = orthoCam;
    } else {
      const equivSpan = 80 / Math.max(0.18, orthoCam.zoom);
      const equivDist = T.MathUtils.clamp((equivSpan * 0.54) / HALF_FOV_TAN, 10, 320);
      perspCam.position.copy(target).addScaledVector(dir, equivDist);
      perspCam.updateProjectionMatrix();
      activeCam = perspCam;
    }

    if (followTarget) {
      followOffset.copy(activeCam.position).sub(target);
    }

    orbit.object = activeCam;
    orbit.target.copy(target);
    orbit.update();
    onCameraChange(activeCam);
    emitState();
  }

  function setView(key, instant = false, { keepTour = false } = {}) {
    if (!CAMERA_VIEWS[key]) key = "all";
    selection = key;
    followTarget = null;
    if (!keepTour && tourActive) tourActive = false;
    const { center, pos, zoom } = computePose(key, projection);
    if (projection === "ortho") {
      orbit.minZoom = Math.min(0.15, zoom * 0.5);
      orbit.maxZoom = Math.max(36.0, zoom * 16.0);
    }
    zoomGoal = null;
    distGoal = null;

    if (instant) {
      activeCam.position.copy(pos);
      orbit.target.copy(center);
      if (projection === "ortho") {
        orthoCam.zoom = zoom;
        orthoCam.updateProjectionMatrix();
      } else {
        perspCam.updateProjectionMatrix();
      }
      orbit.update();
      flight = null;
    } else {
      flight = {
        start: performance.now(),
        duration: 860,
        fromPos: activeCam.position.clone(),
        fromTarget: orbit.target.clone(),
        fromZoom: projection === "ortho" ? orthoCam.zoom : 1,
        toPos: pos,
        toTarget: center,
        toZoom: zoom,
      };
    }
    emitState();
  }

  function computeFollowPose(targetDesc) {
    const p = targetDesc.getPosition();
    if (!p) return null;
    if (targetDesc.type === "truck" && typeof targetDesc.getHeading === "function") {
      const yaw = targetDesc.getHeading();
      const fwdX = Math.sin(yaw);
      const fwdZ = Math.cos(yaw);
      if (targetDesc.mode === "chase") {
        // Khi xe đang đỗ bốc hàng sát tường Đông Kho D (Dock 01: x < 48.5, z < -8), đặt góc máy thoáng phía sân Logistics Khu E tránh khuất tường kho!
        if (p.x < 48.5 && p.z < -8) {
          const camPos = new T.Vector3(p.x + 12.2, p.y + 8.4, p.z + 11.2);
          const lookAt = new T.Vector3(p.x + 0.8, p.y + 1.8, p.z);
          return { pos: camPos, target: lookAt };
        }
        // Góc nhìn bám theo xe tải giao hàng: theo mượt phía sau-trên đúng hướng mũi xe đang chạy!
        const camPos = new T.Vector3(p.x - fwdX * 14.5, p.y + 7.4, p.z - fwdZ * 14.5);
        const lookAt = new T.Vector3(p.x + fwdX * 5.2, p.y + 2.1, p.z + fwdZ * 5.2);
        return { pos: camPos, target: lookAt };
      }
    }
    const lookTarget = new T.Vector3(p.x, p.y + 1.5, p.z);
    return { pos: lookTarget.clone().add(followOffset), target: lookTarget };
  }

  function startFollow(descriptor) {
    tourActive = false;
    flight = null;
    zoomGoal = null;
    distGoal = null;
    // Cabin POV luôn cần chế độ Phối cảnh 3D Thật để nhìn xuyên kính chắn gió!
    if ((descriptor.mode === "cabin" || descriptor.mode === "chase") && projection !== "perspective") {
      setProjection("perspective");
    }
    followTarget = descriptor;
    const p = descriptor.getPosition();
    if (p) {
      const targetZoom = descriptor.type === "heli" ? 1.85 : descriptor.type === "truck" ? 2.6 : 4.2;
      orbit.minZoom = 0.45;
      orbit.maxZoom = 9.0;
      const offset =
        projection === "ortho"
          ? descriptor.type === "heli"
            ? new T.Vector3(44, 42, 46)
            : descriptor.type === "truck"
              ? new T.Vector3(36, 36, 38)
              : new T.Vector3(24, 26, 26)
          : descriptor.type === "heli"
            ? new T.Vector3(24, 15, 28)
            : descriptor.type === "truck"
              ? new T.Vector3(16, 9.5, 18)
              : new T.Vector3(11.5, 8.2, 13.5);
      followOffset.copy(offset);
      const pose = computeFollowPose(descriptor);
      flight = {
        start: performance.now(),
        duration: descriptor.mode === "cabin" ? 520 : 680,
        fromPos: activeCam.position.clone(),
        fromTarget: orbit.target.clone(),
        fromZoom: projection === "ortho" ? orthoCam.zoom : 1,
        toPos: pose ? pose.pos : p.clone().add(offset),
        toTarget: pose ? pose.target : p.clone().add(new T.Vector3(0, 1.5, 0)),
        toZoom: targetZoom,
      };
    }
    emitState();
  }

  function setFollowMode(mode) {
    if (!followTarget) return;
    if ((mode === "cabin" || mode === "chase") && projection !== "perspective") {
      setProjection("perspective");
    }
    followTarget.mode = mode;
    const pose = computeFollowPose(followTarget);
    if (pose) {
      flight = {
        start: performance.now(),
        duration: 460,
        fromPos: activeCam.position.clone(),
        fromTarget: orbit.target.clone(),
        fromZoom: projection === "ortho" ? orthoCam.zoom : 1,
        toPos: pose.pos,
        toTarget: pose.target,
        toZoom: projection === "ortho" ? orthoCam.zoom : 1,
      };
    }
    emitState();
  }

  function stopFollow() {
    if (!followTarget) return;
    followTarget = null;
    emitState();
  }

  function setTour(on) {
    tourActive = !!on;
    followTarget = null;
    if (tourActive) {
      tourIndex = 0;
      tourTimer = 0;
      setView(TOUR_SEQUENCE[0], false, { keepTour: true });
    } else {
      emitState();
    }
  }

  function zoom(factor) {
    flight = null;
    if (projection === "ortho") {
      zoomGoal = T.MathUtils.clamp(
        (zoomGoal ?? orthoCam.zoom) * factor,
        orbit.minZoom,
        orbit.maxZoom,
      );
    } else {
      const curDist = activeCam.position.distanceTo(orbit.target);
      distGoal = T.MathUtils.clamp(
        (distGoal ?? curDist) / factor,
        orbit.minDistance,
        orbit.maxDistance,
      );
    }
  }

  function resize() {
    const r = canvas.parentElement?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return;
    const nw = Math.round(r.width);
    const nh = Math.round(r.height);
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    aspect = w / h;
    renderer.setSize(w, h, false);

    perspCam.aspect = aspect;
    perspCam.updateProjectionMatrix();

    orthoCam.left = -40;
    orthoCam.right = 40;
    orthoCam.top = 40 / aspect;
    orthoCam.bottom = -40 / aspect;
    orthoCam.updateProjectionMatrix();

    onResize(w, h);
    if (!followTarget) setView(selection, true, { keepTour: tourActive });
  }

  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  orbit.saveState();

  orbit.addEventListener("start", () => {
    flight = null;
    zoomGoal = null;
    distGoal = null;
    // Nếu người dùng chủ động kéo chuột xoay tự do quanh xe tải -> chuyển sang bám tự do để không giật camera!
    if (followTarget?.type === "truck" && (followTarget.mode === "chase" || followTarget.mode === "cabin")) {
      followTarget.mode = "free";
      followOffset.copy(activeCam.position).sub(orbit.target);
      emitState();
    }
    if (tourActive) {
      tourActive = false;
      emitState();
    }
  });
  orbit.addEventListener("change", () => {
    if (followTarget && !flight) {
      followOffset.copy(activeCam.position).sub(orbit.target);
    }
  });

  function update(dt) {
    const now = performance.now();

    if (tourActive && !flight) {
      tourTimer += dt;
      if (tourTimer >= TOUR_HOLD_SEC) {
        tourTimer = 0;
        tourIndex = (tourIndex + 1) % TOUR_SEQUENCE.length;
        setView(TOUR_SEQUENCE[tourIndex], false, { keepTour: true });
      }
    }

    if (flight) {
      const t = Math.min((now - flight.start) / flight.duration, 1);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      if (followTarget) {
        const pose = computeFollowPose(followTarget);
        if (pose) {
          flight.toTarget.copy(pose.target);
          flight.toPos.copy(pose.pos);
        }
      }
      activeCam.position.lerpVectors(flight.fromPos, flight.toPos, ease);
      orbit.target.lerpVectors(flight.fromTarget, flight.toTarget, ease);
      if (projection === "ortho") {
        orthoCam.zoom = flight.fromZoom + (flight.toZoom - flight.fromZoom) * ease;
        orthoCam.updateProjectionMatrix();
      }
      if (t >= 1) flight = null;
    } else if (followTarget) {
      const pose = computeFollowPose(followTarget);
      if (pose) {
        const alpha = followTarget.mode === "cabin" ? Math.min(1, dt * 16.0) : Math.min(1, dt * 6.5);
        orbit.target.lerp(pose.target, alpha);
        activeCam.position.lerp(pose.pos, alpha);
      }
    }

    if (projection === "ortho" && zoomGoal !== null) {
      orthoCam.zoom += (zoomGoal - orthoCam.zoom) * Math.min(1, dt * 12);
      if (Math.abs(orthoCam.zoom - zoomGoal) < 0.005) {
        orthoCam.zoom = zoomGoal;
        zoomGoal = null;
      }
      orthoCam.updateProjectionMatrix();
    } else if (projection === "perspective" && distGoal !== null) {
      const offset = activeCam.position.clone().sub(orbit.target);
      const curDist = offset.length();
      if (curDist > 0.01) {
        const nextDist = curDist + (distGoal - curDist) * Math.min(1, dt * 12);
        offset.setLength(nextDist);
        activeCam.position.copy(orbit.target).add(offset);
        if (Math.abs(nextDist - distGoal) < 0.08) distGoal = null;
      }
    }

    orbit.update();
  }

  function getZoomMetric() {
    if (projection === "ortho") return orthoCam.zoom;
    const dist = Math.max(1.5, activeCam.position.distanceTo(orbit.target));
    return 112 / dist;
  }

  function getZoomPercent() {
    return Math.round(T.MathUtils.clamp(getZoomMetric() * 100, 18, 7500));
  }

  function setZoomPercent(pct) {
    const clamped = T.MathUtils.clamp(Number(pct) || 100, 18, 7500);
    const metric = clamped / 100;
    flight = null;
    if (projection === "ortho") {
      zoomGoal = T.MathUtils.clamp(metric, orbit.minZoom, orbit.maxZoom);
    } else {
      distGoal = T.MathUtils.clamp(112 / metric, orbit.minDistance, orbit.maxDistance);
    }
  }

  return {
    get cam() {
      return activeCam;
    },
    orbit,
    setView,
    setProjection,
    getProjection: () => projection,
    startFollow,
    setFollowMode,
    stopFollow,
    setTour,
    isTouring: () => tourActive,
    getFollow: () => followTarget,
    getSelection: () => selection,
    zoom,
    getZoomPercent,
    setZoomPercent,
    resize,
    update,
    getZoom: getZoomMetric,
    getSize: () => ({ w, h }),
  };
}
