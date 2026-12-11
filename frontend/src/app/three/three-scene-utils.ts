import { NgZone } from '@angular/core';
import type * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type ThreeModule = typeof THREE;

export interface ThreeStageContext {
  THREE: ThreeModule;
  RoundedBoxGeometry: typeof RoundedBoxGeometry;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  isMobile: boolean;
  reducedMotion: boolean;
  interactiveMeshes: THREE.Object3D[];
  focusCamera: (position: [number, number, number], target: [number, number, number]) => void;
  resetCamera: () => void;
  zoomBy: (scaleFactor: number) => void;
}

export interface ThreeStageHooks {
  onFrame: (elapsed: number, delta: number, pointerX: number, pointerY: number) => void;
  onHover?: (hit: THREE.Object3D | null) => void;
  onClick?: (hit: THREE.Object3D | null) => void;
}

export interface MountedThreeStage {
  destroy: () => void;
  setInteractiveTargets: (targets: THREE.Object3D[]) => void;
  focusCamera: (position: [number, number, number], target: [number, number, number]) => void;
  resetCamera: () => void;
  zoomBy: (scaleFactor: number) => void;
}

export interface BloomOptions {
  strength?: number;
  radius?: number;
  threshold?: number;
}

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export async function loadThreeCore(): Promise<{
  THREE: ThreeModule;
  OrbitControls: typeof OrbitControls;
  RoundedBoxGeometry: typeof RoundedBoxGeometry;
}> {
  const [threeMod, controlsMod, roundedMod] = await Promise.all([
    import('three'),
    import('three/examples/jsm/controls/OrbitControls.js'),
    import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
  ]);
  return {
    THREE: threeMod,
    OrbitControls: controlsMod.OrbitControls,
    RoundedBoxGeometry: roundedMod.RoundedBoxGeometry,
  };
}

/**
 * Loads a Draco and/or Meshopt compressed GLTF/GLB asset in browser runtime.
 */
export async function loadGltfAsset(THREE: ThreeModule, url: string): Promise<GLTF> {
  const [{ GLTFLoader }, { DRACOLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/loaders/DRACOLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
  ]);

  await MeshoptDecoder.ready;

  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');

  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);

  try {
    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return gltf;
  } finally {
    draco.dispose();
  }
}

async function createEnvironmentRT(
  THREE: ThreeModule,
  renderer: THREE.WebGLRenderer,
  mode: 'studio-neutral' | 'studio-dark',
): Promise<THREE.WebGLRenderTarget> {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  if (mode === 'studio-neutral') {
    const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    return rt;
  }

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x050b18);

  const addSoftbox = (
    color: number,
    intensity: number,
    size: [number, number],
    pos: [number, number, number],
  ) => {
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    mat.color.multiplyScalar(intensity);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    panel.position.set(...pos);
    panel.lookAt(0, 0, 0);
    envScene.add(panel);
  };

  addSoftbox(0xe2e8f0, 2.1, [16, 4.5], [0, 9, 2]);
  addSoftbox(0x60a5fa, 1.8, [10, 8], [-9, 3, 4]);
  addSoftbox(0x818cf8, 1.6, [10, 8], [9, 2.5, -3]);
  addSoftbox(0x1e3a8a, 1.0, [14, 14], [0, -8, 0]);
  addSoftbox(0xf8fafc, 1.5, [8, 2.2], [2, 5, 9]);

  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material && !Array.isArray(m.material)) m.material.dispose();
  });
  pmrem.dispose();
  return rt;
}

