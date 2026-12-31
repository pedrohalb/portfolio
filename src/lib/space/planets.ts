import * as THREE from "three";
import { BLACK_HOLE } from "./config";

// Um planeta por experiência da Jornada, todos no mesmo plano.
// A mais recente orbita mais perto do buraco negro.

interface PlanetLook {
  /** O mesmo id de src/data/experience.ts */
  id: string;
  radius: number;
  orbit: number;
  /** Ângulo inicial, escolhido para o planeta aparecer no enquadramento do hero */
  phase: number;
  /** Segundos por volta */
  period: number;
  dark: number;
  light: number;
  accent: number;
  /** 0 = rochoso, 1 = gasoso, com faixas */
  gas: number;
  ring?: boolean;
}

const PLANETS: PlanetLook[] = [
  { id: "awtech", radius: 1.7, orbit: 24, phase: 0.72, period: 420, dark: 0x0b2f5e, light: 0x6fa8dc, accent: 0xe8f2ff, gas: 0.25 },
  { id: "glorium", radius: 1.35, orbit: 28, phase: 1.15, period: 600, dark: 0x4a4237, light: 0xd9d4c7, accent: 0x1c1a18, gas: 0 },
  { id: "unifal", radius: 1.6, orbit: 32, phase: 1.6, period: 800, dark: 0x8a4a1c, light: 0xffb162, accent: 0xfff0d8, gas: 1, ring: true },
];

const ORBIT_SEGMENTS = 256;
const ORBIT_HALF_WIDTH = 2; // em pixels, já com a borda que some aos poucos
// Mais aberto para o hero que o plano do disco: os planetas de trás passam por cima do
// buraco negro, fora da região em que a luz deforma tudo
const PLANE = new THREE.Euler(0.24, 0, -0.1);
const AXIS_X = new THREE.Vector3(1, 0, 0).applyEuler(PLANE);
const AXIS_Y = new THREE.Vector3(0, 0, -1).applyEuler(PLANE);
const HOLE = new THREE.Vector3(BLACK_HOLE.x, BLACK_HOLE.y, BLACK_HOLE.z);

const surfaceVertex = /* glsl */ `
varying vec3 vLocal;
varying vec3 vNormalWorld;
varying vec3 vWorld;
void main() {
  vLocal = position;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const surfaceFragment = /* glsl */ `
uniform vec3 uHole, uDark, uLight, uAccent;
uniform float uGas, uSeed;
varying vec3 vLocal;
varying vec3 vNormalWorld;
varying vec3 vWorld;

float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(mix(hash(i), hash(i + o.yxx), f.x), mix(hash(i + o.xyx), hash(i + o.yyx), f.x), f.y),
    mix(mix(hash(i + o.xxy), hash(i + o.yxy), f.x), mix(hash(i + o.xyy), hash(i + o.yyy), f.x), f.y), f.z);
}

