// Hook-v2 production look: lighting palettes, distant backdrops, set dressing, background
// people, traffic and ambient particles. Used only when a story has `v2: true`, so older
// videos render exactly as before. Everything is deterministic (seeded) and driven by `time`
// (seconds since the start of the video) so motion continues smoothly across cuts.
import React from "react";
import { random } from "remotion";
import { Toon } from "./Toon";
import { Emoji, Tree } from "./Sets";

type V3 = [number, number, number];
const flat = { flatShading: true } as const;
export type SetName = "meadow" | "orchard" | "store" | "wheat" | "town" | "beach" | "night" | "snow" | "home";
export type PaletteName = "day" | "golden" | "dusk";

type Palette = {
  sky: [string, string];
  key: string;
  keyI: number;
  sun: V3;
  rim: string;
  hemi: [string, string];
  tint: string; // overlay colour (applied at low opacity)
  hills: [string, string, string]; // near -> far
};

export const PALETTES: Record<PaletteName, Palette> = {
  day: {
    sky: ["#5fb6f2", "#d6efff"], key: "#fff3df", keyI: 1.7, sun: [6, 10, 6], rim: "#bfe1ff",
    hemi: ["#ffffff", "#7d6c4c"], tint: "rgba(255,236,200,0.06)", hills: ["#6fae62", "#8fbfa3", "#b4d3df"],
  },
  golden: {
    sky: ["#ff8f5a", "#ffe0a8"], key: "#ffc07a", keyI: 1.9, sun: [9, 5, 3], rim: "#ffd7a0",
    hemi: ["#ffe2c0", "#6a4a3a"], tint: "rgba(255,150,60,0.12)", hills: ["#8a9a52", "#b89a72", "#e6b98f"],
  },
  dusk: {
    sky: ["#4b4aa6", "#f59c7a"], key: "#ffb39c", keyI: 1.35, sun: [-7, 4, 5], rim: "#9fa6ff",
    hemi: ["#cbbcff", "#3a3050"], tint: "rgba(80,50,170,0.14)", hills: ["#4f5a7a", "#76709a", "#b48aa6"],
  },
};
const NIGHT: Palette = {
  sky: ["#0b1236", "#2f3a72"], key: "#c9d6ff", keyI: 1.7, sun: [-4, 8, 7], rim: "#8fa8ff",
  hemi: ["#9aa8e0", "#2a2f48"], tint: "rgba(20,30,90,0.18)", hills: ["#1b2340", "#232c50", "#2e3762"],
};
export const INDOOR = new Set<SetName>(["store", "home"]);
export const paletteFor = (set: SetName, name: PaletteName): Palette => (set === "night" ? NIGHT : PALETTES[name]);

// ---------------- lighting ----------------
export const Lights: React.FC<{ p: Palette; indoor: boolean }> = ({ p, indoor }) => (
  <>
    <hemisphereLight args={[p.hemi[0], p.hemi[1], indoor ? 1.0 : 0.85]} />
    {/* soft front fill so the face never goes dark, whatever the palette */}
    <directionalLight position={[0, 3, 10]} color="#ffffff" intensity={0.45} />
    <directionalLight
      position={p.sun}
      color={indoor ? "#fff1dc" : p.key}
      intensity={indoor ? 1.5 : p.keyI}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-radius={4}
      shadow-bias={-0.0004}
      shadow-camera-left={-12}
      shadow-camera-right={12}
      shadow-camera-top={12}
      shadow-camera-bottom={-12}
    />
    {/* rim light from behind: separates the character from the background */}
    <directionalLight position={[-3, 5, -8]} color={p.rim} intensity={indoor ? 0.6 : 1.1} />
  </>
);

