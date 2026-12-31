import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { BLACK_HOLE } from "@/lib/space/config";
import { bentPoint } from "@/lib/space/lens";

// Câmera de frente para o buraco negro, que fica no centro da tela
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 600);
camera.position.set(BLACK_HOLE.x, BLACK_HOLE.y, BLACK_HOLE.z + 33);
camera.updateMatrixWorld();

/** Ponto da tela que passa a essa distância do centro do buraco negro */
const at = (distance: number) => new THREE.Vector2(distance / (33 * Math.tan(Math.PI / 8)), 0);

describe("ponteiro sobre a luz curvada", () => {
  it("não muda nada longe do buraco negro", () => {
    expect(bentPoint(at(10), camera)).toEqual(at(10));
  });

  it("não acha nada dentro da sombra", () => {
    expect(bentPoint(at(1), camera)).toBeNull();
  });

  it("perto dele, aponta para algo mais próximo do centro", () => {
    const bent = bentPoint(at(7), camera);
    expect(bent.x).toBeLessThan(at(7).x);
    expect(bent.x).toBeGreaterThan(0);
    expect(bent.y).toBeCloseTo(0);
  });
});
