import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createAsciiPass } from "./asciiPass";
import { createBlackHolePass } from "./blackHolePass";
import { createBodiesView } from "./bodies";
import { APPROACH_END, cameraPose, frontRig, rigAt, zoneAt, type Rig } from "./cameraPath";
import { BLACK_HOLE, MAX_SECONDARY_HOLES, NO_SPACE_SELECTOR } from "./config";
import { createGrid } from "./grid";
import { COMET, createWorld, type Vec3 } from "./physics";
import { createPlanetView } from "./planetView";
import { createDiskDebris, createNebula, createStars } from "./sky";
import { createStation } from "./station";

gsap.registerPlugin(ScrollTrigger);

interface Options {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  /** Desenha a cena com caracteres, sem a malha e a nebulosa */
  ascii?: boolean;
  /** Com os links dos planetas, a Jornada vira um sistema em volta do buraco negro */
  planetLinks?: HTMLElement | null;
}

const MAX_PIXEL_RATIO = 2;
const MIN_PIXEL_RATIO = 0.5;
const WARM_UP_SECONDS = 2; // compilação dos shaders não conta como lentidão
const TAP = { ms: 400, px: 14 };
const MOUSE_WELL_MASS = 40;
const MIN_CAMERA_Y = 1; // acima da malha, mesmo com o parallax
// Opacidade da cena atrás do conteúdo, para o texto ficar legível
const DIMMED_OPACITY = 0.28;
const ASCII_DIMMED_OPACITY = 0.17; // caracteres disputam mais com o texto
const DIM_END = APPROACH_END * 0.35; // escurece antes de o disco chegar atrás do texto do hero
const SIDE_BY_SIDE_WIDTH = 1024; // abaixo disso o hero cobre o buraco negro, em vez de ficar ao lado
const MAX_REACH = 250; // cliques além disso cairiam na linha do horizonte

const clamp = (x: number, min: number, max: number) => Math.min(Math.max(x, min), max);

