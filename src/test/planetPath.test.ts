import { describe, it, expect } from "vitest";
import { BLACK_HOLE } from "@/lib/space/config";
import { createBlender, fromOrbital, journeyStop, planetPose, toOrbital, type OrbitalPose } from "@/lib/space/planetPath";

const pose = (angle: number): OrbitalPose => ({ angle, radius: 30, y: 5, yaw: 0, pitch: 0 });

describe("câmera entre os planetas", () => {
  it("converte a pose para a órbita e de volta sem mudar posição nem direção", () => {
    const position = { x: 3, y: 9, z: 50 };
    const back = fromOrbital(toOrbital(position, { x: 12, y: 2, z: -4 }));
    expect(back.position.x).toBeCloseTo(3);
    expect(back.position.z).toBeCloseTo(50);
    const direction = { x: 9, y: -7, z: -54 };
    const length = Math.hypot(9, 7, 54);
    expect(back.target.x - 3).toBeCloseTo(direction.x / length);
    expect(back.target.y - 9).toBeCloseTo(direction.y / length);
    expect(back.target.z - 50).toBeCloseTo(direction.z / length);
  });

  it("para em cada item da Jornada e volta para a órbita no fim", () => {
    const edges = [1000, 1800, 2400, 2800];
    expect([0, 1400, 2100, 2600, 4000].map((line) => journeyStop(edges, line, 800))).toEqual([0, 1, 2, 3, 4]);
  });

  it("vai pela volta mais curta e não muda de lado no meio do voo", () => {
    const blend = createBlender();
    expect(blend("a", pose(3), pose(-3), 0.5).angle).toBeCloseTo(Math.PI);
    // O destino passa do ponto oposto: a volta continua pelo lado já escolhido
    const before = blend("b", pose(0), pose(3.1), 0.5).angle;
    const after = blend("b", pose(0), pose(3.2 - Math.PI * 2), 0.5).angle;
    expect(after - before).toBeCloseTo(0.05);
  });

  it("a câmera parada em um planeta fica fora do disco", () => {
    const planet = { x: BLACK_HOLE.x + 24, y: BLACK_HOLE.y, z: BLACK_HOLE.z };
    expect(planetPose(planet, 0.8, Math.tan(Math.PI / 8), 16 / 9).radius).toBeGreaterThan(13);
  });
});
