import * as THREE from "three";
import { BLACK_HOLE } from "./config";
import { diskBasis } from "./blackHolePass";

// ---------- Estrelas ----------

// Acima de 1 (HDR): o bloom espalha o excesso e deixa o halo azulado
const STAR_COLORS = [[1, 1, 2.2], [0.72, 0.82, 2.2], [1, 0.83, 1.6], [0.85, 0.9, 1]];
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
    position.set([r * sin * Math.cos(angle), r * cos, r * sin * Math.sin(angle)], i * 3);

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
        // As menores ficam mais fracas em vez de menores que um pixel, que piscaria
        float glow = min(pow(aSize / 2.6, 2.0), 1.0);
        vColor = vec4(aColor, mix(0.45, 1.0, wave) * glow);
        gl_PointSize = aSize * uPixelRatio * 1.3 + 2.0; // com margem para a borda suave
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vColor.rgb, vColor.a * exp(-4.5 * d * d) * step(d, 1.0));
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, uniforms: material.uniforms };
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
      uPixelRatio: { value: 1 },
      uHole: { value: new THREE.Vector3(BLACK_HOLE.x, BLACK_HOLE.y, BLACK_HOLE.z) },
      uX: { value: diskBasis.x },
      uY: { value: diskBasis.y },
      uN: { value: diskBasis.normal },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uTime;
      uniform float uScale;
      uniform float uPixelRatio;
      uniform vec3 uHole, uX, uY, uN;
      varying float vHeat;
      varying float vSize;
      void main() {
        float r = position.x;
        float a = position.y + uTime * 12.3 / pow(r, 1.5);
        vec3 world = uHole + (uX * cos(a) + uY * sin(a)) * r + uN * position.z;
        vHeat = 1.0 - smoothstep(14.5, 32.5, r);
        vec4 view = viewMatrix * vec4(world, 1.0);
        vSize = clamp(aSize * uScale / -view.z, 1.2, 4.0 * uPixelRatio);
        gl_PointSize = vSize + 2.0; // um pixel de cada lado para a borda suave
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      varying float vHeat;
      varying float vSize;
      void main() {
        float d = length(gl_PointCoord - 0.5) * (vSize + 2.0); // em pixels
        vec3 color = mix(vec3(0.55, 0.5, 0.48), vec3(1.0, 0.72, 0.42), vHeat);
        gl_FragColor = vec4(color, smoothstep(vSize * 0.5 + 0.7, vSize * 0.5 - 0.7, d) * mix(0.25, 0.7, vHeat));
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, uniforms: material.uniforms };
};
