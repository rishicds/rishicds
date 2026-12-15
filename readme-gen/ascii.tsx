/**
 * ASCII-art README cards. Everything is computed here in Node (plasma fields,
 * a ray-free 3D torus knot, little per-project animations), baked into SVG
 * frames and played back with CSS keyframes, so it animates inside GitHub's
 * <img> tags with zero JS.
 */
import React from "react";
import type { GitHubData } from "./github";
import { streaks } from "./github";

export const W = 800;
export const C = {
  bg: "#0a0a0a", panel: "#0e0e0e", line: "#232323", faint: "#1e1e1e", dim: "#5e5e5e",
  gray: "#8f8f8f", light: "#d0d0d0", white: "#f2f2f2", red: "#e63946", deep: "#8a1020", ember: "#4a0c14",
};
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', 'DejaVu Sans Mono', monospace`;

const baseCss = `
  text { font-family: ${MONO}; white-space: pre; }
  .fade-up { opacity: 0; animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) forwards; }
  .fade { opacity: 0; animation: fade .6s ease forwards; }
  .blink { animation: blink 1s steps(1) infinite; }
  .once { opacity: 0; animation-name: once; animation-timing-function: step-end; }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  @keyframes fade { to { opacity: 1; } }
  @keyframes blink { 50% { opacity: 0; } }
  @keyframes once { 0%, 100% { opacity: 1; } }
`;
const d = (s: number): React.CSSProperties => ({ animationDelay: `${s.toFixed(3)}s` });

export function Svg({ h, css = "", title, children }: { h: number; css?: string; title: string; children: React.ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={W} height={h} viewBox={`0 0 ${W} ${h}`} role="img" aria-label={title}>
      <title>{title}</title>
      <style dangerouslySetInnerHTML={{ __html: baseCss + css }} />
      {children}
    </svg>
  );
}

// ─── frame machinery ─────────────────────────────────────────────────────
let uid = 0;
/** n looping frames, each visible for dur/n seconds. Returns css + per-frame props. */
function frameAnim(n: number, dur: number) {
  const id = `f${uid++}`;
  // visibility (not opacity): hidden frames are skipped entirely when painting
  const css = `
    .${id} { visibility: hidden; animation: ${id} ${dur}s step-end infinite; }
    @keyframes ${id} { 0% { visibility: visible; } ${(100 / n).toFixed(4)}% { visibility: hidden; } 100% { visibility: hidden; } }
    @media (prefers-reduced-motion: reduce) { .${id} { animation: none; } .${id}.k0 { visibility: visible; } }
  `;
  const props = (i: number) => ({ className: `${id} k${i}`, style: { animationDelay: `${(i * dur / n - dur).toFixed(3)}s` } });
  return { css, props };
}

/**
 * A whole char grid as ONE <text> with a <tspan> per row. Font size is derived from the
 * cell width (monospace advance ≈ 0.6em), so no per-glyph textLength fitting is needed,
 * which keeps repaints cheap.
 */
function Rows({ rows, x, y, cw, lh, fill, weight }: {
  rows: string[]; x: number; y: number; cw: number; lh: number; size?: number; fill: string; weight?: number;
}) {
  const kept = rows.map((r, i) => [r.trimEnd(), i] as const).filter(([r]) => r.trim());
  if (!kept.length) return null;
  return (
    <text x={x} y={y} fontSize={(cw / 0.6).toFixed(2)} fill={fill} fontWeight={weight} xmlSpace="preserve">
      {kept.map(([r, i]) => <tspan key={i} x={x} y={(y + i * lh).toFixed(1)}>{r}</tspan>)}
    </text>
  );
}

/** Split a char grid into colour layers (other chars become spaces) so each layer is one fill. */
function layers(grid: string[], pick: (ch: string) => number, n: number): string[][] {
  const out = Array.from({ length: n }, () => grid.map((row) => row.split("").map(() => " ")));
  grid.forEach((row, r) => row.split("").forEach((ch, c) => {
    if (ch === " ") return;
    const k = pick(ch);
    if (k >= 0) out[k][r][c] = ch;
  }));
  return out.map((l) => l.map((row) => row.join("")));
}