/** Cria a cena no canvas. Lança erro se o WebGL não estiver disponível */
export const createSpaceScene = ({ canvas, reducedMotion, ascii = false, planetLinks = null }: Options) => {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const lowQuality = touch || navigator.hardwareConcurrency <= 4;

  // ---------- Renderer ----------
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x020205, 0.012);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 600);
  const holePosition = new THREE.Vector3(BLACK_HOLE.x, BLACK_HOLE.y, BLACK_HOLE.z);

  const holeLight = new THREE.PointLight(0xff8811, 2200, 220, 2);
  holeLight.position.copy(holePosition);
  const sun = new THREE.DirectionalLight(0x9db4ff, 0.8);
  sun.position.set(0, 30, 60);
  scene.add(new THREE.AmbientLight(0x0a0a1a, 0.5), holeLight, sun, new THREE.HemisphereLight(0x2a3a55, 0x05060a, 0.5));

  // ---------- Conteúdo ----------
  const world = createWorld();
  const bodies = createBodiesView(world);
  const grid = createGrid();
  const stars = createStars(lowQuality ? 5000 : 9000);
  const planetView = planetLinks ? createPlanetView(planetLinks, reducedMotion) : null;
  const plainSky = ascii || planetView !== null; // sem malha nem nebulosa
  const nebula = plainSky ? null : createNebula();
  const debris = createDiskDebris(lowQuality ? 700 : 1600);
  const station = createStation();
  if (nebula) scene.add(nebula.mesh);
  scene.add(stars.points, grid.mesh, debris.points, station.group, bodies.group);
  grid.mesh.visible = !plainSky;
  if (planetView) {
    scene.add(planetView.back);
    station.group.visible = false;
  }

  // ---------- Passes ----------
  const composer = new EffectComposer(renderer);
  const blackHole = createBlackHolePass(lowQuality);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(blackHole.pass);
  if (planetView) composer.addPass(planetView.createFrontPass(camera));
  // O three está fixo em 0.180: a partir do 0.181 o bloom muda de kernel e logo
  // depois de fórmula, e o mesmo strength 0.42 sai 2,4 vezes mais forte
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 1, 0.2));
  composer.addPass(new OutputPass());

  const maxPixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const asciiView = ascii ? createAsciiPass(maxPixelRatio) : null;
  if (asciiView) composer.addPass(asciiView.pass);
  let pixelRatio = maxPixelRatio;

  const resize = () => {
    const { innerWidth: width, innerHeight: height } = window;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Os caracteres ficam sempre na resolução da tela; só a cena por trás deles se adapta
    renderer.setPixelRatio(asciiView ? maxPixelRatio : pixelRatio);
    asciiView?.setSize(width, height);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    stars.uniforms.uPixelRatio.value = pixelRatio;
    debris.uniforms.uScale.value = (height * pixelRatio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  };

  // ---------- Câmera conduzida pelo scroll ----------
  const scroll = { progress: 0 };
  const intro = { z: reducedMotion ? 0 : 14, gain: reducedMotion ? 1 : 0 };
  const scrollTween = gsap.to(scroll, {
    progress: 1,
    ease: "none",
    scrollTrigger: { trigger: "body", start: "top top", end: "bottom bottom", scrub: 1 },
  });
  if (!reducedMotion) {
    gsap.to(intro, { z: 0, duration: 3.2, ease: "power3.out", delay: 0.1 });
    gsap.to(intro, { gain: 1, duration: 2.6, ease: "power2.inOut", delay: 0.4 });
  }
  const mouse = { x: 0, y: 0, moved: false };
  // Nada segue o scroll ou o mouse direto: tudo passa por esta suavização
  const eased = { progress: scroll.progress, side: 0, lift: 0 };
  /** Preenchido só durante a singularidade, quando o scroll deixa de mandar */
  let engulf: Rig | null = null;

  const sceneOpacity = () => {
    const dimmed = ascii ? ASCII_DIMMED_OPACITY : DIMMED_OPACITY;
    if (window.innerWidth < SIDE_BY_SIDE_WIDTH) return dimmed;
    return 1 - (1 - dimmed) * clamp(eased.progress / DIM_END, 0, 1);
  };

  const updateCamera = (time: number, dt: number) => {
    const k = 1 - Math.pow(0.95, dt * 60);
    let side = 0;
    let lift = 0;
    if (!reducedMotion && !engulf) {
      side = touch ? Math.sin(time * 0.13) * 2 : mouse.x * 5;
      lift = touch ? Math.cos(time * 0.17) * 1.2 : mouse.y * 3;
    }
    eased.progress += (scroll.progress - eased.progress) * k;
    eased.side += (side - eased.side) * k;
    eased.lift += (lift - eased.lift) * k;

    // Com movimento reduzido a câmera fica parada no enquadramento do hero
    const rig = engulf ?? rigAt(reducedMotion ? 0 : eased.progress);
    const { position, target, right } = cameraPose(rig);
    const hero = 1 - rig.approach;
    camera.position.set(
      position.x + right.x * eased.side,
      Math.max(position.y + eased.lift, MIN_CAMERA_Y),
      position.z + right.z * eased.side + intro.z * hero,
    );
    // Enquadra o buraco negro em telas estreitas
    const offsetX = clamp((0.85 - camera.aspect) * 14, 0, 7) * hero;
    const look = { x: target.x + offsetX, y: target.y, z: target.z };
    planetView?.steer(camera, look, dt);
    camera.lookAt(look.x, look.y, look.z);

    grid.setHalfWidth(rig.approach);
    canvas.style.opacity = String(engulf ? 1 : planetView ? planetView.opacity(sceneOpacity()) : sceneOpacity());
  };

  // ---------- Ponteiro ----------
  // O canvas fica atrás do conteúdo e não recebe eventos: tudo vem do document
  const raycaster = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  let press: { x: number; y: number; time: number; origin: Vec3 | null; aiming: boolean } | null = null;

  /** Onde o raio do ponteiro toca o plano da malha */
  const pointOnGrid = (clientX: number, clientY: number): Vec3 | null => {
    ndc.set((clientX / window.innerWidth) * 2 - 1, 1 - (clientY / window.innerHeight) * 2);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.ray.intersectPlane(ground, new THREE.Vector3());
    return hit && hit.distanceTo(camera.position) < MAX_REACH ? { x: hit.x, y: hit.y, z: hit.z } : null;
  };

  const launchVelocity = (origin: Vec3, current: Vec3): Vec3 => ({
    x: (origin.x - current.x) * 0.5,
    y: 0,
    z: (origin.z - current.z) * 0.5,
  });

  const currentZone = () => zoneAt(eased.progress);
  const isOverContent = (event: PointerEvent) =>
    event.target instanceof Element && event.target.closest(NO_SPACE_SELECTOR) !== null;

  const cancelPress = () => {
    press = null;
    bodies.hidePreview();
    document.body.style.userSelect = "";
  };

  const onPointerDown = (event: PointerEvent) => {
    // Com os planetas, o clique no espaço fica só para eles
    if (planetView || engulf || event.button !== 0 || !event.isPrimary || isOverContent(event)) return;
    const aiming = currentZone() === 1 && event.pointerType !== "touch";
    press = { x: event.clientX, y: event.clientY, time: performance.now(), origin: pointOnGrid(event.clientX, event.clientY), aiming };
    if (aiming) document.body.style.userSelect = "none";
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "touch") {
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = 1 - (event.clientY / window.innerHeight) * 2;
      mouse.moved = true;
    }
    if (!press?.aiming || !press.origin) return;
    const current = pointOnGrid(event.clientX, event.clientY);
    if (current) bodies.showPreview(world.predict(press.origin, launchVelocity(press.origin, current)), COMET.radius);
  };

  const onPointerUp = (event: PointerEvent) => {
    const started = press;
    cancelPress();
    if (!started?.origin || engulf) return;
    const { origin } = started;

    if (started.aiming) {
      const current = pointOnGrid(event.clientX, event.clientY);
      if (current) world.addComet(origin, launchVelocity(origin, current));
      return;
    }

    const moved = Math.hypot(event.clientX - started.x, event.clientY - started.y);
    const isTap = moved < TAP.px && (event.pointerType !== "touch" || performance.now() - started.time < TAP.ms);
    if (!isTap) return;

    if (currentZone() === 2) world.addStar(origin);
    if (currentZone() === 1) {
      // No toque não há mira: o cometa já nasce em órbita do buraco negro
      const dx = origin.x - BLACK_HOLE.x;
      const dz = origin.z - BLACK_HOLE.z;
      const r = Math.hypot(dx, dz);
      const speed = Math.sqrt(BLACK_HOLE.mass / r) * (0.8 + Math.random() * 0.35);
      world.addComet(origin, { x: (-dz / r) * speed, y: 0, z: (dx / r) * speed });
    }
  };

  // ---------- Poços da malha e lentes secundárias ----------
  const mouseWell = { x: 0, y: 0, z: 0, mass: 0 };

  const updateWells = (dt: number) => {
    const hit = mouse.moved && currentZone() === 0 && !engulf ? pointOnGrid(...toClient()) : null;
    const k = 1 - Math.pow(0.85, dt * 60);
    if (hit) {
      // Ao surgir, nasce já sob o cursor em vez de deslizar da origem
      const follow = mouseWell.mass < 0.5 ? 1 : k;
      mouseWell.x += (hit.x - mouseWell.x) * follow;
      mouseWell.z += (hit.z - mouseWell.z) * follow;
    }
    mouseWell.mass += ((hit ? MOUSE_WELL_MASS : 0) - mouseWell.mass) * k;

    const massive = world.getMassive();
    grid.setWells([mouseWell, ...massive.map((b) => ({ ...b.pos, mass: b.mass }))]);

    const holes = massive.filter((b) => b.kind === "blackHole" && b !== world.central);
    for (let i = 0; i < MAX_SECONDARY_HOLES; i++) {
      const hole = holes[i];
      // O raio de captura é ~3 vezes o de Schwarzschild
      blackHole.uniforms.uSecondary.value[i].set(hole?.pos.x ?? 0, hole?.pos.y ?? 0, hole?.pos.z ?? 0, hole ? hole.radius / 3 : 0);
    }
  };
  const toClient = (): [number, number] => [
    ((mouse.x + 1) / 2) * window.innerWidth,
    ((1 - mouse.y) / 2) * window.innerHeight,
  ];

  // ---------- Lente que revela a cena por trás do ASCII ----------
  const lens = { x: 0, y: 0, size: 0 };

  const updateLens = (dt: number) => {
    const [x, y] = toClient();
    const follow = lens.size < 0.01 ? 1 : 1 - Math.pow(0.82, dt * 60);
    lens.x += (x - lens.x) * follow;
    lens.y += (y - lens.y) * follow;
    lens.size += ((mouse.moved ? 1 : 0) - lens.size) * (1 - Math.pow(0.92, dt * 60));
    asciiView?.setLens(lens.x, lens.y, lens.size);
  };

  // ---------- Resolução adaptativa ----------
  const meter = { elapsed: 0, frames: 0, skip: WARM_UP_SECONDS };

  const adaptResolution = (dt: number) => {
    if (meter.skip > 0) {
      meter.skip -= dt;
      return;
    }
    meter.elapsed += dt;
    meter.frames++;
    if (meter.elapsed < 0.5) return;
    const frameMs = (meter.elapsed / meter.frames) * 1000;
    meter.elapsed = meter.frames = 0;

    let next = pixelRatio;
    if (frameMs > 21) next = Math.max(pixelRatio - 0.15, Math.min(MIN_PIXEL_RATIO, maxPixelRatio));
    else if (frameMs < 14) next = Math.min(pixelRatio + 0.1, maxPixelRatio);
    if (next === pixelRatio) return;
    pixelRatio = next;
    resize();
  };

  // ---------- Loop ----------
  let frame = 0;
  let last = 0;
  let time = 0;

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const elapsed = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(elapsed, 0.1);
    time += dt;

    planetView?.move(time);
    updateCamera(time, dt);
    blackHole.syncCamera(camera);
    planetView?.afterCamera(camera, eased.progress);
    world.update(dt);
    bodies.update(dt);
    updateWells(dt);
    updateLens(dt);
    station.update(time);
    stars.uniforms.uTime.value = debris.uniforms.uTime.value = blackHole.uniforms.uTime.value = time;
    blackHole.uniforms.uGain.value = intro.gain;

    adaptResolution(elapsed); // antes de desenhar: redimensionar apaga o canvas
    composer.render(dt);
  };

  const pause = () => cancelAnimationFrame(frame);
  const play = () => {
    pause();
    last = 0;
    meter.elapsed = meter.frames = 0;
    frame = requestAnimationFrame(tick);
  };

  const onVisibility = () => (document.hidden ? pause() : play());
  const onContextLost = (event: Event) => {
    event.preventDefault();
    canvas.style.visibility = "hidden"; // sem contexto, o canvas viraria um retângulo claro
    pause();
  };
  const onContextRestored = () => {
    canvas.style.visibility = "";
    resize();
    play();
  };
  const refresh = () => ScrollTrigger.refresh();
  // Abrir um card do roadmap muda a altura da página, e o fim da órbita depende dela
  let refreshTimer = 0;
  const pageHeight = new ResizeObserver(() => {
    clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(refresh, 200);
  });

  // ---------- Início e limpeza ----------
  const listeners = new AbortController();
  const { signal } = listeners;
  document.addEventListener("pointerdown", onPointerDown, { signal });
  document.addEventListener("pointermove", onPointerMove, { signal });
  document.addEventListener("pointerup", onPointerUp, { signal });
  document.addEventListener("pointercancel", cancelPress, { signal });
  document.addEventListener("visibilitychange", onVisibility, { signal });
  window.addEventListener("resize", resize, { signal });
  window.addEventListener("load", refresh, { signal });
  canvas.addEventListener("webglcontextlost", onContextLost, { signal });
  canvas.addEventListener("webglcontextrestored", onContextRestored, { signal });
  document.fonts.ready.then(() => !signal.aborted && refresh());

  pageHeight.observe(document.body);

  resize();
  play();

  return {
    /** Solta a câmera do scroll e a leva para a frente do buraco negro */
    startEngulf: () => {
      scrollTween.scrollTrigger?.disable(false);
      scrollTween.pause();
      cancelPress();
      engulf = rigAt(eased.progress);
      gsap.to(engulf, { ...frontRig(engulf), duration: 3, ease: "power2.inOut" });
      planetView?.startEngulf();
      if (asciiView) gsap.to(asciiView.reveal, { value: 1, duration: 2.4, ease: "power1.inOut" });
    },

    dispose: () => {
      pause();
      listeners.abort();
      pageHeight.disconnect();
      clearTimeout(refreshTimer);
      cancelPress();
      gsap.killTweensOf(engulf ? [intro, engulf] : intro);
      scrollTween.scrollTrigger?.kill();
      scrollTween.kill();
      if (asciiView) gsap.killTweensOf(asciiView.reveal);
      asciiView?.dispose();
      planetView?.dispose();
      nebula?.dispose();
      bodies.dispose();
      const disposeObject = (object: THREE.Object3D) => {
        const { geometry, material } = object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
        geometry?.dispose();
        material?.map?.dispose();
        material?.dispose();
      };
      scene.traverse(disposeObject);
      planetView?.front.traverse(disposeObject);
      composer.passes.forEach((pass) => pass.dispose?.());
      composer.dispose();
      renderer.dispose();
    },
  };
};

export type SpaceScene = ReturnType<typeof createSpaceScene>;
