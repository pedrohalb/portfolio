import * as THREE from "three";
import { gsap } from "gsap";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { journeyId } from "@/data/experience";
import { APPROACH_END } from "./cameraPath";
import type { Vec3 } from "./physics";
import { createBlender, fromOrbital, journeyStop, PLANET_DISTANCE, planetPose, toOrbital, type OrbitalPose } from "./planetPath";
import { createPlanets } from "./planets";

// Liga os planetas à página: a câmera visita o da empresa que está sendo lida na
// Jornada, e no hero cada um leva um link com o nome.

const FOCUS_OPACITY = 0.8; // com a câmera no planeta, atrás do texto só há céu
const SIDE_BY_SIDE_WIDTH = 1024;
const READING_LINE = 230; // px do topo em que o item vira o da vez; os links param pouco acima dela
const LINK_MIN_SIZE = 44;
const LINKS_END = APPROACH_END * 0.2; // os nomes somem assim que o scroll começa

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

  const placeLink = (anchor: HTMLElement, position: THREE.Vector3, radius: number, camera: THREE.PerspectiveCamera, visible: boolean) => {
    const { innerWidth: width, innerHeight: height } = window;
    const distance = camera.position.distanceTo(position);
    const point = position.clone().project(camera);
    const x = ((point.x + 1) / 2) * width;
    const y = ((1 - point.y) / 2) * height;
    const size = Math.max((radius * height) / (distance * Math.tan((camera.fov * Math.PI) / 360)), LINK_MIN_SIZE);
    // O texto do hero ocupa a metade esquerda
    const shown = visible && point.z < 1 && x > width * 0.54 && x < width - 60 && y > 90 && y < height - 70;
    anchor.style.width = anchor.style.height = `${size}px`;
    anchor.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`;
    anchor.style.opacity = shown ? "1" : "0";
    anchor.style.visibility = shown ? "visible" : "hidden";
  };

  return {
    back: planets.back,
    front: planets.front,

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

    afterCamera: (camera: THREE.PerspectiveCamera, progress: number) => {
      planets.sortByDepth(camera);
      const visible = !engulf.active && progress < LINKS_END && window.innerWidth >= SIDE_BY_SIDE_WIDTH;
      planets.list.forEach(({ position, radius }, i) => placeLink(anchors[i], position, radius, camera, visible));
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

    dispose: () => gsap.killTweensOf(engulf),
  };
};
