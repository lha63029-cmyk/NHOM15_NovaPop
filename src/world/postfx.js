import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

// Shader Contrast-Adaptive Sharpening (CAS) chống viền trắng giả giúp hình ảnh sắc nét chuẩn 4K / Full HD!
const CASSharpenShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTexel: { value: new T.Vector2(1 / 1920, 1 / 1080) },
    uStrength: { value: 0.3 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexel;
    uniform float uStrength;
    varying vec2 vUv;

    void main() {
      vec4 c4 = texture2D(tDiffuse, vUv);
      vec3 c = c4.rgb;
      vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y)).rgb;
      vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y)).rgb;
      vec3 e = texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.0)).rgb;
      vec3 w = texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.0)).rgb;

      vec3 minCol = min(c, min(min(n, s), min(e, w)));
      vec3 maxCol = max(c, max(max(n, s), max(e, w)));
      vec3 blur = (n + s + e + w) * 0.25;

      // Trọng số thích ứng theo độ tương phản cục bộ (không gây vỡ hạt hay viền halo chói)
      vec3 amp = clamp(min(minCol, 1.0 - maxCol) / max(maxCol, vec3(0.001)), 0.0, 1.0);
      vec3 sharp = c + (c - blur) * (uStrength * (0.45 + 0.55 * sqrt(amp)));
      gl_FragColor = vec4(clamp(sharp, 0.0, 1.0), c4.a);
    }
  `,
};

// Pipeline Hậu kỳ 4K / Full HD Sắc nét & Chống chói lóa:
// - WebGL2 4× MSAA phần cứng trực tiếp trên HDR HalfFloat RenderTarget (cạnh siêu mịn, chữ biển tên không bị mờ).
// - GTAOPass (Ultra): bóng góc tiếp xúc mềm tự nhiên quanh chân tường, máy móc, bàn ghế (ẩn hitbox & kính/mắt).
// - UnrealBloomPass: CHỈ bật dịu ở Ban đêm (threshold 1.05, strength 0.36) -> Ban ngày tuyệt đối không chói mù!
// - OutputPass (AgXToneMapping + sRGB) -> CASSharpenPass (làm nét thích ứng 4K sắc sảo từng chi tiết).
export function createPostFX(renderer, world, initialCamera) {
  let activeCam = initialCamera;
  let useComposer = true;
  let failed = false;
  let isNight = false;
  let quality = "ultra";
  let lastW = 1280;
  let lastH = 720;

  const size = renderer.getSize(new T.Vector2());
  if (size.x > 4 && size.y > 4) {
    lastW = size.x;
    lastH = size.y;
  }

  let composer = null;
  let renderPass = null;
  let gtaoPass = null;
  let bloomPass = null;
  let smaaPass = null;
  let outputPass = null;
  let sharpenPass = null;
  const hasWebGL2MSAA = !!renderer.capabilities?.isWebGL2;

  try {
    const dpr = renderer.getPixelRatio();
    const rt = new T.WebGLRenderTarget(
      Math.max(2, Math.round(lastW * dpr)),
      Math.max(2, Math.round(lastH * dpr)),
      {
        type: T.HalfFloatType,
        samples: hasWebGL2MSAA ? 4 : 0,
      },
    );
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(dpr);

    renderPass = new RenderPass(world, activeCam);
    composer.addPass(renderPass);

    gtaoPass = new GTAOPass(world, activeCam, lastW, lastH);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    gtaoPass.blendIntensity = 0.42;
    gtaoPass.updateGtaoMaterial({
      radius: 1.5,
      distanceExponent: 1.45,
      thickness: 1.15,
      scale: 1.0,
      samples: 12,
      distanceFallOff: 1.0,
    });
    gtaoPass.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2,
      normalPhi: 3,
      radius: 5,
      radiusExponent: 2,
      rings: 2,
      samples: 12,
    });
    gtaoPass.setSceneClipBox(
      new T.Box3(new T.Vector3(-82, -4, -62), new T.Vector3(82, 40, 78)),
    );

    const origOverrideVisibility = gtaoPass._overrideVisibility.bind(gtaoPass);
    gtaoPass._overrideVisibility = function () {
      origOverrideVisibility();
      const cache = this._visibilityCache;
      this.scene.traverse((obj) => {
        if (!obj.visible) return;
        if (obj.isSprite || obj.userData?.noAO === true) {
          obj.visible = false;
          cache.push(obj);
          return;
        }
        if (obj.isMesh && obj.material) {
          const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          if (mat && (mat.visible === false || mat.transparent === true)) {
            obj.visible = false;
            cache.push(obj);
          }
        }
      });
    };
    composer.addPass(gtaoPass);

    // Bloom CHỈ chạy ở Ban đêm mức tinh tế (0.22) để đèn LED/logo sáng nét không bị nhòa trắng chữ!
    bloomPass = new UnrealBloomPass(new T.Vector2(lastW, lastH), 0.22, 0.36, 1.12);
    bloomPass.enabled = false;
    composer.addPass(bloomPass);

    // Nếu GPU không có WebGL2 MSAA thì tự bật SMAA dự phòng
    smaaPass = new SMAAPass();
    smaaPass.enabled = !hasWebGL2MSAA;
    composer.addPass(smaaPass);

    outputPass = new OutputPass();
    composer.addPass(outputPass);

    sharpenPass = new ShaderPass(CASSharpenShader);
    composer.addPass(sharpenPass);
  } catch (err) {
    console.warn("Khởi tạo hậu kỳ WebGL dự phòng:", err);
    failed = true;
    useComposer = false;
  }

  function updateTexelSize() {
    if (!sharpenPass) return;
    const dpr = renderer.getPixelRatio();
    const ew = Math.max(2, lastW * dpr);
    const eh = Math.max(2, lastH * dpr);
    sharpenPass.uniforms.uTexel.value.set(1 / ew, 1 / eh);
  }

  function applyBloomTuning() {
    if (!bloomPass) return;
    // Ban ngày tắt hoàn toàn Bloom; Ban đêm giữ hào quang Neon vừa phải, chữ Cổng chính sắc nét 4K!
    bloomPass.enabled = isNight && quality !== "low";
    bloomPass.strength = 0.22;
    bloomPass.radius = 0.36;
    bloomPass.threshold = 1.12;
  }

  function setQuality(level) {
    quality = ["low", "medium", "high", "ultra"].includes(level) ? level : "ultra";
    if (failed || !composer) {
      useComposer = false;
      return;
    }
    if (quality === "low") {
      useComposer = false;
    } else if (quality === "medium") {
      useComposer = true;
      gtaoPass.enabled = false;
      smaaPass.enabled = false;
      sharpenPass.enabled = true;
      sharpenPass.uniforms.uStrength.value = 0.22;
    } else if (quality === "high") {
      useComposer = true;
      gtaoPass.enabled = false;
      smaaPass.enabled = !hasWebGL2MSAA;
      sharpenPass.enabled = true;
      sharpenPass.uniforms.uStrength.value = 0.3;
    } else {
      // ultra ("4K Sắc nét")
      useComposer = true;
      gtaoPass.enabled = true;
      smaaPass.enabled = !hasWebGL2MSAA;
      sharpenPass.enabled = true;
      sharpenPass.uniforms.uStrength.value = 0.34;
    }
    applyBloomTuning();
    composer.setPixelRatio(renderer.getPixelRatio());
    if (lastW > 4 && lastH > 4) composer.setSize(lastW, lastH);
    updateTexelSize();
  }

  function setNight(night) {
    isNight = !!night;
    applyBloomTuning();
  }

  function setCamera(cam) {
    activeCam = cam;
    if (failed || !renderPass || !gtaoPass) return;
    renderPass.camera = cam;
    gtaoPass.camera = cam;
    const isPersp = cam.isPerspectiveCamera ? 1 : 0;
    if (gtaoPass.gtaoMaterial.defines.PERSPECTIVE_CAMERA !== isPersp) {
      gtaoPass.gtaoMaterial.defines.PERSPECTIVE_CAMERA = isPersp;
      gtaoPass.gtaoMaterial.needsUpdate = true;
    }
    gtaoPass.gtaoMaterial.uniforms.cameraNear.value = cam.near;
    gtaoPass.gtaoMaterial.uniforms.cameraFar.value = cam.far;
    gtaoPass.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(cam.projectionMatrix);
    gtaoPass.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(cam.projectionMatrixInverse);
    gtaoPass.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(cam.projectionMatrixInverse);
  }

  function resize(w, h) {
    if (!w || !h) return;
    lastW = w;
    lastH = h;
    if (failed || !composer) return;
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    updateTexelSize();
  }

  function render() {
    if (!useComposer || failed || !composer) {
      renderer.render(world, activeCam);
      return;
    }
    try {
      composer.render();
    } catch (err) {
      console.warn("Hậu kỳ tạm chuyển về render trực tiếp:", err);
      failed = true;
      useComposer = false;
      renderer.render(world, activeCam);
    }
  }

  function dispose() {
    try {
      gtaoPass?.dispose();
      bloomPass?.dispose();
      smaaPass?.dispose();
      outputPass?.dispose();
      sharpenPass?.dispose();
      composer?.dispose();
    } catch {}
  }

  setQuality("ultra");

  return {
    setQuality,
    setNight,
    setCamera,
    resize,
    render,
    dispose,
  };
}
