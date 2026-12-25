import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import {
  getVialPulseNonce,
  getVialTarget,
  updateVialRuntimeStatus,
} from "@/lib/vial-store";

const MODEL_URL_OPT = "/vial_prosalud_opt.glb";
const MODEL_URL_FALLBACK = "/vial_prosalud_translucido.glb";
// Altura real de la boca del vial para rotar la tapa sobre su bisagra sin desplazarla
const CAP_HINGE_Y = 3.38;

interface RestTransform {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
}

interface VialParts {
  root: THREE.Object3D;
  vialGroup: THREE.Object3D;
  tapa: THREE.Object3D | null;
  tapaGoma: THREE.Mesh | null;
  crimp: THREE.Mesh | null;
  taponInterior: THREE.Mesh | null;
  etiqueta: THREE.Mesh | null;
  liquido: THREE.Mesh | null;
  vidrio: THREE.Mesh | null;
  contactShadow: THREE.Mesh;
  liquidBaseY: number;
  rest: {
    tapa: RestTransform | null;
    tapaGoma: RestTransform | null;
    crimp: RestTransform | null;
    taponInterior: RestTransform | null;
    etiqueta: RestTransform | null;
    liquido: RestTransform | null;
  };
  liquidMaterial: THREE.MeshPhysicalMaterial | null;
  labelMaterial: THREE.MeshPhysicalMaterial | null;
  glassMaterial: THREE.MeshPhysicalMaterial | null;
}

interface SmoothedState {
  screenX: number;
  screenY: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinSpeed: number;
  spinAngle: number;
  explode: number;
  agitate: number;
  showcase: number;
  heroPose: number;
  capOpen: number;
  liquidLevel: number;
  glow: number;
  waveStrength: number;
  entrance: number;
  opacity: number;
}

interface SpringVelocities {
  screenX: number;
  screenY: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinSpeed: number;
  spinVel: number;
  explode: number;
  agitate: number;
  showcase: number;
  heroPose: number;
  capOpen: number;
  liquidLevel: number;
  glow: number;
  waveStrength: number;
  opacity: number;
  colorR: number;
  colorG: number;
  colorB: number;
}

// Integración analítica exacta de un resorte críticamente amortiguado (zeta = 1, sin rebote)
function stepSpring(
  current: number,
  velocity: number,
  target: number,
  omega: number,
  dt: number
): [number, number] {
  const exp = Math.exp(-omega * dt);
  const delta = current - target;
  const temp = (velocity + omega * delta) * dt;
  return [target + (delta + temp) * exp, (velocity - omega * temp) * exp];
}

function createZeroVelocities(): SpringVelocities {
  return {
    screenX: 0,
    screenY: 0,
    scale: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    spinSpeed: 0,
    spinVel: 0,
    explode: 0,
    agitate: 0,
    showcase: 0,
    heroPose: 0,
    capOpen: 0,
    liquidLevel: 0,
    glow: 0,
    waveStrength: 0,
    opacity: 0,
    colorR: 0,
    colorG: 0,
    colorB: 0,
  };
}

function captureRest(obj: THREE.Object3D | null): RestTransform | null {
  if (!obj) return null;
  return {
    position: obj.position.clone(),
    rotation: obj.rotation.clone(),
    scale: obj.scale.clone(),
  };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Sombra elíptica de estudio con núcleo denso de contacto y penumbra suave
    ctx.save();
    ctx.scale(1, 0.5);
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 122);
    grad.addColorStop(0, "rgba(6, 22, 28, 0.46)");
    grad.addColorStop(0.38, "rgba(8, 30, 38, 0.28)");
    grad.addColorStop(0.7, "rgba(12, 46, 56, 0.10)");
    grad.addColorStop(1, "rgba(12, 46, 56, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function isWebGLAvailable(): boolean {
  try {
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
    return false;
  }
}

