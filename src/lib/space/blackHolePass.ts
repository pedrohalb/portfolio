import * as THREE from "three";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { BLACK_HOLE, MAX_SECONDARY_HOLES } from "./config";

// Buraco negro por raymarch: um passe de tela cheia que recebe a cena já
// renderizada e curva a luz por pixel (geodésica nula de Schwarzschild).
// Unidades: raio de Schwarzschild (rs) = 1, origem no buraco negro.

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
varying vec2 vUv;

uniform sampler2D tDiffuse;
uniform mat4 uProjectionInverse;
uniform mat4 uCameraWorld;
uniform mat4 uViewProjection;
uniform vec3 uCameraPos;
uniform vec3 uHole;
uniform vec3 uDiskX;
uniform vec3 uDiskY;
uniform vec3 uDiskN;
uniform float uTime;
uniform float uGain;
uniform vec4 uSecondary[MAX_SECONDARY]; // xyz = posição, w = rs (0 = vazio)

const float INFLUENCE = 15.5;
const float DISK_IN = 2.85;
const float DISK_OUT = 13.0;
const float CAPTURE = 0.98;
const float SHADOW = 2.6; // raio aparente da sombra, em rs

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < OCTAVES; i++) {
    sum += amp * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3;
    amp *= 0.5;
  }
  return sum;
}

// Estrelas para onde a luz desviada cai fora da tela
vec3 proceduralStars(vec3 dir) {
  vec2 p = vec2(atan(dir.z, dir.x), asin(clamp(dir.y, -1.0, 1.0))) * 60.0;
  vec2 cell = floor(p);
  float seed = hash(cell);
  float star = step(0.93, seed) * smoothstep(0.12, 0.0, length(fract(p) - 0.5));
  return mix(vec3(0.6, 0.65, 1.0), vec3(1.0, 0.85, 0.7), hash(cell + 5.0)) * star;
}

vec3 ramp(float x) {
  vec3 c = mix(vec3(0.35, 0.04, 0.0), vec3(1.0, 0.42, 0.08), smoothstep(0.0, 0.55, x));
  c = mix(c, vec3(1.0, 0.82, 0.55), smoothstep(0.55, 1.0, x));
  c = mix(c, vec3(1.0, 0.97, 0.92), smoothstep(1.0, 1.45, x));
  return mix(c, vec3(0.88, 0.93, 1.0), smoothstep(1.45, 2.1, x));
}

// Uma fase do gás, girada pelo tempo decorrido no ciclo dela
float gas(float r, float angle, float elapsed, float seed) {
  float a = angle - elapsed * 1.35 / pow(r, 1.5);
  vec2 dir = vec2(cos(a), sin(a));
  float streaks = fbm(vec2(27.0 * r / DISK_OUT, 0.0) + 2.3 * dir + seed);
  float clouds = fbm(9.0 * (r / DISK_OUT) * dir + seed);
  return clamp(0.75 * streaks + 0.55 * clouds, 0.0, 1.3);
}

vec4 disk(vec2 p, float r, vec3 rayDir) {
  float band = smoothstep(DISK_IN, 3.45, r) * (1.0 - smoothstep(7.15, DISK_OUT, r));
  if (band <= 0.0) return vec4(0.0);

  // Duas fases de 6s defasadas em 3s: uma some enquanto a outra recomeça, e a
  // rotação diferencial nunca chega a enrolar o ruído
  float angle = atan(p.y, p.x);
  float t1 = uTime / 6.0, t2 = t1 + 0.5;
  float w1 = 1.0 - abs(2.0 * fract(t1) - 1.0);
  float detail = mix(gas(r, angle, fract(t2) * 6.0, 7.0 * mod(floor(t2), 9.0) + 40.0),
                     gas(r, angle, fract(t1) * 6.0, 7.0 * mod(floor(t1), 9.0)), w1);

  // Doppler relativístico + redshift gravitacional
  vec3 tangent = (-p.y * uDiskX + p.x * uDiskY) / r;
  float beta = min(sqrt(0.5 / r), 0.86);
  float gamma = 1.0 / sqrt(1.0 - beta * beta);
  float doppler = 1.0 / (gamma * (1.0 - beta * dot(tangent, -rayDir)));
  float shift = doppler * sqrt(1.0 - 1.0 / r);
  float T = pow(DISK_IN / r, 0.75);

  float dens = band * (0.5 + 0.5 * smoothstep(0.18, 0.95, detail));
  float lum = dens * shift * shift * shift * (0.62 + 1.1 * T);
  vec3 color = ramp(T * shift * (1.0 + 0.5 * detail)) * lum * 1.35 * uGain;
  float alpha = clamp(dens * (0.7 + 0.45 * detail) * 1.7, 0.0, 1.0) * uGain;
  return vec4(color, alpha);
}

vec2 project(vec3 world, out bool inFront) {
  vec4 clip = uViewProjection * vec4(world, 1.0);
  inFront = clip.w > 0.0;
  return clip.xy / clip.w * 0.5 + 0.5;
}

// Lê a cena num ponto desviado. Fora da tela usa estrelas, com fade de 4% na borda
vec3 bentScene(vec3 from, vec3 dir, float weight) {
  if (weight <= 0.0) return texture2D(tDiffuse, vUv).rgb;
  bool inFront;
  vec2 uv = mix(vUv, project(from + dir * 260.0, inFront), weight);
  vec2 border = smoothstep(vec2(0.0), vec2(0.04), min(uv, 1.0 - uv));
  float inside = inFront ? mix(1.0, border.x * border.y, smoothstep(0.0, 0.1, weight)) : 0.0;
  return mix(proceduralStars(dir), texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb, inside);
}