// ---------------- distant backdrop (depth) ----------------
const Hills: React.FC<{ cols: [string, string, string]; seed: string; snowy?: boolean; peaks?: boolean }> = ({
  cols, seed, snowy, peaks,
}) => (
  <>
    {cols.map((c, layer) =>
      new Array(7).fill(0).map((_, i) => {
        const r = random(`${seed}h${layer}${i}`);
        const x = -36 + i * 12 + r * 5;
        const z = -22 - layer * 8;
        const hgt = (peaks ? 7 : 3.2) + r * (peaks ? 6 : 2.5) + layer * 1.4;
        return (
          <group key={`${layer}-${i}`} position={[x, 0, z]}>
            {peaks ? (
              <mesh position={[0, hgt / 2 - 0.5, 0]}>
                <coneGeometry args={[5 + r * 3, hgt, 5]} />
                <meshStandardMaterial color={c} {...flat} />
              </mesh>
            ) : (
              <mesh position={[0, -1, 0]} scale={[7 + r * 4, hgt, 4]}>
                <icosahedronGeometry args={[1, 1]} />
                <meshStandardMaterial color={c} {...flat} />
              </mesh>
            )}
            {snowy && peaks && (
              <mesh position={[0, hgt - 1.6, 0]}>
                <coneGeometry args={[(5 + r * 3) * 0.33, hgt * 0.33, 5]} />
                <meshStandardMaterial color="#ffffff" {...flat} />
              </mesh>
            )}
          </group>
        );
      }),
    )}
  </>
);

const Skyline: React.FC<{ night?: boolean; seed: string }> = ({ night, seed }) => (
  <>
    {new Array(16).fill(0).map((_, i) => {
      const r = random(`${seed}b${i}`);
      const w = 2 + r * 2;
      const hgt = 5 + random(`${seed}bh${i}`) * 11;
      const z = -20 - (i % 2) * 5;
      return (
        <group key={i} position={[-30 + i * 4 + r, 0, z]}>
          <mesh position={[0, hgt / 2, 0]}>
            <boxGeometry args={[w, hgt, 2]} />
            <meshStandardMaterial color={night ? "#20284a" : i % 2 ? "#9db1c9" : "#b8c7d8"} {...flat} />
          </mesh>
          {night &&
            new Array(Math.floor(hgt / 1.6)).fill(0).map((__, j) =>
              random(`${seed}w${i}${j}`) > 0.45 ? (
                <mesh key={j} position={[(random(`${seed}wx${i}${j}`) - 0.5) * (w - 0.6), 1 + j * 1.5, 1.01]}>
                  <planeGeometry args={[0.35, 0.45]} />
                  <meshBasicMaterial color="#ffd98a" />
                </mesh>
              ) : null,
            )}
        </group>
      );
    })}
  </>
);

export const Backdrop: React.FC<{ set: SetName; p: Palette; seed: string }> = ({ set, p, seed }) => {
  switch (set) {
    case "town":
      return <Skyline seed={seed} />;
    case "night":
      return (
        <>
          <Skyline night seed={seed} />
          <mesh position={[9, 13, -30]}>
            <sphereGeometry args={[2, 16, 16]} />
            <meshBasicMaterial color="#fff6d8" />
          </mesh>
          <mesh position={[9, 13, -30.5]}>
            <circleGeometry args={[4.2, 32]} />
            <meshBasicMaterial color="#fff6d8" transparent opacity={0.15} />
          </mesh>
        </>
      );
    case "snow":
      return <Hills cols={["#c9d9ea", "#aebfd6", "#93a6c4"]} seed={seed} snowy peaks />;
    case "beach":
      return (
        <>
          <Hills cols={["#5d9a6a", "#7fae9a", "#a6c9cf"]} seed={seed} />
          {[-8, 6].map((x, i) => (
            <group key={i} position={[x, 0.2, -16 - i * 3]}>
              <mesh position={[0, 0.3, 0]}>
                <boxGeometry args={[2.4, 0.5, 0.9]} />
                <meshStandardMaterial color="#f4f4f4" {...flat} />
              </mesh>
              <mesh position={[0.2, 1.8, 0]}>
                <coneGeometry args={[0.9, 2.6, 3]} />
                <meshStandardMaterial color={i ? "#ff6b5a" : "#ffffff"} {...flat} />
              </mesh>
            </group>
          ))}
        </>
      );
    case "store":
    case "home":
      return null;
    default:
      return <Hills cols={p.hills} seed={seed} />;
  }
};

