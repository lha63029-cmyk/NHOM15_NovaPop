import * as T from "three";

// Raycasting tương tác trực tiếp với Nhân viên, Máy móc, Kho hàng, Xe tải & Chế độ Chỉ điểm 3D (Point-to-Command).
export function createInteraction(canvas, cameraCtrl, clickables, onPick) {
  const raycaster = new T.Raycaster();
  const groundPlane = new T.Plane(new T.Vector3(0, 1, 0), -0.24);
  const hitPoint = new T.Vector3();
  const hoverEl = canvas.parentElement?.querySelector("#hover");
  let downPos = null;
  let pointCommandMode = false;

  function setRay(e) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    raycaster.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      ),
      cameraCtrl.cam,
    );
    return r;
  }

  function rayPickGround(e) {
    const r = setRay(e);
    if (!r) return null;
    if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) return null;
    const x = Math.max(-56, Math.min(56, hitPoint.x));
    const z = Math.max(-41, Math.min(41, hitPoint.z));
    return { pickType: "groundPoint", x: +x.toFixed(2), z: +z.toFixed(2), label: `Chỉ điểm điều NPC tới (${x.toFixed(0)}m, ${z.toFixed(0)}m)` };
  }

  function rayPick(e) {
    if (pointCommandMode) return rayPickGround(e);
    const r = setRay(e);
    if (!r) return null;
    const hits = raycaster.intersectObjects(clickables, false);
    if (!hits.length) return null;
    // Ưu tiên nhân viên nếu tia đi xuyên qua vùng rộng của kho/máy
    const actorHit = hits.find((h) => h.object.userData.pickType === "actor");
    return (actorHit || hits[0]).object.userData;
  }

  canvas.addEventListener("pointerdown", (e) => {
    downPos = [e.clientX, e.clientY];
    if (hoverEl) hoverEl.hidden = true;
  });

  canvas.addEventListener("pointerup", (e) => {
    if (downPos && Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]) < 6) {
      const target = rayPick(e);
      if (target) onPick(target);
    }
    downPos = null;
  });

  canvas.addEventListener("pointermove", (e) => {
    if (e.buttons) return;
    const target = rayPick(e);
    canvas.style.cursor = pointCommandMode ? "crosshair" : target ? "pointer" : "grab";
    if (!hoverEl) return;
    hoverEl.hidden = !target;
    if (target) {
      const r = canvas.getBoundingClientRect();
      const { w } = cameraCtrl.getSize();
      hoverEl.textContent = target.label || "";
      hoverEl.style.left =
        Math.min(Math.max(10, w - 240), Math.max(10, e.clientX - r.left + 12)) + "px";
      hoverEl.style.top = Math.max(10, e.clientY - r.top - 36) + "px";
    }
  });

  canvas.addEventListener("pointerleave", () => {
    if (hoverEl) hoverEl.hidden = true;
    downPos = null;
  });

  canvas.addEventListener("dblclick", () => {
    if (!pointCommandMode) cameraCtrl.setView("all");
  });

  return {
    setPointCommandMode(on) {
      pointCommandMode = !!on;
      canvas.style.cursor = pointCommandMode ? "crosshair" : "grab";
      if (!pointCommandMode && hoverEl) hoverEl.hidden = true;
    },
    isPointCommandMode: () => pointCommandMode,
  };
}
