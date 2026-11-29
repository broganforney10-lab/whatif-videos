// v2 "cartoon on a real place" look: a flat, outlined cartoon character composited over a real
// 360° photo (Poly Haven CC0 panorama, fetched by fetch_backdrops.py into public/hdri/).
// - usePhotoBackdrops: preloads the panoramas a video needs (delayRender until loaded)
// - PhotoBackdrop:     shows one panorama as the scene background, turned to a per-shot yaw
// - ShadowCatcher:     invisible floor that only receives the character's shadow
// - CelOutline:        renders the frame with cel (toon) shading and black ink outlines
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import { useFrame, useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";

const textures = new Map<string, THREE.Texture>();

export const usePhotoBackdrops = (sets: string[], enabled: boolean) => {
  const key = sets.join(",");
  const [h] = useState(() => (enabled ? delayRender("photo backdrops") : null));
  useEffect(() => {
    if (h === null) return;
    const loader = new THREE.TextureLoader();
    Promise.all(
      key.split(",").filter((s) => s && !textures.has(s)).map((s) =>
        loader.loadAsync(staticFile(`hdri/${s}.jpg`)).then((t) => {
          t.mapping = THREE.EquirectangularReflectionMapping;
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 8;
          textures.set(s, t);
        }),
      ),
    )
      .catch((e) => console.error("backdrop load failed", e))
      .then(() => continueRender(h));
  }, [h, key]);
};

export const PhotoBackdrop: React.FC<{ set: string; yaw: number }> = ({ set, yaw }) => {
  const scene = useThree((s) => s.scene);
  // applied every frame by CelOutline: the texture may finish loading after this mounts
  useLayoutEffect(() => {
    scene.userData.backdrop = { set, yaw };
  }, [scene, set, yaw]);
  return null;
};

export const ShadowCatcher: React.FC<{ opacity?: number }> = ({ opacity = 0.32 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow
    userData={{ noCel: true }}>
    <planeGeometry args={[40, 40]} />
    <shadowMaterial transparent opacity={opacity} userData={{ outlineParameters: { visible: false } }} />
  </mesh>
);

// 3-step light ramp: shadow / mid / lit, like hand-painted cartoon shading
const ramp = (() => {
  const t = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

type Orig = THREE.MeshStandardMaterial;
const toToon = (m: THREE.Mesh) => {
  let orig = m.userData.celOrig as Orig | undefined;
  const cur = m.material as THREE.Material;
  if (!orig || (cur !== m.userData.celToon && (cur as Orig).isMeshStandardMaterial)) {
    if (!(cur as Orig).isMeshStandardMaterial) return;
    orig = cur as Orig;
    m.userData.celOrig = orig;
    m.userData.celToon = new THREE.MeshToonMaterial({ gradientMap: ramp });
  }
  const t = m.userData.celToon as THREE.MeshToonMaterial;
  t.color.copy(orig.color);
  t.emissive.copy(orig.emissive);
  t.transparent = orig.transparent;
  t.opacity = orig.opacity;
  t.side = orig.side;
  m.material = t;
};

export const CelOutline: React.FC<{ thickness?: number }> = ({ thickness = 0.008 }) => {
  const gl = useThree((s) => s.gl);
  const effect = useMemo(
    () => new OutlineEffect(gl, { defaultThickness: thickness, defaultColor: [0.06, 0.05, 0.05], defaultAlpha: 1 }),
    [gl, thickness],
  );
  useFrame(({ scene, camera }) => {
    const bd = scene.userData.backdrop as { set: string; yaw: number } | undefined;
    if (bd) {
      scene.background = textures.get(bd.set) ?? new THREE.Color("#ff00ff"); // magenta = backdrop missing
      scene.backgroundRotation.set(0, bd.yaw, 0);
    }
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if ((o as THREE.Sprite).isSprite) {
        const sm = (o as THREE.Sprite).material;
        sm.userData.outlineParameters = { visible: false }; // emoji props: no ink outline
        return;
      }
      if (!mesh.isMesh || mesh.userData.noCel) return;
      toToon(mesh);
    });
    effect.render(scene, camera);
  }, 1);
  return null;
};