// ---------------- set dressing ----------------
const Lamp: React.FC<{ pos: V3; on?: boolean }> = ({ pos, on }) => (
  <group position={pos}>
    <mesh position={[0, 1.5, 0]}>
      <cylinderGeometry args={[0.05, 0.07, 3, 6]} />
      <meshStandardMaterial color="#2f3540" />
    </mesh>
    <mesh position={[0, 3.05, 0]}>
      <sphereGeometry args={[0.2, 10, 10]} />
      <meshBasicMaterial color={on ? "#ffe6a0" : "#f5f1e6"} />
    </mesh>
    {on && (
      <mesh position={[0, 3.05, 0.05]}>
        <circleGeometry args={[0.8, 20]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.22} />
      </mesh>
    )}
  </group>
);

const Bush: React.FC<{ pos: V3; s?: number; c?: string }> = ({ pos, s = 1, c = "#4f9a4a" }) => (
  <mesh position={[pos[0], pos[1] + 0.35 * s, pos[2]]} scale={[s * 1.3, s, s]} castShadow>
    <icosahedronGeometry args={[0.5, 0]} />
    <meshStandardMaterial color={c} {...flat} />
  </mesh>
);

const Rock: React.FC<{ pos: V3; s?: number }> = ({ pos, s = 1 }) => (
  <mesh position={[pos[0], pos[1] + 0.15 * s, pos[2]]} scale={[s, s * 0.6, s]} castShadow>
    <dodecahedronGeometry args={[0.4, 0]} />
    <meshStandardMaterial color="#9a9a92" {...flat} />
  </mesh>
);

const Fence: React.FC<{ z: number; x0: number; x1: number }> = ({ z, x0, x1 }) => {
  const posts = [];
  for (let x = x0; x <= x1; x += 1.2) posts.push(x);
  return (
    <group>
      {posts.map((x) => (
        <mesh key={x} position={[x, 0.45, z]}>
          <boxGeometry args={[0.1, 0.9, 0.1]} />
          <meshStandardMaterial color="#f4efe4" />
        </mesh>
      ))}
      {[0.35, 0.7].map((y) => (
        <mesh key={y} position={[(x0 + x1) / 2, y, z]}>
          <boxGeometry args={[x1 - x0, 0.08, 0.05]} />
          <meshStandardMaterial color="#f4efe4" />
        </mesh>
      ))}
    </group>
  );
};

const Umbrella: React.FC<{ pos: V3; c: string }> = ({ pos, c }) => (
  <group position={pos}>
    <mesh position={[0, 1, 0]}>
      <cylinderGeometry args={[0.03, 0.03, 2, 6]} />
      <meshStandardMaterial color="#eee" />
    </mesh>
    <mesh position={[0, 2, 0]} castShadow>
      <coneGeometry args={[1.1, 0.5, 8]} />
      <meshStandardMaterial color={c} {...flat} />
    </mesh>
    <mesh position={[0.6, 0.03, 0.6]} rotation={[-Math.PI / 2, 0, 0.3]}>
      <planeGeometry args={[0.8, 1.6]} />
      <meshStandardMaterial color={c === "#ff5d73" ? "#ffd23f" : "#ff5d73"} />
    </mesh>
  </group>
);

const Pine: React.FC<{ pos: V3; s?: number }> = ({ pos, s = 1 }) => (
  <group position={pos} scale={s}>
    <mesh position={[0, 0.3, 0]}>
      <cylinderGeometry args={[0.1, 0.14, 0.6, 6]} />
      <meshStandardMaterial color="#6b4529" />
    </mesh>
    {[0, 1, 2].map((i) => (
      <group key={i}>
        <mesh position={[0, 0.9 + i * 0.6, 0]} castShadow>
          <coneGeometry args={[0.9 - i * 0.22, 1, 7]} />
          <meshStandardMaterial color="#2f6b4a" {...flat} />
        </mesh>
        <mesh position={[0, 1.15 + i * 0.6, 0]}>
          <coneGeometry args={[(0.9 - i * 0.22) * 0.55, 0.4, 7]} />
          <meshStandardMaterial color="#ffffff" {...flat} />
        </mesh>
      </group>
    ))}
  </group>
);

