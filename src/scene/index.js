import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import desk from "../../assets/desk.glb";
import seat from "../../assets/chairDesk.glb";
import screen from "../../assets/computerScreen.glb";
import shrub from "../../assets/pottedPlant.glb";
import shelf from "../../assets/bookcaseClosed.glb";
import fern from "../../assets/plantSmall1.glb";
import sofa from "../../assets/loungeSofa.glb";
import table from "../../assets/tableCoffee.glb";

import { PALETTE, CREW_DATA, CAMERA_VIEWS, ROOMS, crew } from "./constants.js";
import { createAssetKit } from "./materials.js";
import { createEnvironment } from "./environment.js";
import { createCameraController } from "./camera.js";
import { buildOffice } from "./office.js";
import { buildFactoryAndWarehouse } from "./factoryAndWarehouse.js";
import { buildCharacters, ASSIGNABLE_TASKS } from "./characters.js";
import { createInteraction } from "./interaction.js";

export { crew, CREW_DATA, CAMERA_VIEWS, ROOMS, ASSIGNABLE_TASKS };

const gltfLoader = new GLTFLoader();

async function loadGlbLibrary(kit) {
  const lib = {};
  await Promise.all(
    Object.entries({ desk, seat, screen, shrub, shelf, fern, sofa, table }).map(
      async ([id, raw]) => {
        const parsed = (
          await gltfLoader.parseAsync(
            raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
            "",
          )
        ).scene;
        const box = new T.Box3().setFromObject(parsed);
        const center = box.getCenter(new T.Vector3());
        const wrap = new T.Group();
        wrap.add(parsed);
        parsed.position.sub(new T.Vector3(center.x, box.min.y, center.z));
        lib[id] = [wrap, box.getSize(new T.Vector3())];
      },
    ),
  );

  function place(id, parent, x, y, z, h, rotY = 0, tint = {}) {
    const entry = lib[id];
    if (!entry) return null;
    const [raw, sz] = entry;
    const clone = raw.clone();
    clone.scale.setScalar(h / sz.y);
    clone.rotation.y = rotY;
    clone.position.set(x, y, z);
    clone.traverse((o) => {
      if (o.isMesh) {
        const n = o.material.name;
        o.material = kit.mat(
          tint[n] ??
            {
              wood: PALETTE.woodWarm,
              woodDark: PALETTE.woodExec,
              metal: PALETTE.steel,
              metalDark: PALETTE.navy,
              metalMedium: PALETTE.navyLight,
              carpet: PALETTE.violet,
              plant: PALETTE.greenLeaf,
            }[n] ??
            o.material.color.getHex(),
        );
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    parent.add(clone);
    return clone;
  }

  return { place };
}

export async function createScene(canvas, onPick, onReady, onCameraState) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });

  const world = new T.Scene();
  const kit = createAssetKit();
  const env = createEnvironment(world, renderer, kit);
  const cameraCtrl = createCameraController(canvas, renderer, onCameraState);
  const glbKit = await loadGlbLibrary(kit);

  // Xây dựng 9 khu văn phòng, nhà máy & kho vận, và 12 nhân vật 3D
  const office = buildOffice(world, kit, glbKit);
  const plant = buildFactoryAndWarehouse(world, kit);
  const allObstacles = [...office.obstacles, ...plant.obstacles];
  const people = buildCharacters(world, kit, allObstacles);

  const clickables = [...people.clickables, ...plant.clickables];
  createInteraction(canvas, cameraCtrl, clickables, (picked) => {
    if (typeof onPick === "function") onPick(picked);
  });

  let simTime = 0;
  let frameCount = 0;
  let dashTimer = 0;
  let fpsTimer = 0;
  let fpsFrames = 0;
  let currentFps = 60;

  function paint(dt, activeOrder, paused, state = null) {
    const rawDt = Math.max(0, Math.min(dt, 0.25));
    const animDt = paused ? 0 : rawDt;
    simTime += animDt;

    // Theo dõi FPS thực tế để hiển thị cho người dùng
    fpsTimer += rawDt > 0 ? rawDt : 0.016;
    fpsFrames++;
    if (fpsTimer >= 0.6) {
      currentFps = Math.round(fpsFrames / fpsTimer);
      fpsTimer = 0;
      fpsFrames = 0;
    }

    // Cập nhật màn hình Dashboard 3D trên tường định kỳ (~0.5s) để lấy dữ liệu thật mà không tốn hiệu năng
    dashTimer += rawDt;
    if (state && (dashTimer >= 0.5 || frameCount === 0)) {
      dashTimer = 0;
      kit.updateDashboards(state);
    }

    const follow = cameraCtrl.getFollow();
    const highlightActor = follow?.type === "actor" ? follow.id : null;

    plant.update(animDt, simTime, activeOrder, state);
    people.update(animDt, simTime, activeOrder, highlightActor);
    office.updateDoors(people.actors, Math.max(animDt, 0.016));
    cameraCtrl.update(rawDt > 0 ? rawDt : 0.016);

    const { w, h } = cameraCtrl.getSize();
    if (w && h) {
      renderer.render(world, cameraCtrl.cam);
      if (frameCount === 0 && typeof onReady === "function") onReady();
      frameCount++;
    }
  }

  return {
    paint,
    view: (k) => cameraCtrl.setView(k),
    zoom: (factor) => cameraCtrl.zoom(factor),
    resize: () => cameraCtrl.resize(),
    setNight: (on) => env.setNight(on),
    isNight: () => env.isNight(),
    setQuality: (q) => env.setQuality(q),
    getQuality: () => env.getQuality(),
    setTour: (on) => cameraCtrl.setTour(on),
    isTouring: () => cameraCtrl.isTouring(),
    followActor: (id) => {
      const cfg = CREW_DATA.find((c) => c.id === id);
      if (!cfg) return;
      cameraCtrl.startFollow({
        type: "actor",
        id,
        label: `${cfg.name} (${cfg.shortName})`,
        getPosition: () => people.getActorPosition(id),
      });
    },
    followTruck: () => {
      cameraCtrl.startFollow({
        type: "truck",
        id: "truck",
        label: "Xe tải giao hàng NovaPop",
        getPosition: () => plant.getTruckPosition(),
      });
    },
    stopFollow: () => cameraCtrl.stopFollow(),
    assignTask: (actorId, taskKey) => people.assignTask(actorId, taskKey),
    getActorInfo: (actorId, state, activeOrder) =>
      people.getActorInfo(actorId, state, activeOrder),
    setManualLine: (on) => plant.setManualLine(on),
    isManualLine: () => plant.isManualLine(),
    getTruckStatus: (order) => plant.getTruckStatus(order),
    getFps: () => currentFps,
  };
}