function Typed({ x, y, text, size, fill, start, dur, bg = C.bg, weight = 400 }: {
  x: number; y: number; text: string; size: number; fill: string; start: number; dur: number; bg?: string; weight?: number;
}) {
  const id = `t${uid++}`;
  const width = text.length * size * 0.62 + 8;
  return (
    <g>
      <style dangerouslySetInnerHTML={{ __html: `@keyframes ${id} { to { transform: translateX(${width}px); } } @keyframes ${id}o { to { opacity: 0; } }` }} />
      <text x={x} y={y} fontSize={size} fill={fill} fontWeight={weight} xmlSpace="preserve">{text}</text>
      <g style={{ animation: `${id} ${dur}s steps(${text.length}) ${start}s forwards` }}>
        <rect style={{ animation: `${id}o .01s linear ${start + dur}s forwards` }} x={x - 2} y={y - size} width={width + 4} height={size * 1.4} fill={bg} />
        <rect className="blink" x={x} y={y - size * 0.82} width={size * 0.55} height={size * 0.95} fill={C.red} />
      </g>
    </g>
  );
}

// seeded rng so renders are reproducible (no churn in git diffs)
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

// ─── HERO: plasma field + block-letter name ──────────────────────────────
const GLYPHS: Record<string, string[]> = {
  R: ["█████ ", "██  ██", "█████ ", "██ ██ ", "██  ██"],
  I: ["██", "██", "██", "██", "██"],
  S: [" █████", "██    ", " ████ ", "    ██", "█████ "],
  H: ["██  ██", "██  ██", "██████", "██  ██", "██  ██"],
  P: ["█████ ", "██  ██", "█████ ", "██    ", "██    "],
  A: [" ████ ", "██  ██", "██████", "██  ██", "██  ██"],
  U: ["██  ██", "██  ██", "██  ██", "██  ██", " ████ "],
  L: ["██    ", "██    ", "██    ", "██    ", "██████"],
  " ": ["   ", "   ", "   ", "   ", "   "],
};
function bitmap(word: string) {
  const rows = ["", "", "", "", ""];
  word.split("").forEach((ch, i) => {
    for (let r = 0; r < 5; r++) rows[r] += GLYPHS[ch][r] + (i < word.length - 1 ? " " : "");
  });
  return rows;
}

