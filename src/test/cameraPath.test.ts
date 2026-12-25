import { describe, it, expect } from "vitest";
import { BLACK_HOLE } from "@/lib/space/config";
import { APPROACH_END, cameraPose, frontRig, rigAt, zoneAt } from "@/lib/space/cameraPath";

const at = (progress: number) => cameraPose(rigAt(progress)).position;

describe("caminho da câmera", () => {
  it("começa no enquadramento do hero e desce até a frente do buraco negro", () => {
    expect(at(0)).toEqual({ x: 0, y: 15, z: 40 });
    const front = at(APPROACH_END);
    expect([front.x, front.y, front.z]).toEqual([12, 1.5, 45]);
  });

  it("passa por trás do buraco negro e termina de frente outra vez", () => {
    expect(at((1 + APPROACH_END) / 2).z).toBeLessThan(BLACK_HOLE.z - 30);
    expect(at(1).z).toBeGreaterThan(BLACK_HOLE.z + 30);
  });

  it("nunca entra na esfera de influência do buraco negro", () => {
    for (let p = 0; p <= 1; p += 0.01) {
      const { x, y, z } = at(p);
      expect(Math.hypot(x - BLACK_HOLE.x, y - BLACK_HOLE.y, z - BLACK_HOLE.z)).toBeGreaterThan(20);
    }
  });

  it("a singularidade volta para a frente pelo lado mais curto", () => {
    expect(frontRig(rigAt(0.95)).turn).toBeCloseTo(Math.PI * 2);
    expect(frontRig(rigAt(0.3)).turn).toBe(0);
  });

  it("troca de zona em 14% e 48% do scroll", () => {
    expect([0, 0.13, 0.15, 0.47, 0.49, 1].map(zoneAt)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});
