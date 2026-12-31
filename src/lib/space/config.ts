// Constantes compartilhadas pela cena 3D

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const BLACK_HOLE: Vec3 = { x: 10, y: 1.5, z: 12 };

/** Conteúdo que fica com o clique mesmo quando há um planeta atrás dele */
export const NO_SPACE_SELECTOR = "a, button, input, dialog, #navbar, [data-no-space]";