export function Hero() {
  const H = 440;
  const cols = 96, rows = 29;
  const cw = (W - 24) / cols, lh = (H - 16) / rows, size = 11;
  const n = 45, dur = 3;
  const fa = frameAnim(n, dur);
  const nameRow = 11.5, nameCol = cols / 2;

  // plasma: sum of periodic waves, cleared around the name with a gaussian
  const ramp = " .·:-=+*#";
  const frames: string[][] = [];
  for (let f = 0; f < n; f++) {
    const t = (2 * Math.PI * f) / n;
    const grid: string[] = [];
    for (let y = 0; y < rows; y++) {
      let line = "";
      for (let x = 0; x < cols; x++) {
        let v = Math.sin(x * 0.085 + t) + Math.sin(y * 0.24 - t) + Math.sin(x * 0.05 + y * 0.13 + t)
          + Math.sin(Math.hypot(x - cols / 2, (y - rows / 2) * 2.1) * 0.13 - 2 * t);
        v -= 4.2 * Math.exp(-(((x - nameCol) / 38) ** 4) - (((y - nameRow - 2.5) / 7) ** 4));
        const k = Math.floor(((v + 0.4) / 4.2) * ramp.length);
        line += k <= 0 ? " " : ramp[Math.min(k, ramp.length - 1)];
      }
      grid.push(line);
    }
    frames.push(grid);
  }
  const pick = (ch: string) => ("*#".includes(ch) ? 2 : "-=+".includes(ch) ? 1 : 0);
  const fills = ["#2b2b2b", "#454545", "#a3202f"];

  // name as solid character cells, preceded by a scramble of random glyphs
  const bm = bitmap("RISHI PAUL");
  const ncw = 10.4, nlh = 17;
  const nx = (W - bm[0].length * ncw) / 2, ny = 118;
  const cells: [number, number][] = [];
  bm.forEach((row, r) => row.split("").forEach((ch, c) => ch === "█" && cells.push([c, r])));
  const rand = rng(42);
  const noise = "#@$%&*+=?/\\|<>{}[]~^";
  const scrambles = 7, sdt = 0.14;
  const cellPath = (dx: number, dy: number) =>
    cells.map(([c, r]) => `M${(nx + c * ncw + dx).toFixed(1)} ${(ny + r * nlh + dy).toFixed(1)}h${(ncw - 1.5).toFixed(1)}v${nlh - 2}h-${(ncw - 1.5).toFixed(1)}z`).join("");

  const css = fa.css + `
    .glitch { opacity: 0; animation: glitch 5s steps(1) 2.6s infinite; }
    @keyframes glitch {
      0%, 88%, 100% { opacity: 0; transform: none; }
      89% { opacity: 1; transform: translate(-6px, 0); clip-path: inset(0 0 62% 0); }
      91% { opacity: 1; transform: translate(7px, 0); clip-path: inset(58% 0 8% 0); }
      93% { opacity: 1; transform: translate(-3px, 0); clip-path: inset(30% 0 42% 0); }
      95% { opacity: 0; }
    }
  `;

  return (
    <Svg h={H} css={css} title="Rishi Paul, creative developer">
      <defs><clipPath id="hf"><rect x="1" y="1" width={W - 2} height={H - 2} rx="14" /></clipPath></defs>
      <g clipPath="url(#hf)">
        <rect width={W} height={H} fill={C.bg} />
        {frames.map((grid, i) => (
          <g key={i} {...fa.props(i)}>
            {layers(grid, pick, 3).map((l, k) => <Rows key={k} rows={l} x={12} y={14 + lh * 0.75} cw={cw} lh={lh} size={size} fill={fills[k]} />)}
          </g>
        ))}

        <rect x="16" y="18" width="200" height="24" rx="4" fill={C.bg} />
        <rect x={W - 80} y="18" width="64" height="24" rx="4" fill={C.bg} />
        <rect x="16" y={H - 38} width="380" height="26" rx="4" fill={C.bg} />
        <text x="24" y="34" fontSize="13" fill={C.dim}><tspan fill={C.red}>rishi@kolkata</tspan>:~$ ./hello.sh</text>
        <text x={W - 24} y="34" fontSize="13" fill={C.dim} textAnchor="end">[ v3 ]</text>

        {/* scramble frames: random glyphs in the name's cells, one packed grid per frame */}
        {Array.from({ length: scrambles }, (_, s) => {
          const lit = bm.map((row) => row.split("").map(() => " "));
          const hot = bm.map((row) => row.split("").map(() => " "));
          for (const [c, r] of cells) {
            if (rand() >= 0.55 + s * 0.06) continue;
            const ch = noise[Math.floor(rand() * noise.length)];
            (rand() < 0.25 ? hot : lit)[r][c] = ch;
          }
          return (
            <g key={s} className="once" style={{ animationDelay: `${0.3 + s * sdt}s`, animationDuration: `${sdt}s` }}>
              <Rows rows={lit.map((x) => x.join(""))} x={nx} y={ny + nlh * 0.78} cw={ncw} lh={nlh} fill={C.light} weight={700} />
              <Rows rows={hot.map((x) => x.join(""))} x={nx} y={ny + nlh * 0.78} cw={ncw} lh={nlh} fill={C.red} weight={700} />
            </g>
          );
        })}
        {/* solid name: every cell as a subpath of one <path> per colour */}
        <g className="fade" style={d(0.3 + scrambles * sdt)}>
          <path d={cellPath(3, 4)} fill={C.deep} />
          <path d={cellPath(0, 0)} fill={C.white} />
        </g>
        <path className="glitch" d={cellPath(0, 0)} fill={C.red} />

        <Typed x={nx} y={ny + 5 * nlh + 52} text="creative developer" size={24} fill={C.white} weight={700} start={1.6} dur={0.9} />
        <text className="fade-up" style={d(2.6)} x={nx} y={ny + 5 * nlh + 88} fontSize="16" fill={C.gray}>
          ai <tspan fill={C.red}>×</tspan> web <tspan fill={C.red}>×</tspan> things that move
        </text>

        <text className="fade" style={d(3)} x="24" y={H - 20} fontSize="12" fill={C.dim}>react → ascii → svg · no javascript was harmed</text>
      </g>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="14" fill="none" stroke={C.line} strokeWidth="2" />
    </Svg>
  );
}

