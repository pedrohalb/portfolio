import { describe, it, expect } from "vitest";
import { BLACK_HOLE, MAX_DEBRIS } from "@/lib/space/config";
import { createWorld } from "@/lib/space/physics";

// Longe do buraco negro central, para a gravidade dele não interferir
const far = { x: 0, y: 0, z: -200 };
const at = (dx: number, dz = 0) => ({ x: far.x + dx, y: 0, z: far.z + dz });
const kinds = (list: { kind: string }[], kind: string) => list.filter((b) => b.kind === kind);

describe("física do espaço", () => {
  it("absorve o corpo que cai no buraco negro", () => {
    const world = createWorld();
    world.addComet({ x: BLACK_HOLE.x + 2, y: BLACK_HOLE.y, z: BLACK_HOLE.z }, { x: 0, y: 0, z: 0 });
    world.step();
    expect(world.getMassive()).toEqual([world.central]);
  });

  it("mantém em órbita um cometa com velocidade circular", () => {
    const world = createWorld();
    const r = 30;
    const comet = world.addComet(
      { x: BLACK_HOLE.x + r, y: BLACK_HOLE.y, z: BLACK_HOLE.z },
      { x: 0, y: 0, z: Math.sqrt(BLACK_HOLE.mass / r) },
    );
    for (let i = 0; i < 3000; i++) world.step();
    const distance = Math.hypot(comet.pos.x - BLACK_HOLE.x, comet.pos.z - BLACK_HOLE.z);
    expect(distance).toBeGreaterThan(r * 0.95);
    expect(distance).toBeLessThan(r * 1.05);
  });

  it("colisão tangencial vira anel de 42 fragmentos e a maior ganha 55% da massa", () => {
    const world = createWorld();
    const big = world.addStar(at(0), undefined, 100);
    world.addStar(at(2.5), { x: 0, y: 0, z: 5 }, 75);
    world.step();
    expect(kinds(world.getDebris(), "ring")).toHaveLength(42);
    expect(kinds(world.getMassive(), "star")).toEqual([big]);
    expect(big.mass).toBeCloseTo(100 + 75 * 0.55);
  });

  it("colisão frontal rápida explode as duas em 36 fragmentos e 18 faíscas", () => {
    const world = createWorld();
    world.addStar(at(-1.4), { x: 5, y: 0, z: 0 });
    world.addStar(at(1.4), { x: -5, y: 0, z: 0 });
    world.step();
    expect(kinds(world.getMassive(), "star")).toHaveLength(0);
    expect(kinds(world.getDebris(), "fragment")).toHaveLength(36);
    expect(kinds(world.getDebris(), "spark")).toHaveLength(18);
  });

  it("colisão lenta funde as estrelas com 14 fragmentos e raio +0.3", () => {
    const world = createWorld();
    world.addStar(at(-1.4));
    world.addStar(at(1.4));
    world.step();
    const [star] = kinds(world.getMassive(), "star") as ReturnType<typeof world.getMassive>;
    expect(star.mass).toBe(150);
    expect(star.radius).toBeCloseTo(1.8);
    expect(kinds(world.getDebris(), "fragment")).toHaveLength(14);
  });

  it("estrela com massa acima de 250 colapsa em buraco negro", () => {
    const world = createWorld();
    world.addStar(at(-1.4), undefined, 200);
    world.addStar(at(1.4), undefined, 75);
    world.step();
    expect(kinds(world.getMassive(), "blackHole")).toHaveLength(2);
    expect(world.takeFlashes().some((f) => f.duration === 1.5)).toBe(true);
  });

  it("cometa + estrela põe 25 fragmentos em órbita e cometa + cometa solta 30", () => {
    let world = createWorld();
    world.addStar(at(0));
    world.addComet(at(1.6), { x: -3, y: 0, z: 0 });
    world.step();
    expect(kinds(world.getDebris(), "fragment")).toHaveLength(25);

    world = createWorld();
    world.addComet(at(-0.2), { x: 1, y: 0, z: 0 });
    world.addComet(at(0.2), { x: -1, y: 0, z: 0 });
    world.step();
    expect(kinds(world.getDebris(), "fragment")).toHaveLength(30);
  });

  it("fragmentos com massa somada de 4.5 viram estrela", () => {
    const world = createWorld();
    world.addStar(at(-1.4), { x: 5, y: 0, z: 0 });
    world.addStar(at(1.4), { x: -5, y: 0, z: 0 });
    world.step();
    let born = 0;
    for (let i = 0; i < 1200 && !born; i++) {
      world.step();
      born = kinds(world.getMassive(), "star").length;
    }
    expect(born).toBeGreaterThan(0);
  });

  it("nunca passa do limite de fragmentos", () => {
    const world = createWorld();
    for (let i = 0; i < 12; i++) {
      world.addStar(at(-1.4 + i * 40, i * 5), { x: 5, y: 0, z: 0 });
      world.addStar(at(1.4 + i * 40, i * 5), { x: -5, y: 0, z: 0 });
    }
    world.step();
    expect(world.getDebris()).toHaveLength(MAX_DEBRIS);
  });
});
