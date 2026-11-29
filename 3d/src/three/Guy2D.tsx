// Hand-drawn style 2D cartoon narrator (SVG), used over the photo backdrops in v2 videos.
// Big white round head, dark hair, expressive brows and eyes, thick ink outlines, stick limbs.
// Drawn in a 400 x 700 box: feet at the bottom edge, top of hair near y = 50.
import React from "react";
import type { Pose } from "./Toon";

const INK = "#1b1512";
const SKIN = "#fbf7f0";
const HAIR = "#3a2418";
type Pt = [number, number];

// hand positions per pose (left, right), relative to the 400 x 700 box
const HANDS: Record<Pose, [Pt, Pt]> = {
  idle: [[118, 500], [282, 500]],
  walk: [[120, 495], [280, 495]],
  shock: [[95, 230], [305, 230]],
  point: [[120, 500], [395, 300]],
  carry: [[150, 430], [250, 430]],
  wave: [[118, 500], [345, 170]],
  think: [[120, 500], [230, 300]],
  cheer: [[70, 150], [330, 150]],
  sad: [[160, 520], [240, 520]],
};
const SHOULDER: [Pt, Pt] = [[148, 335], [252, 335]];

type Face = { brow: [number, number]; browY: number; eye: number; look: Pt; mouth: "smile" | "smirk" | "o" | "frown" | "grin" | "flat" };
const FACES: Record<Pose, Face> = {
  idle: { brow: [0.05, -0.05], browY: 0, eye: 1, look: [0, 0], mouth: "smile" },
  walk: { brow: [0, 0], browY: 0, eye: 1, look: [4, 0], mouth: "smile" },
  shock: { brow: [-0.15, 0.15], browY: -16, eye: 1.25, look: [0, 0], mouth: "o" },
  point: { brow: [0.18, -0.05], browY: 2, eye: 0.85, look: [8, 0], mouth: "smirk" },
  carry: { brow: [0.1, -0.1], browY: 0, eye: 1, look: [0, 3], mouth: "flat" },
  wave: { brow: [-0.05, 0.05], browY: -6, eye: 1, look: [4, 0], mouth: "grin" },
  think: { brow: [-0.25, 0.1], browY: -4, eye: 0.9, look: [8, -8], mouth: "flat" },
  cheer: { brow: [-0.1, 0.1], browY: -12, eye: 1.1, look: [0, -3], mouth: "grin" },
  sad: { brow: [-0.3, 0.3], browY: 4, eye: 0.9, look: [0, 6], mouth: "frown" },
};

const Arm: React.FC<{ from: Pt; to: Pt; side: -1 | 1 }> = ({ from, to, side }) => {
  const elbow: Pt = [(from[0] + to[0]) / 2 + side * 28, (from[1] + to[1]) / 2 + 18];
  return (
    <>
      <path d={`M${from[0]},${from[1]} Q${elbow[0]},${elbow[1]} ${to[0]},${to[1]}`} stroke={INK} strokeWidth={11}
        fill="none" strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r={15} fill={SKIN} stroke={INK} strokeWidth={6} />
    </>
  );
};

const Eye: React.FC<{ cx: number; cy: number; s: number; look: Pt; blink: number; lid: number }> = ({
  cx, cy, s, look, blink, lid,
}) => {
  const ry = 30 * s * (1 - blink);
  if (ry < 3) return <path d={`M${cx - 24},${cy} Q${cx},${cy + 6} ${cx + 24},${cy}`} stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />;
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={25 * s} ry={ry} fill="#fff" stroke={INK} strokeWidth={6} />
      <circle cx={cx + look[0]} cy={cy + look[1] * (1 - blink)} r={12 * s} fill={INK} />
      <circle cx={cx + look[0] + 4} cy={cy + look[1] - 5} r={4} fill="#fff" />
      {lid > 0 && (
        // heavy upper lid: smug / tired look
        <path d={`M${cx - 27 * s},${cy - ry * 0.1} Q${cx},${cy - ry - 6} ${cx + 27 * s},${cy - ry * 0.1} L${cx + 27 * s},${cy - ry - 8} L${cx - 27 * s},${cy - ry - 8} Z`}
          fill={SKIN} stroke={INK} strokeWidth={5} transform={`translate(0 ${lid * ry * 0.7})`} />
      )}
    </g>
  );
};

const Mouth: React.FC<{ kind: Face["mouth"]; open: number }> = ({ kind, open }) => {
  const cx = 200, cy = 252;
  if (open > 0.08 || kind === "o") {
    const h = kind === "o" ? 26 + open * 16 : 8 + open * 34;
    const w = kind === "o" ? 22 : 30 + open * 8;
    return (
      <g>
        <ellipse cx={cx} cy={cy + h / 3} rx={w} ry={h / 2 + 4} fill="#5a1a24" stroke={INK} strokeWidth={6} />
        {h > 18 && <ellipse cx={cx} cy={cy + h / 3 + h / 4} rx={w * 0.55} ry={h / 6} fill="#ef7b8c" />}
      </g>
    );
  }
  const d = {
    smile: `M${cx - 30},${cy} Q${cx},${cy + 26} ${cx + 30},${cy}`,
    grin: `M${cx - 38},${cy - 4} Q${cx},${cy + 40} ${cx + 38},${cy - 4} Z`,
    smirk: `M${cx - 26},${cy + 6} Q${cx + 6},${cy + 18} ${cx + 32},${cy - 8}`,
    frown: `M${cx - 28},${cy + 14} Q${cx},${cy - 8} ${cx + 28},${cy + 14}`,
    flat: `M${cx - 22},${cy + 6} L${cx + 22},${cy + 6}`,
    o: "",
  }[kind];
  return <path d={d} stroke={INK} strokeWidth={7} fill={kind === "grin" ? "#5a1a24" : "none"} strokeLinecap="round" strokeLinejoin="round" />;
};