export async function mountThreeStage(
  container: HTMLElement,
  ngZone: NgZone,
  cameraConfig: {
    fov?: number;
    position: [number, number, number];
    target?: [number, number, number];
    bloom?: BloomOptions | boolean;
    environment?: 'studio-neutral' | 'studio-dark';
    environmentIntensity?: number;
    exposure?: number;
    minZoom?: number;
    maxZoom?: number;
  },
  setup: (ctx: ThreeStageContext) => ThreeStageHooks,
  onFallback?: () => void,
): Promise<MountedThreeStage> {
  const noop = () => {};
  if (!isWebGLAvailable()) {
    onFallback?.();
    return { destroy: noop, setInteractiveTargets: noop, focusCamera: noop, resetCamera: noop, zoomBy: noop };
  }

  let disposed = false;
  const { THREE, OrbitControls, RoundedBoxGeometry } = await loadThreeCore();
  if (disposed) {
    return { destroy: noop, setInteractiveTargets: noop, focusCamera: noop, resetCamera: noop, zoomBy: noop };
  }

  const isMobile = window.innerWidth <= 768;
  const reducedMotion = prefersReducedMotion();
  const width = Math.max(container.clientWidth || 320, 200);
  const height = Math.max(container.clientHeight || 320, 200);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    onFallback?.();
    return { destroy: noop, setInteractiveTargets: noop, focusCamera: noop, resetCamera: noop, zoomBy: noop };
  }

  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cameraConfig.exposure ?? 1.06;
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const canvas = renderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.outline = 'none';
  container.innerHTML = '';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const studioEnvRT = await createEnvironmentRT(THREE, renderer, cameraConfig.environment ?? 'studio-neutral');
  if (disposed) {
    studioEnvRT.dispose();
    renderer.dispose();
    return { destroy: noop, setInteractiveTargets: noop, focusCamera: noop, resetCamera: noop, zoomBy: noop };
  }
  scene.environment = studioEnvRT.texture;
  scene.environmentIntensity = cameraConfig.environmentIntensity ?? 0.72;

  const defaultCamPos = new THREE.Vector3(...cameraConfig.position);
  const defaultTarget = new THREE.Vector3(...(cameraConfig.target ?? [0, 0, 0]));

  const camera = new THREE.PerspectiveCamera(cameraConfig.fov ?? 38, width / height, 0.1, 100);
  camera.position.copy(defaultCamPos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.minDistance = cameraConfig.minZoom ?? 2.6;
  controls.maxDistance = cameraConfig.maxZoom ?? 9.5;
  controls.rotateSpeed = isMobile ? 0.65 : 0.85;
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_ROTATE,
  };
  controls.target.copy(defaultTarget);
  controls.update();

  const tweenGoalPos = defaultCamPos.clone();
  const tweenGoalTarget = defaultTarget.clone();
  let tweenActive = false;

  const cancelTween = () => {
    tweenActive = false;
  };
  controls.addEventListener('start', cancelTween);

  const focusCamera = (position: [number, number, number], target: [number, number, number]) => {
    tweenGoalPos.set(...position);
    tweenGoalTarget.set(...target);
    if (reducedMotion) {
      camera.position.copy(tweenGoalPos);
      controls.target.copy(tweenGoalTarget);
      controls.update();
      return;
    }
    tweenActive = true;
  };

  const resetCamera = () => {
    focusCamera(
      [defaultCamPos.x, defaultCamPos.y, defaultCamPos.z],
      [defaultTarget.x, defaultTarget.y, defaultTarget.z],
    );
  };

  const zoomBy = (scaleFactor: number) => {
    const basePos = tweenActive ? tweenGoalPos : camera.position;
    const baseTarget = tweenActive ? tweenGoalTarget : controls.target;
    const offset = basePos.clone().sub(baseTarget);
    const nextDist = Math.min(controls.maxDistance, Math.max(controls.minDistance, offset.length() * scaleFactor));
    offset.setLength(nextDist);
    const dest = baseTarget.clone().add(offset);
    focusCamera([dest.x, dest.y, dest.z], [baseTarget.x, baseTarget.y, baseTarget.z]);
  };

  let composer: {
    render: () => void;
    setSize: (w: number, h: number) => void;
    dispose: () => void;
  } | null = null;
  let bloomRT: THREE.WebGLRenderTarget | null = null;

  if (!isMobile && !reducedMotion && cameraConfig.bloom) {
    try {
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
        import('three/examples/jsm/postprocessing/EffectComposer.js'),
        import('three/examples/jsm/postprocessing/RenderPass.js'),
        import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
        import('three/examples/jsm/postprocessing/OutputPass.js'),
      ]);
      if (!disposed) {
        const bloomCfg = typeof cameraConfig.bloom === 'object' ? cameraConfig.bloom : {};
        bloomRT = new THREE.WebGLRenderTarget(
          Math.max(1, Math.floor(width * pixelRatio)),
          Math.max(1, Math.floor(height * pixelRatio)),
          {
            type: THREE.HalfFloatType,
            samples: renderer.capabilities.isWebGL2 ? 4 : 0,
          },
        );
        const effComposer = new EffectComposer(renderer, bloomRT);
        effComposer.setPixelRatio(pixelRatio);
        effComposer.setSize(width, height);
        effComposer.addPass(new RenderPass(scene, camera));
        effComposer.addPass(
          new UnrealBloomPass(
            new THREE.Vector2(width, height),
            bloomCfg.strength ?? 0.14,
            bloomCfg.radius ?? 0.32,
            bloomCfg.threshold ?? 0.95,
          ),
        );
        effComposer.addPass(new OutputPass());
        composer = effComposer;
      }
    } catch {
      composer = null;
    }
  }

  if (disposed) {
    studioEnvRT.dispose();
    bloomRT?.dispose();
    composer?.dispose();
    controls.dispose();
    renderer.dispose();
    return { destroy: noop, setInteractiveTargets: noop, focusCamera: noop, resetCamera: noop, zoomBy: noop };
  }

  const ctx: ThreeStageContext = {
    THREE,
    RoundedBoxGeometry,
    scene,
    camera,
    renderer,
    controls,
    isMobile,
    reducedMotion,
    interactiveMeshes: [],
    focusCamera,
    resetCamera,
    zoomBy,
  };

  const hooks = setup(ctx);
  let interactiveTargets = ctx.interactiveMeshes;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(99, 99);
  let pointerNormX = 0;
  let pointerNormY = 0;
  let downX = 0;
  let downY = 0;
  let lastHovered: THREE.Object3D | null = null;
  let isVisible = true;
  let rafId = 0;
  let lastTime = performance.now();
  const startTime = lastTime;

  const findTaggedAncestor = (obj: THREE.Object3D | null): THREE.Object3D | null => {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (curr.userData && curr.userData['interactiveId']) {
        return curr;
      }
      curr = curr.parent;
    }
    return null;
  };

  const pickAt = (clientX: number, clientY: number): THREE.Object3D | null => {
    if (!interactiveTargets.length) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveTargets, true);
    for (const hit of hits) {
      const tagged = findTaggedAncestor(hit.object);
      if (tagged) return tagged;
    }
    return null;
  };

  const onPointerMove = (ev: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerNormX = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNormY = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    }
    if (ev.pointerType === 'mouse') {
      const hit = pickAt(ev.clientX, ev.clientY);
      if (hit !== lastHovered) {
        lastHovered = hit;
        canvas.style.cursor = hit ? 'pointer' : 'grab';
        hooks.onHover?.(hit);
      }
    }
  };

  const onPointerDown = (ev: PointerEvent) => {
    downX = ev.clientX;
    downY = ev.clientY;
    if (ev.pointerType === 'mouse') {
      canvas.style.cursor = 'grabbing';
    }
  };

  const onPointerUp = (ev: PointerEvent) => {
    if (ev.pointerType === 'mouse') {
      canvas.style.cursor = lastHovered ? 'pointer' : 'grab';
    }
    const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY);
    if (moved < 7) {
      const hit = pickAt(ev.clientX, ev.clientY);
      if (hit) {
        hooks.onClick?.(hit);
      }
    }
  };

  const onPointerLeave = () => {
    pointerNormX = 0;
    pointerNormY = 0;
    if (lastHovered) {
      lastHovered = null;
      canvas.style.cursor = 'grab';
      hooks.onHover?.(null);
    }
  };

  const resizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    const w = Math.max(container.clientWidth, 180);
    const h = Math.max(container.clientHeight, 180);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setSize(w, h);
    }
  });
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isVisible = !!entry?.isIntersecting;
      if (isVisible && !disposed && !rafId) {
        lastTime = performance.now();
        scheduleFrame();
      }
    },
    { threshold: 0.05 },
  );
  intersectionObserver.observe(container);

  const renderFrame = (now: number) => {
    rafId = 0;
    if (disposed || !isVisible) return;
    const delta = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
    const elapsed = Math.max(0, (now - startTime) / 1000);
    lastTime = now;

    if (tweenActive) {
      const lerpAlpha = 1 - Math.exp(-delta * 5.2);
      camera.position.lerp(tweenGoalPos, lerpAlpha);
      controls.target.lerp(tweenGoalTarget, lerpAlpha);
      if (
        camera.position.distanceTo(tweenGoalPos) < 0.025 &&
        controls.target.distanceTo(tweenGoalTarget) < 0.025
      ) {
        camera.position.copy(tweenGoalPos);
        controls.target.copy(tweenGoalTarget);
        tweenActive = false;
      }
    }

    controls.update();
    hooks.onFrame(elapsed, delta, pointerNormX, pointerNormY);

    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
    scheduleFrame();
  };

  const scheduleFrame = () => {
    if (!disposed && isVisible && !rafId) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  ngZone.runOutsideAngular(() => {
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
    canvas.addEventListener('pointerup', onPointerUp, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
    scheduleFrame();
  });

  const destroy = () => {
    if (disposed) return;
    disposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    controls.removeEventListener('start', cancelTween);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    controls.dispose();
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => disposeMaterial(m));
      } else if (mat) {
        disposeMaterial(mat);
      }
    });
    studioEnvRT.dispose();
    bloomRT?.dispose();
    composer?.dispose();
    renderer.dispose();
    if (canvas.parentElement === container) {
      container.removeChild(canvas);
    }
  };

  return {
    destroy,
    setInteractiveTargets: (targets: THREE.Object3D[]) => {
      interactiveTargets = targets;
    },
    focusCamera,
    resetCamera,
    zoomBy,
  };
}