// ─── ABOUT: spinning ascii torus knot ────────────────────────────────────
type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function knotFrames(n: number, cols: number, rows: number) {
  const curve = (u: number): V => { const r = Math.cos(3 * u) + 2; return [r * Math.cos(2 * u), r * Math.sin(2 * u), -Math.sin(3 * u)]; };
  const shade = ".,-~:;=!*#$@";
  const L = norm([0.35, 0.75, -0.6]);
  const out: string[][] = [];
  for (let f = 0; f < n; f++) {
    const a = (2 * Math.PI * f) / n;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const tilt = 0.42 + 0.18 * Math.sin(a);
    const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
    const rot = (p: V): V => {
      let [x, y, z] = p;
      [x, y] = [x * ca - y * sa, x * sa + y * ca]; // spin around the knot's own axis
      [y, z] = [y * ct - z * st, y * st + z * ct]; // tilt towards the viewer
      return [x, y, z];
    };
    const zbuf = Array.from({ length: rows }, () => new Array(cols).fill(0));
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(" "));
    const h = 1e-3;
    for (let u = 0; u < 2 * Math.PI; u += 0.005) {
      const p = curve(u), p1 = curve(u + h), p0 = curve(u - h);
      const T = norm(sub(p1, p0));
      const acc = sub(sub(p1, p), sub(p, p0));
      const N = norm(sub(acc, T.map((t) => t * dot(acc, T)) as V));
      const B = cross(T, N);
      for (let v = 0; v < 2 * Math.PI; v += 0.14) {
        const nrm: V = [N[0] * Math.cos(v) + B[0] * Math.sin(v), N[1] * Math.cos(v) + B[1] * Math.sin(v), N[2] * Math.cos(v) + B[2] * Math.sin(v)];
        const P = rot([p[0] + 0.5 * nrm[0], p[1] + 0.5 * nrm[1], p[2] + 0.5 * nrm[2]]);
        const nr = rot(nrm);
        const ooz = 1 / (P[2] + 12);
        const xp = Math.round(cols / 2 + 64 * ooz * P[0]);
        const yp = Math.round(rows / 2 - 28 * ooz * P[1]);
        if (xp < 0 || xp >= cols || yp < 0 || yp >= rows || ooz <= zbuf[yp][xp]) continue;
        zbuf[yp][xp] = ooz;
        const lum = Math.max(0, dot(nr, L));
        grid[yp][xp] = shade[Math.min(shade.length - 1, Math.floor(lum * shade.length))];
      }
    }
    out.push(grid.map((r) => r.join("")));
  }
  return out;
}

