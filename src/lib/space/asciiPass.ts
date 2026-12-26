import * as THREE from "three";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

// Último passe do fundo em ASCII: troca cada célula da imagem por um caractere.
// Na lente do mouse, e na singularidade, a imagem original volta a aparecer.

const GLYPHS = " .:-=+*#%@"; // do mais escuro para o mais claro
const CELL = { width: 7, height: 12 }; // em pixels CSS
const FONT = `600 11px "Geist Mono"`;
const LENS_RADIUS = 130;

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform sampler2D uGlyphs;
uniform vec2 uResolution; // pixels da tela, como uCell e uLens
uniform vec2 uCell;
uniform vec3 uLens; // xy = centro, z = raio
uniform float uReveal; // 0 = ASCII, 1 = imagem original

const vec3 BASE = vec3(0.035, 0.055, 0.078);
const vec3 BLUE = vec3(0.25, 0.34, 0.44);
const vec3 AMBER = vec3(1.0, 0.694, 0.384);
const vec3 CREAM = vec3(0.976, 0.969, 0.957);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float luminance(vec2 pixel) {
  return dot(texture2D(tDiffuse, pixel / uResolution).rgb, vec3(0.3, 0.59, 0.11));
}

void main() {
  vec2 pixel = vUv * uResolution;
  vec2 cell = floor(pixel / uCell);
  vec2 corner = cell * uCell;

  float sum = 0.0, peak = 0.0;
  for (int y = 0; y < 3; y++) {
    for (int x = 0; x < 2; x++) {
      float l = luminance(corner + uCell * (vec2(x, y) + 0.5) / vec2(2.0, 3.0));
      sum += l;
      peak = max(peak, l);
    }
  }
  float mean = sum / 6.0;
  // O expoente apaga o brilho difuso em volta do disco, que esconderia a sombra.
  // As estrelas são menores que a célula: contam pelo quanto se destacam da média
  float light = clamp(max(pow(mix(mean, peak, 0.35), 2.6), (peak - mean) * 0.6), 0.0, 1.0);

  float index = min(floor(light * GLYPH_COUNT), GLYPH_COUNT - 1.0);
  float ink = texture2D(uGlyphs, vec2((index + fract(pixel.x / uCell.x)) / GLYPH_COUNT, fract(pixel.y / uCell.y))).r;
  vec3 tint = mix(mix(BLUE, AMBER, smoothstep(0.12, 0.45, light)), CREAM, smoothstep(0.6, 0.95, light));
  vec3 ascii = mix(BASE, tint, ink);

  vec3 original = max(texture2D(tDiffuse, vUv).rgb, BASE);

  // Cada célula some num momento próprio: a borda se desfaz em caracteres
  float seed = hash(cell);
  float distanceToLens = distance(corner + uCell * 0.5, uLens.xy);
  float lens = uLens.z > 0.0 ? 1.0 - smoothstep(0.65, 1.0, distanceToLens / uLens.z + (seed - 0.5) * 0.35) : 0.0;
  float dissolve = smoothstep(seed * 0.8, seed * 0.8 + 0.2, uReveal);

  gl_FragColor = vec4(mix(ascii, original, max(lens, dissolve)), 1.0);
}`;

/** pixelRatio: o da tela, para os caracteres saírem nítidos mesmo com a cena em resolução menor */
export const createAsciiPass = (pixelRatio: number) => {
  const cell = new THREE.Vector2(Math.round(CELL.width * pixelRatio), Math.round(CELL.height * pixelRatio));

  const canvas = document.createElement("canvas");
  canvas.width = cell.x * GLYPHS.length;
  canvas.height = cell.y;
  const context = canvas.getContext("2d");
  const glyphs = new THREE.CanvasTexture(canvas);
  glyphs.minFilter = glyphs.magFilter = THREE.NearestFilter;
  glyphs.generateMipmaps = false;

  const drawGlyphs = () => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.scale(cell.x / CELL.width, cell.y / CELL.height);
    context.fillStyle = "#fff";
    context.font = `${FONT}, monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    [...GLYPHS].forEach((glyph, i) => context.fillText(glyph, (i + 0.5) * CELL.width, CELL.height / 2));
    glyphs.needsUpdate = true;
  };
  drawGlyphs();
  document.fonts.load(FONT).then(drawGlyphs, () => {}); // sem a fonte, fica a monoespaçada do sistema

  const pass = new ShaderPass(
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines: { GLYPH_COUNT: GLYPHS.length.toFixed(1) },
      uniforms: {
        tDiffuse: { value: null },
        uGlyphs: { value: glyphs },
        uResolution: { value: new THREE.Vector2() },
        uCell: { value: cell },
        uLens: { value: new THREE.Vector3() },
        uReveal: { value: 0 },
      },
    }),
  );

  return {
    pass,
    /** 0 = ASCII, 1 = imagem original */
    reveal: pass.uniforms.uReveal as { value: number },
    setSize: (width: number, height: number) => {
      pass.uniforms.uResolution.value.set(Math.floor(width * pixelRatio), Math.floor(height * pixelRatio));
    },
    /** Centro em pixels CSS. size: 0 = sem lente, 1 = aberta */
    setLens: (x: number, y: number, size: number) => {
      const { uLens, uResolution } = pass.uniforms;
      uLens.value.set(x * pixelRatio, uResolution.value.y - y * pixelRatio, LENS_RADIUS * pixelRatio * size);
    },
    dispose: () => glyphs.dispose(),
  };
};
