import * as THREE from "three";
import { gsap } from "gsap";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { journeyId } from "@/data/experience";
import { APPROACH_END } from "./cameraPath";
import { NO_SPACE_SELECTOR, type Vec3 } from "./config";
import { bentPoint } from "./lens";
import { createBlender, fromOrbital, journeyStop, PLANET_DISTANCE, planetPose, toOrbital, type OrbitalPose } from "./planetPath";
import { createPlanets } from "./planets";

// Liga os planetas à página: a câmera visita o da empresa que está sendo lida na
// Jornada, e clicar em qualquer um, em qualquer ponto da página, leva até o item dele.

const FOCUS_OPACITY = 0.8; // com a câmera no planeta, atrás do texto só há céu
const SIDE_BY_SIDE_WIDTH = 1024;
const READING_LINE = 230; // px do topo em que o item vira o da vez; os links param pouco acima dela
const LINK_MIN_SIZE = 44;
const PARALLAX_DISTANCE = 40; // planeta mais perto que isso reduz o parallax
const NAMES_END = APPROACH_END * 0.2; // os nomes fixos somem assim que o scroll começa

const clamp = (x: number, min: number, max: number) => Math.min(Math.max(x, min), max);

export const createPlanetView = (links: HTMLElement, reducedMotion: boolean) => {
  const planets = createPlanets();
  const blend = createBlender();
  const items = planets.list.map(({ id }) => document.getElementById(journeyId(id)));
  const anchors = planets.list.map(({ id }) => links.querySelector<HTMLElement>(`[data-planet="${id}"]`));
  const engulf = { release: 0, swallowed: 0, active: false };
  let stop = 0;
  let focusRadius = 1; // raio que dá ao planeta da vez o tamanho pedido por placement()

  /** Onde o planeta fica na tela: na margem livre à direita do texto */
  const placement = () => {
    const { innerWidth: width, innerHeight: height } = window;
    if (width < SIDE_BY_SIDE_WIDTH) return { x: 0.55, size: 0.32 };
    const textEnd = items[0].getBoundingClientRect().right;
    const free = width - textEnd;
    const radius = clamp(free * 0.5, 90, height * 0.3);
    return { x: ((textEnd + Math.max(free * 0.6, radius * 1.3)) / width) * 2 - 1, size: radius / (height / 2) };
  };

  const currentStop = () => {
    const boxes = items.map((item) => item.getBoundingClientRect());
    const edges = [...boxes.map((box) => box.top), boxes[boxes.length - 1].bottom];
    return journeyStop(edges, READING_LINE, window.innerHeight);
  };

  /** Quanto a câmera está na Jornada: 0 = na órbita, 1 = em algum planeta */
  const focus = () => clamp(Math.min(stop, planets.list.length + 1 - stop), 0, 1) * (1 - engulf.release);

  /** Na Jornada só aparece o planeta da vez: os outros ficariam na frente da câmera ou do texto */
  const scale = (index: number) => {
    const { radius, extent } = planets.list[index];
    const near = clamp(1.4 - 1.4 * Math.abs(stop - (index + 1)), 0, 1);
    return 1 + ((near * focusRadius) / (radius * extent) - 1) * focus();
  };

  /** Onde cada planeta está na tela, em pixels. Refeito a cada quadro */
  const discs = planets.list.map(() => ({ x: 0, y: 0, radius: 0, distance: 0, behind: false }));
  let camera: THREE.PerspectiveCamera | null = null;
  let hovered = -1;

  const measure = () => {
    const { innerWidth: width, innerHeight: height } = window;
    planets.list.forEach(({ position, radius, extent, isBehind }, i) => {
      const distance = camera.position.distanceTo(position);
      const point = position.clone().project(camera);
      const size = (radius * extent * scale(i) * height) / (2 * distance * Math.tan((camera.fov * Math.PI) / 360));
      Object.assign(discs[i], {
        x: ((point.x + 1) / 2) * width,
        y: ((1 - point.y) / 2) * height,
        radius: point.z < 1 && size > 2 ? Math.max(size, LINK_MIN_SIZE / 2) : 0,
        distance,
        behind: isBehind(),
      });
    });
  };

  /** Índice do planeta desenhado nesse ponto da tela, ou -1. O mais próximo ganha */
  const planetAt = (x: number, y: number) => {
    if (!camera || engulf.active) return -1;
    const { innerWidth: width, innerHeight: height } = window;
    // Atrás do buraco negro a imagem do planeta sai do lugar, e o ponteiro acompanha
    const bent = bentPoint(new THREE.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
    let found = -1;
    discs.forEach((disc, i) => {
      if (disc.behind && !bent) return;
      const px = disc.behind ? ((bent.x + 1) / 2) * width : x;
      const py = disc.behind ? ((1 - bent.y) / 2) * height : y;
      if (Math.hypot(px - disc.x, py - disc.y) > disc.radius) return;
      if (found < 0 || disc.distance < discs[found].distance) found = i;
    });
    return found;
  };

  /** O conteúdo que tem clique próprio, ou que tapa o planeta, ganha dele */
  const isCovered = (target: Element | null) => !!target?.closest(NO_SPACE_SELECTOR);

  const placeName = (anchor: HTMLElement, disc: (typeof discs)[number], named: boolean, hovered: boolean, pointer: { x: number; y: number }) => {
    const { innerWidth: width, innerHeight: height } = window;
    // Fixo só onde não cai sobre o texto do hero, que ocupa a metade esquerda
    const fixed = named && disc.radius > 0 && disc.x > width * 0.54 && disc.x < width - 60 && disc.y > 90 && disc.y < height - 70;
    const shown = fixed || hovered;
    anchor.style.opacity = shown ? "1" : "0";
    anchor.style.visibility = shown ? "visible" : "hidden";
    if (!shown) return;
    // Fora do hero o planeta pode ser enorme ou estar deformado: o nome segue o ponteiro
    const center = fixed ? disc : pointer;
    const size = fixed ? disc.radius * 2 : LINK_MIN_SIZE;
    anchor.style.width = anchor.style.height = `${size}px`;
    anchor.style.transform = `translate(${center.x - size / 2}px, ${center.y - size / 2}px)`;
    anchor.dataset.state = fixed ? "fixed" : "floating";
  };

  return {
    back: planets.back,
    front: planets.front,
    viewport: planets.viewport,

    /** Desenha por cima do buraco negro o que está na frente dele */
    createFrontPass: (camera: THREE.Camera) => {
      const pass = new RenderPass(planets.front, camera);
      pass.clear = false;
      pass.clearDepth = true;
      return pass;
    },

    move: (time: number) => planets.move(reducedMotion ? 0 : time, engulf.swallowed, 1 - 0.75 * focus(), scale),

    /** Desvia a câmera e o olhar para o planeta da vez */
    steer: (camera: THREE.PerspectiveCamera, look: Vec3, dt: number) => {
      if (reducedMotion) return;
      if (!engulf.active) stop += (currentStop() - stop) * (1 - Math.pow(0.93, dt * 60));
      const last = planets.list.length + 1;
      if (stop < 0.001 || stop > last - 0.001) return;

      const orbit = toOrbital(camera.position, look);
      const { x, size } = placement();
      const slope = Math.tan((camera.fov * Math.PI) / 360);
      focusRadius = slope * size * PLANET_DISTANCE;
      const poseAt = (index: number): OrbitalPose => {
        const planet = planets.list[index - 1];
        return planet ? planetPose(planet.position, x, slope, camera.aspect) : orbit;
      };

      const index = Math.floor(stop);
      const pose = blend(`${index}`, poseAt(index), poseAt(index + 1), stop - index);
      const { position, target } = fromOrbital(blend("engulf", pose, orbit, engulf.release));
      camera.position.copy(position as THREE.Vector3);
      Object.assign(look, target);
    },

    /** pointer: onde o mouse está, em pixels, ou null no toque */
    afterCamera: (current: THREE.PerspectiveCamera, progress: number, pointer: { x: number; y: number } | null) => {
      camera = current;
      planets.sortByDepth(camera);
      measure();
      hovered = pointer ? planetAt(pointer.x, pointer.y) : -1;
      if (hovered >= 0 && isCovered(document.elementFromPoint(pointer.x, pointer.y))) hovered = -1;
      document.documentElement.classList.toggle("over-planet", hovered >= 0);

      const named = !engulf.active && progress < NAMES_END && window.innerWidth >= SIDE_BY_SIDE_WIDTH;
      anchors.forEach((anchor, i) => placeName(anchor, discs[i], named, hovered === i, pointer));
    },

    /** O planeta sob o mouse segura a câmera, senão o parallax o tiraria de baixo do ponteiro */
    isHovered: () => hovered >= 0,

    /** De 0 a 1: quanto do parallax usar. Um planeta perto da câmera andaria demais na tela */
    parallax: () => {
      const distances = discs.filter((disc) => disc.radius > 0).map((disc) => disc.distance);
      return clamp((Math.min(PARALLAX_DISTANCE, ...distances) / PARALLAX_DISTANCE) ** 2, 0, 1);
    },

    /** Clique em qualquer ponto da página: se houver um planeta ali, vai até o item dele */
    click: (event: MouseEvent) => {
      if (isCovered(event.target as Element) || !window.getSelection()?.isCollapsed) return;
      const index = planetAt(event.clientX, event.clientY);
      if (index >= 0) anchors[index].click();
    },

    /** Clareia a cena quando a câmera está em um planeta. No celular ele fica atrás do texto */
    opacity: (base: number) => {
      if (window.innerWidth < SIDE_BY_SIDE_WIDTH) return base;
      return base + (FOCUS_OPACITY - base) * focus() ** 3;
    },

    startEngulf: () => {
      engulf.active = true;
      gsap.to(engulf, { release: 1, duration: 3, ease: "power2.inOut" });
      gsap.to(engulf, { swallowed: 1, duration: 4.5, delay: 0.8, ease: "power2.in" });
    },

    dispose: () => {
      gsap.killTweensOf(engulf);
      document.documentElement.classList.remove("over-planet");
    },
  };
};