export function About() {
  const H = 420;
  const cols = 42, rows = 24, size = 13, cw = 7.9, lh = 14.6;
  const n = 96, dur = 4;
  const fa = frameAnim(n, dur);
  const frames = knotFrames(n, cols, rows);
  const pick = (ch: string) => ("*#$@".includes(ch) ? 2 : ":;=!".includes(ch) ? 1 : 0);
  const fills = ["#4a4a4a", C.light, C.red];
  const kx = 30, ky = 38;

  const tx = 400;
  const lines: [string, string, number][] = [
    ["// about.md", C.dim, 16],
    ["i build things that", C.white, 22],
    ["feel alive.", C.white, 22],
    ["", "", 0],
    ["agents that think,", C.light, 18],
    ["interfaces that move,", C.light, 18],
    ["apps that answer back.", C.light, 18],
    ["", "", 0],
    ["prev ── mercari, tokyo", C.gray, 15],
    ["home ── kolkata, india", C.gray, 15],
  ];
  let y = 78;
  return (
    <Svg h={H} css={fa.css} title="About Rishi: builds things that feel alive. Agents that think, interfaces that move, apps that answer back.">
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="14" fill={C.panel} stroke={C.line} strokeWidth="2" />
      {frames.map((grid, i) => (
        <g key={i} {...fa.props(i)}>
          {layers(grid, pick, 3).map((l, k) => <Rows key={k} rows={l} x={kx} y={ky + lh} cw={cw} lh={lh} size={size} fill={fills[k]} weight={k === 2 ? 700 : 400} />)}
        </g>
      ))}
      <text x={kx + (cols * cw) / 2} y={H - 22} fontSize="11.5" fill={C.dim} textAnchor="middle">torus knot (2,3) · {n} frames · 0 lines of js</text>
      <line x1={tx - 30} y1="40" x2={tx - 30} y2={H - 40} stroke={C.faint} strokeWidth="2" />
      {lines.map(([t, fill, size], i) => {
        const yy = y;
        y += size ? size * 1.55 : 14;
        return t ? (
          <text key={i} className="fade-up" style={d(0.2 + i * 0.12)} x={tx} y={yy} fontSize={size} fill={fill}
            fontWeight={size >= 22 ? 700 : 400} xmlSpace="preserve">
            {t.includes("──") ? <>{t.split("──")[0]}<tspan fill={C.red}>──</tspan>{t.split("──")[1]}</> : t}
          </text>
        ) : null;
      })}
    </Svg>
  );
}

// ─── WORKS: ascii-framed cards with a mini animation each ────────────────
const MC = 20, MR = 8; // mini canvas
function blank() { return Array.from({ length: MR }, () => new Array(MC).fill(" ")); }
function line(g: string[][], x0: number, y0: number, x1: number, y1: number) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  const ch = y0 === y1 ? "-" : x0 === x1 ? "|" : (x1 - x0) * (y1 - y0) > 0 ? "\\" : "/";
  for (let s = 1; s < steps; s++) {
    const x = Math.round(x0 + ((x1 - x0) * s) / steps), y = Math.round(y0 + ((y1 - y0) * s) / steps);
    if (g[y]?.[x] === " ") g[y][x] = ch;
  }
}

function trustFrames(n: number) {
  const nodes: [number, number][] = [[2, 1], [9, 0], [16, 1], [5, 4], [13, 4], [1, 7], [9, 7], [18, 6]];
  const edges = [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [3, 4], [3, 5], [3, 6], [4, 6], [4, 7], [6, 7]];
  return Array.from({ length: n }, (_, f) => {
    const g = blank();
    for (const [a, b] of edges) line(g, nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1]);
    const lit = Math.min(nodes.length, Math.floor((f / (n * 0.7)) * nodes.length));
    nodes.forEach(([x, y], i) => (g[y][x] = i < lit ? "@" : "o"));
    return g.map((r) => r.join(""));
  });
}
function traceFrames(n: number) {
  const ramp = "@#*+=-:. ";
  const pos = (t: number) => [Math.round(9.5 + 9 * Math.sin(3 * t)), Math.round(3.5 + 3.4 * Math.sin(2 * t + 0.6))];
  return Array.from({ length: n }, (_, f) => {
    const g = blank();
    for (let k = 0; k < 64; k++) { const [x, y] = pos((2 * Math.PI * k) / 64); g[y][x] = "."; }
    for (let k = 22; k >= 0; k--) {
      const [x, y] = pos((2 * Math.PI * (f - k * 0.25)) / n);
      const ch = ramp[Math.min(ramp.length - 2, Math.floor(k / 2.8))];
      if (ch !== " ") g[y][x] = ch;
    }
    return g.map((r) => r.join(""));
  });
}
function waveFrames(n: number) {
  return Array.from({ length: n }, (_, f) => {
    const g = blank();
    const ph = (2 * Math.PI * f) / n;
    for (let c = 0; c < MC; c++) g[4][c] = "-";
    for (let c = 0; c < MC; c++) {
      const s = 0.75 * Math.sin(c * 0.42 - ph) + 0.25 * Math.sin(c * 1.05 - 2 * ph);
      const r = Math.max(0, Math.min(MR - 1, Math.round(4 - s * 3.6)));
      for (let k = Math.min(r, 4) + 1; k < Math.max(r, 4); k++) g[k][c] = ":";
      g[r][c] = s >= 0 ? "*" : "o";
    }
    return g.map((row) => row.join(""));
  });
}

