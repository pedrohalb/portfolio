import * as THREE from "three";
import { BLACK_HOLE } from "./config";
import { diskBasis } from "./blackHolePass";

const ORBIT_RADIUS = 18;
const ORBIT_HEIGHT = 8;
const ORBIT_SECONDS = 26;
const MODULES = 12;

/** Estação em anel (~2 unidades), feita só com geometria do three */
export const createStation = () => {
  const group = new THREE.Group();
  const hull = new THREE.MeshStandardMaterial({ color: 0xb8bcc6, metalness: 0.55, roughness: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x4a4f5c, metalness: 0.6, roughness: 0.5 });

  const addPart = (geometry, material, place: (mesh) => void = () => undefined) => {
    const mesh = new THREE.Mesh(geometry, material);
    place(mesh);
    group.add(mesh);
  };

  addPart(new THREE.TorusGeometry(0.85, 0.05, 8, 48), dark);
  addPart(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 12), hull, (m) => (m.rotation.x = Math.PI / 2));

  const moduleGeometry = new THREE.BoxGeometry(0.2, 0.3, 0.26);
  for (let i = 0; i < MODULES; i++) {
    const angle = (i / MODULES) * Math.PI * 2;
    addPart(moduleGeometry, hull, (m) => {
      m.position.set(Math.cos(angle) * 0.88, Math.sin(angle) * 0.88, 0);
      m.rotation.z = angle;
    });
  }

  const spokeGeometry = new THREE.CylinderGeometry(0.025, 0.025, 1.7, 6);
  for (let i = 0; i < 3; i++) {
    addPart(spokeGeometry, dark, (m) => (m.rotation.z = (i / 3) * Math.PI));
  }

  const { x, y, normal } = diskBasis;
  return {
    group,
    update: (time: number) => {
      const angle = (time / ORBIT_SECONDS) * Math.PI * 2;
      group.position
        .set(BLACK_HOLE.x, BLACK_HOLE.y, BLACK_HOLE.z)
        .addScaledVector(x, Math.cos(angle) * ORBIT_RADIUS)
        .addScaledVector(y, Math.sin(angle) * ORBIT_RADIUS)
        .addScaledVector(normal, ORBIT_HEIGHT);
      group.rotation.set(0.5, 0.35, time * 0.2);
    },
  };
};
