#!/usr/bin/env node
/* MeyGOD 3D sigil — front-facing, transparent, with glow/bloom + extruded depth.
   Pure @napi-rs/canvas, no dev server, like map.js / back-render.js.
   Usage: node sigil-3d.js [--out=assets/sigil-3d.png] [--size=3000]
   Output: transparent PNG, big enough to scale for flyer front.
*/

const { createCanvas, Path2D } = require("@napi-rs/canvas");
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const value = (n, d) => {
  const a = args.find((x) => x.startsWith(`--${n}=`));
  return a ? a.slice(n.length + 3) : d;
};
const SIZE = parseInt(value("size", "3000"), 10);
const OUT = path.resolve(value("out", path.join(__dirname, "assets", "sigil-3d.png")));

// paths from sigil.js (logo.svg)
const P1 = "m426.49541,20.513477c-2.53292,0.177108-4.81223,1.601364-6.0818,3.800284l-52.93268,91.681229-39.703,68.76789c-2.93967,5.09188,0.73505,11.45661,6.61458,11.45667h105.86485,79.40601c5.87953,-0.00006,9.55425,-6.36479,6.61458,-11.45667l-52.93217-91.681223-39.703-68.767896c-1.46009-2.528918-4.23433-4.003991-7.14737-3.800284z";
const P2 = "m443.77817,127.45559c10.89456,-0.0294,21.77374,0.33291,24.9048,1.10024,18.16066,4.45082,35.71071,13.53969,47.98578,24.85243,8.87021,8.17481,15.22133,14.18661,16.21657,15.34937,2.27217,2.65448,3.21392,6.04251,2.29266,8.24739-0.48701,1.16559-8.37889,9.64325-17.45503,18.75132-6.49799,6.52082-11.77836,9.84655-23.09636,14.5445-2.43619,1.01128-8.55867,3.59204-13.60505,5.73526-5.04636,2.14322-10.71996,4.40195-12.60865,5.0198l-13.80922,3.00538c-3.83618,0.48165-13.15748,0.64819-17.24367,0.30803-7.65437,-0.63718-17.39936,-2.6625-24.94182,-5.1824-14.40438,-4.81246-26.96098,-11.29515-36.43673,-18.81095-2.63565,-2.09048-13.55541,-12.206-19.18402,-17.77121-2.76668,-2.73554-4.34874,-5.49272-4.61149,-8.03873-0.231,-2.2383,0.26498,-3.06562,3.73616,-6.23205,1.59134,-1.45165,4.70534,-4.84775,6.91952,-7.54642,6.74191,-8.21714,9.10658,-10.11388,20.73231,-16.62942,18.29568,-10.25362,23.48708,-12.53282,35.20639,-15.45595,3.19292,-0.79635,14.10326,-1.21717,24.99785,-1.24659z";
const P3 = "m443.83289,135.23244c-22.51598-0.00004-40.76826,18.25286-40.76821,40.76884-0.00001,22.51597,18.25225,40.76887,40.76821,40.76883,22.51558-0.00053,40.76824-18.25326,40.76824-40.76883,0.00002-22.51557-18.25266-40.76832-40.76824-40.76884z";

const W = SIZE;
const H = Math.round(SIZE * 1.15); // taller to fit glow
const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");

// transparent bg
ctx.clearRect(0, 0, W, H);

const sigilW = SIZE * 0.85;
const sigilH = sigilW * (155.72475 / 200.56923);
const cx = W / 2;
const cy = H / 2 - sigilH * 0.05; // center slightly up for glow

// --- 3D extrusion + bloom ---
// we simulate the 3D coin's depth by drawing the star side-faces first (dark),
// then the top face with glow, matching the three.js coinOpts (depth 0.55, bevel)

const scale = sigilW / 200.56923;
const depth = Math.round(scale * 4); // extrusion depth in px (front-face perspective)
const layers = depth;

ctx.save();
ctx.translate(cx - sigilW / 2, cy - sigilH / 2);
ctx.scale(scale, scale);
ctx.translate(0, -20);
ctx.translate(-341.95552, -53.816747);