type Work = { idx: string; name: string; tag: string; body: string[]; stack: string; cta: string; anim: (n: number) => string[][]; hot: string };
export const works: Record<string, Work> = {
  trustgraph: {
    idx: "01", name: "trustgraph", tag: "proof, not promises.", anim: trustFrames, hot: "@",
    body: ["your real work from github, stack overflow,", "devpost & devfolio, graphed into one trust score."],
    stack: "go · next.js · mongodb · stripe", cta: "[ visit ↗ ]",
  },
  opentrace: {
    idx: "02", name: "open trace", tag: "watch the cursor, learn the human.", anim: traceFrames, hot: "@#*",
    body: ["a tiny tracker → session replays, rage-click", "heatmaps and a live event stream."],
    stack: "node · socket.io · mongodb · react", cta: "[ visit ↗ ]",
  },
  perception: {
    idx: "03", name: "perception", tag: "what the internet feels about you.", anim: waveFrames, hot: "*",
    body: ["agentic scrapers turn the noise into live sentiment,", "and genie, an ai analyst, explains it in plain english."],
    stack: "next.js · go · python · pgvector · aws", cta: "[ read ↗ ]",
  },
};

export function WorkCard({ w }: { w: Work }) {
  const H = 232;
  const n = 60, dur = 3;
  const fa = frameAnim(n, dur);
  const frames = w.anim(n);
  const size = 14, cw = 8.4, lh = 18;
  const bcw = 9.6, inner = Math.floor((W - 40) / bcw) - 2;
  const title = `─[ ${w.idx} ]─ ${w.name} `;
  const top = "┌" + title + "─".repeat(inner - title.length) + "┐";
  const bottom = "└" + "─".repeat(inner) + "┘";
  const rowsN = 10, blh = (H - 44) / (rowsN + 1);
  const bx = 20, by = 30;
  const tx = 236;
  return (
    <Svg h={H} css={fa.css} title={`${w.name}: ${w.tag}`}>
      <rect x="0" y="0" width={W} height={H} rx="14" fill={C.bg} />
      <g fontSize="16">
        <text x={bx} y={by} fontSize="16" fill={C.dim} textLength={(top.length * bcw).toFixed(1)} lengthAdjust="spacing" xmlSpace="preserve">{top}</text>
        <text x={bx + 2 * bcw} y={by} fontSize="16" fill={C.red} fontWeight="700" xmlSpace="preserve">{`[ ${w.idx} ]`}</text>
        {Array.from({ length: rowsN }, (_, i) => (
          <g key={i}>
            <text x={bx} y={by + (i + 1) * blh} fontSize="16" fill={C.dim}>│</text>
            <text x={bx + (inner + 1) * bcw} y={by + (i + 1) * blh} fontSize="16" fill={C.dim}>│</text>
          </g>
        ))}
        <text x={bx} y={by + (rowsN + 1) * blh} fontSize="16" fill={C.dim} textLength={(bottom.length * bcw).toFixed(1)} lengthAdjust="spacing" xmlSpace="preserve">{bottom}</text>
      </g>

      {frames.map((g, i) => (
        <g key={i} {...fa.props(i)}>
          {layers(g, (ch) => (w.hot.includes(ch) ? 1 : 0), 2).map((l, k) => (
            <Rows key={k} rows={l} x={44} y={68} cw={cw} lh={lh} size={size} fill={k ? C.red : C.gray} weight={k ? 700 : 400} />
          ))}
        </g>
      ))}

      <g className="fade-up">
        <text x={tx} y="76" fontSize="30" fontWeight="800" fill={C.white}>{w.name}</text>
        <text x={tx} y="104" fontSize="16" fill={C.red}>{w.tag}</text>
      </g>
      <g className="fade-up" style={d(0.2)}>
        {w.body.map((b, i) => <text key={i} x={tx} y={138 + i * 22} fontSize="15" fill={C.light}>{b}</text>)}
      </g>
      <g className="fade-up" style={d(0.4)}>
        <text x={tx} y="194" fontSize="13" fill={C.dim}>{w.stack}</text>
        <text x={W - 44} y="194" fontSize="15" fontWeight="700" fill={C.red} textAnchor="end">{w.cta}</text>
      </g>
    </Svg>
  );
}