// Buracos negros nascidos de colapso: desvio analítico, sem disco
vec3 secondaryLens(vec3 color, vec3 ray) {
  for (int i = 0; i < MAX_SECONDARY; i++) {
    float rs = uSecondary[i].w;
    if (rs <= 0.0) continue;
    vec3 toHole = uSecondary[i].xyz - uCameraPos;
    float along = dot(toHole, ray);
    if (along <= 0.0) continue;
    vec3 offset = toHole - ray * along;
    float b = length(offset) / rs;
    if (b > 14.0) continue;
    if (b < SHADOW) { color = vec3(0.0); continue; }
    float fade = 1.0 - smoothstep(5.0, 14.0, b);
    vec3 bent = normalize(ray + offset / (b * rs) * (2.0 / b) * fade);
    color = bentScene(uCameraPos, bent, fade);
    color += vec3(1.0, 0.6, 0.3) * 1.6 * exp(-(b - SHADOW) * 9.0);
  }
  return color;
}

void main() {
  vec4 view = uProjectionInverse * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 ray = normalize(mat3(uCameraWorld) * (view.xyz / view.w));
  vec3 origin = uCameraPos - uHole;

  vec3 scene = secondaryLens(texture2D(tDiffuse, vUv).rgb, ray);

  // Raio que não entra na esfera de influência devolve a cena sem alteração
  float along = dot(origin, ray);
  float disc = along * along - dot(origin, origin) + INFLUENCE * INFLUENCE;
  if (disc <= 0.0 || -along + sqrt(disc) <= 0.0) {
    gl_FragColor = vec4(scene, 1.0);
    return;
  }

  vec3 p = origin + ray * max(-along - sqrt(disc), 0.0);
  vec3 v = ray;
  vec3 h = cross(p, v);
  float h2 = dot(h, h);

  vec3 acc = vec3(0.0);
  float trans = 1.0;
  bool escaped = false;

  for (int i = 0; i < STEPS; i++) {
    float r = length(p);
    if (r < CAPTURE) break;
    if (r > INFLUENCE && dot(p, v) > 0.0) { escaped = true; break; }

    float dt = clamp(r * 0.22, 0.05, 1.4) * STEP_SCALE;
    if (i == 0) dt *= 0.4 + 0.6 * hash(gl_FragCoord.xy); // elimina o banding

    v += -1.5 * h2 * p / (r * r * r * r * r) * dt;
    vec3 next = p + v * dt;

    // Cada cruzamento do plano soma luz: os múltiplos formam os arcos da sombra
    float d0 = dot(p, uDiskN), d1 = dot(next, uDiskN);
    if (d0 * d1 < 0.0) {
      vec3 hit = mix(p, next, d0 / (d0 - d1));
      float hitR = length(hit);
      if (hitR > DISK_IN && hitR < DISK_OUT) {
        vec4 d = disk(vec2(dot(hit, uDiskX), dot(hit, uDiskY)), hitR, normalize(v));
        acc += trans * d.rgb * d.a;
        trans *= 1.0 - d.a * 0.92;
      }
    }

    acc += trans * vec3(1.0, 0.5, 0.22) * exp(-2.4 * max(r - 1.0, 0.0)) * dt * 0.006;
    p = next;
  }

  if (escaped) {
    // O céu distante do centro não distorce
    float weight = 0.85 * (1.0 - smoothstep(4.5, 8.0, sqrt(h2)));
    acc += trans * (weight > 0.0 ? bentScene(p + uHole, normalize(v), weight) : scene);
  }

  gl_FragColor = vec4(acc, 1.0);
}`;

/** Base ortonormal do plano do disco, no mundo */
export const diskBasis = (() => {
  const normal = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(-0.26, 0, -0.16));
  const x = new THREE.Vector3(1, 0, 0);
  x.addScaledVector(normal, -x.dot(normal)).normalize();
  const y = new THREE.Vector3().crossVectors(normal, x);
  return { x, y, normal };
})();

export const createBlackHolePass = (lowQuality: boolean) => {
  const pass = new ShaderPass(
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines: {
        STEPS: lowQuality ? 56 : 110,
        STEP_SCALE: lowQuality ? "1.9" : "1.0",
        OCTAVES: lowQuality ? 3 : 5,
        MAX_SECONDARY: MAX_SECONDARY_HOLES,
      },
      uniforms: {
        tDiffuse: { value: null },
        uProjectionInverse: { value: new THREE.Matrix4() },
        uCameraWorld: { value: new THREE.Matrix4() },
        uViewProjection: { value: new THREE.Matrix4() },
        uCameraPos: { value: new THREE.Vector3() },
        uHole: { value: new THREE.Vector3(BLACK_HOLE.x, BLACK_HOLE.y, BLACK_HOLE.z) },
        uDiskX: { value: diskBasis.x },
        uDiskY: { value: diskBasis.y },
        uDiskN: { value: diskBasis.normal },
        uTime: { value: 0 },
        uGain: { value: 0 },
        uSecondary: { value: Array.from({ length: MAX_SECONDARY_HOLES }, () => new THREE.Vector4()) },
      },
    }),
  );

  return {
    pass,
    uniforms: pass.uniforms,
    /** Copia as matrizes da câmera. Chamar depois de movê-la e antes de renderizar */
    syncCamera: (camera) => {
      camera.updateMatrixWorld();
      pass.uniforms.uProjectionInverse.value.copy(camera.projectionMatrixInverse);
      pass.uniforms.uCameraWorld.value.copy(camera.matrixWorld);
      pass.uniforms.uViewProjection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      pass.uniforms.uCameraPos.value.copy(camera.position);
    },
    dispose: () => pass.dispose(),
  };
};