// footprint: quanto de p cabe em um pixel. Detalhe menor que isso viraria chiado, então
// some aos poucos: de longe o planeta fica liso, de perto ganha textura
float fbm(vec3 p, float footprint) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 8; i++) {
    float visible = 1.0 - smoothstep(0.3, 0.9, footprint);
    sum += amp * (visible > 0.0 ? mix(0.5, noise(p), visible) : 0.5);
    p = p * 2.03 + 11.7;
    footprint *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

void main() {
  vec3 normal = normalize(vNormalWorld);
  vec3 toHole = normalize(uHole - vWorld);
  vec3 toCamera = normalize(cameraPosition - vWorld);
  float facing = max(dot(normal, toCamera), 0.0);

  vec3 p = vLocal + uSeed;
  float pixel = length(fwidth(vLocal)) * 0.5;
  float warp = fbm(p * 2.2, pixel * 2.2);
  float rock = smoothstep(0.3, 0.7, fbm(p * 3.0 + warp * 2.0, pixel * 6.0));
  float bands = 0.5 + 0.5 * sin(vLocal.y * 15.0 + warp * 5.0);
  float clouds = smoothstep(0.52, 0.72, fbm(vec3(p.x * 2.5, p.y * 6.0, p.z * 2.5) + warp * 1.5 + 40.0, pixel * 6.0));
  vec3 color = mix(uDark, uLight, mix(rock, bands, uGas));
  color = mix(color, uAccent, clouds * 0.7);

  // A luz vem do disco de acreção
  float day = smoothstep(-0.2, 0.95, dot(normal, toHole));
  vec3 lit = color * (vec3(1.0, 0.9, 0.78) * day * 1.5 + 0.035);
  lit += uLight * pow(1.0 - facing, 3.0) * (0.06 + 0.7 * day); // atmosfera

  // Borda com um pixel e meio de transição, em qualquer tamanho
  float rim = length(cross(normal, toCamera));
  gl_FragColor = vec4(lit, 1.0 - smoothstep(1.0 - 1.5 * fwidth(rim), 1.0, rim));
}`;

const ringFragment = /* glsl */ `
uniform vec3 uHole, uLight, uCenter;
uniform float uRadius;
varying vec3 vLocal;
varying vec3 vWorld;
void main() {
  float r = length(vLocal.xy);
  float edge = smoothstep(1.45, 1.55, r) * (1.0 - smoothstep(2.25, 2.4, r));
  float gap = 1.0 - 0.85 * smoothstep(0.05, 0.0, abs(r - 2.0));
  float pixel = fwidth(r);
  float grooves = 0.55 + 0.25 * sin(r * 46.0) * (1.0 - smoothstep(0.02, 0.06, pixel))
                       + 0.2 * sin(r * 113.0) * (1.0 - smoothstep(0.008, 0.025, pixel));

  // Sombra do planeta sobre o anel
  vec3 toHole = normalize(uHole - vWorld);
  vec3 toCenter = uCenter - vWorld;
  float along = dot(toCenter, toHole);
  float shadow = along > 0.0 ? smoothstep(uRadius * 0.92, uRadius * 1.05, length(toCenter - toHole * along)) : 1.0;

  gl_FragColor = vec4(uLight * (0.06 + 0.75 * shadow), edge * gap * grooves * 0.8);
}`;

// Uma fita de poucos pixels, porque linha do WebGL sai sempre serrilhada.
// A mesma linha é desenhada duas vezes: a metade de trás antes do buraco negro, a da frente depois
const orbitVertex = /* glsl */ `
attribute float aAngle;
attribute float aSide; // -1 e 1: as duas bordas da fita
attribute vec3 aTangent;
uniform vec2 uViewport;
varying float vAngle;
varying float vDepth;
varying float vSide;
void main() {
  vAngle = aAngle;
  vSide = aSide * HALF_WIDTH;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
  // Direção da órbita na tela, para alargar a fita de lado
  vec4 tangent = projectionMatrix * modelViewMatrix * vec4(aTangent, 0.0);
  vec2 along = (tangent.xy * gl_Position.w - gl_Position.xy * tangent.w) * uViewport;
  vec2 across = vec2(-along.y, along.x) / max(length(along), 1e-6);
  gl_Position.xy += across * vSide * 2.0 / uViewport * gl_Position.w;
}`;

const orbitFragment = /* glsl */ `
uniform vec3 uLight;
uniform float uAngle, uHoleDepth, uSide, uFade;
varying float vAngle;
varying float vDepth;
varying float vSide;
void main() {
  if ((uHoleDepth - vDepth) * uSide < 0.0) discard;
  float behind = fract((uAngle - vAngle) / 6.2831853); // 0 = no planeta
  gl_FragColor = vec4(uLight, uFade * (0.1 + 0.55 * exp(-behind * 7.0)) * exp(-vSide * vSide * 2.0));
}`;

const onOrbit = (radius: number, angle: number, out: THREE.Vector3) =>
  out
    .copy(HOLE)
    .addScaledVector(AXIS_X, Math.cos(angle) * radius)
    .addScaledVector(AXIS_Y, Math.sin(angle) * radius);

const createPlanet = (look: PlanetLook, index: number, viewport: THREE.Vector2) => {
  const light = new THREE.Color(look.light);
  const position = new THREE.Vector3();

  const holder = new THREE.Group();
  holder.rotation.set(0.35, 0, -0.3);
  const surface = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      transparent: true, // só a borda, para sair suave
      uniforms: {
        uHole: { value: HOLE },
        uDark: { value: new THREE.Color(look.dark) },
        uLight: { value: light },
        uAccent: { value: new THREE.Color(look.accent) },
        uGas: { value: look.gas },
        uSeed: { value: index * 7.3 },
      },
    }),
  );
  holder.add(surface);

  if (look.ring) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.45, 128),
      new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: ringFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uHole: { value: HOLE },
          uLight: { value: light },
          uCenter: { value: position },
          uRadius: { value: look.radius },
        },
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 1;
    holder.add(ring);
  }

  const points: number[] = [];
  const angles: number[] = [];
  const sides: number[] = [];
  const tangents: number[] = [];
  const quads: number[] = [];
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  for (let i = 0; i <= ORBIT_SEGMENTS; i++) {
    const angle = (i / ORBIT_SEGMENTS) * Math.PI * 2;
    onOrbit(look.orbit, angle, point);
    tangent.set(0, 0, 0).addScaledVector(AXIS_X, -Math.sin(angle)).addScaledVector(AXIS_Y, Math.cos(angle));
    for (const side of [-1, 1]) {
      points.push(...point.toArray());
      tangents.push(...tangent.toArray());
      angles.push(angle);
      sides.push(side);
    }
    const k = i * 2;
    if (i < ORBIT_SEGMENTS) quads.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  const orbitGeometry = new THREE.BufferGeometry();
  orbitGeometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  orbitGeometry.setAttribute("aAngle", new THREE.Float32BufferAttribute(angles, 1));
  orbitGeometry.setAttribute("aSide", new THREE.Float32BufferAttribute(sides, 1));
  orbitGeometry.setAttribute("aTangent", new THREE.Float32BufferAttribute(tangents, 3));
  orbitGeometry.setIndex(quads);
  const shared = { uLight: { value: light }, uAngle: { value: 0 }, uHoleDepth: { value: 0 }, uFade: { value: 1 }, uViewport: { value: viewport } };
  const orbitHalf = (side: number) => {
    const line = new THREE.Mesh(
      orbitGeometry,
      new THREE.ShaderMaterial({
        vertexShader: orbitVertex,
        fragmentShader: orbitFragment,
        defines: { HALF_WIDTH: ORBIT_HALF_WIDTH.toFixed(1) },
        side: THREE.DoubleSide,
        uniforms: { ...shared, uSide: { value: side } },
        transparent: true,
        depthWrite: false,
      }),
    );
    line.frustumCulled = false;
    return line;
  };

  return { look, position, holder, surface, orbit: shared, backLine: orbitHalf(-1), frontLine: orbitHalf(1) };
};

export const createPlanets = () => {
  // O buraco negro é um passe de tela: o que está atrás dele entra na cena antes, e a luz
  // curva; o que está na frente é desenhado por cima, depois
  const back = new THREE.Group();
  const front = new THREE.Scene();
  const viewport = new THREE.Vector2(1, 1);
  const planets = PLANETS.map((look, index) => createPlanet(look, index, viewport));
  for (const planet of planets) {
    back.add(planet.backLine, planet.holder);
    front.add(planet.frontLine);
  }

  const forward = new THREE.Vector3();
  const offset = new THREE.Vector3();

  return {
    back,
    front,
    /** Tamanho da imagem em pixels, para a espessura das órbitas */
    viewport,
    list: planets.map(({ look, position, holder }) => ({
      id: look.id,
      radius: look.radius,
      position,
      extent: look.ring ? 1.7 : 1.15,
      isBehind: () => holder.parent === back,
    })),

    /** swallowed: 0 = em órbita, 1 = dentro do buraco negro. scale: tamanho de cada planeta, 1 = normal. trails: brilho das linhas de órbita */
    move: (time: number, swallowed: number, trails: number, scale: (index: number) => number) => {
      planets.forEach(({ look, position, holder, surface, orbit }, i) => {
        const angle = look.phase + (time / look.period) * Math.PI * 2 + swallowed * 5;
        onOrbit(look.orbit * (1 - swallowed * swallowed), angle, position);
        holder.position.copy(position);
        holder.scale.setScalar(Math.max(look.radius * (1 - swallowed ** 3) * scale(i), 0.001));
        surface.rotation.y = time * 0.06;
        orbit.uAngle.value = angle;
        orbit.uFade.value = (1 - swallowed) * trails;
      });
    },

    /** Põe cada planeta na frente ou atrás do buraco negro. Chamar depois de mover a câmera */
    sortByDepth: (camera: THREE.Camera) => {
      camera.getWorldDirection(forward);
      const holeDepth = offset.copy(HOLE).sub(camera.position).dot(forward);
      for (const { position, holder, orbit } of planets) {
        const depth = offset.copy(position).sub(camera.position).dot(forward);
        const layer = depth < holeDepth ? front : back;
        if (holder.parent !== layer) layer.add(holder);
        orbit.uHoleDepth.value = holeDepth;
      }
    },
  };
};
