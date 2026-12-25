import * as THREE from "three";
import { MAX_DEBRIS } from "./config";
import type { Body, Vec3, World } from "./physics";

// Desenha o que a física calcula: estrelas, cometas, fragmentos, clarões e a
// trajetória prevista. Tudo em pools de tamanho fixo.

const MAX_LIGHTS = 8;
const PREVIEW_POINTS = 100;

const HOT = new THREE.Color(0xfff3dd);
const WARM = new THREE.Color(0xffaa00);
const COLD = new THREE.Color(0x8d8378);

const createGlowTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.25, "rgba(255,240,215,.55)");
  gradient.addColorStop(1, "rgba(255,200,140,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
};

export const createBodiesView = (world: World) => {
  const group = new THREE.Group();

  // Estrelas e cometas
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const meshes = new Map<number, ReturnType<typeof makeSphere>>();
  const makeSphere = () => {
    const mesh = new THREE.Mesh(sphere, white);
    group.add(mesh);
    return mesh;
  };

  // Luzes sempre presentes: mudar a quantidade recompilaria os shaders
  const lights = Array.from({ length: MAX_LIGHTS }, () => {
    const light = new THREE.PointLight(0xffffff, 0, 30);
    group.add(light);
    return light;
  });

  // Fragmentos, faíscas e anéis
  const debris = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MAX_DEBRIS,
  );
  debris.frustumCulled = false;
  debris.count = 0;
  group.add(debris);
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();

  // Clarões
  const glow = createGlowTexture();
  let flashes: { sprite; size: number; duration: number; age: number }[] = [];

  // Trajetória prevista
  const previewGeometry = new THREE.BufferGeometry();
  previewGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PREVIEW_POINTS * 3), 3));
  const preview = new THREE.Line(
    previewGeometry,
    new THREE.LineBasicMaterial({ color: 0xff6b9d, opacity: 0.8, transparent: true, fog: false }),
  );
  preview.frustumCulled = false;
  preview.visible = false;
  const ghost = new THREE.Mesh(sphere, white);
  ghost.visible = false;
  group.add(preview, ghost);

  const syncMassive = () => {
    const visible = world.getMassive().filter((b) => b.kind !== "blackHole");
    const alive = new Set(visible.map((b) => b.id));
    for (const [id, mesh] of meshes) {
      if (alive.has(id)) continue;
      group.remove(mesh);
      meshes.delete(id);
    }
    for (const body of visible) {
      if (!meshes.has(body.id)) meshes.set(body.id, makeSphere());
      const mesh = meshes.get(body.id);
      mesh.position.copy(body.pos);
      mesh.scale.setScalar(body.radius);
    }

    const stars = visible.filter((b) => b.kind === "star");
    lights.forEach((light, i) => {
      light.intensity = stars[i] ? 50 : 0;
      if (stars[i]) light.position.copy(stars[i].pos);
    });
  };

  const syncDebris = () => {
    const list = world.getDebris();
    debris.count = list.length;
    list.forEach((body: Body, i) => {
      // Encolhe no fim da vida, em vez de sumir de repente
      const scale = body.radius * Math.min((body.life - body.age) / (body.life * 0.15), 1);
      matrix.makeScale(scale, scale, scale).setPosition(body.pos.x, body.pos.y, body.pos.z);
      debris.setMatrixAt(i, matrix);

      const cooling = body.age / Math.min(body.life, 34);
      if (cooling < 0.35) color.lerpColors(HOT, WARM, cooling / 0.35);
      else color.lerpColors(WARM, COLD, Math.min((cooling - 0.35) / 0.65, 1));
      debris.setColorAt(i, color);
    });
    debris.instanceMatrix.needsUpdate = true;
    if (debris.instanceColor) debris.instanceColor.needsUpdate = true;
  };

  const syncFlashes = (dt: number) => {
    for (const { pos, size, duration } of world.takeFlashes()) {
      const material = new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const sprite = new THREE.Sprite(material);
      sprite.position.copy(pos);
      group.add(sprite);
      flashes.push({ sprite, size, duration, age: 0 });
    }
    flashes = flashes.filter((flash) => {
      flash.age += dt;
      const t = flash.age / flash.duration;
      if (t >= 1) {
        group.remove(flash.sprite);
        flash.sprite.material.dispose();
        return false;
      }
      flash.sprite.material.opacity = (1 - t) ** 2;
      flash.sprite.scale.setScalar(flash.size * (0.4 + 0.6 * Math.sqrt(t)));
      return true;
    });
  };

  return {
    group,
    update: (dt: number) => {
      syncMassive();
      syncDebris();
      syncFlashes(dt);
    },
    showPreview: (path: Vec3[], radius: number) => {
      path.forEach((p, i) => previewGeometry.attributes.position.setXYZ(i, p.x, p.y, p.z));
      previewGeometry.attributes.position.needsUpdate = true;
      ghost.position.copy(path[0]);
      ghost.scale.setScalar(radius);
      preview.visible = ghost.visible = true;
    },
    hidePreview: () => {
      preview.visible = ghost.visible = false;
    },
    dispose: () => {
      flashes.forEach((f) => f.sprite.material.dispose());
      glow.dispose();
      debris.dispose();
    },
  };
};