// side faces: draw star triangles offset down-right with darker shade for depth
ctx.save();
for (let i = layers; i > 0; i--) {
  const off = i * 0.9;
  ctx.save();
  ctx.translate(off, off);
  ctx.fillStyle = i % 2 === 0 ? "#3a0a0a" : "#2a0808";
  ctx.globalAlpha = 0.85;
  // top triangle
  ctx.save();
  ctx.translate(15.212189, 33.321951);
  ctx.fill(new Path2D(P1));
  ctx.restore();
  // bottom triangle (flipped)
  ctx.save();
  ctx.transform(1, 0, 0, -1, 15.212195, 311.16649);
  ctx.fill(new Path2D(P1));
  ctx.restore();
  ctx.restore();
}
ctx.restore();

// top face with bloom glow (emulates Bloom intensity 0.9 + emissive #ff0606)
ctx.save();
// outer glow (bloom) — large soft shadow
ctx.shadowColor = "rgba(255,6,6,0.95)";
ctx.shadowBlur = scale * 18;
ctx.fillStyle = "#520808";
ctx.strokeStyle = "rgba(255,6,6,0.25)";
ctx.lineWidth = scale * 0.8;
// we fill the star shape with glow, then fill again without shadow for crisp top
ctx.save();
ctx.translate(15.212189, 33.321951);
ctx.fill(new Path2D(P1));
ctx.restore();
ctx.save();
ctx.transform(1, 0, 0, -1, 15.212195, 311.16649);
ctx.fill(new Path2D(P1));
ctx.restore();
ctx.shadowBlur = 0;
// inner emissive highlight
ctx.fillStyle = "#7a0f0f";
ctx.globalAlpha = 0.9;
ctx.save();
ctx.translate(15.212189, 33.321951);
ctx.fill(new Path2D(P1));
ctx.restore();
ctx.save();
ctx.transform(1, 0, 0, -1, 15.212195, 311.16649);
ctx.fill(new Path2D(P1));
ctx.restore();
ctx.globalAlpha = 1;
ctx.restore();

// eye — white with soft pink glow (emulates three.js emissive #ff8f8f)
ctx.save();
ctx.shadowColor = "rgba(255,143,143,0.65)";
ctx.shadowBlur = scale * 10;
ctx.fillStyle = "#ffffff";
ctx.fill(new Path2D(P2));
ctx.shadowBlur = 0;
ctx.fillStyle = "#ffffff";
ctx.fill(new Path2D(P2));
ctx.restore();

// pupil — pure black, slightly inset for depth
ctx.save();
ctx.fillStyle = "#050505";
ctx.shadowColor = "rgba(0,0,0,0.6)";
ctx.shadowBlur = scale * 3;
ctx.shadowOffsetY = scale * 1.5;
ctx.fill(new Path2D(P3));
ctx.shadowBlur = 0;
ctx.shadowOffsetY = 0;
ctx.fill(new Path2D(P3));
ctx.restore();

ctx.restore(); // end sigil scale/translate

// extra outer bloom halo (post-process bloom radius 0.55) — very soft large glow behind sigil
ctx.save();
ctx.globalAlpha = 0.22;
ctx.shadowColor = "#ff0606";
ctx.shadowBlur = sigilW * 0.18;
ctx.fillStyle = "rgba(255,6,6,0)";
ctx.beginPath();
ctx.ellipse(cx, cy, sigilW * 0.42, sigilH * 0.42, 0, 0, Math.PI * 2);
ctx.fill();
ctx.restore();

// sparkles (like three.js Sparkles 45 count) — small red glints
ctx.save();
const sparkCount = 18;
for (let i = 0; i < sparkCount; i++) {
  const angle = (i / sparkCount) * Math.PI * 2 + (i * 0.37);
  const r = sigilW * (0.32 + (i % 3) * 0.08) * (0.9 + Math.sin(i * 1.9) * 0.1);
  const x = cx + Math.cos(angle) * r;
  const y = cy + Math.sin(angle) * r * 0.85;
  const s = (i % 2 === 0 ? 2.2 : 1.4) * (scale * 0.35);
  ctx.fillStyle = `rgba(255,6,6,${0.45 + (i % 4) * 0.1})`;
  ctx.shadowColor = "#ff0606";
  ctx.shadowBlur = s * 3;
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.fill();
}
ctx.shadowBlur = 0;
ctx.restore();

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, canvas.toBuffer("image/png"));
const kb = (fs.statSync(OUT).size / 1024).toFixed(0);
console.log(`Wrote ${OUT} (${W}x${H}, ${kb} KB, transparent 3D front-facing, bloom + extrusion)`);
