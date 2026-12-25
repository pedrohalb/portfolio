// Constantes compartilhadas pela cena 3D e pela física

export const BLACK_HOLE = { x: 10, y: 1.5, z: 12, mass: 150, captureRadius: 3.2 };

/** Poços gravitacionais que a malha aceita (buraco negro + mouse + corpos) */
export const MAX_WELLS = 30;
export const MAX_DEBRIS = 320;
export const MAX_SECONDARY_HOLES = 4;

/** Elementos sobre os quais o ponteiro nunca age no espaço */
export const NO_SPACE_SELECTOR = "a, button, input, #navbar, [data-no-space]";
