/**
 * Compact 3D accents for inner pages (transparent background, no post-processing).
 *  - "modules":    five glass solids on an orbit; the active module rotates to the front and lights up.
 *  - "principles": four nested gyroscope rings (Perceivable, Operable, Understandable, Robust) around a glass core.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type AccentVariant = 'modules' | 'principles';

const AQUA = new THREE.Color('#2DE0CF');
const DIM = new THREE.Color('#5d6b85');
// On white surfaces the aqua/grey edges disappear: use electric blue and a slate tint instead
const LIGHT_ACTIVE = new THREE.Color('#2563FF');
const LIGHT_DIM = new THREE.Color('#8A9BC0');
const RING_COLORS = ['#2DE0CF', '#5B9BFF', '#8B7CFF', '#E9E36B'].map((c) => new THREE.Color(c));

const glass = () =>
  new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e6fbff'),
    roughness: 0.08,
    transmission: 1,
    thickness: 0.9,
    ior: 1.45,
    iridescence: 1,
    iridescenceIOR: 1.3,
    clearcoat: 1,
    attenuationColor: new THREE.Color('#9ff5ec'),
    attenuationDistance: 2,
    envMapIntensity: 1.6,
    flatShading: true,
  });

export class AccentScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  private root = new THREE.Group();
  private clock = new THREE.Clock();
  private raf = 0;
  private running = false;
  private active = 0;
  private spin = 0;
  private pointer = new THREE.Vector2();
  private pointerTarget = new THREE.Vector2();
  private solids: { mesh: THREE.Mesh; edges: THREE.LineSegments }[] = [];
  private rings: THREE.Mesh[] = [];
  private core: THREE.Mesh | null = null;
  private disposables: { dispose: () => void }[] = [];

  private active3 = AQUA;
  private dim3 = DIM;

  constructor(private canvas: HTMLCanvasElement, private variant: AccentVariant, private reducedMotion: boolean, tone: 'navy' | 'light' = 'navy') {
    if (tone === 'light') {
      this.active3 = LIGHT_ACTIVE;
      this.dim3 = LIGHT_DIM;
    }
    const lowPower = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lowPower, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.5 : 1.75));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose();
    room.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.());
    this.scene.environment = env;
    this.disposables.push(env);

    this.camera.position.set(0, 0.4, 7.2);
    this.camera.lookAt(0, 0, 0);
    this.scene.add(this.root);

    const key = new THREE.PointLight(AQUA, 8, 12);
    key.position.set(2.5, 2, 3);
    const rim = new THREE.PointLight(new THREE.Color('#8B7CFF'), 7, 12);
    rim.position.set(-3, -1, -2);
    this.scene.add(key, rim);

    if (variant === 'modules') this.buildModules();
    else this.buildPrinciples();
    this.buildDust(lowPower ? 220 : 420);
    this.resize();
  }

  private buildModules() {
    const geos = [
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.TetrahedronGeometry(0.72, 0),
      new THREE.IcosahedronGeometry(0.62, 0),
      new THREE.DodecahedronGeometry(0.6, 0),
      new THREE.BoxGeometry(0.9, 0.9, 0.9),
    ];
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.006, 8, 200),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#9CC3FF'), transparent: true, opacity: 0.25 }),
    );
    orbit.rotation.x = Math.PI / 2;
    this.root.add(orbit);
    this.disposables.push(orbit.geometry, orbit.material as THREE.Material);

    geos.forEach((g, i) => {
      const a = (i / geos.length) * Math.PI * 2;
      const mat = glass();
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(Math.sin(a) * 2.1, 0, Math.cos(a) * 2.1);
      const eg = new THREE.EdgesGeometry(g);
      const em = new THREE.LineBasicMaterial({ color: DIM.clone(), transparent: true, opacity: 0.6 });
      const edges = new THREE.LineSegments(eg, em);
      mesh.add(edges);
      this.root.add(mesh);
      this.solids.push({ mesh, edges });
      this.disposables.push(g, mat, eg, em);
    });
    this.root.rotation.x = 0.28;
  }

  private buildPrinciples() {
    const coreGeo = new THREE.IcosahedronGeometry(0.85, 1);
    const coreMat = glass();
    this.core = new THREE.Mesh(coreGeo, coreMat);
    const coreEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(coreGeo),
      new THREE.LineBasicMaterial({ color: AQUA, transparent: true, opacity: 0.35 }),
    );
    this.core.add(coreEdges);
    this.root.add(this.core);
    this.disposables.push(coreGeo, coreMat, coreEdges.geometry, coreEdges.material as THREE.Material);

    [1.35, 1.7, 2.05, 2.4].forEach((r, i) => {
      const g = new THREE.TorusGeometry(r, 0.022, 12, 220);
      const m = new THREE.MeshPhysicalMaterial({
        color: RING_COLORS[i],
        emissive: RING_COLORS[i],
        emissiveIntensity: 0.55,
        metalness: 0.6,
        roughness: 0.25,
        iridescence: 0.6,
      });
      const ring = new THREE.Mesh(g, m);
      ring.rotation.set(i * 0.7, i * 1.1, 0);
      // a small "node" bead on each ring
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), new THREE.MeshBasicMaterial({ color: RING_COLORS[i] }));
      bead.position.set(r, 0, 0);
      ring.add(bead);
      this.rings.push(ring);
      this.root.add(ring);
      this.disposables.push(g, m, bead.geometry, bead.material as THREE.Material);
    });
  }

  private buildDust(count: number) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.6 + Math.random() * 3.5;
      const t = Math.random() * Math.PI * 2;
      pos.set([Math.cos(t) * r, (Math.random() - 0.5) * 3, Math.sin(t) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: new THREE.Color('#9CC3FF'), size: 0.025, transparent: true, opacity: 0.6, depthWrite: false });
    this.root.add(new THREE.Points(g, m));
    this.disposables.push(g, m);
  }

  /** Highlight a module (modules variant). */
  setActive(index: number) {
    this.active = index;
    if (this.reducedMotion || !this.running) this.render(0);
  }

  setPointer(x: number, y: number) {
    this.pointerTarget.set(x, y);
  }

  resize() {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the composition inside narrow boxes
    this.camera.position.z = w / h < 1 ? 7.2 / Math.max(w / h, 0.6) : 7.2;
    this.camera.updateProjectionMatrix();
    if (!this.running) this.render(0);
  }

  start() {
    if (this.running) return;
    this.running = true;
    if (this.reducedMotion) {
      this.render(0);
      return;
    }
    this.clock.getDelta();
    const loop = () => {
      if (!this.running) return;
      this.render(Math.min(this.clock.getDelta(), 0.05));
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private render(dt: number) {
    const t = this.reducedMotion ? 1.5 : this.clock.elapsedTime;
    const k = this.reducedMotion ? 1 : 1 - Math.pow(0.002, dt);
    this.pointer.lerp(this.pointerTarget, k * 0.5);

    if (this.variant === 'modules') {
      const n = this.solids.length;
      // rotate the carousel so the active solid faces the camera (shortest path)
      const target = -(this.active / n) * Math.PI * 2;
      let diff = target - this.spin;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.spin += diff * (this.reducedMotion ? 1 : k * 0.35);
      this.root.rotation.y = this.spin + this.pointer.x * 0.25;
      this.solids.forEach(({ mesh, edges }, i) => {
        const on = i === this.active;
        const s = THREE.MathUtils.lerp(mesh.scale.x, on ? 1.35 : 0.85, this.reducedMotion ? 1 : k * 0.3);
        mesh.scale.setScalar(s);
        mesh.rotation.x = t * 0.3 + i;
        mesh.rotation.y = t * 0.45 + i * 2;
        mesh.position.y = Math.sin(t * 0.8 + i * 1.3) * 0.12;
        const em = edges.material as THREE.LineBasicMaterial;
        em.color.lerp(on ? this.active3 : this.dim3, this.reducedMotion ? 1 : k * 0.3);
        em.opacity = on ? 0.95 : 0.45;
      });
    } else {
      this.rings.forEach((ring, i) => {
        const dir = i % 2 ? -1 : 1;
        ring.rotation.x = i * 0.7 + t * 0.22 * dir;
        ring.rotation.y = i * 1.1 + t * (0.15 + i * 0.05);
      });
      if (this.core) {
        this.core.rotation.set(t * 0.15, t * 0.25, 0);
      }
      this.root.rotation.y = this.pointer.x * 0.35;
      this.root.rotation.x = -this.pointer.y * 0.2;
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
  }
}