function disposeMaterial(mat: THREE.Material): void {
  const rec = mat as unknown as Record<string, unknown>;
  for (const key of ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap']) {
    const tex = rec[key];
    if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
      (tex as THREE.Texture).dispose();
    }
  }
  mat.dispose();
}

/**
 * Grounded shadow-catcher disc with soft atmospheric falloff (replaces cyberpunk neon grids).
 */
export function createShadowCatcherStage(THREE: ThreeModule, radius = 3.8): THREE.Group {
  const grp = new THREE.Group();

  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.44 });
  const shadowPlane = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.receiveShadow = true;
  grp.add(shadowPlane);

  const subtleHaloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color('#64748b') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uColor;
      void main() {
        float dist = length((vUv - 0.5) * 2.0);
        if (dist > 1.0) discard;
        float ring = smoothstep(0.012, 0.0, abs(dist - 0.72));
        float soft = pow(1.0 - smoothstep(0.18, 0.96, dist), 2.4) * 0.14;
        gl_FragColor = vec4(uColor, soft + ring * 0.12);
      }
    `,
  });
  const studioDisc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), subtleHaloMat);
  studioDisc.rotation.x = -Math.PI / 2;
  studioDisc.position.y = -0.002;
  grp.add(studioDisc);

  return grp;
}

/**
 * Vercel/Linear-style soft atmospheric radial backlight billboard placed behind dark hardware.
 */
export function createAtmosphericBacklight(
  THREE: ThreeModule,
  radius = 3.2,
  innerColor = '#3b82f6',
  outerColor = '#7c3aed',
): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uInner: { value: new THREE.Color(innerColor) },
      uOuter: { value: new THREE.Color(outerColor) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uInner;
      uniform vec3 uOuter;
      void main() {
        float d = length((vUv - 0.5) * 2.0);
        if (d > 1.0) discard;
        float glow = pow(1.0 - d, 2.4) * 0.28;
        vec3 col = mix(uInner, uOuter, smoothstep(0.0, 0.85, d));
        gl_FragColor = vec4(col, glow);
      }
    `,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
}

