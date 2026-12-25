import { BLACK_HOLE, MAX_DEBRIS, MAX_SECONDARY_HOLES, MAX_WELLS } from "./config";

// Física N-corpos (G = 1). Não depende do three: a cena só lê os corpos daqui.

export type BodyKind = "comet" | "star" | "blackHole" | "fragment" | "spark" | "ring";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Body {
  id: number;
  kind: BodyKind;
  pos: Vec3;
  vel: Vec3;
  mass: number;
  radius: number;
  age: number;
  life: number;
}

export interface Flash {
  pos: Vec3;
  size: number;
  duration: number;
}

export const STEP = 0.016;
export const COMET = { mass: 5, radius: 0.3 };
export const STAR = { mass: 75, radius: 1.5 };

const MAX_STEPS_PER_FRAME = 5;
const MIN_DIST_SQ = 0.1;
const COLLAPSE_MASS = 250;
const AGGREGATE_AGE = 1.6;
const STAR_MIN_MASS = 4.5;
const FRAGMENT_REACH = 12; // alcance da atração entre fragmentos
const MAX_DISTANCE = 600;
// O buraco negro central e o mouse já ocupam dois poços da malha
const MAX_MASSIVE = MAX_WELLS - 2;

const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a: Vec3, b: Vec3, k = 1): Vec3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const length = (a: Vec3) => Math.sqrt(dot(a, a));
const normalize = (a: Vec3): Vec3 => {
  const l = length(a) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const weighted = (a: Vec3, ma: number, b: Vec3, mb: number): Vec3 => ({
  x: (a.x * ma + b.x * mb) / (ma + mb),
  y: (a.y * ma + b.y * mb) / (ma + mb),
  z: (a.z * ma + b.z * mb) / (ma + mb),
});
const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Soma em `out` a aceleração que `source` causa no ponto `p` */
const pull = (out: Vec3, p: Vec3, source: Vec3, mass: number) => {
  const dx = source.x - p.x;
  const dy = source.y - p.y;
  const dz = source.z - p.z;
  const d2 = Math.max(dx * dx + dy * dy + dz * dz, MIN_DIST_SQ);
  const k = mass / (d2 * Math.sqrt(d2));
  out.x += dx * k;
  out.y += dy * k;
  out.z += dz * k;
};

/** No buraco negro vale o raio de captura; entre os demais, o toque das superfícies */
const contactDistance = (a: Body, b: Body) => {
  if (a.kind !== "blackHole" && b.kind !== "blackHole") return a.radius + b.radius;
  return Math.max(a.kind === "blackHole" ? a.radius : 0, b.kind === "blackHole" ? b.radius : 0);
};

const starRadius = (mass: number) => STAR.radius * Math.cbrt(mass / STAR.mass);

export const createWorld = () => {
  let nextId = 1;
  let accumulator = 0;

  const makeBody = (kind: BodyKind, pos: Vec3, vel: Vec3, mass: number, radius: number, life = Infinity): Body => ({
    id: nextId++,
    kind,
    pos: { ...pos },
    vel: { ...vel },
    mass,
    radius,
    age: 0,
    life,
  });

  // O central nunca se move nem é removido
  const central = makeBody("blackHole", BLACK_HOLE, { x: 0, y: 0, z: 0 }, BLACK_HOLE.mass, BLACK_HOLE.captureRadius);

  let massive: Body[] = [central]; // buracos negros, estrelas e cometas
  let debris: Body[] = []; // fragmentos, faíscas e anéis
  let flashes: Flash[] = [];

  const addMassive = (body: Body) => {
    massive.push(body);
    if (massive.length > MAX_MASSIVE) {
      massive.splice(massive.findIndex((b) => b !== central && b.kind !== "blackHole"), 1);
    }
    return body;
  };

  const addComet = (pos: Vec3, vel: Vec3) => addMassive(makeBody("comet", pos, vel, COMET.mass, COMET.radius));

  const addStar = (pos: Vec3, vel: Vec3 = { x: 0, y: 0, z: 0 }, mass = STAR.mass) =>
    addMassive(makeBody("star", pos, vel, mass, starRadius(mass)));

  const addFlash = (pos: Vec3, size: number, duration: number) => flashes.push({ pos: { ...pos }, size, duration });

  const addDebris = (body: Body) => {
    debris.push(body);
    if (debris.length > MAX_DEBRIS) debris.splice(0, debris.length - MAX_DEBRIS);
  };

  /** Explosão: espalha `count` corpos a partir de `origin`, quase no plano da malha */
  const burst = (kind: "fragment" | "spark", origin: Body, count: number, totalMass: number, speed: [number, number]) => {
    const mass = totalMass / count;
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const dir = normalize({ x: Math.cos(angle), y: rand(-0.35, 0.35), z: Math.sin(angle) });
      const life = kind === "spark" ? rand(1, 2) : rand(20, 34);
      const radius = kind === "spark" ? 0.06 : rand(0.1, 0.22);
      const pos = add(origin.pos, dir, origin.radius * rand(0.6, 1.2));
      addDebris(makeBody(kind, pos, add(origin.vel, dir, rand(...speed)), mass, radius, life));
    }
  };

  /** Coloca `count` fragmentos em órbita circular de `host`, no plano de normal `normal` */
  const orbitRing = (kind: "fragment" | "ring", host: Body, normal: Vec3, count: number, totalMass: number, life: () => number) => {
    const n = normalize(length(normal) > 1e-4 ? normal : { x: 0, y: 1, z: 0 });
    const u = normalize(cross(n, Math.abs(n.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 }));
    const w = cross(n, u);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
      const r = host.radius * rand(1.9, 2.8);
      const speed = Math.sqrt(host.mass / r);
      const radial = add({ x: u.x * Math.cos(angle), y: u.y * Math.cos(angle), z: u.z * Math.cos(angle) }, w, Math.sin(angle));
      const pos = add(host.pos, radial, r);
      const vel = add(host.vel, cross(n, radial), speed);
      addDebris(makeBody(kind, pos, vel, totalMass / count, rand(0.07, 0.16), life()));
    }
  };

  const merge = (keep: Body, gone: Body) => {
    keep.vel = weighted(keep.vel, keep.mass, gone.vel, gone.mass);
    keep.pos = weighted(keep.pos, keep.mass, gone.pos, gone.mass);
    keep.mass += gone.mass;
  };

  const collapseIfHeavy = (star: Body) => {
    const holes = massive.filter((b) => b !== central && b.kind === "blackHole").length;
    if (star.kind !== "star" || star.mass <= COLLAPSE_MASS || holes >= MAX_SECONDARY_HOLES) return;
    addFlash(star.pos, 26, 1.5);
    burst("fragment", star, 60, star.mass * 0.08, [6, 13]);
    star.kind = "blackHole";
    star.radius = 2.4;
  };

  const collideStars = (a: Body, b: Body, dead: Set<Body>) => {
    const [big, small] = a.mass >= b.mass ? [a, b] : [b, a];
    const relPos = sub(small.pos, big.pos);
    const relVel = sub(small.vel, big.vel);
    const speed = length(relVel);
    const radial = Math.abs(dot(relVel, normalize(relPos)));
    const tangential = speed > 0 ? Math.sqrt(Math.max(speed * speed - radial * radial, 0)) / speed : 0;

    if (tangential > 0.55 && speed > 2) {
      dead.add(small);
      big.mass += small.mass * 0.55;
      orbitRing("ring", big, cross(relPos, relVel), 42, small.mass * 0.45, () => 90);
      addFlash(small.pos, 8, 0.5);
      collapseIfHeavy(big);
      return;
    }

    if (speed > 6) {
      dead.add(a).add(b);
      const center = makeBody("star", weighted(a.pos, a.mass, b.pos, b.mass), weighted(a.vel, a.mass, b.vel, b.mass), a.mass + b.mass, big.radius);
      burst("fragment", center, 36, center.mass * 0.6, [2.5, 7]);
      burst("spark", center, 18, 0.18, [9, 18]);
      addFlash(center.pos, 18, 0.7);
      return;
    }

    dead.add(small);
    merge(big, small);
    big.radius += 0.3;
    burst("fragment", big, 14, small.mass * 0.05, [5, 9]);
    addFlash(big.pos, 12, 0.6);
    collapseIfHeavy(big);
  };

  const collide = (a: Body, b: Body, dead: Set<Body>) => {
    // Qualquer corpo + buraco negro: absorvido (o central sempre vence)
    if (a.kind === "blackHole" || b.kind === "blackHole") {
      const aWins = a === central || (b !== central && a.kind === "blackHole" && (b.kind !== "blackHole" || a.mass >= b.mass));
      const [hole, prey] = aWins ? [a, b] : [b, a];
      dead.add(prey);
      if (hole !== central) hole.mass += prey.mass;
      addFlash(prey.pos, prey.kind === "comet" ? 3 : 9, 0.4);
      return;
    }
    if (a.kind === "star" && b.kind === "star") return collideStars(a, b, dead);

    if (a.kind === "comet" && b.kind === "comet") {
      dead.add(a).add(b);
      merge(a, b);
      burst("fragment", a, 30, a.mass, [1.5, 5]);
      addFlash(a.pos, 5, 0.4);
      return;
    }

    const [star, comet] = a.kind === "star" ? [a, b] : [b, a];
    dead.add(comet);
    orbitRing("fragment", star, cross(sub(comet.pos, star.pos), sub(comet.vel, star.vel)), 25, comet.mass, () => rand(20, 34));
    addFlash(comet.pos, 5, 0.4);
  };

  const collideMassive = () => {
    const dead = new Set<Body>();
    const snapshot = [...massive];
    for (let i = 0; i < snapshot.length; i++) {
      for (let j = i + 1; j < snapshot.length; j++) {
        const a = snapshot[i];
        const b = snapshot[j];
        if (dead.has(a) || dead.has(b)) continue;
        if (length(sub(a.pos, b.pos)) < contactDistance(a, b)) collide(a, b, dead);
      }
    }
    if (dead.size) massive = massive.filter((b) => !dead.has(b));
  };

  /** Fragmentos caem em estrelas e buracos negros ou se juntam entre si */
  const collideDebris = (accelerations: Vec3[]) => {
    const dead = new Set<Body>();
    for (const d of debris) {
      const host = massive.find((m) => m.kind !== "comet" && length(sub(d.pos, m.pos)) < m.radius);
      if (!host) continue;
      dead.add(d);
      if (host !== central) host.mass += d.mass;
    }

    const born: Body[] = [];
    for (let i = 0; i < debris.length; i++) {
      const a = debris[i];
      if (a.kind !== "fragment" || a.age < AGGREGATE_AGE || dead.has(a)) continue;
      for (let j = i + 1; j < debris.length; j++) {
        const b = debris[j];
        if (b.kind !== "fragment" || b.age < AGGREGATE_AGE || dead.has(b)) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        if (Math.abs(dx) > FRAGMENT_REACH || Math.abs(dz) > FRAGMENT_REACH) continue;
        if (length(sub(a.pos, b.pos)) < a.radius + b.radius + 0.15) {
          dead.add(b);
          merge(a, b);
          a.radius = Math.cbrt(a.radius ** 3 + b.radius ** 3);
          a.life = Math.max(a.life, b.life);
          if (a.mass >= STAR_MIN_MASS) {
            dead.add(a);
            born.push(a);
            break;
          }
        } else {
          pull(accelerations[i], a.pos, b.pos, b.mass);
          pull(accelerations[j], b.pos, a.pos, a.mass);
        }
      }
    }

    for (const seed of born) {
      addStar(seed.pos, seed.vel, seed.mass);
      addFlash(seed.pos, 5, 0.6);
    }
    return dead;
  };

  const integrate = (body: Body, acc: Vec3) => {
    body.vel = add(body.vel, acc, STEP);
    body.pos = add(body.pos, body.vel, STEP);
    body.age += STEP;
  };

  const accelerationAt = (pos: Vec3, except?: Body) => {
    const acc = { x: 0, y: 0, z: 0 };
    for (const m of massive) if (m !== except) pull(acc, pos, m.pos, m.mass);
    return acc;
  };

  const step = () => {
    // Cópias: estrelas nascidas em `collideDebris` só entram no próximo passo
    const bodies = [...massive];
    const bodiesAcc = bodies.map((m) => accelerationAt(m.pos, m));
    const debrisAcc = debris.map((d) => accelerationAt(d.pos));
    const dead = collideDebris(debrisAcc);

    bodies.forEach((body, i) => body !== central && integrate(body, bodiesAcc[i]));
    debris.forEach((d, i) => integrate(d, debrisAcc[i]));

    collideMassive();

    const near = (b: Body) => length(b.pos) < MAX_DISTANCE;
    debris = debris.filter((d) => !dead.has(d) && d.age < d.life && near(d));
    massive = massive.filter((m) => m === central || near(m));
  };

  return {
    central,
    addComet,
    addStar,
    step,

    getMassive: () => massive,
    getDebris: () => debris,

    /** Clarões criados desde a última chamada */
    takeFlashes: () => {
      const taken = flashes;
      flashes = [];
      return taken;
    },

    /** Avança em passos fixos. O excesso de tempo de um frame lento é descartado */
    update: (dt: number) => {
      accumulator += dt;
      let steps = 0;
      while (accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
        step();
        accumulator -= STEP;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) accumulator = 0;
    },

    /** Trajetória prevista de um cometa, com os outros corpos parados */
    predict: (pos: Vec3, vel: Vec3, count = 100, dt = 0.05): Vec3[] => {
      let p = { ...pos };
      let v = { ...vel };
      const path = [p];
      for (let i = 1; i < count; i++) {
        v = add(v, accelerationAt(p), dt);
        p = add(p, v, dt);
        path.push(p);
      }
      return path;
    },
  };
};

export type World = ReturnType<typeof createWorld>;
