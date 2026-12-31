import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createBlackHolePass } from "./blackHolePass";
import { APPROACH_END, cameraPose, frontRig, rigAt, type Rig } from "./cameraPath";
import { createPlanetView } from "./planetView";
import { createDiskDebris, createStars } from "./sky";

gsap.registerPlugin(ScrollTrigger);

interface Options {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  /** Os links dos planetas, que a cena posiciona */
  planetLinks: HTMLElement;
}

const MAX_PIXEL_RATIO = 2;
const MIN_PIXEL_RATIO = 0.5;
const BLOOM_MAX_HEIGHT = 768;
const WARM_UP_SECONDS = 2; // compilação dos shaders não conta como lentidão
const MIN_CAMERA_Y = 1; // mesmo com o parallax
// Opacidade da cena atrás do conteúdo, para o texto ficar legível
const DIMMED_OPACITY = 0.28;
const DIM_END = APPROACH_END * 0.35; // escurece antes de o disco chegar atrás do texto do hero
const SIDE_BY_SIDE_WIDTH = 1024; // abaixo disso o hero cobre o buraco negro, em vez de ficar ao lado

/** O brilho é borrado de qualquer jeito: limitar a altura dele poupa a GPU para o que é nítido */
class BloomPass extends UnrealBloomPass {
  setSize(width: number, height: number) {
    const scale = Math.min(1, BLOOM_MAX_HEIGHT / height);
    super.setSize(width * scale, height * scale);
  }
}

/** Cor final, com um ruído menor que um tom: sem ele, os degradês escuros saem em faixas */
const createOutputPass = () => {
  const pass = new OutputPass();
  pass.material.fragmentShader = pass.material.fragmentShader.replace(
    /}\s*$/,
    "gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; }",
  );
  return pass;
};

const clamp = (x: number, min: number, max: number) => Math.min(Math.max(x, min), max);

/** Cria a cena no canvas. Lança erro se o WebGL não estiver disponível */
export const createSpaceScene = ({ canvas, reducedMotion, planetLinks }: Options) => {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const lowQuality = touch || navigator.hardwareConcurrency <= 4;

  // ---------- Renderer ----------
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 600);

  // ---------- Conteúdo ----------
  const stars = createStars(lowQuality ? 5000 : 9000);
  const debris = createDiskDebris(lowQuality ? 700 : 1600);
  const planetView = createPlanetView(planetLinks, reducedMotion);
  scene.add(stars.points, debris.points, planetView.back);

  // ---------- Passes ----------
  const composer = new EffectComposer(renderer);
  const blackHole = createBlackHolePass(lowQuality);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(blackHole.pass);
  composer.addPass(planetView.createFrontPass(camera));
  // O three está fixo em 0.180: a partir do 0.181 o bloom muda de kernel e logo
  // depois de fórmula, e o mesmo strength 0.42 sai 2,4 vezes mais forte
  composer.addPass(new BloomPass(new THREE.Vector2(1, 1), 0.42, 1, 0.2));
  composer.addPass(createOutputPass());

  const maxPixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  let pixelRatio = maxPixelRatio;

  const resize = () => {
    const { innerWidth: width, innerHeight: height } = window;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    stars.uniforms.uPixelRatio.value = debris.uniforms.uPixelRatio.value = pixelRatio;
    planetView.viewport.set(width * pixelRatio, height * pixelRatio);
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
  const mouse = { x: 0, y: 0, pointer: null as { x: number; y: number } | null };
  // Nada segue o scroll ou o mouse direto: tudo passa por esta suavização
  const eased = { progress: scroll.progress, side: 0, lift: 0 };
  /** Preenchido só durante a singularidade, quando o scroll deixa de mandar */
  let engulf: Rig | null = null;

  const sceneOpacity = () => {
    if (window.innerWidth < SIDE_BY_SIDE_WIDTH) return DIMMED_OPACITY;
    return 1 - (1 - DIMMED_OPACITY) * clamp(eased.progress / DIM_END, 0, 1);
  };

  const updateCamera = (time: number, dt: number) => {
    const k = 1 - Math.pow(0.95, dt * 60);
    let side = 0;
    let lift = 0;
    if (!reducedMotion && !engulf) {
      const gain = planetView.parallax();
      side = gain * (touch ? Math.sin(time * 0.13) * 2 : mouse.x * 5);
      lift = gain * (touch ? Math.cos(time * 0.17) * 1.2 : mouse.y * 3);
    }
    if (planetView.isHovered() && !engulf) {
      side = eased.side;
      lift = eased.lift;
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
    planetView.steer(camera, look, dt);
    camera.lookAt(look.x, look.y, look.z);

    canvas.style.opacity = String(engulf ? 1 : planetView.opacity(sceneOpacity()));
  };

  // ---------- Ponteiro ----------
  // O canvas fica atrás do conteúdo e não recebe eventos: tudo vem do document
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = 1 - (event.clientY / window.innerHeight) * 2;
    mouse.pointer = { x: event.clientX, y: event.clientY };
  };
  const onPointerLeave = () => (mouse.pointer = null);

  // ---------- Resolução adaptativa ----------
  // slow e steady: janelas de meio segundo seguidas, lentas ou fluidas.
  // patience: quantas fluidas são precisas para tentar subir; dobra quando a tentativa falha
  const meter = { elapsed: 0, frames: 0, skip: WARM_UP_SECONDS, slow: 0, steady: 0, patience: 6, raised: false };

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

    // Em tela de 60 Hz o quadro nunca passa de 16,7 ms, então "fluido" inclui esse valor
    meter.slow = frameMs > 21 ? meter.slow + 1 : 0;
    meter.steady = frameMs < 17.5 ? meter.steady + 1 : 0;

    let next = pixelRatio;
    if (meter.slow >= 2) {
      // Um engasgo isolado não conta: só lentidão por um segundo inteiro
      next = Math.max(pixelRatio - 0.15, Math.min(MIN_PIXEL_RATIO, maxPixelRatio));
      if (meter.raised) meter.patience = Math.min(meter.patience * 2, 120);
      meter.raised = false;
    } else if (meter.steady >= meter.patience) {
      next = Math.min(pixelRatio + 0.1, maxPixelRatio);
      meter.raised = next > pixelRatio;
    } else return;
    meter.slow = meter.steady = 0;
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

    planetView.move(time);
    updateCamera(time, dt);
    blackHole.syncCamera(camera);
    planetView.afterCamera(camera, eased.progress, mouse.pointer);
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
  document.addEventListener("pointermove", onPointerMove, { signal });
  document.documentElement.addEventListener("pointerleave", onPointerLeave, { signal });
  document.addEventListener("click", planetView.click, { signal });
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
      engulf = rigAt(eased.progress);
      gsap.to(engulf, { ...frontRig(engulf), duration: 3, ease: "power2.inOut" });
      planetView.startEngulf();
    },

    dispose: () => {
      pause();
      listeners.abort();
      pageHeight.disconnect();
      clearTimeout(refreshTimer);
      gsap.killTweensOf(engulf ? [intro, engulf] : intro);
      scrollTween.scrollTrigger?.kill();
      scrollTween.kill();
      planetView.dispose();
      blackHole.dispose();
      const disposeObject = (object: THREE.Object3D) => {
        const { geometry, material } = object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
        geometry?.dispose();
        material?.map?.dispose();
        material?.dispose();
      };
      scene.traverse(disposeObject);
      planetView.front.traverse(disposeObject);
      composer.passes.forEach((pass) => pass.dispose?.());
      composer.dispose();
      renderer.dispose();
    },
  };
};

export type SpaceScene = ReturnType<typeof createSpaceScene>;