// ─── ACTIVITY: github heatmap drawn in characters ────────────────────────
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export function Activity({ g }: { g: GitHubData }) {
  const { current, longest } = streaks(g.days);
  const first = new Date(g.days[0].date + "T00:00:00Z").getUTCDay();
  const cols = Math.ceil((g.days.length + first) / 7);
  const gx = 36, gy = 124, pitch = (W - gx * 2) / cols, lh = 19;
  const nz = g.days.map((x) => x.count).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p: number) => nz[Math.floor(p * (nz.length - 1))] ?? 1;
  const level = (c: number) => (c === 0 ? 0 : c <= q(0.25) ? 1 : c <= q(0.5) ? 2 : c <= q(0.8) ? 3 : 4);
  const CH = ["·", ":", "+", "*", "#"];
  const FILL = ["#2a2a2a", "#6e2a33", "#a3202f", "#d42a3c", "#ff5566"];
  const ly = gy + 7 * lh + 40;
  const langs = g.langs.slice(0, 4);
  const H = ly + langs.length * 26 + 40;
  const fmt = (x: number) => x.toLocaleString("en-US");
  const css = `
    .col { opacity: 0; animation: fade .2s ease forwards; }
    .sweep { animation: sweep 6s steps(${cols}) infinite 2.5s; opacity: 0; }
    @keyframes sweep { 0% { transform: translateX(0); opacity: 0; } 4% { opacity: 1; } 96% { opacity: 1; } 100% { transform: translateX(${W - gx * 2}px); opacity: 0; } }
    .bar { transform-box: fill-box; transform-origin: left; transform: scaleX(0); animation: grow 1s cubic-bezier(.2,.7,.2,1) forwards; }
    @keyframes grow { to { transform: scaleX(1); } }
  `;

  const colsEls: React.ReactNode[] = [];
  const months: React.ReactNode[] = [];
  let lastM = -1;
  for (let c = 0; c < cols; c++) {
    const cells: React.ReactNode[] = [];
    for (let r = 0; r < 7; r++) {
      const i = c * 7 + r - first;
      if (i < 0 || i >= g.days.length) continue;
      const lv = level(g.days[i].count);
      cells.push(<text key={r} x={gx + c * pitch + pitch / 2} y={gy + r * lh} fontSize="15" fontWeight={lv > 2 ? 700 : 400} fill={FILL[lv]} textAnchor="middle">{CH[lv]}</text>);
      const m = new Date(g.days[i].date + "T00:00:00Z").getUTCMonth();
      if (cells.length === 1 && m !== lastM && c < cols - 2) {
        months.push(<text key={c} x={gx + c * pitch} y={gy - 24} fontSize="12" fill={C.dim}>{MONTHS[m]}</text>);
        lastM = m;
      }
    }
    colsEls.push(<g key={c} className="col" style={d(0.5 + c * 0.03)}>{cells}</g>);
  }

  return (
    <Svg h={H} css={css} title={`GitHub activity: ${fmt(g.total)} contributions in the past year, ${current}-day current streak, ${longest}-day best`}>
      <defs>
        <linearGradient id="sw" x1="0" x2="1"><stop offset="0" stopColor={C.red} stopOpacity="0" /><stop offset="1" stopColor={C.red} stopOpacity=".28" /></linearGradient>
      </defs>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="14" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <text className="fade-up" x={gx} y="42" fontSize="15" fill={C.dim} xmlSpace="preserve"><tspan fill={C.red}>$</tspan> git activity --since "1 year ago"</text>
      <text className="fade-up" style={d(0.25)} x={gx} y="70" fontSize="17" fill={C.gray} xmlSpace="preserve">
        <tspan fill={C.white} fontWeight="700">{fmt(g.total)}</tspan> contributions  <tspan fill={C.red}>·</tspan>  <tspan fill={C.white} fontWeight="700">{current}d</tspan> streak  <tspan fill={C.red}>·</tspan>  <tspan fill={C.white} fontWeight="700">{longest}d</tspan> best
      </text>
      {months}
      {colsEls}
      <rect className="sweep" x={gx - 28} y={gy - 16} width="28" height={7 * lh + 2} fill="url(#sw)" />

      {langs.map((l, i) => {
        const y = ly + i * 26;
        const cells = 32;
        const on = Math.max(1, Math.round((l.pct / 100) * cells));
        const bx = gx + 150, bcw = 11;
        return (
          <g key={l.name} className="fade-up" style={d(1.6 + i * 0.12)}>
            <text x={gx} y={y} fontSize="14" fill={C.light}>{l.name.toLowerCase()}</text>
            <text x={bx} y={y} fontSize="14" fill="#262626" textLength={(cells * bcw).toFixed(1)} lengthAdjust="spacing" xmlSpace="preserve">{"░".repeat(cells)}</text>
            <text className="bar" style={d(1.8 + i * 0.12)} x={bx} y={y} fontSize="14" fill={i === 0 ? C.red : i === 1 ? C.deep : C.gray}
              textLength={(on * bcw).toFixed(1)} lengthAdjust="spacing" xmlSpace="preserve">{"█".repeat(on)}</text>
            <text x={W - gx} y={y} fontSize="14" fill={C.gray} textAnchor="end">{l.pct.toFixed(0)}%</text>
          </g>
        );
      })}
      <text x={W - gx} y="42" fontSize="12" fill={C.dim} textAnchor="end">synced {g.updated}</text>
    </Svg>
  );
}