export const Dressing: React.FC<{ set: SetName; seed: string }> = ({ set, seed }) => {
  const r = (k: string) => random(`${seed}${k}`);
  switch (set) {
    case "town":
      return (
        <>
          {[-8, -4.5, 4.5, 8].map((x) => <Lamp key={x} pos={[x, 0, -3.6]} />)}
          {[-9.5, -1.5, 1.5, 9.5].map((x, i) => <Tree key={i} pos={[x, 0, -8.5]} s={1.1} leaf={i % 2 ? "#4f9a4a" : "#5fae55"} />)}
          {/* crosswalk stripes */}
          {new Array(6).fill(0).map((_, i) => (
            <mesh key={i} position={[-2.5 + i * 0.45, 0.02, -2]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.25, 2.6]} />
              <meshStandardMaterial color="#f2f2f2" />
            </mesh>
          ))}
          <mesh position={[0, 0.06, -3.6]}>
            <boxGeometry args={[40, 0.12, 1.2]} />
            <meshStandardMaterial color="#c9c4ba" />
          </mesh>
          <group position={[3.2, 0, -3.5]}>
            <mesh position={[0, 0.45, 0]}>
              <boxGeometry args={[1.4, 0.08, 0.4]} />
              <meshStandardMaterial color="#8a5a33" />
            </mesh>
            {[-0.6, 0.6].map((x) => (
              <mesh key={x} position={[x, 0.22, 0]}>
                <boxGeometry args={[0.06, 0.44, 0.35]} />
                <meshStandardMaterial color="#333" />
              </mesh>
            ))}
          </group>
          <mesh position={[-3.5, 0.3, -3.3]}>
            <cylinderGeometry args={[0.12, 0.14, 0.6, 8]} />
            <meshStandardMaterial color="#d62828" />
          </mesh>
        </>
      );
    case "night":
      return (
        <>
          {[-7, -3, 3, 7].map((x) => <Lamp key={x} pos={[x, 0, -3.8]} on />)}
          {new Array(10).fill(0).map((_, i) => <Bush key={i} pos={[-10 + i * 2.2, 0, -5.2]} s={0.8} c="#20402e" />)}
        </>
      );
    case "meadow":
    case "orchard":
    case "wheat":
      return (
        <>
          <Fence z={-4.5} x0={-9} x1={-2.5} />
          <Fence z={-4.5} x0={2.5} x1={9} />
          {new Array(8).fill(0).map((_, i) => (
            <Bush key={i} pos={[(r(`bx${i}`) - 0.5) * 18, 0, -3 - r(`bz${i}`) * 7]} s={0.6 + r(`bs${i}`) * 0.6} />
          ))}
          {new Array(6).fill(0).map((_, i) => (
            <Rock key={i} pos={[(r(`rx${i}`) - 0.5) * 14, 0, -1 - r(`rz${i}`) * 6]} s={0.5 + r(`rs${i}`)} />
          ))}
        </>
      );
    case "beach":
      return (
        <>
          <Umbrella pos={[-3.2, 0, -2.4]} c="#ff5d73" />
          <Umbrella pos={[3.6, 0, -3.4]} c="#3fa7f5" />
          <Umbrella pos={[7, 0, -2]} c="#ffd23f" />
          {new Array(5).fill(0).map((_, i) => <Rock key={i} pos={[-9 + i * 4.5, 0, -4.5]} s={0.6} />)}
        </>
      );
    case "snow":
      return (
        <>
          {[[-6, -5], [-4, -8], [5, -6], [7.5, -9], [-8.5, -7], [2.5, -10]].map(([x, z], i) => (
            <Pine key={i} pos={[x, 0, z]} s={1.2 + r(`p${i}`) * 0.5} />
          ))}
          <group position={[3.2, 0, -2.5]}>
            {[0.45, 0.32, 0.22].map((s, i) => (
              <mesh key={i} position={[0, [0.45, 1.1, 1.55][i], 0]} castShadow>
                <sphereGeometry args={[s, 12, 12]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
            ))}
            <mesh position={[0, 1.55, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.05, 0.25, 6]} />
              <meshStandardMaterial color="#ff8a2a" />
            </mesh>
          </group>
        </>
      );
    case "store":
      return (
        <>
          {[-3, 0, 3].map((x) =>
            [-1, -4].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 4.2, z]}>
                <boxGeometry args={[1.8, 0.06, 0.5]} />
                <meshBasicMaterial color="#fffdf5" />
              </mesh>
            )),
          )}
          <group position={[4.6, 0, 0.6]} rotation={[0, -0.5, 0]}>
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[1.6, 1, 0.7]} />
              <meshStandardMaterial color="#3a6ea5" {...flat} />
            </mesh>
            <mesh position={[0, 1.02, 0]}>
              <boxGeometry args={[1.7, 0.05, 0.8]} />
              <meshStandardMaterial color="#222" />
            </mesh>
          </group>
          {new Array(10).fill(0).map((_, i) => (
            <mesh key={i} position={[-9 + i * 2, 0.005, 1.5]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.04, 20]} />
              <meshBasicMaterial color="#d2ccc0" />
            </mesh>
          ))}
          <mesh position={[0, 3.3, -5.2]}>
            <boxGeometry args={[3.2, 0.6, 0.05]} />
            <meshStandardMaterial color="#e63946" />
          </mesh>
        </>
      );
    case "home":
      return (
        <>
          <mesh position={[0, 0.01, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.2, 28]} />
            <meshStandardMaterial color="#b85c5c" />
          </mesh>
          {[[-0.6, "#6fa8dc"], [0.9, "#f6b26b"]].map(([x, c], i) => (
            <mesh key={i} position={[x as number, 2.6, -2.88]}>
              <boxGeometry args={[0.8, 0.6, 0.04]} />
              <meshStandardMaterial color={c as string} />
            </mesh>
          ))}
          <group position={[3.8, 0, -2.3]}>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.25, 0.2, 0.6, 10]} />
              <meshStandardMaterial color="#c0704a" />
            </mesh>
            <mesh position={[0, 0.95, 0]}>
              <icosahedronGeometry args={[0.5, 0]} />
              <meshStandardMaterial color="#3f8f4f" {...flat} />
            </mesh>
          </group>
          {/* window light beam */}
          <mesh position={[1.5, 1.2, -1.2]} rotation={[-0.9, 0, 0]}>
            <planeGeometry args={[1.6, 3.4]} />
            <meshBasicMaterial color="#fff4d0" transparent opacity={0.12} depthWrite={false} />
          </mesh>
        </>
      );
  }
};

