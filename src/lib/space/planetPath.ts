import { BLACK_HOLE } from "./config";
import type { Vec3 } from "./physics";

// Caminho da câmera entre os planetas da Jornada. As poses são descritas em volta
// do buraco negro, para a câmera contorná-lo em vez de atravessá-lo.

export interface OrbitalPose {
  angle: number;
  radius: number;
  y: number;
  /** Desvio do olhar em relação ao buraco negro, na horizontal e na vertical */
  yaw: number;
  pitch: number;
}

const TURN = Math.PI * 2;
/** De que lado do planeta a câmera fica: ele aparece bem iluminado, com o buraco negro fora da tela */
const VIEW_ANGLE = (145 * Math.PI) / 180;
/** Fixa: mais longe, a câmera encostaria no buraco negro */
export const PLANET_DISTANCE = 10;
const ARC_HEIGHT = 4; // a câmera sobe no meio do voo, por cima dos outros planetas

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

export const toOrbital = (position: Vec3, target: Vec3): OrbitalPose => {
  const x = position.x - BLACK_HOLE.x;
  const z = position.z - BLACK_HOLE.z;
  const angle = Math.atan2(z, x);
  const inward = { x: -Math.cos(angle), z: -Math.sin(angle) };
  const look = { x: target.x - position.x, y: target.y - position.y, z: target.z - position.z };
  return {
    angle,
    radius: Math.hypot(x, z),
    y: position.y,
    yaw: Math.atan2(inward.x * look.z - inward.z * look.x, inward.x * look.x + inward.z * look.z),
    pitch: Math.atan2(look.y, Math.hypot(look.x, look.z)),
  };
};

export const fromOrbital = ({ angle, radius, y, yaw, pitch }: OrbitalPose) => {
  const position = { x: BLACK_HOLE.x + Math.cos(angle) * radius, y, z: BLACK_HOLE.z + Math.sin(angle) * radius };
  const heading = angle + Math.PI + yaw;
  const target = {
    x: position.x + Math.cos(heading) * Math.cos(pitch),
    y: position.y + Math.sin(pitch),
    z: position.z + Math.sin(heading) * Math.cos(pitch),
  };
  return { position, target };
};

/**
 * Mistura poses pela volta mais curta. Os planetas andam, então a volta mais curta
 * pode mudar no meio do voo: cada trecho lembra o lado que escolheu até terminar.
 */
export const createBlender = () => {
  const chosen = new Map<string, number>();

  return (leg: string, from: OrbitalPose, to: OrbitalPose, t: number): OrbitalPose => {
    if (t <= 0 || t >= 1) {
      chosen.delete(leg);
      return t <= 0 ? from : to;
    }
    let delta = to.angle - from.angle;
    delta -= TURN * Math.round((delta - (chosen.get(leg) ?? 0)) / TURN);
    chosen.set(leg, delta);
    return {
      angle: from.angle + delta * t,
      radius: lerp(from.radius, to.radius, t),
      y: lerp(from.y, to.y, t) + Math.sin(Math.PI * t) * ARC_HEIGHT,
      yaw: lerp(from.yaw, to.yaw, t),
      pitch: lerp(from.pitch, to.pitch, t),
    };
  };
};

/**
 * Parada do roteiro para a linha de leitura: 0 = órbita antes da Jornada, 1..n = planeta
 * da vez, n + 1 = órbita depois dela. `edges` são o topo de cada item e a base do último.
 */
export const journeyStop = (edges: number[], line: number, viewport: number) => {
  const heights = edges.slice(1).map((edge, i) => edge - edges[i]);
  const half = Math.min(viewport * 0.18, ...heights.map((height) => height / 2));
  return edges.reduce((sum, edge) => sum + smoothstep(edge - half, edge + half, line), 0);
};

/** Pose que mostra o planeta em (x, 0) da tela. slope = tan(fov / 2) */
export const planetPose = (planet: Vec3, x: number, slope: number, aspect: number) => {
  const out = Math.atan2(planet.z - BLACK_HOLE.z, planet.x - BLACK_HOLE.x);
  const position = {
    x: planet.x + Math.cos(out + VIEW_ANGLE) * PLANET_DISTANCE,
    y: planet.y + PLANET_DISTANCE * 0.12,
    z: planet.z + Math.sin(out + VIEW_ANGLE) * PLANET_DISTANCE,
  };
  const pose = toOrbital(position, planet);
  return { ...pose, yaw: pose.yaw - Math.atan(x * slope * aspect) };
};