// ─── FOOTER: ascii sea + say hi ──────────────────────────────────────────
export function Footer() {
  const H = 200;
  const cols = 96, rows = 7, cw = (W - 24) / cols, lh = 15;
  const n = 60, dur = 3;
  const fa = frameAnim(n, dur);
  const frames = Array.from({ length: n }, (_, f) => {
    const ph = (2 * Math.PI * f) / n;
    const grid: string[] = [];
    for (let r = 0; r < rows; r++) {
      let s = "";
      for (let c = 0; c < cols; c++) {
        const top = 2.6 + 1.5 * Math.sin(c * 0.16 - ph) + 0.6 * Math.sin(c * 0.41 + 2 * ph);
        const dd = r - top;
        s += dd < -0.5 ? " " : dd < 0.5 ? "~" : dd < 1.6 ? "-" : (c + r) % 3 === 0 ? "." : " ";
      }
      grid.push(s);
    }
    return grid;
  });
  return (
    <Svg h={H} css={fa.css} title="Got something weird to build? Say hi.">
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="14" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <text className="fade-up" x={W / 2} y="46" fontSize="16" fill={C.gray} textAnchor="middle">got something weird to build?</text>
      <g className="fade-up" style={d(0.2)}>
        <text x={W / 2} y="86" fontSize="26" fontWeight="800" fill={C.white} textAnchor="middle" xmlSpace="preserve">
          <tspan fill={C.red}>[</tspan> say hi ↗ <tspan fill={C.red}>]</tspan>
        </text>
      </g>
      {frames.map((g, i) => (
        <g key={i} {...fa.props(i)}>
          {layers(g, (ch) => (ch === "~" ? 1 : 0), 2).map((l, k) => (
            <Rows key={k} rows={l} x={12} y={H - rows * lh - 2} cw={cw} lh={lh} size={13} fill={k ? C.red : "#3a3a3a"} weight={k ? 700 : 400} />
          ))}
        </g>
      ))}
    </Svg>
  );
}
