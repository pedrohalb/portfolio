import * as THREE from "three";
import { BLACK_HOLE } from "./config";
import { diskBasis } from "./blackHolePass";

const SKY_CENTER_Z = 0; // a câmera orbita, então o céu a cerca por igual

// ---------- Estrelas ----------

// Acima de 1 (HDR): o bloom espalha o excesso e deixa o halo azul-violeta
const STAR_COLORS = [[1, 1, 5], [0.72, 0.82, 5], [1, 0.83, 4], [0.85, 0.9, 1]];
const ACCENT_COLORS = [[0.55, 0.9, 1], [1, 0.62, 0.72], [1, 0.78, 0.42], [0.72, 0.66, 1]];
const pick = (list: number[][]) => list[Math.floor(Math.random() * list.length)];

export const createStars = (count: number) => {
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const twinkle = new Float32Array(count * 2); // fase, frequência

  for (let i = 0; i < count; i++) {
    const r = 260 + Math.random() * 130;
    const cos = Math.random() * 2 - 1;
    const sin = Math.sqrt(1 - cos * cos);
    const angle = Math.random() * Math.PI * 2;
    position.set([r * sin * Math.cos(angle), r * cos, r * sin * Math.sin(angle) + SKY_CENTER_Z], i * 3);

    const brightness = 0.5 + Math.random() * 0.5;
    color.set(pick(Math.random() < 0.12 ? ACCENT_COLORS : STAR_COLORS).map((c) => c * brightness), i * 3);
    size[i] = 0.8 + Math.random() ** 2.5 * 2;
    twinkle.set([Math.random() * Math.PI * 2, 0.5 + Math.random() * 2.2], i * 2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geometry.setAttribute("aTwinkle", new THREE.BufferAttribute(twinkle, 2));

  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute vec2 aTwinkle;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec4 vColor;
      void main() {
        float wave = 0.5 + 0.5 * sin(aTwinkle.x + uTime * aTwinkle.y);
        vColor = vec4(aColor, mix(0.45, 1.0, wave));
        gl_PointSize = aSize * uPixelRatio;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vColor.rgb, vColor.a * smoothstep(0.5, 0.25, d));
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, uniforms: material.uniforms };
};

// ---------- Nebulosa ----------

const WIDTH = 1024;
const HEIGHT = 512;
const ROWS_PER_CHUNK = 16;

const hash3 = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const smoothstep = (a: number, b: number, x: number) => smooth(Math.min(Math.max((x - a) / (b - a), 0), 1));

const noise3 = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
  const plane = (k: number) =>
    lerp(
      lerp(hash3(xi, yi, k), hash3(xi + 1, yi, k), u),
      lerp(hash3(xi, yi + 1, k), hash3(xi + 1, yi + 1, k), u),
      v,
    );
  return lerp(plane(zi), plane(zi + 1), w);
};

const fbm3 = (x: number, y: number, z: number, octaves: number) => {
  let sum = 0;
  let amp = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x, y, z);
    x *= 2.03;
    y *= 2.03;
    z *= 2.03;
    amp *= 0.5;
  }
  return sum;
};

// Manchas de cor: longitude e latitude em radianos, raio angular
const PATCHES = [
  { color: [46, 150, 165], lon: 0.9, lat: 0.22, radius: 0.55 },
  { color: [165, 70, 140], lon: 2.7, lat: -0.18, radius: 0.6 },
  { color: [190, 130, 55], lon: 4.6, lat: 0.1, radius: 0.5 },
];

export const createNebula = () => {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(400, 48, 32),
    new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      fog: false,
    }),
  );
  mesh.rotation.set(0.35, 0, 0.52);
  mesh.position.z = SKY_CENTER_Z;
  mesh.visible = false;

  let timer: ReturnType<typeof setTimeout>;

  // Em blocos de 16 linhas, para não travar a página
  const paint = (startRow: number) => {
    const image = context.createImageData(WIDTH, ROWS_PER_CHUNK);
    for (let row = 0; row < ROWS_PER_CHUNK; row++) {
      const lat = (0.5 - (startRow + row) / HEIGHT) * Math.PI;
      for (let col = 0; col < WIDTH; col++) {
        const lon = (col / WIDTH) * Math.PI * 2;
        // Ruído lido na superfície da esfera: não há emenda na longitude
        const x = Math.cos(lat) * Math.cos(lon);
        const y = Math.sin(lat);
        const z = Math.cos(lat) * Math.sin(lon);

        const warp = fbm3(x * 2 + 9, y * 2, z * 2, 3);
        const band = Math.exp(-(((lat + (warp - 0.45) * 0.4) / 0.3) ** 2));
        const cloud = smoothstep(0.3, 0.75, fbm3(x * 3.2, y * 3.2 + 20, z * 3.2, 4));
        const filament = (1 - Math.abs(2 * fbm3(x * 5, y * 5 + 40, z * 5, 3) - 0.9)) ** 9;

        const density = band * cloud;
        const rgb = [30, 24, 80].map((base, i) => lerp(base, [96, 60, 190][i], cloud) * density);
        [255, 110, 48].forEach((c, i) => (rgb[i] += c * filament * density * 0.12));
        for (const patch of PATCHES) {
          const dLon = Math.atan2(Math.sin(lon - patch.lon), Math.cos(lon - patch.lon));
          const near = Math.exp(-(dLon ** 2 + (lat - patch.lat) ** 2) / patch.radius ** 2);
          patch.color.forEach((c, i) => (rgb[i] += c * near * cloud * 0.16));
        }

        image.data.set([rgb[0], rgb[1], rgb[2], 255], (row * WIDTH + col) * 4);
      }
    }
    context.putImageData(image, 0, startRow);

    if (startRow + ROWS_PER_CHUNK < HEIGHT) {
      timer = setTimeout(() => paint(startRow + ROWS_PER_CHUNK));
    } else {
      texture.needsUpdate = true;
      mesh.visible = true;
    }
  };
  timer = setTimeout(() => paint(0));

  return { mesh, dispose: () => clearTimeout(timer) };
};

// ---------- Detritos do disco ----------

export const createDiskDebris = (count: number) => {
  const orbit = new Float32Array(count * 3); // raio, ângulo, altura
  const size = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    orbit.set([14.5 + Math.random() ** 1.6 * 18, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.9], i * 3);
    size[i] = 0.03 + Math.random() * 0.05;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(orbit, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 1 }, // pixels por unidade a 1 de distância
      uHole: { value: new THREE.Vector3(BLACK_HOLE.x, BLACK_HOLE.y, BLACK_HOLE.z) },
      uX: { value: diskBasis.x },
      uY: { value: diskBasis.y },
      uN: { value: diskBasis.normal },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uTime;
      uniform float uScale;
      uniform vec3 uHole, uX, uY, uN;
      varying float vHeat;
      void main() {
        float r = position.x;
        float a = position.y + uTime * 12.3 / pow(r, 1.5);
        vec3 world = uHole + (uX * cos(a) + uY * sin(a)) * r + uN * position.z;
        vHeat = 1.0 - smoothstep(14.5, 32.5, r);
        vec4 view = viewMatrix * vec4(world, 1.0);
        gl_PointSize = clamp(aSize * uScale / -view.z, 1.0, 5.0);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      varying float vHeat;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        vec3 color = mix(vec3(0.55, 0.5, 0.48), vec3(1.0, 0.72, 0.42), vHeat);
        gl_FragColor = vec4(color, smoothstep(0.5, 0.2, d) * mix(0.35, 0.8, vHeat));
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, uniforms: material.uniforms };
};