export const Guy2D: React.FC<{
  pose: Pose;
  t: number; // seconds (drives blink, bob, walk cycle, wave)
  mouth: number; // 0..1 lip-sync
  coat?: string;
  flip?: boolean;
  style?: React.CSSProperties;
}> = ({ pose, t, mouth, coat = "#c8352e", flip, style }) => {
  const f = FACES[pose] ?? FACES.idle;
  const walking = pose === "walk";
  const bob = walking ? Math.abs(Math.sin(t * 9)) * -10 : Math.sin(t * 2.2) * 4;
  const blink = (t % 3.3) < 0.12 ? Math.sin(((t % 3.3) / 0.12) * Math.PI) : 0;
  const swing = walking ? Math.sin(t * 9) : 0;
  let [lh, rh] = HANDS[pose] ?? HANDS.idle;
  if (walking) {
    lh = [lh[0] + swing * 30, lh[1]];
    rh = [rh[0] - swing * 30, rh[1]];
  }
  if (pose === "wave") rh = [rh[0] + Math.sin(t * 10) * 22, rh[1]];
  if (pose === "cheer") {
    lh = [lh[0], lh[1] + Math.sin(t * 8) * 10];
    rh = [rh[0], rh[1] + Math.cos(t * 8) * 10];
  }
  const legL: Pt = [168 + swing * 26, 680];
  const legR: Pt = [232 - swing * 26, 680];
  const lid = pose === "point" || pose === "think" ? 0.35 : pose === "sad" ? 0.25 : 0;
  return (
    <svg viewBox="0 0 400 700" style={{ overflow: "visible", ...style }}>
      {/* ground shadow */}
      <ellipse cx={200} cy={690} rx={95} ry={16} fill="rgba(0,0,0,0.28)" />
      <g transform={`${flip ? "translate(400 0) scale(-1 1)" : ""}`}>
        {/* legs + shoes */}
        {([[[175, 540], legL, -1], [[225, 540], legR, 1]] as [Pt, Pt, number][]).map(([a, b, s], i) => (
          <g key={i}>
            <path d={`M${a[0]},${a[1]} L${b[0]},${b[1]}`} stroke={INK} strokeWidth={12} strokeLinecap="round" />
            <ellipse cx={b[0] + s * 14} cy={b[1] + 4} rx={28} ry={13} fill={INK} />
          </g>
        ))}
        <g transform={`translate(0 ${bob})`}>
          {/* body: coat sack */}
          <path d="M150,318 Q200,300 250,318 L282,540 Q200,566 118,540 Z" fill={coat} stroke={INK} strokeWidth={9}
            strokeLinejoin="round" />
          <path d="M200,322 L200,548" stroke={INK} strokeWidth={4} opacity={0.5} />
          {[400, 460].map((y) => <circle key={y} cx={214} cy={y} r={6} fill="#f2c14e" stroke={INK} strokeWidth={3} />)}
          <Arm from={SHOULDER[0]} to={lh} side={-1} />
          <Arm from={SHOULDER[1]} to={rh} side={1} />
          {/* head */}
          <g transform={pose === "sad" ? "rotate(-4 200 300)" : pose === "think" ? "rotate(5 200 300)" : ""}>
            <circle cx={200} cy={190} r={128} fill={SKIN} stroke={INK} strokeWidth={9} />
            {/* hair */}
            <path d="M80,160 Q92,52 200,48 Q312,52 322,160 Q300,112 248,104 Q226,128 196,110 Q150,98 118,120 Q92,134 80,160 Z"
              fill={HAIR} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
            {/* cheeks */}
            <ellipse cx={128} cy={232} rx={20} ry={12} fill="#ff9aa8" opacity={0.55} />
            <ellipse cx={272} cy={232} rx={20} ry={12} fill="#ff9aa8" opacity={0.55} />
            {/* brows */}
            {([[160, f.brow[0]], [240, f.brow[1]]] as [number, number][]).map(([x, a], i) => (
              <path key={i} d={`M${x - 26},${150 + f.browY} L${x + 26},${150 + f.browY}`} stroke={INK} strokeWidth={11}
                strokeLinecap="round" transform={`rotate(${a * 57} ${x} ${150 + f.browY})`} />
            ))}
            <Eye cx={160} cy={192} s={f.eye} look={f.look} blink={blink} lid={lid} />
            <Eye cx={240} cy={192} s={f.eye} look={f.look} blink={blink} lid={lid} />
            <Mouth kind={f.mouth} open={mouth} />
          </g>
        </g>
      </g>
    </svg>
  );
};
