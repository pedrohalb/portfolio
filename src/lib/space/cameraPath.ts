import { BLACK_HOLE } from "./config";

// Caminho da câmera ao longo do scroll: primeiro ela desce do enquadramento do
// hero até a frente do buraco negro, depois orbita em volta dele.

/** Fração do scroll em que a descida termina e a órbita começa */
export const APPROACH_END = 0.14;
const ZONE_3_START = 0.48;
/** Voltas completas até o rodapé */
export const ORBIT_TURNS = 1;

const HERO = { position: { x: 0, y: 15, z: 40 }, target: { x: 0, y: 0, z: 0 } };
// Em relação ao buraco negro: câmera em (12, 1.5, 45) olhando para (12, 1.5, 0)
const FRONT = { position: { x: 2, z: 33 }, target: { x: 2, z: -12 } };

export interface Rig {
  /** 0 = enquadramento do hero, 1 = de frente para o buraco negro */
  approach: number;
  /** Ângulo já percorrido na órbita, em radianos */
  turn: number;
  /** Multiplica a distância ao buraco negro */
  distance: number;
  /** Altura extra, para enxergar (e clicar) a malha de cima */
  height: number;
}

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const rigAt = (progress: number): Rig => {
  const orbit = clamp01((progress - APPROACH_END) / (1 - APPROACH_END));
  return {
    approach: smooth(clamp01(progress / APPROACH_END)),
    turn: orbit * ORBIT_TURNS * Math.PI * 2,
    distance: 1 + 0.3 * orbit,
    height: 8.5 * smooth(clamp01(orbit / 0.3)),
  };
};

/** O mesmo lugar para onde a singularidade leva, pela volta mais curta */
export const frontRig = (from: Rig): Rig => ({
  approach: 1,
  turn: Math.round(from.turn / (Math.PI * 2)) * Math.PI * 2,
  distance: 1,
  height: 0,
});

/** Posição, alvo e direção "direita" da câmera para um ponto do caminho */
export const cameraPose = ({ approach, turn, distance, height }: Rig) => {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const around = (x: number, z: number) => ({ x: BLACK_HOLE.x + x * cos + z * sin, z: BLACK_HOLE.z - x * sin + z * cos });
  const position = around(FRONT.position.x, FRONT.position.z * distance);
  const target = around(FRONT.target.x, FRONT.target.z);

  return {
    position: {
      x: lerp(HERO.position.x, position.x, approach),
      y: lerp(HERO.position.y, BLACK_HOLE.y + height, approach),
      z: lerp(HERO.position.z, position.z, approach),
    },
    target: {
      x: lerp(HERO.target.x, target.x, approach),
      y: lerp(HERO.target.y, BLACK_HOLE.y, approach),
      z: lerp(HERO.target.z, target.z, approach),
    },
    right: { x: cos, z: -sin },
  };
};

/** Índice da zona a partir do scroll */
export const zoneAt = (progress: number) => (progress < APPROACH_END ? 0 : progress < ZONE_3_START ? 1 : 2);
