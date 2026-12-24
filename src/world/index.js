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
import chiikawaPack from "../../assets/chiikawa_and_friends.glb";

import {
  PALETTE,
  CREW_DATA,
  CAMERA_VIEWS,
  ZONES,
  CAMPUS,
  MEETING_MODES,
  MEETING_SEATS,
  crew,
} from "./campus.js";
import { createMaterialKit } from "./materials.js";
import { createLighting } from "./lighting.js";
import { createPostFX } from "./postfx.js";
import { createCameraController } from "./camera.js";
import { buildRoadsAndParking } from "./roads.js";
import { buildLandscape } from "./landscape.js";
import { buildBuildings } from "./buildings.js";
import { buildAdminOffice } from "./office.js";
import { buildFactoryInterior } from "./factory.js";
import { buildWarehouses } from "./warehouse.js";
import { buildVehicles } from "./vehicles.js";
import { buildEmployees, ASSIGNABLE_TASKS, EMOTION_DEFS, EMOTION_SCENARIOS } from "./employees.js";
import { buildVietnamCity } from "./city.js";
import { createWeatherSystem, SEASONS, SEASON_ORDER } from "./weather.js";
import { buildDigitalTwinV4Layer } from "./digital_twin_v4.js";
import { createInteraction } from "../scene/interaction.js";

export {
  crew,
  CREW_DATA,
  CAMERA_VIEWS,
  ZONES,
  CAMPUS,
  MEETING_MODES,
  MEETING_SEATS,
  ASSIGNABLE_TASKS,
  EMOTION_DEFS,
  EMOTION_SCENARIOS,
  SEASONS,
  SEASON_ORDER,
};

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
              plant: PALETTE.grass,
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

// Nạp & tách riêng 3 nhân vật Chiikawa, Hachiware, Usagi từ chiikawa_and_friends.glb,
// giữ nguyên hướng nhìn +Z, tỷ lệ đồng đều (Usagi tai dài cao hơn tự nhiên),
// chuyển vật liệu sang PBR mềm mịn nhận ánh nắng/đêm đẹp mà vẫn giữ nét viền hoạt hình & mắt sắc nét!
async function loadChiikawaCharacters(kit, maxAniso = 8) {
  const templates = {};
  const createdMats = [];
  try {
    const parsed = (
      await gltfLoader.parseAsync(
        chiikawaPack.buffer.slice(
          chiikawaPack.byteOffset,
          chiikawaPack.byteOffset + chiikawaPack.length,
        ),
        "",
      )
    ).scene;
    parsed.updateMatrixWorld(true);

    // Chiều cao chuẩn tính theo thân Chiikawa (0.59m gốc -> 1.40m trong cảnh 120×90m)
    const names = ["Chiikawa", "Hachiware", "Usagi"];
    let baseScale = 2.38;
    const rawEntries = [];

    for (const name of names) {
      const src = parsed.getObjectByName(name);
      if (!src) continue;
      const clone = src.clone(true);
      clone.matrixAutoUpdate = true;
      src.matrixWorld.decompose(clone.position, clone.quaternion, clone.scale);

      const wrap = new T.Group();
      wrap.add(clone);
      wrap.updateMatrixWorld(true);

      const box = new T.Box3().setFromObject(clone);
      const center = box.getCenter(new T.Vector3());
      const sz = box.getSize(new T.Vector3());
      clone.position.sub(new T.Vector3(center.x, box.min.y, center.z));

      if (name === "Chiikawa" && sz.y > 0.05) {
        baseScale = 1.4 / sz.y;
      }

      // Chuyển vật liệu KHR_materials_unlit sang MeshStandardMaterial PBR mềm mịn để nhận ánh sáng 4 mùa,
      // đổ bóng thật, không chói trắng ban đêm và không gây lỗi bóng đen GTAO ở lớp mắt/viền!
      clone.traverse((o) => {
        if (!o.isMesh) return;
        const old = o.material;
        const matName = old?.name || "";
        const meshName = o.name || "";
        const isOutline =
          /^Material\./i.test(matName) ||
          (!old?.map && old?.side === T.FrontSide && old?.color && old.color.r < 0.22);
        const isEyes = /eyes|mouth/i.test(matName) || /eyes|mouth/i.test(meshName) || !!old?.map;

        if (isEyes && old?.map) {
          old.map.anisotropy = Math.min(16, maxAniso);
          const faceMat = new T.MeshStandardMaterial({
            map: old.map,
            color: 0xffffff,
            alphaTest: old.alphaTest > 0 ? old.alphaTest : 0.18,
            side: T.DoubleSide,
            roughness: 0.52,
            metalness: 0.0,
            envMapIntensity: 0.2,
            emissiveMap: old.map,
            emissive: 0xffffff,
            emissiveIntensity: 0.1,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          });
          o.material = faceMat;
          o.castShadow = false;
          o.receiveShadow = false;
          o.userData.noAO = true;
          createdMats.push(faceMat);
        } else if (isOutline) {
          const outlineMat = new T.MeshBasicMaterial({
            color: old?.color ? old.color.clone() : new T.Color(0x2d1a14),
            side: old?.side ?? T.FrontSide,
          });
          o.material = outlineMat;
          o.castShadow = false;
          o.receiveShadow = false;
          o.userData.noAO = true;
          createdMats.push(outlineMat);
        } else {
          const col = old?.color ? old.color.clone() : new T.Color(0xf4f1ec);
          if (col.r > 0.94 && col.g > 0.94 && col.b > 0.94) {
            col.multiplyScalar(0.91);
          }
          const bodyMat = new T.MeshStandardMaterial({
            color: col,
            roughness: 0.88,
            metalness: 0.0,
            envMapIntensity: 0.22,
            emissive: col.clone(),
            emissiveIntensity: 0.04,
            side: old?.side ?? T.DoubleSide,
          });
          o.material = bodyMat;
          o.castShadow = true;
          o.receiveShadow = true;
          createdMats.push(bodyMat);
        }
      });

      rawEntries.push({ name, wrap, height: sz.y });
    }

    for (const e of rawEntries) {
      e.wrap.scale.setScalar(baseScale);
      templates[e.name] = {
        wrap: e.wrap,
        scaledHeight: e.height * baseScale,
      };
    }
  } catch (err) {
    console.warn("Không nạp được chiikawa_and_friends.glb, dùng nhân vật dự phòng:", err);
  }

  return {
    hasModels: () => Object.keys(templates).length > 0,
    names: () => Object.keys(templates),
    create(name, customScale = 1) {
      const entry = templates[name] || templates.Chiikawa || Object.values(templates)[0];
      if (!entry) return null;
      const g = entry.wrap.clone(true);
      if (customScale !== 1) g.scale.multiplyScalar(customScale);
      return { group: g, height: entry.scaledHeight * customScale };
    },
    dispose() {
      createdMats.forEach((m) => m.dispose?.());
    },
  };
}