// ---------------- life: background people, traffic, particles ----------------
const COATS = ["#e07a2e", "#2f4f8f", "#3f8f4f", "#7a3fa0", "#c8352e", "#d9a400", "#2a9d8f"];
const HATS = ["cap", "top", "none", "straw"] as const;

export const Crowd: React.FC<{ set: SetName; seed: string; time: number }> = ({ set, seed, time }) => {
  if (set === "home") return null;
  const n = set === "store" ? 3 : set === "night" ? 2 : 4;
  return (
    <>
      {new Array(n).fill(0).map((_, i) => {
        const r = (k: string) => random(`${seed}c${i}${k}`);
        const dir = r("d") > 0.5 ? 1 : -1;
        const speed = 0.7 + r("s") * 0.5;
        const z = -3.2 - r("z") * 4.5;
        const span = 22;
        const x = ((((r("x") * span + dir * speed * time) % span) + span) % span) - span / 2;
        return (
          <Toon
            key={i}
            t={time + i}
            pose="walk"
            mouth={0}
            position={[x, 0, z]}
            heading={dir * Math.PI / 2}
            scale={0.82}
            coat={COATS[Math.floor(r("c") * COATS.length)]}
            hat={HATS[Math.floor(r("h") * HATS.length)]}
          />
        );
      })}
    </>
  );
};

