/**
 * AccessIQ hero scene: a faceted glass crystal being scanned, inside a field of
 * "issue" particles that turn from severity colours to aqua as the story
 * progresses (0 → 1, driven by scroll). Plain three.js, no framework.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const BG = new THREE.Color('#071330');
const AQUA = new THREE.Color('#2DE0CF');
const SEVERITY = ['#EC4867', '#F59A3C', '#E9E36B', '#7AA7FF'].map((c) => new THREE.Color(c));

const particleVertex = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aSeed;
  attribute float aThreshold;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  uniform vec3 uFixed;

  void main() {
    vec3 p = position;
    // slow orbit, inner particles faster
    float r = length(p.xz);
    float angle = uTime * (0.05 + 0.25 / max(r, 0.6)) * (0.6 + aSeed * 0.8);
    float c = cos(angle), s = sin(angle);
    p.xz = mat2(c, -s, s, c) * p.xz;
    p.y += sin(uTime * 0.6 + aSeed * 6.2831) * 0.12;

    // "fixed" once progress passes this particle's threshold
    float fixedAmt = smoothstep(aThreshold - 0.06, aThreshold + 0.02, uProgress);
    vColor = mix(aColor, uFixed, fixedAmt);
    float flash = 1.0 - abs(fixedAmt * 2.0 - 1.0); // brief flare while changing
    // fixed particles drift inward a little: order out of chaos
    p *= mix(1.0, 0.86, fixedAmt);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = uSize * (0.45 + aSeed * 0.75) * (1.0 + flash * 1.4);
    gl_PointSize = min(size * uPixelRatio * (7.0 / -mv.z), 9.0 * uPixelRatio);
    // fade particles that drift close to the camera (they read as blurry blobs over text)
    vAlpha = (0.35 + 0.5 * aSeed) * smoothstep(20.0, 9.0, -mv.z) * smoothstep(2.5, 5.5, -mv.z);
  }
`;

const particleFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

const scanVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const scanFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float inside = 1.0 - step(0.72, d);
    float a = smoothstep(0.72, 0.1, d) * 0.12 * inside + smoothstep(0.72, 0.7, d) * smoothstep(0.66, 0.7, d) * 0.9;
    gl_FragColor = vec4(uColor, a * uOpacity);
  }
`;

export interface CrystalSceneOptions {
  reducedMotion: boolean;
  onReady?: () => void;
}

export class CrystalScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private group = new THREE.Group();
  private crystal: THREE.Mesh;
  private edges: THREE.LineSegments;
  private core: THREE.LineSegments;
  private coreDot: THREE.Mesh;
  private scan: THREE.Group;
  private scanMat: THREE.ShaderMaterial;
  private rings: THREE.Mesh[] = [];
  private particles: THREE.Points;
  private particleMat: THREE.ShaderMaterial;
  private clock = new THREE.Clock();
  private raf = 0;
  private running = false;
  private ready = false;
  private progress = 0;
  private progressTarget = 0;
  private pointer = new THREE.Vector2();
  private pointerTarget = new THREE.Vector2();
  private size = { w: 1, h: 1 };
  private disposables: { dispose: () => void }[] = [];

  constructor(private canvas: HTMLCanvasElement, private opts: CrystalSceneOptions) {
    const lowPower = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.5 : 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setClearColor(BG, 1);

    this.scene.background = BG;
    this.scene.fog = new THREE.FogExp2(BG, 0.06);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new RoomEnvironment();
    const env = pmrem.fromScene(envScene, 0.04).texture;
    this.scene.environment = env;
    envScene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
    });
    pmrem.dispose();
    this.disposables.push(env);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    this.camera.position.set(0, 0, 7.5);

    // Crystal
    const geo = new THREE.IcosahedronGeometry(1.35, 0);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e6fbff'),
      metalness: 0,
      roughness: 0.06,
      transmission: 1,
      thickness: 1.4,
      ior: 1.48,
      iridescence: 1,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [120, 520],
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      attenuationColor: new THREE.Color('#7ff3e6'),
      attenuationDistance: 2.2,
      envMapIntensity: 1.7,
      flatShading: true,
    });
    this.crystal = new THREE.Mesh(geo, mat);
    this.disposables.push(geo, mat);

    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = new THREE.LineBasicMaterial({ color: AQUA, transparent: true, opacity: 0.32 });
    this.edges = new THREE.LineSegments(edgeGeo, edgeMat);
    this.edges.scale.setScalar(1.002);
    this.disposables.push(edgeGeo, edgeMat);

    // Wireframe core: refracts through the facets as crisp lines rather than blurry blobs
    const coreBase = new THREE.IcosahedronGeometry(0.46, 1);
    const coreGeo = new THREE.EdgesGeometry(coreBase);
    coreBase.dispose();
    const coreMat = new THREE.LineBasicMaterial({ color: SEVERITY[0].clone() });
    this.core = new THREE.LineSegments(coreGeo, coreMat);
    const dotGeo = new THREE.SphereGeometry(0.06, 16, 16);
    const dotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff') });
    this.coreDot = new THREE.Mesh(dotGeo, dotMat);
    this.disposables.push(coreGeo, coreMat, dotGeo, dotMat);

    // Scan disc + ring sweeping vertically through the crystal
    this.scan = new THREE.Group();
    const discGeo = new THREE.PlaneGeometry(3.4, 3.4);
    this.scanMat = new THREE.ShaderMaterial({
      vertexShader: scanVertex,
      fragmentShader: scanFragment,
      uniforms: { uColor: { value: AQUA.clone() }, uOpacity: { value: 0.9 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(discGeo, this.scanMat);
    disc.rotation.x = -Math.PI / 2;
    this.scan.add(disc);
    this.disposables.push(discGeo, this.scanMat);

    // Orbit rings
    [
      { r: 2.35, tilt: 1.15, opacity: 0.22 },
      { r: 2.9, tilt: -0.55, opacity: 0.12 },
    ].forEach(({ r, tilt, opacity }) => {
      const g = new THREE.TorusGeometry(r, 0.006, 8, 220);
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9CC3FF'), transparent: true, opacity });
      const ring = new THREE.Mesh(g, m);
      ring.rotation.x = tilt;
      this.rings.push(ring);
      this.group.add(ring);
      this.disposables.push(g, m);
    });

    // Particles
    const count = lowPower ? 1200 : 2600;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const thresholds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const radius = 2.4 + Math.pow(Math.random(), 0.8) * 5.5;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * (1.2 + radius * 0.45);
      positions.set([Math.cos(theta) * radius, y, Math.sin(theta) * radius], i * 3);
      // severity mix weighted like a real audit: fewer critical, more moderate/minor
      const roll = Math.random();
      const sev = roll < 0.18 ? 0 : roll < 0.45 ? 1 : roll < 0.75 ? 2 : 3;
      SEVERITY[sev].toArray(colors, i * 3);
      seeds[i] = Math.random();
      // critical issues get fixed first, as the product recommends
      thresholds[i] = 0.08 + (sev / 4) * 0.55 + Math.random() * 0.3;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    pGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    pGeo.setAttribute('aThreshold', new THREE.BufferAttribute(thresholds, 1));
    this.particleMat = new THREE.ShaderMaterial({
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uSize: { value: lowPower ? 3.2 : 3.6 },
        uFixed: { value: AQUA.clone() },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.particles = new THREE.Points(pGeo, this.particleMat);
    this.disposables.push(pGeo, this.particleMat);

    // Lights to give the edges some sparkle beyond the environment
    const key = new THREE.PointLight(new THREE.Color('#2DE0CF'), 10, 12);
    key.position.set(3, 2, 3);
    const rim = new THREE.PointLight(new THREE.Color('#8B7CFF'), 9, 12);
    rim.position.set(-3, -1.5, -2);

    this.group.add(this.crystal, this.edges, this.core, this.coreDot, this.scan);
    this.scene.add(this.group, this.particles, key, rim);

    if (!lowPower) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.42, 0.5, 0.55);
      this.composer.addPass(bloom);
      this.composer.addPass(new OutputPass());
      this.disposables.push(bloom, this.composer);
    }

    this.resize();
  }

  /** Story progress 0 → 1 (scroll-driven). */
  setProgress(p: number) {
    this.progressTarget = THREE.MathUtils.clamp(p, 0, 1);
    if (this.opts.reducedMotion) {
      this.progress = this.progressTarget;
      this.renderFrame(0);
    }
  }

  setPointer(x: number, y: number) {
    this.pointerTarget.set(x, y);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.running) this.renderFrame(0);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    if (this.opts.reducedMotion) {
      this.renderFrame(0);
      return;
    }
    const loop = () => {
      if (!this.running) return;
      this.renderFrame(Math.min(this.clock.getDelta(), 0.05));
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private renderFrame(dt: number) {
    const t = this.opts.reducedMotion ? 2 : this.clock.elapsedTime;
    const ease = 1 - Math.pow(0.001, dt); // frame-rate independent smoothing
    this.progress += (this.progressTarget - this.progress) * (this.opts.reducedMotion ? 1 : ease * 0.6);
    this.pointer.lerp(this.pointerTarget, this.opts.reducedMotion ? 1 : ease * 0.35);
    const p = this.progress;

    // Layout: crystal sits right of the hero copy on wide screens, then centres as the story runs
    const wide = this.size.w >= 1024;
    const startX = wide ? 1.9 : 0;
    const aspect = this.size.w / this.size.h;
    const startY = wide ? 0 : 1.35;
    this.group.position.x = THREE.MathUtils.lerp(startX, wide ? 1.1 : 0, smooth(p * 1.6));
    this.group.position.y = THREE.MathUtils.lerp(startY, wide ? 0 : 1.1, smooth(p * 1.6));
    // narrow portrait screens see a wider field vertically: shrink so the crystal sits above the copy
    const baseScale = wide ? 1 : THREE.MathUtils.clamp(aspect * 1.05, 0.42, 0.8);
    this.group.scale.setScalar(baseScale * THREE.MathUtils.lerp(1, 1.04, smooth(p)));

    this.crystal.rotation.y = t * 0.18 + p * Math.PI * 1.5 + this.pointer.x * 0.35;
    this.crystal.rotation.x = 0.35 + Math.sin(t * 0.3) * 0.08 + this.pointer.y * 0.25;
    this.edges.rotation.copy(this.crystal.rotation);
    this.core.rotation.set(t * 0.4, t * 0.6, 0);
    const corePulse = 1 + Math.sin(t * 2.2) * 0.06;
    this.core.scale.setScalar(corePulse * THREE.MathUtils.lerp(1, 1.15, p));
    (this.core.material as THREE.LineBasicMaterial).color.copy(SEVERITY[0]).lerp(AQUA, smooth((p - 0.25) / 0.6));

    // scan sweep loops top → bottom; fades out once everything is fixed
    const cycle = (t * 0.32) % 1;
    this.scan.position.y = THREE.MathUtils.lerp(1.55, -1.55, cycle);
    this.scan.rotation.z = Math.sin(t * 0.5) * 0.12;
    this.scanMat.uniforms.uOpacity.value = Math.sin(cycle * Math.PI) * (1 - smooth((p - 0.8) / 0.2) * 0.7);

    this.rings[0].rotation.z = t * 0.12;
    this.rings[1].rotation.z = -t * 0.08;
    this.rings[0].rotation.y = this.pointer.x * 0.2;

    this.particles.rotation.y = this.pointer.x * 0.15;
    this.particles.rotation.x = this.pointer.y * 0.08;
    this.particleMat.uniforms.uTime.value = t;
    this.particleMat.uniforms.uProgress.value = p;

    this.camera.position.x = this.pointer.x * 0.35;
    this.camera.position.y = this.pointer.y * 0.25;
    this.camera.position.z = THREE.MathUtils.lerp(7.5, 6.9, smooth(p));
    this.camera.lookAt(0, 0, 0);

    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);

    if (!this.ready) {
      this.ready = true;
      this.opts.onReady?.();
    }
  }

  dispose() {
    this.stop();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
  }
}

function smooth(x: number) {
  const v = THREE.MathUtils.clamp(x, 0, 1);
  return v * v * (3 - 2 * v);
}

export { webglAvailable } from './webgl';
