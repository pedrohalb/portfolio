import * as THREE from "three";
import { BLACK_HOLE } from "./config";

// A mesma curva de luz do shader do buraco negro, para o ponteiro: diz que ponto da
// cena aparece em um ponto da tela. Os números são os de blackHolePass.ts.

const HOLE = new THREE.Vector3(BLACK_HOLE.x, BLACK_HOLE.y, BLACK_HOLE.z);
const SHADOW = 2.6;
const FADE = [4.5, 8] as const;

/** Recebe e devolve coordenadas de tela de -1 a 1. null = dentro da sombra, nada atrás aparece */
export const bentPoint = (point: THREE.Vector2, camera: THREE.Camera): THREE.Vector2 | null => {
  const ray = new THREE.Vector3(point.x, point.y, 0.5).unproject(camera).sub(camera.position).normalize();
  const toHole = HOLE.clone().sub(camera.position);
  const along = toHole.dot(ray);
  if (along <= 0) return point;

  const inward = toHole.addScaledVector(ray, -along);
  const impact = inward.length();
  if (impact < SHADOW) return null;
  const weight = 0.85 * (1 - THREE.MathUtils.smoothstep(impact, ...FADE));
  if (weight <= 0) return point;

  // Desvio da luz por Schwarzschild, em série no parâmetro de impacto
  const angle = 2 / impact + 2.95 / impact ** 2 + 5.33 / impact ** 3;
  const bent = ray.clone().multiplyScalar(Math.cos(angle)).addScaledVector(inward, Math.sin(angle) / impact);
  const source = camera.position.clone().addScaledVector(ray, along).addScaledVector(bent, 260).project(camera);
  return source.z < 1 ? point.clone().lerp(new THREE.Vector2(source.x, source.y), weight) : null;
};