export class VialEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private accentLight: THREE.PointLight;
  private shadowTexture: THREE.CanvasTexture | null = null;
  private parts: VialParts | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private waveAction: THREE.AnimationAction | null = null;

  private rafId: number | null = null;
  private lastTime = 0;
  private disposed = false;
  private reducedMotion = false;
  private resizeObserver: ResizeObserver | null = null;
  private motionQuery: MediaQueryList | null = null;

  private lastPulseNonce = 0;
  private pulseVelocity = 0;
  private pulseAmount = 0;
  private holdTimer = 0;
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private pointerX = 0;
  private pointerY = 0;
  private lastWidth = 0;
  private lastHeight = 0;
  private lastAppliedOpacity = -1;

  private currentColor = new THREE.Color("#35A7B4");
  private targetColor = new THREE.Color("#35A7B4");
  private smoothed: SmoothedState;
  private velocities: SpringVelocities = createZeroVelocities();
  private lockedFrontAngle = 0;
  private wasAligningFront = false;
  private wasVisible = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.camera.position.set(0, 0.05, 10.2);

    const initial = getVialTarget();
    this.currentColor.set(initial.liquidColor);
    this.targetColor.set(initial.liquidColor);
    this.lastPulseNonce = getVialPulseNonce();

    this.smoothed = {
      screenX: initial.screenX,
      screenY: initial.screenY,
      scale: initial.scale,
      rotX: initial.rotX,
      rotY: initial.rotY,
      rotZ: initial.rotZ,
      spinSpeed: initial.spinSpeed,
      spinAngle: 0,
      explode: initial.explode,
      agitate: initial.agitate,
      showcase: initial.showcase,
      heroPose: initial.heroPose,
      capOpen: initial.capOpen,
      liquidLevel: initial.liquidLevel,
      glow: initial.glow,
      waveStrength: initial.waveStrength,
      entrance: 0,
      opacity: initial.opacity,
    };
    this.wasVisible = initial.visible;

    this.accentLight = new THREE.PointLight("#35A7B4", 0, 12, 1.6);
    this.accentLight.position.set(0.8, 0.4, 2.8);

    this.init();
  }

  private init(): void {
    this.motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reducedMotion = this.motionQuery.matches;
    this.motionQuery.addEventListener("change", this.handleMotionChange);
    updateVialRuntimeStatus({ reducedMotion: this.reducedMotion });

    if (!isWebGLAvailable()) {
      updateVialRuntimeStatus({ webglSupported: false, failed: true, modelReady: false });
      return;
    }

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: false,
      });
    } catch {
      updateVialRuntimeStatus({ webglSupported: false, failed: true, modelReady: false });
      return;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setClearColor(0x000000, 0);

    const canvas = this.renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.transform = "translate3d(0, 0, 0)";
    canvas.style.backfaceVisibility = "hidden";
    canvas.setAttribute("aria-hidden", "true");
    canvas.addEventListener("webglcontextlost", this.handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", this.handleContextRestored, false);
    this.container.appendChild(canvas);

    this.setupLighting();
    this.resize();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    window.addEventListener("pointermove", this.handlePointerMove, { passive: true });

    void this.loadModel();
  }

  private setupLighting(): void {
    if (!this.renderer) return;

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.035);
    this.scene.environment = this.envRenderTarget.texture;

    const hemi = new THREE.HemisphereLight("#ffffff", "#8fb3bc", 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight("#ffffff", 1.9);
    keyLight.position.set(4.8, 6.5, 6.2);
    this.scene.add(keyLight);

    const sideContrastLight = new THREE.DirectionalLight("#56b8c7", 1.15);
    sideContrastLight.position.set(-5.5, 2.5, 2.0);
    this.scene.add(sideContrastLight);

    const rimLight = new THREE.DirectionalLight("#1e6b78", 0.95);
    rimLight.position.set(0.5, 3.5, -5.5);
    this.scene.add(rimLight);

    this.scene.add(this.accentLight);
  }

  private async loadModel(): Promise<void> {
    const loader = new GLTFLoader();
    await MeshoptDecoder.ready;
    loader.setMeshoptDecoder(MeshoptDecoder);

    try {
      const gltf = await this.loadGltfWithFallback(loader);
      if (this.disposed) return;

      this.setupModel(gltf.scene, gltf.animations);
      updateVialRuntimeStatus({ modelReady: true, failed: false });
      this.lastTime = performance.now();
      this.startLoop();
    } catch {
      if (!this.disposed) {
        updateVialRuntimeStatus({ failed: true, modelReady: false });
      }
    }
  }

  private loadGltfWithFallback(loader: GLTFLoader) {
    return loader.loadAsync(MODEL_URL_OPT).catch(() => loader.loadAsync(MODEL_URL_FALLBACK));
  }

  private setupModel(modelScene: THREE.Group, animations: THREE.AnimationClip[]): void {
    const pivot = new THREE.Group();
    pivot.add(modelScene);

    // Sombra elíptica de suelo anclada en la escena (sigue al vial sin inclinarse con su rotación)
    this.shadowTexture = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.92), shadowMat);
    contactShadow.renderOrder = 0;
    this.scene.add(contactShadow);

    this.scene.add(pivot);

    const vialGroup = modelScene.getObjectByName("Vial_ProSalud") ?? modelScene;
    const tapa = modelScene.getObjectByName("Tapa") ?? null;
    const tapaGoma = (modelScene.getObjectByName("Tapa_goma_negra") as THREE.Mesh) ?? null;
    const crimp = (modelScene.getObjectByName("Crimp_aluminio") as THREE.Mesh) ?? null;
    const taponInterior = (modelScene.getObjectByName("Tapon_interior") as THREE.Mesh) ?? null;
    const etiqueta = (modelScene.getObjectByName("Etiqueta") as THREE.Mesh) ?? null;
    const liquido = (modelScene.getObjectByName("Liquido") as THREE.Mesh) ?? null;
    const vidrio = (modelScene.getObjectByName("Vidrio") as THREE.Mesh) ?? null;

    // Capturar transformaciones originales de cada nodo (indispensable con KHR_mesh_quantization)
    const rest = {
      tapa: captureRest(tapa),
      tapaGoma: captureRest(tapaGoma),
      crimp: captureRest(crimp),
      taponInterior: captureRest(taponInterior),
      etiqueta: captureRest(etiqueta),
      liquido: captureRest(liquido),
    };

    // Calcular la base Y exacta del líquido en el espacio de Vial_ProSalud
    let liquidBaseY = 0.16;
    if (liquido && rest.liquido) {
      liquido.geometry.computeBoundingBox();
      const minLocalY = liquido.geometry.boundingBox?.min.y ?? 0;
      liquidBaseY = rest.liquido.position.y + rest.liquido.scale.y * minLocalY;
    }

    let liquidMaterial: THREE.MeshPhysicalMaterial | null = null;
    let labelMaterial: THREE.MeshPhysicalMaterial | null = null;
    let glassMaterial: THREE.MeshPhysicalMaterial | null = null;

    // Piezas opacas superiores con contraste metálico y goma mate definida
    if (taponInterior) {
      taponInterior.renderOrder = 0;
      const mat = taponInterior.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.color.set("#4c585e");
        mat.roughness = 0.65;
        mat.envMapIntensity = 0.9;
        mat.needsUpdate = true;
      }
    }

    if (crimp) {
      crimp.renderOrder = 0;
      const mat = crimp.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.color.set("#d4dfe3");
        mat.metalness = 0.88;
        mat.roughness = 0.24;
        mat.envMapIntensity = 1.55;
        mat.needsUpdate = true;
      }
    }

    if (tapaGoma) {
      tapaGoma.renderOrder = 0;
      const mat = tapaGoma.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.color.set("#1c262b");
        mat.roughness = 0.46;
        mat.metalness = 0.05;
        mat.envMapIntensity = 1.05;
        mat.needsUpdate = true;
      }
    }

    // Líquido saturado y denso en FrontSide, sin textura de paleta ni reflejo blanco que lave su color
    if (liquido) {
      liquido.renderOrder = 2;
      const mat = liquido.material as THREE.MeshPhysicalMaterial;
      if (mat) {
        mat.map = null;
        mat.roughnessMap = null;
        mat.metalnessMap = null;
        mat.transparent = true;
        mat.opacity = 0.94;
        mat.depthWrite = true;
        mat.side = THREE.FrontSide;
        mat.roughness = 0.18;
        mat.metalness = 0.02;
        mat.clearcoat = 0.15;
        mat.clearcoatRoughness = 0.12;
        mat.envMapIntensity = 0.35;
        mat.color.copy(this.currentColor);
        mat.emissive.copy(this.currentColor);
        mat.emissiveIntensity = 0.08;
        mat.needsUpdate = true;
        liquidMaterial = mat;
      }
    }

    // Vidrio cristalino en el centro (no lava el líquido) con borde Fresnel borosilicato nítido
    if (vidrio) {
      const frontMat = vidrio.material as THREE.MeshPhysicalMaterial;
      if (frontMat) {
        frontMat.map = null;
        frontMat.transparent = true;
        frontMat.opacity = 0.08;
        frontMat.depthWrite = false;
        frontMat.side = THREE.FrontSide;
        frontMat.roughness = 0.05;
        frontMat.metalness = 0.04;
        frontMat.clearcoat = 1;
        frontMat.clearcoatRoughness = 0.03;
        frontMat.envMapIntensity = 1.45;
        frontMat.color.set("#6bb6c4");

        // Refuerzo Fresnel en bordes del borosilicato para visibilidad clara sobre fondos claros y oscuros
        frontMat.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
            float viewDot = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
            float fresnelEdge = pow(1.0 - viewDot, 2.25);
            vec3 borosilicateEdge = vec3(0.09, 0.32, 0.38);
            outgoingLight = mix(outgoingLight, borosilicateEdge, fresnelEdge * 0.56) + vec3(0.92, 0.98, 1.0) * pow(fresnelEdge, 3.2) * 0.34;
            diffuseColor.a = clamp(diffuseColor.a + fresnelEdge * 0.58, 0.0, 0.86);
            #include <opaque_fragment>
            `
          );
        };
        frontMat.customProgramCacheKey = () => "vial-borosilicate-fresnel-v2";
        frontMat.needsUpdate = true;
        vidrio.renderOrder = 3;
        glassMaterial = frontMat;
      }
    }

    // Etiqueta 100% opaca, mate, con anisotropía máxima y realce de tinta para texto y colores nítidos
    if (etiqueta) {
      etiqueta.renderOrder = 0;
      const mat = etiqueta.material as THREE.MeshPhysicalMaterial;
      if (mat) {
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
        mat.depthTest = true;
        mat.side = THREE.FrontSide;
        mat.color.set("#ffffff");
        mat.clearcoat = 0;
        mat.roughness = 0.9;
        mat.metalness = 0;
        mat.envMapIntensity = 0.16;

        if (mat.map) {
          mat.map.colorSpace = THREE.SRGBColorSpace;
          mat.map.anisotropy = this.renderer?.capabilities.getMaxAnisotropy() ?? 8;
          mat.map.needsUpdate = true;
        }

        // Reverso interior neutro y mayor densidad de tinta/saturación para evitar lavado por luz
        mat.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader.replace(
            "#include <common>",
            `#include <common>
            varying float vLabelOutward;`
          );
          shader.vertexShader = shader.vertexShader.replace(
            "#include <beginnormal_vertex>",
            `#include <beginnormal_vertex>
            vLabelOutward = dot(normalize(position.xz + vec2(1e-5)), normalize(objectNormal.xz + vec2(1e-5)));`
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <common>",
            `#include <common>
            varying float vLabelOutward;`
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <map_fragment>",
            `#include <map_fragment>
            if (vLabelOutward < 0.0) {
              diffuseColor.rgb = vec3(0.93, 0.95, 0.96);
            } else {
              vec3 ink = pow(clamp(diffuseColor.rgb, 0.0, 1.0), vec3(1.36));
              float luma = dot(ink, vec3(0.299, 0.587, 0.114));
              diffuseColor.rgb = clamp(mix(vec3(luma), ink, 1.24), 0.0, 1.0);
            }`
          );
        };
        mat.customProgramCacheKey = () => "vial-label-crisp-ink-v1";
        mat.needsUpdate = true;
        labelMaterial = mat;
      }
    }

    // Animación Oleaje incrustada en morph targets de Liquido
    if (animations.length > 0) {
      this.mixer = new THREE.AnimationMixer(modelScene);
      const clip = animations.find((a) => a.name === "Oleaje") ?? animations[0];
      this.waveAction = this.mixer.clipAction(clip);
      this.waveAction.setLoop(THREE.LoopRepeat, Infinity);
      this.waveAction.play();
      this.waveAction.setEffectiveWeight(this.reducedMotion ? 0 : 0.45);
    }

    this.parts = {
      root: pivot,
      vialGroup,
      tapa,
      tapaGoma,
      crimp,
      taponInterior,
      etiqueta,
      liquido,
      vidrio,
      contactShadow,
      liquidBaseY,
      rest,
      liquidMaterial,
      labelMaterial,
      glassMaterial,
    };

    if (this.reducedMotion) {
      this.smoothed.entrance = 1;
    }
  }

  private resize(): void {
    if (!this.renderer || this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    if (width === this.lastWidth && height === this.lastHeight) return;
    this.lastWidth = width;
    this.lastHeight = height;

    const isMobile = window.innerWidth < 768;
    const maxDpr = isMobile ? 1.25 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    // Re-renderizar en el mismo tick tras setSize para evitar 1 frame en blanco al redimensionar la barra móvil
    if (this.parts && getVialTarget().visible) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private startLoop(): void {
    if (this.rafId !== null || this.disposed) return;
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = window.requestAnimationFrame(tick);
      if (document.visibilityState === "hidden") {
        this.lastTime = now;
        return;
      }
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      if (!getVialTarget().visible) {
        this.wasVisible = false;
        if (this.parts && (this.parts.root.visible || this.parts.contactShadow.visible)) {
          this.parts.root.visible = false;
          this.parts.contactShadow.visible = false;
          this.renderer?.render(this.scene, this.camera);
        }
        return;
      }
      this.update(dt, now * 0.001);
      this.renderer?.render(this.scene, this.camera);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private update(dt: number, elapsed: number): void {
    if (!this.parts) return;
    const safeDt = Math.max(0.001, dt);
    const target = getVialTarget();
    const s = this.smoothed;

    const isCatalog = target.mode === "catalog";
    const isMobileSlot = !isCatalog && target.mobileSlotHeightPx > 0;
    const desiredOpacity = isMobileSlot ? THREE.MathUtils.clamp(target.opacity, 0.3, 1) : 1;

    // Sincronizar sin inercia residual al reaparecer tras volver desde /catalogo
    if (!this.wasVisible && target.visible) {
      this.wasVisible = true;
      s.screenX = target.screenX;
      s.screenY = target.screenY;
      s.scale = target.scale;
      s.rotX = target.rotX;
      s.rotY = target.rotY;
      s.rotZ = target.rotZ;
      s.spinSpeed = target.spinSpeed;
      s.explode = target.explode;
      s.agitate = target.agitate;
      s.showcase = target.showcase;
      s.heroPose = target.heroPose;
      s.capOpen = target.capOpen;
      s.liquidLevel = target.liquidLevel;
      s.glow = target.glow;
      s.waveStrength = target.waveStrength;
      s.opacity = desiredOpacity;
      this.currentColor.set(target.liquidColor);
      this.velocities = createZeroVelocities();
    }

    const vel = this.velocities;

    // Detectar pulso de confirmación al agregar producto en catálogo (sin rebotes en secciones de Home)
    const currentNonce = getVialPulseNonce();
    if (currentNonce !== this.lastPulseNonce) {
      this.lastPulseNonce = currentNonce;
      if (!this.reducedMotion && isCatalog) {
        this.pulseVelocity = 2.6;
      }
    }

    // Resorte amortiguado para el pulso
    if (Math.abs(this.pulseAmount) > 0.0005 || Math.abs(this.pulseVelocity) > 0.0005) {
      const springForce = -75 * this.pulseAmount - 11 * this.pulseVelocity;
      this.pulseVelocity += springForce * safeDt;
      this.pulseAmount += this.pulseVelocity * safeDt;
    } else {
      this.pulseAmount = 0;
      this.pulseVelocity = 0;
    }

    const pointerLerp = this.reducedMotion ? 1 : 1 - Math.exp(-5.0 * safeDt);

    s.entrance = this.reducedMotion ? 1 : Math.min(1, s.entrance + safeDt * 1.35);
    const easedEntrance = 1 - Math.pow(1 - s.entrance, 3);

    const targetPtrX = this.reducedMotion || isCatalog || isMobileSlot ? 0 : this.pointerTargetX;
    const targetPtrY = this.reducedMotion || isCatalog || isMobileSlot ? 0 : this.pointerTargetY;
    this.pointerX += (targetPtrX - this.pointerX) * pointerLerp;
    this.pointerY += (targetPtrY - this.pointerY) * pointerLerp;

    this.targetColor.set(target.liquidColor);

    if (this.reducedMotion) {
      s.screenX = target.screenX;
      s.screenY = target.screenY;
      s.scale = target.scale;
      s.rotX = target.rotX;
      s.rotY = target.rotY;
      s.rotZ = target.rotZ;
      s.spinSpeed = target.spinSpeed;
      s.explode = target.explode;
      s.agitate = target.agitate;
      s.showcase = target.showcase;
      s.heroPose = target.heroPose;
      s.capOpen = target.capOpen;
      s.liquidLevel = target.liquidLevel;
      s.glow = target.glow;
      s.waveStrength = target.waveStrength;
      s.opacity = desiredOpacity;
      this.currentColor.copy(this.targetColor);
      this.velocities = createZeroVelocities();
    } else {
      // Resortes críticamente amortiguados (C1) para fusionar pasos discretos de scroll sin rebote
      const posDist = Math.hypot(target.screenX - s.screenX, target.screenY - s.screenY);
      const posOmega = 8.4 + THREE.MathUtils.clamp((posDist - 0.16) * 5.5, 0, 3.6);
      const scaleOmega = 8.0;
      const rotOmega = 7.6;
      const modeOmega = 7.2;
      const colorOmega = 6.5;

      [s.screenX, vel.screenX] = stepSpring(s.screenX, vel.screenX, target.screenX, posOmega, safeDt);
      [s.screenY, vel.screenY] = stepSpring(s.screenY, vel.screenY, target.screenY, posOmega, safeDt);
      [s.scale, vel.scale] = stepSpring(s.scale, vel.scale, target.scale, scaleOmega, safeDt);
      [s.capOpen, vel.capOpen] = stepSpring(s.capOpen, vel.capOpen, target.capOpen, scaleOmega, safeDt);
      [s.glow, vel.glow] = stepSpring(s.glow, vel.glow, target.glow, scaleOmega, safeDt);
      [s.rotX, vel.rotX] = stepSpring(s.rotX, vel.rotX, target.rotX, rotOmega, safeDt);
      [s.rotY, vel.rotY] = stepSpring(s.rotY, vel.rotY, target.rotY, rotOmega, safeDt);
      [s.rotZ, vel.rotZ] = stepSpring(s.rotZ, vel.rotZ, target.rotZ, rotOmega, safeDt);
      [s.spinSpeed, vel.spinSpeed] = stepSpring(
        s.spinSpeed,
        vel.spinSpeed,
        target.spinSpeed,
        modeOmega,
        safeDt
      );
      [s.explode, vel.explode] = stepSpring(s.explode, vel.explode, target.explode, modeOmega, safeDt);
      [s.agitate, vel.agitate] = stepSpring(s.agitate, vel.agitate, target.agitate, modeOmega, safeDt);
      [s.showcase, vel.showcase] = stepSpring(
        s.showcase,
        vel.showcase,
        target.showcase,
        modeOmega,
        safeDt
      );
      [s.heroPose, vel.heroPose] = stepSpring(
        s.heroPose,
        vel.heroPose,
        target.heroPose,
        modeOmega,
        safeDt
      );
      [s.liquidLevel, vel.liquidLevel] = stepSpring(
        s.liquidLevel,
        vel.liquidLevel,
        target.liquidLevel,
        modeOmega,
        safeDt
      );
      [s.waveStrength, vel.waveStrength] = stepSpring(
        s.waveStrength,
        vel.waveStrength,
        target.waveStrength,
        modeOmega,
        safeDt
      );

      // En móvil atenúa suavemente solo con opacidad GPU (sin CSS filter:blur que causa parpadeo en WebGL móvil)
      if (isMobileSlot) {
        [s.opacity, vel.opacity] = stepSpring(s.opacity, vel.opacity, desiredOpacity, modeOmega, safeDt);
      } else {
        s.opacity = 1;
        vel.opacity = 0;
      }

      let nextR = this.currentColor.r;
      let nextG = this.currentColor.g;
      let nextB = this.currentColor.b;
      [nextR, vel.colorR] = stepSpring(nextR, vel.colorR, this.targetColor.r, colorOmega, safeDt);
      [nextG, vel.colorG] = stepSpring(nextG, vel.colorG, this.targetColor.g, colorOmega, safeDt);
      [nextB, vel.colorB] = stepSpring(nextB, vel.colorB, this.targetColor.b, colorOmega, safeDt);
      this.currentColor.setRGB(
        THREE.MathUtils.clamp(nextR, 0, 1),
        THREE.MathUtils.clamp(nextG, 0, 1),
        THREE.MathUtils.clamp(nextB, 0, 1)
      );
    }

    if (this.renderer) {
      const op = isMobileSlot ? THREE.MathUtils.clamp(s.opacity, 0.3, 1) : 1;
      if (Math.abs(op - this.lastAppliedOpacity) > 0.002) {
        this.lastAppliedOpacity = op;
        this.renderer.domElement.style.opacity = op.toFixed(3);
      }
    }

    // Solver angular continuo de 2do orden entre giro libre y alineación frontal sin saltos en ±π
    this.holdTimer += safeDt;
    if (!this.reducedMotion) {
      const twoPi = Math.PI * 2;
      const frontBlend = THREE.MathUtils.clamp(s.heroPose, 0, 1);
      if (frontBlend >= 0.02 && !this.wasAligningFront) {
        this.lockedFrontAngle =
          Math.round((s.spinAngle + vel.spinVel * 0.35) / twoPi) * twoPi;
        this.wasAligningFront = true;
      } else if (frontBlend < 0.01) {
        this.wasAligningFront = false;
        const turns = Math.round(s.spinAngle / twoPi);
        if (turns !== 0) {
          s.spinAngle -= turns * twoPi;
          this.lockedFrontAngle -= turns * twoPi;
        }
      }
      const freeVel =
        this.holdTimer > 1.2
          ? s.spinSpeed * (1 - frontBlend) * (1 - frontBlend)
          : 0;
      const wAlign = frontBlend * frontBlend * 5.2;
      const damping = 5.0 + 2.0 * wAlign;
      const subDt = safeDt * 0.5;
      for (let step = 0; step < 2; step++) {
        const accel =
          damping * (freeVel - vel.spinVel) -
          wAlign * wAlign * (s.spinAngle - this.lockedFrontAngle);
        vel.spinVel += accel * subDt;
        s.spinAngle += vel.spinVel * subDt;
      }
    }

    // Convertir coordenadas normalizadas (-1..1) a mundo en z=0
    const visibleHeight =
      2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * this.camera.position.z;
    const visibleWidth = visibleHeight * this.camera.aspect;

    const explode = THREE.MathUtils.clamp(s.explode, 0, 1);
    const agitate = this.reducedMotion ? 0 : THREE.MathUtils.clamp(s.agitate, 0, 1);
    const showcase = this.reducedMotion ? 0 : THREE.MathUtils.clamp(s.showcase, 0, 1);
    const heroPose = this.reducedMotion ? 0 : THREE.MathUtils.clamp(s.heroPose, 0, 1);
    const capOpen = THREE.MathUtils.clamp(s.capOpen, 0, 1);

    // Calcular escala: en móvil ajustar al ~90% del slot real sin recortar; en desktop mantener cálculo exacto
    const containerW = Math.max(1, this.container.clientWidth);
    const containerH = Math.max(1, this.container.clientHeight);
    const navSafeTop = isCatalog
      ? visibleHeight * 0.04
      : visibleHeight * Math.min(0.16, 84 / containerH);
    const bottomSafe = isCatalog ? visibleHeight * 0.14 : visibleHeight * 0.05;
    const availableHeight = Math.max(0.5, visibleHeight - navSafeTop - bottomSafe);

    const modelTopLocal = 2.0 + explode * 1.08 + capOpen * 0.72;
    const modelBottomLocal = 2.04 + explode * 0.78;
    const modelTotalLocalH = modelTopLocal + modelBottomLocal;
    const modelRadiusLocal = 1.16 + explode * 0.16 + capOpen * 0.22;

    const pulseScale = 1 + Math.max(-0.04, this.pulseAmount * 0.13);
    const entranceScale = 0.9 + easedEntrance * 0.1;

    let finalScale: number;
    if (isMobileSlot) {
      const slotWorldH = (target.mobileSlotHeightPx / containerH) * visibleHeight;
      const slotWorldW =
        target.mobileSlotWidthPx > 0
          ? (target.mobileSlotWidthPx / containerW) * visibleWidth
          : visibleWidth * 0.85;
      // Reservar margen interno para flotación y cubrir ~90% del espacio asignado sin recortar
      const floatReserveLocal = 0.34;
      const fitByH = (slotWorldH * 0.9) / (modelTotalLocalH + floatReserveLocal);
      const fitByW = (slotWorldW * 0.92) / (modelRadiusLocal * 2);
      finalScale = Math.max(0.08, Math.min(fitByH, fitByW) * s.scale * pulseScale * entranceScale);
    } else {
      const baseFit = isCatalog
        ? Math.min(visibleWidth * 0.24, visibleHeight * 0.16)
        : Math.min(visibleWidth * 0.105, visibleHeight * 0.115);
      const desiredScale = Math.max(0.18, baseFit * s.scale * pulseScale * entranceScale);
      const maxSafeScaleH = (availableHeight * 0.92) / modelTotalLocalH;
      const maxSafeScaleW = (visibleWidth * 0.44) / modelRadiusLocal;
      finalScale = Math.min(desiredScale, maxSafeScaleH, maxSafeScaleW);
    }

    const parallaxX = this.pointerX * 0.11;
    const parallaxY = -this.pointerY * 0.07;
    const motionAmp = isMobileSlot ? Math.min(1, finalScale * 1.1) : 1;
    const entranceOffsetY = (1 - easedEntrance) * (isMobileSlot ? -0.18 * motionAmp : -0.42);
    const floatY = this.reducedMotion
      ? 0
      : Math.sin(elapsed * 1.35) * (isCatalog ? 0.035 : 0.05) * motionAmp;
    // Balanceo fluido y visible en #grupos (activo)
    const agitateY = agitate > 0.001 ? Math.sin(elapsed * 1.65) * 0.09 * agitate * motionAmp : 0;
    const agitateRotX = agitate > 0.001 ? Math.cos(elapsed * 1.3) * 0.11 * agitate : 0;
    const agitateRotZ = agitate > 0.001 ? Math.sin(elapsed * 1.65) * 0.17 * agitate : 0;
    // Levitación pausada y barrido de luz en #quienes-somos (presentación de marca)
    const showcaseY = showcase > 0.001 ? Math.sin(elapsed * 0.95) * 0.11 * showcase * motionAmp : 0;
    const showcaseRotX = showcase > 0.001 ? Math.sin(elapsed * 0.7) * 0.1 * showcase : 0;
    const showcaseRotZ = showcase > 0.001 ? Math.cos(elapsed * 0.85) * 0.08 * showcase : 0;
    // Paneo frontal 3D en Hero (±25°) manteniendo el logo ProSalud legible y vivo desde el inicio
    const heroY = heroPose > 0.001 ? Math.sin(elapsed * 1.15) * 0.085 * heroPose * motionAmp : 0;
    const heroRotX = heroPose > 0.001 ? Math.cos(elapsed * 0.95) * 0.085 * heroPose : 0;
    const heroRotY = heroPose > 0.001 ? Math.sin(elapsed * 0.78) * 0.44 * heroPose : 0;
    const heroRotZ = heroPose > 0.001 ? Math.sin(elapsed * 0.78 - 0.6) * 0.075 * heroPose : 0;
    const totalHoverY = floatY + agitateY + showcaseY + heroY;

    const rawWorldX = (isCatalog ? 0 : (s.screenX * visibleWidth) / 2) + parallaxX;
    const rawWorldY =
      (isCatalog ? 0.1 : (s.screenY * visibleHeight) / 2) +
      entranceOffsetY +
      totalHoverY +
      parallaxY;

    // Acotar posición horizontal; en móvil seguir la Y exacta del slot para que suba con el contenido
    const halfW = visibleWidth / 2;
    const halfH = visibleHeight / 2;
    const sidePad = isCatalog ? 0.04 : isMobileSlot ? 0.06 : 0.16;
    const minWorldX = -halfW + modelRadiusLocal * finalScale + sidePad;
    const maxWorldX = halfW - modelRadiusLocal * finalScale - sidePad;
    const minWorldY = isCatalog
      ? -halfH + bottomSafe + modelBottomLocal * finalScale
      : -halfH * 0.94;
    const maxWorldY = isCatalog
      ? halfH - navSafeTop - modelTopLocal * finalScale
      : halfH * 0.94;

    const worldX = isMobileSlot
      ? rawWorldX
      : minWorldX <= maxWorldX
        ? THREE.MathUtils.clamp(rawWorldX, minWorldX, maxWorldX)
        : 0;
    const worldY = isMobileSlot
      ? rawWorldY
      : minWorldY <= maxWorldY
        ? THREE.MathUtils.clamp(rawWorldY, minWorldY, maxWorldY)
        : (minWorldY + maxWorldY) / 2;

    const {
      root,
      tapa,
      tapaGoma,
      crimp,
      taponInterior,
      etiqueta,
      liquido,
      contactShadow,
      liquidBaseY,
      rest,
      liquidMaterial,
    } = this.parts;

    const isVisibleNow = target.visible;
    root.visible = isVisibleNow;
    root.position.set(worldX, worldY, 0);
    root.scale.setScalar(finalScale);

    // Orientar el logo ProSalud entero y centrado frente a cámara + respuesta suave al cursor
    const FRONT_LABEL_Y_OFFSET = Math.PI / 2 + 0.22;
    const cameraFacingY = isCatalog ? 0 : Math.atan2(-worldX, this.camera.position.z);
    const cursorTiltX = this.pointerY * 0.08;
    const cursorTiltY = this.pointerX * 0.18;
    const cursorTiltZ = -this.pointerX * 0.035;

    root.rotation.set(
      s.rotX + cursorTiltX + agitateRotX + showcaseRotX + heroRotX,
      FRONT_LABEL_Y_OFFSET + cameraFacingY + s.rotY + s.spinAngle + cursorTiltY + heroRotY,
      s.rotZ + cursorTiltZ + agitateRotZ + showcaseRotZ + heroRotZ
    );

    // Sombra de suelo fija bajo la base del vial que reacciona a la levitación y despiece
    const shadowMat = contactShadow.material as THREE.MeshBasicMaterial;
    const groundY = worldY - totalHoverY - 2.08 * finalScale;
    const heightScale = 1 + Math.max(0, totalHoverY) * 0.9 + explode * 0.14;
    contactShadow.visible = isVisibleNow && !isCatalog;
    contactShadow.position.set(worldX, groundY, -0.15);
    contactShadow.scale.set(finalScale * heightScale, finalScale * heightScale, 1);
    shadowMat.opacity =
      THREE.MathUtils.lerp(0.95, 0.48, explode) * (1 - Math.max(0, totalHoverY) * 1.4);

    // Apertura de tapa compensando el pivote en la boca del vial (y = 3.38)
    if (tapa && rest.tapa) {
      const theta = -capOpen * 0.28;
      const compX = CAP_HINGE_Y * Math.sin(theta);
      const compY = CAP_HINGE_Y * (1 - Math.cos(theta));
      tapa.position.set(
        rest.tapa.position.x + compX + capOpen * 0.2,
        rest.tapa.position.y + compY + capOpen * 0.66,
        rest.tapa.position.z
      );
      tapa.rotation.set(
        rest.tapa.rotation.x,
        rest.tapa.rotation.y,
        rest.tapa.rotation.z + theta
      );
    }

    // Despiece aditivo sobre las posiciones y escalas originales de cada pieza
    if (tapaGoma && rest.tapaGoma) {
      tapaGoma.position.set(
        rest.tapaGoma.position.x,
        rest.tapaGoma.position.y + explode * 1.08,
        rest.tapaGoma.position.z
      );
      tapaGoma.rotation.set(
        rest.tapaGoma.rotation.x,
        rest.tapaGoma.rotation.y + explode * 0.35,
        rest.tapaGoma.rotation.z
      );
    }

    if (crimp && rest.crimp) {
      crimp.position.set(
        rest.crimp.position.x,
        rest.crimp.position.y + explode * 0.66,
        rest.crimp.position.z
      );
      crimp.rotation.set(
        rest.crimp.rotation.x,
        rest.crimp.rotation.y - explode * 0.25,
        rest.crimp.rotation.z
      );
    }

    if (taponInterior && rest.taponInterior) {
      taponInterior.position.set(
        rest.taponInterior.position.x + capOpen * 0.05,
        rest.taponInterior.position.y + explode * 0.34 + capOpen * 0.3,
        rest.taponInterior.position.z
      );
    }

    if (etiqueta && rest.etiqueta) {
      // Holgura radial +0.8% para que la pared interior de Etiqueta (r=0.999) nunca cruce Vidrio (r=1.0)
      const labelExpand = 1.008 + explode * 0.14;
      etiqueta.position.set(
        rest.etiqueta.position.x,
        rest.etiqueta.position.y - explode * 0.78,
        rest.etiqueta.position.z
      );
      etiqueta.scale.set(
        rest.etiqueta.scale.x * labelExpand,
        rest.etiqueta.scale.y,
        rest.etiqueta.scale.z * labelExpand
      );
      etiqueta.rotation.set(
        rest.etiqueta.rotation.x,
        rest.etiqueta.rotation.y + explode * 0.35,
        rest.etiqueta.rotation.z
      );
    }

    // Nivel del líquido escalando sobre su escala original y anclando su base real (y=0.16)
    if (liquido && rest.liquido) {
      const clampedLevel = THREE.MathUtils.clamp(s.liquidLevel, 0, 1);
      if (clampedLevel <= 0.012) {
        liquido.visible = false;
      } else {
        liquido.visible = true;
        liquido.scale.set(
          rest.liquido.scale.x,
          rest.liquido.scale.y * clampedLevel,
          rest.liquido.scale.z
        );
        liquido.position.set(
          rest.liquido.position.x,
          liquidBaseY + (rest.liquido.position.y - liquidBaseY) * clampedLevel,
          rest.liquido.position.z
        );
      }
    }

    // Color del líquido y destello sutil sin lavar tonos oscuros
    const effectiveGlow = THREE.MathUtils.clamp(s.glow + Math.max(0, this.pulseAmount) * 0.7, 0, 1.3);
    if (liquidMaterial) {
      liquidMaterial.color.copy(this.currentColor);
      liquidMaterial.emissive.copy(this.currentColor);
      liquidMaterial.emissiveIntensity = 0.08 + effectiveGlow * 0.28;
    }

    this.accentLight.color.copy(this.currentColor);
    this.accentLight.position.set(
      worldX + 0.9 + this.pointerX * 0.7,
      worldY + 0.4 - this.pointerY * 0.5,
      2.8
    );
    this.accentLight.intensity = effectiveGlow * 2.6;

    // Oleaje continuo en la superficie del líquido (más vivo en la sección de grupos)
    if (this.mixer && this.waveAction) {
      const waveWeight =
        this.reducedMotion || s.liquidLevel < 0.04
          ? 0
          : THREE.MathUtils.clamp(
              s.waveStrength + agitate * 0.2 + Math.abs(this.pulseAmount) * 0.5,
              0,
              1
            );
      this.waveAction.setEffectiveWeight(waveWeight);
      if (waveWeight > 0.001) {
        this.mixer.update(dt * (1 + agitate * 1.15 + Math.abs(this.pulseAmount) * 1.4));
      }
    }
  }

  private handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.pointerTargetX = (event.clientX / w) * 2 - 1;
    this.pointerTargetY = (event.clientY / h) * 2 - 1;
  };

  private handleMotionChange = (event: MediaQueryListEvent): void => {
    this.reducedMotion = event.matches;
    updateVialRuntimeStatus({ reducedMotion: this.reducedMotion });
  };

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === "visible") {
      this.lastTime = performance.now();
    }
  };

  private handleContextLost = (event: Event): void => {
    event.preventDefault();
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    updateVialRuntimeStatus({ failed: true });
  };

  private handleContextRestored = (): void => {
    updateVialRuntimeStatus({ failed: false, modelReady: true });
    this.lastTime = performance.now();
    this.startLoop();
  };

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.motionQuery?.removeEventListener("change", this.handleMotionChange);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    window.removeEventListener("pointermove", this.handlePointerMove);

    if (this.renderer) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener("webglcontextlost", this.handleContextLost);
      canvas.removeEventListener("webglcontextrestored", this.handleContextRestored);
      canvas.remove();
    }

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });

    this.shadowTexture?.dispose();
    this.envRenderTarget?.dispose();
    this.pmremGenerator?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }
}