export async function createScene(canvas, onPick, onReady, onCameraState) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true, // Hỗ trợ tính năng chụp ảnh toàn cảnh PNG
    powerPreference: "high-performance",
  });

  const maxAniso = Math.min(16, renderer.capabilities?.getMaxAnisotropy?.() || 8);
  const world = new T.Scene();
  const kit = createMaterialKit(maxAniso);
  const lighting = createLighting(world, renderer, kit);
  let postfx = null;
  const cameraCtrl = createCameraController(canvas, renderer, onCameraState, {
    onResize: (w, h) => postfx?.resize(w, h),
    onCameraChange: (cam) => postfx?.setCamera(cam),
  });
  postfx = createPostFX(renderer, world, cameraCtrl.cam);
  const initSz = cameraCtrl.getSize();
  if (initSz.w && initSz.h) postfx.resize(initSz.w, initSz.h);
  const glbKit = await loadGlbLibrary(kit);
  const charModels = await loadChiikawaCharacters(kit, maxAniso);

  // Dựng 7 khu công nghiệp độc lập trên khuôn viên 120m x 90m + vùng đệm mặt tiền Đại lý
  const roads = buildRoadsAndParking(world, kit);
  const landscape = buildLandscape(world, kit);
  const buildings = buildBuildings(world, kit);
  const adminOffice = buildAdminOffice(world, kit, glbKit);
  const factory = buildFactoryInterior(world, kit);
  const warehouses = buildWarehouses(world, kit, charModels);
  const vehicles = buildVehicles(world, kit);
  const people = buildEmployees(world, kit, charModels);
  const city = buildVietnamCity(world, kit);
  const weather = createWeatherSystem(world, { lighting, roads, landscape, buildings, city });
  const twinV4 = buildDigitalTwinV4Layer(world);

  const clickables = [
    ...twinV4.clickables,
    ...buildings.clickables,
    ...people.clickables,
    ...adminOffice.clickables,
    ...factory.clickables,
    ...warehouses.clickables,
    ...vehicles.clickables,
  ];
  const interaction = createInteraction(canvas, cameraCtrl, clickables, (picked) => {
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
    if (!paused) lighting.tickClock(animDt);

    fpsTimer += rawDt > 0 ? rawDt : 0.016;
    fpsFrames++;
    if (fpsTimer >= 0.6) {
      currentFps = Math.round(fpsFrames / fpsTimer);
      fpsTimer = 0;
      fpsFrames = 0;
    }

    dashTimer += rawDt;
    if (state && (dashTimer >= 0.55 || frameCount === 0)) {
      dashTimer = 0;
      kit.updateDashboards(state);
    }

    const follow = cameraCtrl.getFollow();
    const highlightActor = follow?.type === "actor" ? follow.id : null;
    const floorFilter = buildings.getFloorFilter();
    const f2LiftOffset = buildings.getF2LiftOffset();
    const floorLifts = buildings.getFloorLifts();
    const visibleFloors = buildings.getVisibleFloors();
    const showInnerLabels = (buildings.areRoofsHidden() || floorFilter !== "all") && buildings.areLabelsVisible();

    factory.update(animDt, simTime, activeOrder);
    warehouses.update(animDt, simTime, activeOrder, state);
    vehicles.update(animDt, activeOrder);
    people.update(animDt, simTime, activeOrder, {
      highlightedActorId: highlightActor,
      floorFilter,
      f2LiftOffset,
      floorLifts,
      visibleFloors,
      showBubbles: buildings.areLabelsVisible(),
      raining: weather.isRaining(),
      roofsHidden: buildings.areRoofsHidden(),
      rawDt,
    });
    adminOffice.setVisibleFloors(visibleFloors);
    adminOffice.update(
      Math.max(animDt, 0.016),
      people.actors,
      floorLifts,
      showInnerLabels,
      people.getMeetingStatus(),
      state,
      performance.now() * 0.001,
    );
    landscape.update(Math.max(animDt, 0.016), simTime, vehicles.getTruckPosition(), people.actors);
    buildings.update(Math.max(animDt, 0.016), cameraCtrl.getZoom());
    twinV4.update(Math.max(animDt, 0.016), simTime);
    city.update(animDt, simTime);
    weather.update(Math.max(animDt, 0.016), simTime, (nextSeason) => {
      if (typeof onCameraState === "function") {
        onCameraState({
          view: cameraCtrl.getSelection(),
          tour: cameraCtrl.isTouring(),
          follow: cameraCtrl.getFollow(),
          season: nextSeason,
        });
      }
    });
    cameraCtrl.update(rawDt > 0 ? rawDt : 0.016);
    lighting.update(rawDt > 0 ? rawDt : 0.016);

    const { w, h } = cameraCtrl.getSize();
    if (w && h) {
      postfx.render();
      if (frameCount === 0 && typeof onReady === "function") onReady();
      frameCount++;
    }
  }

  return {
    paint,
    view: (k) => {
      // Chọn riêng từng tầng T1..T5 sẽ tự động cắt mái tầng trên để soi rõ nội thất từng tầng!
      if (k === "officeF1") {
        buildings.setRoofsHidden(true);
        buildings.setFloorFilter("f1");
        adminOffice.setVisibleFloors(buildings.getVisibleFloors());
      } else if (k === "officeF2" || k === "meeting") {
        buildings.setRoofsHidden(true);
        buildings.setFloorFilter("f2");
        adminOffice.setVisibleFloors(buildings.getVisibleFloors());
      } else if (k === "officeF3") {
        buildings.setRoofsHidden(false);
        buildings.setFloorFilter("f3");
        adminOffice.setVisibleFloors(buildings.getVisibleFloors());
      } else if (k === "officeF4") {
        buildings.setRoofsHidden(false);
        buildings.setFloorFilter("f4");
        adminOffice.setVisibleFloors(buildings.getVisibleFloors());
      } else if (k === "officeF5") {
        buildings.setRoofsHidden(false);
        buildings.setFloorFilter("f5");
        adminOffice.setVisibleFloors(buildings.getVisibleFloors());
      } else if (k === "officeTower") {
        buildings.setRoofsHidden(false);
        buildings.setFloorFilter("all");
        adminOffice.setVisibleFloors(buildings.getVisibleFloors());
      } else if (k === "all" || k.startsWith("city")) {
        if (k.startsWith("city")) {
          city.setVisible(true);
          buildings.setRoofsHidden(false);
        }
        buildings.setFloorFilter("all");
        adminOffice.setVisibleFloors(buildings.getVisibleFloors());
      }
      cameraCtrl.setView(k);
    },
    zoom: (factor) => cameraCtrl.zoom(factor),
    getZoomPercent: () => cameraCtrl.getZoomPercent(),
    setZoomPercent: (pct) => cameraCtrl.setZoomPercent(pct),
    resize: () => cameraCtrl.resize(),
    setProjection: (mode) => cameraCtrl.setProjection(mode),
    getProjection: () => cameraCtrl.getProjection(),
    setNight: (on) => {
      lighting.setNight(on);
      roads.setNight(on);
      landscape.setNight(on);
      city.setNight(on);
      vehicles.setNight(on);
      postfx.setNight(on);
    },
    isNight: () => lighting.isNight(),
    setCityVisible: (on) => city.setVisible(on),
    isCityVisible: () => city.isVisible(),
    setSeason: (id) => weather.setSeason(id),
    getSeason: () => weather.getSeason(),
    setRaining: (on) => weather.setRaining(on),
    isRaining: () => weather.isRaining(),
    setAutoSeason: (on) => weather.setAutoCycle(on),
    isAutoSeason: () => weather.isAutoCycle(),
    setQuality: (q) => {
      lighting.setQuality(q);
      postfx.setQuality(q);
      weather.setQuality(q);
      people.setQuality(q);
    },
    getVisibleNpcCount: () => people.getVisibleCount(),
    getQuality: () => lighting.getQuality(),
    getClock: () => lighting.getClockString(),
    setTour: (on) => cameraCtrl.setTour(on),
    isTouring: () => cameraCtrl.isTouring(),
    setRoofsHidden: (hide) => {
      buildings.setRoofsHidden(hide);
      adminOffice.setVisibleFloors(buildings.getVisibleFloors());
    },
    areRoofsHidden: () => buildings.areRoofsHidden(),
    setFloorFilter: (mode) => {
      buildings.setFloorFilter(mode);
      adminOffice.setVisibleFloors(buildings.getVisibleFloors());
    },
    getFloorFilter: () => buildings.getFloorFilter(),
    getVisibleFloors: () => buildings.getVisibleFloors(),
    setHeliPatrol: (on) => buildings.setHeliPatrol(on),
    isHeliPatrolling: () => buildings.isHeliPatrolling(),
    getElevatorFloor: () => buildings.getElevatorFloor(),
    followHeli: () => {
      buildings.setHeliPatrol(true);
      cameraCtrl.startFollow({
        type: "heli",
        id: "heli",
        label: "Trực thăng Tuần tra NovaPop HQ",
        getPosition: () => buildings.getHeliPosition(),
      });
    },
    setLabelsVisible: (on) => buildings.setLabelsVisible(on),
    areLabelsVisible: () => buildings.areLabelsVisible(),
    setEmployeesVisible: (on) => people.setEmployeesVisible(on),
    areEmployeesVisible: () => people.areEmployeesVisible(),
    setOnLeaveActorIds: (ids) => people.setOnLeaveActorIds(ids),
    setHeatmapVisible: (on) => twinV4.setHeatmapVisible(on),
    isHeatmapVisible: () => twinV4.isHeatmapVisible(),
    setZoneHeatmap: (scores) => twinV4.setZoneHeatmap(scores),
    setAlerts: (flags) => twinV4.setAlerts(flags),
    followActor: (id) => {
      const cfg = CREW_DATA.find((c) => c.id === id);
      if (!cfg) return;
      cameraCtrl.startFollow({
        type: "actor",
        id,
        label: `${cfg.name} (${cfg.role})`,
        getPosition: () => people.getActorPosition(id),
      });
    },
    followTruck: () => {
      cameraCtrl.startFollow({
        type: "truck",
        id: "truck",
        mode: "chase",
        label: "Xe tải giao hàng NovaPop 65C-150.26",
        getPosition: () => vehicles.getTruckPosition(),
        getHeading: () => vehicles.getTruckHeading(),
      });
    },
    getTruckTelemetry: (order) => vehicles.getTruckTelemetry(order),
    stopFollow: () => cameraCtrl.stopFollow(),
    assignTask: (actorId, taskKey) => people.assignTask(actorId, taskKey),
    commandActors: (actorIds, opts) => people.commandActors(actorIds, opts),
    clearActorCommands: (actorIds) => people.clearActorCommands(actorIds),
    getCommandStatus: () => people.getCommandStatus(),
    triggerEmotionScenario: (key) => people.triggerEmotionScenario(key),
    clearEmotionScenario: () => people.clearEmotionScenario(),
    getEmotionStatus: () => people.getEmotionStatus(),
    setPointCommandMode: (on) => interaction.setPointCommandMode(on),
    isPointCommandMode: () => interaction.isPointCommandMode(),
    startMeeting: (mode = "allHands", opts = {}) => people.startMeeting(mode, opts),
    gatherMeetingNow: () => people.gatherMeetingNow(),
    setMeetingSpeaker: (actorId) => people.setMeetingSpeaker(actorId),
    triggerMeetingApplause: (sec) => people.triggerMeetingApplause(sec),
    endMeeting: () => people.endMeeting(),
    getMeetingStatus: () => people.getMeetingStatus(),
    getActorInfo: (actorId, state, activeOrder) =>
      people.getActorInfo(actorId, state, activeOrder),
    setManualLine: (on) => factory.setManualLine(on),
    isManualLine: () => factory.isManualLine(),
    getTruckStatus: (order) => vehicles.getTruckStatus(order),
    getFps: () => currentFps,
    snapshot: () => canvas.toDataURL("image/png"),
    dispose: () => {
      postfx.dispose();
      lighting.dispose();
      weather.dispose();
      charModels.dispose();
      kit.disposeAll();
      renderer.dispose();
    },
  };
}
