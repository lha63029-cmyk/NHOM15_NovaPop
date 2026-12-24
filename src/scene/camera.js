import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CAMERA_VIEWS, TOUR_SEQUENCE } from "./constants.js";

// Giai đoạn 1: Hệ thống Camera Isometric 360°, chuyển cảnh mượt, theo dõi nhân vật / xe tải và Auto-Tour.
export function createCameraController(canvas, renderer, onStateChange = () => {}) {
  const cam = new T.OrthographicCamera(-14, 14, 10, -10, 0.1, 240);
  const orbit = new OrbitControls(cam, canvas);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.095;
  orbit.enableRotate = true;
  orbit.enablePan = true;
  orbit.screenSpacePanning = false;
  orbit.rotateSpeed = 0.68;
  orbit.panSpeed = 0.85;
  orbit.zoomSpeed = 0.9;
  orbit.minPolarAngle = 0.08;
  orbit.maxPolarAngle = 1.46;
  orbit.minZoom = 0.45;
  orbit.maxZoom = 6.5;

  let selection = "all";
  let aspect = 1;
  let w = 0;
  let h = 0;
  let flight = null;
  let zoomGoal = null;

  // Chế độ theo dõi mục tiêu động: { type: 'actor'|'truck', id, getPosition: () => Vector3, label }
  let followTarget = null;
  let followOffset = new T.Vector3(16, 17, 16);

  // Chế độ tự động tham quan công ty
  let tourActive = false;
  let tourIndex = 0;
  let tourTimer = 0;
  const TOUR_HOLD_SEC = 4.6;

  function emitState() {
    onStateChange({
      view: selection,
      tour: tourActive,
      follow: followTarget ? { type: followTarget.type, id: followTarget.id, label: followTarget.label } : null,
    });
  }

  function computePose(key) {
    const preset = CAMERA_VIEWS[key] || CAMERA_VIEWS.all;
    const [x, y, z, dx, dy, az, polar] = preset.params;
    const span = Math.max(dx, dy * aspect);
    const zoom = 28 / span;
    const center = new T.Vector3(x, y, z);
    const pos = new T.Vector3().setFromSphericalCoords(46, polar, az).add(center);
    return { center, pos, zoom };
  }

  function setView(key, instant = false, { keepTour = false } = {}) {
    if (!CAMERA_VIEWS[key]) key = "all";
    selection = key;
    followTarget = null;
    if (!keepTour && tourActive) {
      tourActive = false;
    }
    const { center, pos, zoom } = computePose(key);
    orbit.minZoom = Math.min(0.42, zoom * 0.52);
    orbit.maxZoom = Math.max(6.2, zoom * 3.4);
    zoomGoal = null;

    if (instant) {
      cam.position.copy(pos);
      orbit.target.copy(center);
      cam.zoom = zoom;
      cam.updateProjectionMatrix();
      orbit.update();
      flight = null;
    } else {
      flight = {
        start: performance.now(),
        duration: 720,
        fromPos: cam.position.clone(),
        fromTarget: orbit.target.clone(),
        fromZoom: cam.zoom,
        toPos: pos,
        toTarget: center,
        toZoom: zoom,
      };
    }
    emitState();
  }

  function startFollow(descriptor) {
    tourActive = false;
    flight = null;
    zoomGoal = null;
    followTarget = descriptor;
    const p = descriptor.getPosition();
    if (p) {
      const targetZoom = descriptor.type === "truck" ? 2.45 : 3.4;
      orbit.minZoom = 0.5;
      orbit.maxZoom = 7.0;
      const offset = descriptor.type === "truck"
        ? new T.Vector3(14, 15, 16)
        : new T.Vector3(11, 13, 12);
      followOffset.copy(offset);
      flight = {
        start: performance.now(),
        duration: 550,
        fromPos: cam.position.clone(),
        fromTarget: orbit.target.clone(),
        fromZoom: cam.zoom,
        toPos: p.clone().add(offset),
        toTarget: p.clone().add(new T.Vector3(0, 1.0, 0)),
        toZoom: targetZoom,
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
    zoomGoal = T.MathUtils.clamp(
      (zoomGoal ?? cam.zoom) * factor,
      orbit.minZoom,
      orbit.maxZoom,
    );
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
    cam.left = -14;
    cam.right = 14;
    cam.top = 14 / aspect;
    cam.bottom = -14 / aspect;
    cam.updateProjectionMatrix();
    if (!followTarget) setView(selection, true, { keepTour: tourActive });
  }

  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  orbit.saveState();

  // Khi người dùng tự xoay/kéo chuột: hủy flight & tour, cập nhật góc offset nếu đang follow
  orbit.addEventListener("start", () => {
    flight = null;
    zoomGoal = null;
    if (tourActive) {
      tourActive = false;
      emitState();
    }
  });
  orbit.addEventListener("change", () => {
    if (followTarget && !flight) {
      followOffset.copy(cam.position).sub(orbit.target);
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
        const livePos = followTarget.getPosition();
        if (livePos) {
          flight.toTarget.set(livePos.x, livePos.y + 1.0, livePos.z);
          flight.toPos.copy(flight.toTarget).add(followOffset);
        }
      }
      cam.position.lerpVectors(flight.fromPos, flight.toPos, ease);
      orbit.target.lerpVectors(flight.fromTarget, flight.toTarget, ease);
      cam.zoom = flight.fromZoom + (flight.toZoom - flight.fromZoom) * ease;
      cam.updateProjectionMatrix();
      if (t >= 1) flight = null;
    } else if (followTarget) {
      const livePos = followTarget.getPosition();
      if (livePos) {
        const desiredTarget = new T.Vector3(livePos.x, livePos.y + 1.0, livePos.z);
        const lerpAlpha = Math.min(1, dt * 6.5);
        orbit.target.lerp(desiredTarget, lerpAlpha);
        const desiredPos = orbit.target.clone().add(followOffset);
        cam.position.lerp(desiredPos, lerpAlpha);
      }
    }

    if (zoomGoal !== null) {
      cam.zoom += (zoomGoal - cam.zoom) * Math.min(1, dt * 12);
      if (Math.abs(cam.zoom - zoomGoal) < 0.004) {
        cam.zoom = zoomGoal;
        zoomGoal = null;
      }
      cam.updateProjectionMatrix();
    }

    orbit.update();
  }

  return {
    cam,
    orbit,
    setView,
    startFollow,
    stopFollow,
    setTour,
    isTouring: () => tourActive,
    getFollow: () => followTarget,
    getSelection: () => selection,
    zoom,
    resize,
    update,
    getSize: () => ({ w, h }),
  };
}