/**
 * Architectural frosted glass card with thin hairline bevel and crisp vector UI canvas.
 */
export function createFrostedUiCard(
  THREE: ThreeModule,
  RoundedBox: typeof RoundedBoxGeometry,
  width: number,
  height: number,
  texture: THREE.CanvasTexture,
): THREE.Group {
  const grp = new THREE.Group();

  const glassBacking = new THREE.Mesh(
    new RoundedBox(width + 0.08, height + 0.08, 0.036, 4, 0.02),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.14,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.78,
    }),
  );
  glassBacking.castShadow = true;
  grp.add(glassBacking);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.96 }),
  );
  face.position.z = 0.02;
  grp.add(face);

  return grp;
}

export function createHologramGridFloor(
  THREE: ThreeModule,
  options: { radius?: number; color?: string; secondaryColor?: string; gridDensity?: number } = {},
): THREE.Mesh {
  const radius = options.radius ?? 5.5;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(options.color ?? '#38bdf8') },
      uSecondary: { value: new THREE.Color(options.secondaryColor ?? '#818cf8') },
      uDensity: { value: options.gridDensity ?? 16.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uSecondary;
      uniform float uDensity;

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float dist = length(centered);
        if (dist > 1.0) discard;

        vec2 coord = vUv * uDensity;
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        float ring1 = smoothstep(0.015, 0.0, abs(dist - 0.48));
        float ring2 = smoothstep(0.018, 0.0, abs(dist - 0.82));
        float pulse = smoothstep(0.04, 0.0, abs(dist - fract(uTime * 0.18)));

        float edgeFade = pow(1.0 - smoothstep(0.35, 1.0, dist), 1.5);
        vec3 col = mix(uColor, uSecondary, clamp(dist, 0.0, 1.0));
        float alpha = (line * 0.24 + ring1 * 0.3 + ring2 * 0.2 + pulse * 0.18) * edgeFade;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.62));
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function createFresnelShellMaterial(
  THREE: ThreeModule,
  colorHex: string,
  opacity = 0.72,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.5);
        float scan = 0.88 + 0.12 * sin(uTime * 2.0 + vNormal.y * 5.0);
        gl_FragColor = vec4(uColor * (1.15 * scan), clamp(fresnel * uOpacity, 0.0, 0.82));
      }
    `,
  });
}

export function createDashboardTexture(
  THREE: ThreeModule,
  options: { title: string; accent: string; badge: string; lines: string[]; bars?: number[]; flipY?: boolean },
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 1024, 640);
  bg.addColorStop(0, '#09101f');
  bg.addColorStop(0.55, '#0e172c');
  bg.addColorStop(1, '#131f3b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 640);

  const sheen = ctx.createRadialGradient(260, 110, 10, 260, 110, 420);
  sheen.addColorStop(0, `${options.accent}1a`);
  sheen.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 1024, 640);

  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.fillRect(0, 0, 1024, 68);
  ctx.strokeStyle = 'rgba(148,163,184,0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 68);
  ctx.lineTo(1024, 68);
  ctx.stroke();

  ['#ef4444', '#f59e0b', '#10b981'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(40 + idx * 28, 34, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(options.title, 142, 42);

  ctx.fillStyle = `${options.accent}1f`;
  ctx.beginPath();
  ctx.roundRect(764, 17, 220, 34, 17);
  ctx.fill();
  ctx.strokeStyle = `${options.accent}88`;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(options.badge, 874, 40);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(44, 100, 460, 236, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.stroke();

  const bars = options.bars ?? [0.85, 0.62, 0.94, 0.74, 0.88, 0.96];
  bars.forEach((ratio, idx) => {
    const x = 76 + idx * 66;
    const maxH = 166;
    const h = Math.round(maxH * ratio);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(x, 134, 42, maxH, 8);
    ctx.fill();
    const barGrad = ctx.createLinearGradient(0, 134 + maxH - h, 0, 300);
    barGrad.addColorStop(0, options.accent);
    barGrad.addColorStop(1, '#3b82f6');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(x, 134 + maxH - h, 42, h, 8);
    ctx.fill();
  });

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(532, 100, 448, 236, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('SYSTEM TELEMETRY · p99 12ms', 562, 138);

  ctx.strokeStyle = options.accent;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  const pts = [0.62, 0.54, 0.71, 0.45, 0.34, 0.42, 0.25, 0.28];
  pts.forEach((p, i) => {
    const px = 562 + i * 54;
    const py = 165 + p * 135;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  options.lines.forEach((line, idx) => {
    const y = 372 + idx * 54;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.beginPath();
    ctx.roundRect(44, y, 936, 42, 10);
    ctx.fill();
    ctx.strokeStyle = idx === 0 ? `${options.accent}44` : 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = idx === 0 ? '#93c5fd' : '#cbd5e1';
    ctx.font = '600 19px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(line, 68, y + 27);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (options.flipY !== undefined) {
    tex.flipY = options.flipY;
  }
  return tex;
}

export function createSvgBadgeTexture(
  THREE: ThreeModule,
  svgMarkup: string,
  label: string,
  accentColor: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 210, 18, 256, 256, 320);
  grad.addColorStop(0, `${accentColor}26`);
  grad.addColorStop(0.55, '#0d1526');
  grad.addColorStop(1, '#070c18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(22, 22, 468, 468, 56);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 36px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 256, 438);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const img = new Image();
  img.onload = () => {
    const box = 248;
    const scale = Math.min(box / (img.width || 100), box / (img.height || 100));
    const drawW = (img.width || 100) * scale;
    const drawH = (img.height || 100) * scale;
    ctx.drawImage(img, 256 - drawW / 2, 198 - drawH / 2, drawW, drawH);
    texture.needsUpdate = true;
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  return texture;
}

export function createLabelPlaqueTexture(
  THREE: ThreeModule,
  title: string,
  subtitle: string,
  accent: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#091224';
  ctx.beginPath();
  ctx.roundRect(4, 4, 504, 184, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(26, 34, 8, 124, 4);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 54, 84);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 21px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 54, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
