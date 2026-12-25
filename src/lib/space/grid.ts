import * as THREE from "three";
import { MAX_WELLS } from "./config";

// Malha do espaço-tempo: um plano que afunda perto de cada corpo com massa

const vertexShader = /* glsl */ `
uniform vec4 uWells[MAX_WELLS]; // xyz = posição, w = massa
uniform int uWellCount;
varying vec2 vGround;
varying float vDistance;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vGround = world.xz;
  float sink = 0.0;
  for (int i = 0; i < MAX_WELLS; i++) {
    if (i >= uWellCount) break;
    vec3 d = world.xyz - uWells[i].xyz;
    sink += uWells[i].w * 0.4 / (dot(d, d) + 8.0);
  }
  world.y -= sink;
  vDistance = distance(world.xyz, cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const fragmentShader = /* glsl */ `
uniform vec3 uFine;
uniform vec3 uMaster;
uniform float uHalfWidth;
varying vec2 vGround;
varying float vDistance;

float lines(vec2 p) {
  vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
  return 1.0 - min(min(g.x, g.y), 1.0);
}

void main() {
  if (abs(vGround.x) > uHalfWidth) discard;
  vec2 cell = vec2(vGround.x + HERO_HALF_WIDTH, 40.0 - vGround.y) / 0.8;
  float fine = lines(cell) * 0.035;
  float master = lines(cell / 10.0) * 0.085;
  float fade = 1.0 - smoothstep(90.0, 280.0, vDistance);
  gl_FragColor = vec4(uFine * fine + uMaster * master, 1.0) * fade;
}`;

// No hero a malha é a faixa de 120 de largura da referência. Conforme a câmera
// desce, ela se abre até cercar o buraco negro
const HERO_HALF_WIDTH = 60;
const FULL_HALF_WIDTH = 200;

export const createGrid = () => {
  const geometry = new THREE.PlaneGeometry(FULL_HALF_WIDTH * 2, 500, 200, 250);
  geometry.rotateX(-Math.PI / 2);
  const wells = Array.from({ length: MAX_WELLS }, () => new THREE.Vector4());
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: { MAX_WELLS, HERO_HALF_WIDTH: HERO_HALF_WIDTH.toFixed(1) },
    uniforms: {
      uWells: { value: wells },
      uWellCount: { value: 0 },
      uHalfWidth: { value: HERO_HALF_WIDTH },
      uFine: { value: new THREE.Vector3(0.62, 0.66, 0.78) },
      uMaster: { value: new THREE.Color(0xff5a26) },
    },
    // A cor já sai multiplicada pelo alpha
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = -30;
  mesh.frustumCulled = false;

  return {
    mesh,
    /** 0 = faixa do hero, 1 = malha inteira */
    setHalfWidth: (open: number) => {
      material.uniforms.uHalfWidth.value = HERO_HALF_WIDTH + (FULL_HALF_WIDTH - HERO_HALF_WIDTH) * open;
    },
    setWells: (list: { x: number; y: number; z: number; mass: number }[]) => {
      const count = Math.min(list.length, MAX_WELLS);
      for (let i = 0; i < count; i++) wells[i].set(list[i].x, list[i].y, list[i].z, list[i].mass);
      material.uniforms.uWellCount.value = count;
    },
  };
};