const Car: React.FC<{ pos: V3; dir: number; c: string }> = ({ pos, dir, c }) => (
  <group position={pos} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <boxGeometry args={[2, 0.5, 0.95]} />
      <meshStandardMaterial color={c} {...flat} />
    </mesh>
    <mesh position={[-0.1, 0.88, 0]}>
      <boxGeometry args={[1.1, 0.4, 0.85]} />
      <meshStandardMaterial color="#cfe8f5" {...flat} />
    </mesh>
    {[[-0.65, 0.48], [0.65, 0.48], [-0.65, -0.48], [0.65, -0.48]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.22, z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.12, 10]} />
        <meshStandardMaterial color="#1f1f1f" />
      </mesh>
    ))}
    <mesh position={[0.98, 0.5, 0]}>
      <boxGeometry args={[0.04, 0.14, 0.7]} />
      <meshBasicMaterial color="#fff3c0" />
    </mesh>
  </group>
);

export const Traffic: React.FC<{ set: SetName; seed: string; time: number }> = ({ set, seed, time }) => {
  if (set !== "town" && set !== "night") return null;
  return (
    <>
      {[0, 1, 2].map((i) => {
        const dir = i % 2 ? -1 : 1;
        const span = 34;
        const x = ((((random(`${seed}car${i}`) * span + dir * 5.5 * time) % span) + span) % span) - span / 2;
        return <Car key={i} pos={[x, 0, dir > 0 ? -1.45 : -2.55]} dir={dir} c={COATS[(i * 3) % COATS.length]} />;
      })}
    </>
  );
};

export const Atmos: React.FC<{ set: SetName; seed: string; time: number }> = ({ set, seed, time }) => {
  const r = (k: string) => random(`${seed}a${k}`);
  if (set === "meadow" || set === "orchard" || set === "wheat") {
    return (
      <>
        {new Array(3).fill(0).map((_, i) => (
          <Emoji key={i} ch="🦋" s={0.35}
            pos={[(r(`x${i}`) - 0.5) * 6 + Math.sin(time * 0.9 + i * 2) * 1.5, 1.4 + Math.sin(time * 3 + i) * 0.35,
              -1 - r(`z${i}`) * 3]} />
        ))}
        {new Array(4).fill(0).map((_, i) => (
          <Emoji key={`b${i}`} ch="🐦" s={0.4} pos={[((r(`bx${i}`) * 30 + time * 2.5) % 30) - 15, 6 + r(`by${i}`) * 2, -12]} />
        ))}
      </>
    );
  }
  if (set === "beach") {
    return (
      <>
        {new Array(4).fill(0).map((_, i) => (
          <Emoji key={i} ch="🕊️" s={0.45} pos={[((r(`gx${i}`) * 30 - time * 2) % 30 + 30) % 30 - 15, 5 + Math.sin(time * 2 + i), -9]} />
        ))}
      </>
    );
  }
  if (set === "night") {
    return (
      <>
        {new Array(18).fill(0).map((_, i) => (
          <mesh key={i} position={[(r(`fx${i}`) - 0.5) * 12 + Math.sin(time + i) * 0.4, 0.5 + r(`fy${i}`) * 2.5 + Math.sin(time * 1.7 + i) * 0.3,
            -1 - r(`fz${i}`) * 5]}>
            <sphereGeometry args={[0.045, 6, 6]} />
            <meshBasicMaterial color="#fff27a" transparent opacity={0.4 + 0.6 * Math.abs(Math.sin(time * 3 + i))} />
          </mesh>
        ))}
      </>
    );
  }
  if (set === "home" || set === "store") {
    return (
      <>
        {new Array(16).fill(0).map((_, i) => (
          <mesh key={i} position={[(r(`dx${i}`) - 0.5) * 6, 0.6 + ((r(`dy${i}`) * 3 + time * 0.08) % 3), -0.5 - r(`dz${i}`) * 2]}>
            <sphereGeometry args={[0.02, 4, 4]} />
            <meshBasicMaterial color="#fff6d8" transparent opacity={0.6} />
          </mesh>
        ))}
      </>
    );
  }
  return null;
};
