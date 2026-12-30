/**
 * Bento-style README cards: a header, a website pill, one featured project and a
 * two-column grid of illustrated project cards. Each is a standalone SVG with
 * light CSS/SMIL animation, so it plays inside GitHub's <img> tags.
 */
import React from "react";
import type { Live } from "./github";

export const C = {
  page: "#0d0d0d", panel: "#121212", line: "#262626", sub: "#1b1b1b",
  dim: "#6b6b6b", gray: "#9a9a9a", light: "#d4d4d4", white: "#f5f5f5",
  red: "#e63946", deep: "#b3001b", maroon: "#6e0d1a", cream: "#f1ede4", ink: "#151515",
};
const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Roboto, Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace`;

const baseCss = `
  text { font-family: ${SANS}; }
  .mono { font-family: ${MONO}; }
  .up { opacity: 0; animation: up .7s cubic-bezier(.2,.7,.2,1) forwards; }
  .blink { animation: blink 1s steps(1) infinite; }
  @keyframes up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  @keyframes blink { 50% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; opacity: 1 !important; } }
`;
const d = (s: number): React.CSSProperties => ({ animationDelay: `${s.toFixed(2)}s` });

function Svg({ w, h, css = "", title, children }: { w: number; h: number; css?: string; title: string; children: React.ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title}>
      <title>{title}</title>
      <style dangerouslySetInnerHTML={{ __html: baseCss + css }} />
      {children}
    </svg>
  );
}

/** Greedy word wrap by an approximate character budget (sans ≈ 0.5em per char). */
function wrap(text: string, width: number, size: number, maxLines: number) {
  const max = Math.floor(width / (size * 0.5));
  const lines: string[] = [];
  let cur = "";
  for (const word of text.split(" ")) {
    if ((cur + " " + word).trim().length > max) { lines.push(cur); cur = word; } else cur = (cur + " " + word).trim();
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…";
  }
  return lines;
}

const fmt = (n: number) => n.toLocaleString("en-US");
const fmtDate = (iso: string) => {
  const [y, m, dd] = iso.split("-").map(Number);
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${dd}, ${y}`;
};

// ─── header ──────────────────────────────────────────────────────────────
export function Header() {
  const W = 800, H = 300;
  const x0 = 400, gap = 14;
  const cols = Math.floor((W - x0 - 16) / gap), rows = Math.floor((H - 24) / gap);
  const bands = 12;
  const dots: React.ReactNode[][] = Array.from({ length: bands }, () => []);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const x = x0 + c * gap + gap / 2, y = 12 + r * gap + gap / 2;
      const t = c / (cols - 1);
      const wob = 0.75 + 0.25 * Math.sin(r * 0.9 + c * 0.5);
      const rad = 0.3 + 4.6 * t ** 1.4 * wob;
      if (rad < 0.6) continue;
      dots[Math.floor((c / cols) * bands)].push(<circle key={`${c}-${r}`} cx={x} cy={y} r={rad.toFixed(2)} />);
    }
  }
  const css = `
    .band { animation: wave 3.2s ease-in-out infinite; }
    @keyframes wave { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
  `;
  return (
    <Svg w={W} h={H} css={css} title="Rishi Paul: creative developer, AI × full-stack">
      <defs>
        <linearGradient id="fadeL" x1="0" x2="1">
          <stop offset="0" stopColor={C.panel} stopOpacity="1" />
          <stop offset="1" stopColor={C.panel} stopOpacity="0" />
        </linearGradient>
        <clipPath id="hc"><rect x="1" y="1" width={W - 2} height={H - 2} rx="22" /></clipPath>
      </defs>
      <g clipPath="url(#hc)">
        <rect width={W} height={H} fill={C.panel} />
        <g fill={C.white}>
          {dots.map((band, i) => (
            <g key={i} className="band" style={{ animationDelay: `${(i * 0.16 - 3.2).toFixed(2)}s` }} fill={i % 4 === 3 ? C.red : undefined}>{band}</g>
          ))}
        </g>
        <rect x={x0 - 10} y="0" width="200" height={H} fill="url(#fadeL)" />
      </g>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="22" fill="none" stroke={C.line} strokeWidth="2" />
      <g className="up">
        <text x="44" y="64" className="mono" fontSize="13" fill={C.dim} letterSpacing="2">KOLKATA, IN · 22.57°N 88.36°E</text>
        <text x="42" y="138" fontSize="58" fontWeight="800" fill={C.white} letterSpacing="-1.5">Rishi Paul</text>
      </g>
      <g className="up" style={d(0.2)}>
        <text x="44" y="182" fontSize="20" fill={C.light}>Creative developer · AI × full-stack</text>
        <text x="44" y="212" fontSize="17" fill={C.gray}>Agents that think, interfaces that move,</text>
        <text x="44" y="238" fontSize="17" fill={C.gray}>apps that answer back. Ex-Mercari, Tokyo.</text>
      </g>
    </Svg>
  );
}

// ─── website pill ────────────────────────────────────────────────────────
export function Website() {
  const W = 800, H = 92;
  return (
    <Svg w={W} h={H} title="rishipaul.com: visit my website">
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="18" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <circle cx="50" cy="46" r="22" fill={C.sub} stroke={C.line} />
      <g fill="none" stroke={C.light} strokeWidth="1.6">
        <circle cx="50" cy="46" r="10" />
        <ellipse cx="50" cy="46" rx="4.5" ry="10" />
        <line x1="40" y1="46" x2="60" y2="46" />
      </g>
      <text x="88" y="42" fontSize="19" fontWeight="700" fill={C.white}>rishipaul.com</text>
      <text x="88" y="66" fontSize="14" fill={C.gray}>Visit my website</text>
      <g className="up" style={d(0.3)}>
        <rect x={W - 150} y="28" width="118" height="36" rx="18" fill={C.white} />
        <text x={W - 91} y="51" fontSize="14" fontWeight="700" fill={C.ink} textAnchor="middle">Open ↗</text>
      </g>
    </Svg>
  );
}

// ─── shared caption + footer for project cards ───────────────────────────
function Badge({ x, y, label, fill = C.red }: { x: number; y: number; label: string; fill?: string }) {
  return (
    <g>
      <rect x={x} y={y} width="26" height="26" rx="6" fill={fill} />
      <text x={x + 13} y={y + 18} fontSize="11" fontWeight="800" fill={C.white} textAnchor="middle" className="mono">{label}</text>
    </g>
  );
}

// ─── featured: trustgraph ────────────────────────────────────────────────
export function Featured({ live }: { live: Live }) {
  const W = 800, H = 420;
  const r = live.repo["trust-graph"] ?? { stars: 0, forks: 0 };
  const pitch = wrap("Resumes are self-reported. TrustGraph isn't: it pulls real evidence from GitHub, Stack Overflow, Devpost and Devfolio into one verified profile with a transparent trust score.", 400, 21, 5);
  const chips: [string, string, string][] = [["Go", "#fde2e4", C.deep], ["TypeScript", "#ececec", "#333"], ["Next.js", "#ececec", "#333"], ["MongoDB", "#fde2e4", C.deep]];
  const css = `
    .float { animation: float 5s ease-in-out infinite; }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
    .shine { animation: shine 3.5s ease-in-out infinite 1s; }
    @keyframes shine { 0% { transform: translateX(-80px); } 40%, 100% { transform: translateX(260px); } }
  `;
  return (
    <Svg w={W} h={H} css={css} title="TrustGraph: verified developer profiles with a transparent trust score">
      <defs>
        <clipPath id="fi"><rect x="14" y="14" width={W - 28} height="300" rx="16" /></clipPath>
        <clipPath id="btn"><rect x="548" y="208" width="184" height="40" rx="9" /></clipPath>
        <linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ef4a57" /><stop offset="1" stopColor={C.deep} /></linearGradient>
        <linearGradient id="sh" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="22" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <g clipPath="url(#fi)">
        <rect x="14" y="14" width={W - 28} height="300" fill="url(#fg)" />
        <rect x="70" y="58" width="660" height="290" rx="16" fill="#f8d9dc" transform="rotate(-2.2 400 200)" />
        <g className="float">
          <rect x="56" y="50" width="688" height="300" rx="16" fill="#ffffff" />
          {pitch.map((l, i) => (
            <text key={i} className="up" style={d(0.1 + i * 0.08)} x="88" y={104 + i * 32} fontSize="21" fontWeight="600" fill={C.ink}>{l}</text>
          ))}
          <text x="548" y="92" fontSize="12" fill="#8a8a8a">Built with</text>
          {chips.map(([t, bg, fg], i) => {
            const x = 548 + (i % 2) * 94, y = 104 + Math.floor(i / 2) * 38;
            return (
              <g key={t} className="up" style={d(0.4 + i * 0.1)}>
                <rect x={x} y={y} width="88" height="30" rx="7" fill={bg} />
                <text x={x + 44} y={y + 20} fontSize="12.5" fontWeight="700" fill={fg} textAnchor="middle">{t}</text>
              </g>
            );
          })}
          <rect x="548" y="208" width="184" height="40" rx="9" fill={C.ink} />
          <g clipPath="url(#btn)"><rect className="shine" x="548" y="208" width="70" height="40" fill="url(#sh)" /></g>
          <text x="640" y="233" fontSize="14" fontWeight="700" fill={C.white} textAnchor="middle">Visit website</text>
          <text x="548" y="276" fontSize="12.5" fill="#8a8a8a">
            {r.stars > 0 ? <><tspan fill={C.red}>★</tspan> {r.stars} stars</> : <><tspan fill={C.red}>●</tspan> live on vercel</>}
          </text>
        </g>
      </g>
      <Badge x={30} y={338} label="Go" />
      <text x="68" y="358" fontSize="22" fontWeight="800" fill={C.white}>trustgraph</text>
      <text x={W - 32} y="358" fontSize="14" fontWeight="700" fill={C.white} textAnchor="end">⊕ Visit website</text>
      <text x="30" y="392" fontSize="15" fill={C.gray}>Proof, not promises: a verified developer profile with a transparent trust score.</text>
    </Svg>
  );
}

// ─── grid cards ──────────────────────────────────────────────────────────
const GW = 400, GH = 430, IX = 12, IY = 12, IW = GW - 24, IH = 236;

function GridCard({ title, badge, badgeFill, desc, footer, css = "", children, alt }: {
  title: string; badge: string; badgeFill?: string; desc: string; footer: string; css?: string; children: React.ReactNode; alt: string;
}) {
  const lines = wrap(desc, GW - 48, 17, 2);
  const id = title.replace(/\W/g, "");
  return (
    <Svg w={GW} h={GH} css={css} title={alt}>
      <defs><clipPath id={`c${id}`}><rect x={IX} y={IY} width={IW} height={IH} rx="14" /></clipPath></defs>
      <rect x="1" y="1" width={GW - 2} height={GH - 2} rx="20" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <g clipPath={`url(#c${id})`}>{children}</g>
      <Badge x={24} y={264} label={badge} fill={badgeFill} />
      <text x="60" y="284" fontSize="22" fontWeight="800" fill={C.white}>{title}</text>
      {lines.map((l, i) => <text key={i} x="24" y={320 + i * 25} fontSize="17" fill={C.gray}>{l}</text>)}
      <rect x={IX} y={GH - 58} width={IW} height="44" rx="12" fill={C.sub} />
      <text x={GW / 2} y={GH - 30} fontSize="15" fontWeight="700" fill={C.light} textAnchor="middle" xmlSpace="preserve">
        {"</>  View on GitHub"}{footer ? <tspan fill={C.red}>{`   ★ `}</tspan> : null}{footer ? footer : null}
      </text>
    </Svg>
  );
}
const starFooter = (live: Live, repo: string) => { const s = live.repo[repo]?.stars ?? 0; return s > 0 ? String(s) : ""; };

/** Open Trace: a cursor wandering a mock page, leaving heat behind. */
export function OpenTrace({ live }: { live: Live }) {
  const path = "M70 210 C 120 120, 200 200, 250 130 S 340 80, 300 180 S 160 230, 140 150";
  const css = `
    .heat { transform-box: fill-box; transform-origin: center; animation: heat 2.4s ease-in-out infinite; }
    @keyframes heat { 0%, 100% { transform: scale(.8); opacity: .55; } 50% { transform: scale(1.15); opacity: 1; } }
    .trail { stroke-dasharray: 6 8; animation: dash 1.2s linear infinite; }
    @keyframes dash { to { stroke-dashoffset: -28; } }
  `;
  return (
    <GridCard title="open trace" badge="TS" desc="A tiny tracker that turns clicks into session replays and rage-click heatmaps."
      footer={starFooter(live, "open-trace")} css={css} alt="Open Trace: session replays and heatmaps from a tiny tracker">
      <defs>
        <pattern id="dg" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="1.1" fill="#2c2c2c" /></pattern>
        <radialGradient id="hg"><stop offset="0" stopColor={C.red} stopOpacity=".95" /><stop offset=".5" stopColor="#ff7a45" stopOpacity=".45" /><stop offset="1" stopColor={C.red} stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={IX} y={IY} width={IW} height={IH} fill="#0a0a0a" />
      <rect x={IX} y={IY} width={IW} height={IH} fill="url(#dg)" />
      <rect x="40" y="40" width="320" height="190" rx="10" fill="#141414" stroke="#2a2a2a" />
      <circle cx="56" cy="54" r="3.5" fill="#3a3a3a" /><circle cx="68" cy="54" r="3.5" fill="#3a3a3a" /><circle cx="80" cy="54" r="3.5" fill={C.red} />
      <rect x="60" y="76" width="140" height="10" rx="5" fill="#262626" />
      <rect x="60" y="94" width="96" height="10" rx="5" fill="#1f1f1f" />
      <rect x="240" y="180" width="96" height="30" rx="8" fill="#262626" />
      {[[250, 130, 34, 0], [140, 150, 28, 0.6], [290, 195, 40, 1.2], [110, 196, 22, 1.8]].map(([x, y, r, dl], i) => (
        <circle key={i} className="heat" style={d(dl)} cx={x} cy={y} r={r} fill="url(#hg)" />
      ))}
      <path className="trail" d={path} fill="none" stroke={C.red} strokeWidth="1.6" strokeOpacity=".7" />
      <g>
        <path d="M0 0 L0 16 L4.5 12 L7.5 19 L10 18 L7 11 L13 11 Z" fill={C.white} stroke="#000" strokeWidth="1" />
        <animateMotion dur="6s" repeatCount="indefinite" path={path} rotate="0" />
      </g>
      <g>
        <rect x="262" y="22" width="112" height="24" rx="12" fill="#1c1c1c" stroke="#2e2e2e" />
        <circle className="blink" cx="278" cy="34" r="4" fill={C.red} />
        <text x="290" y="39" fontSize="11.5" fontWeight="700" fill={C.light} className="mono">LIVE · 128/s</text>
      </g>
    </GridCard>
  );
}

/** Perception: big headline over a breathing waveform. */
export function Perception() {
  const bars = 40;
  const css = `
    .bar { transform-box: fill-box; transform-origin: center; animation: eq 1.4s ease-in-out infinite; }
    @keyframes eq { 0%, 100% { transform: scaleY(.35); } 50% { transform: scaleY(1); } }
  `;
  return (
    <GridCard title="perception" badge="AI" badgeFill={C.maroon} desc="Agentic scrapers turn internet noise into live brand sentiment."
      footer="" css={css} alt="Perception: what the internet feels about you, as live sentiment">
      <rect x={IX} y={IY} width={IW} height={IH} fill={C.maroon} />
      <text x="36" y="66" fontSize="25" fontWeight="800" fill={C.cream}>What the internet</text>
      <text x="36" y="98" fontSize="25" fontWeight="800" fill="#ff8a94">feels <tspan fill={C.cream}>about you.</tspan></text>
      <text x="36" y="126" fontSize="15" fill="#d99aa1">Live sentiment, every brand…</text>
      {Array.from({ length: bars }, (_, i) => {
        const h = 16 + 58 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21));
        return <rect key={i} className="bar" style={d(-(i % 9) * 0.16)} x={36 + i * 8.2} y={196 - h / 2} width="4" height={h.toFixed(1)} rx="2" fill={i % 7 === 3 ? "#ff8a94" : C.cream} />;
      })}
    </GridCard>
  );
}

/** BrainBoost: pixel-font title + a clone bar. */
const PIX: Record<string, string[]> = {
  B: ["████ ", "█   █", "████ ", "█   █", "████ "], R: ["████ ", "█   █", "████ ", "█  █ ", "█   █"],
  A: [" ███ ", "█   █", "█████", "█   █", "█   █"], I: ["███", " █ ", " █ ", " █ ", "███"],
  N: ["█   █", "██  █", "█ █ █", "█  ██", "█   █"], O: [" ███ ", "█   █", "█   █", "█   █", " ███ "],
  S: [" ████", "█    ", " ███ ", "    █", "████ "], T: ["█████", "  █  ", "  █  ", "  █  ", "  █  "],
};
function pixelPath(word: string, x: number, y: number, cell: number, dx = 0, dy = 0) {
  let col = 0, out = "";
  for (const ch of word) {
    const g = PIX[ch];
    g.forEach((row, r) => row.split("").forEach((p, c) => {
      if (p === "█") out += `M${(x + (col + c) * cell + dx).toFixed(1)} ${(y + r * cell + dy).toFixed(1)}h${cell - 1.5}v${cell - 1.5}h-${cell - 1.5}z`;
    }));
    col += g[0].length + 1;
  }
  return out;
}
export function BrainBoost({ live }: { live: Live }) {
  const cell = 9.6;
  const w1 = (5 + 5 + 5 + 3 + 5 + 4) * cell, w2 = (5 * 5 + 4) * cell;
  const css = `
    .glitch { opacity: 0; animation: gl 4s steps(1) infinite 1s; }
    @keyframes gl { 0%, 90%, 100% { opacity: 0; transform: none; } 91% { opacity: 1; transform: translateX(-4px); } 93% { opacity: 1; transform: translateX(4px); } 95% { opacity: 0; } }
  `;
  const b1 = pixelPath("BRAIN", 200 - w1 / 2, 52, cell), b2 = pixelPath("BOOST", 200 - w2 / 2, 120, cell);
  return (
    <GridCard title="brainboost" badge="TS" desc="Adaptive AI tutor. ACM contest winner, copyrighted by Govt. of India."
      footer={starFooter(live, "BrainBoost_AITutor")} css={css} alt="BrainBoost: adaptive AI tutor, award winner">
      <defs><pattern id="px" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#151515" /></pattern></defs>
      <rect x={IX} y={IY} width={IW} height={IH} fill="#0b0b0b" />
      <rect x={IX} y={IY} width={IW} height={IH} fill="url(#px)" />
      <path d={pixelPath("BRAIN", 200 - w1 / 2, 52, cell, 3, 3) + pixelPath("BOOST", 200 - w2 / 2, 120, cell, 3, 3)} fill={C.deep} />
      <path d={b1 + b2} fill={C.white} />
      <path className="glitch" d={b1 + b2} fill={C.red} />
      <rect x="36" y="196" width="328" height="34" rx="8" fill="#0b0b0b" stroke="#333" />
      <text x="50" y="218" fontSize="12" fill={C.gray} className="mono">gh repo clone rishicds/BrainBoo…<tspan className="blink" fill={C.white}>▍</tspan></text>
      <rect x="296" y="200" width="62" height="26" rx="6" fill={C.white} />
      <text x="327" y="218" fontSize="12.5" fontWeight="800" fill={C.ink} textAnchor="middle">Clone</text>
    </GridCard>
  );
}

/** GitHub stats as white pills on a light block, from live data. */
export function Stats({ live }: { live: Live }) {
  const pills: [string, string, string][] = [
    ["★", `${fmt(live.total)} contributions`, "in the last year"],
    ["▲", `${live.longest}-day best streak`, live.current > 0 ? `${live.current} days and counting` : "this year"],
    ["↑", `Last push ${fmtDate(live.lastPush)}`, `${fmt(live.repos)} repositories`],
  ];
  return (
    <GridCard title="rishicds" badge="GH" badgeFill="#3a3a3a" desc={`My GitHub in numbers, synced daily by a workflow I wrote. Updated ${fmtDate(live.updated)}.`}
      footer={live.stars > 0 ? String(live.stars) : ""} alt={`GitHub: ${fmt(live.total)} contributions in the last year, ${live.longest}-day best streak`}>
      <rect x={IX} y={IY} width={IW} height={IH} fill="#d9d6cf" />
      {pills.map(([icon, big, small], i) => (
        <g key={i} className="up" style={d(0.15 + i * 0.15)}>
          <rect x="40" y={34 + i * 66} width="320" height="54" rx="12" fill="#ffffff" />
          <text x="66" y={68 + i * 66} fontSize="18" fill={i === 0 ? "#d4a017" : C.red} textAnchor="middle">{icon}</text>
          <text x="88" y={58 + i * 66} fontSize="16" fontWeight="800" fill={C.ink}>{big}</text>
          <text x="88" y={77 + i * 66} fontSize="12" fill="#777">{small}</text>
        </g>
      ))}
    </GridCard>
  );
}

/** TL;DR: a wall of text that collapses into one highlighted line. */
export function Tldr({ live }: { live: Live }) {
  const lines = [300, 280, 310, 250, 290, 200];
  const css = `
    .ln { animation: ln 5s ease-in-out infinite; }
    @keyframes ln { 0%, 30% { opacity: 1; } 45%, 85% { opacity: .15; } 100% { opacity: 1; } }
    .sum { opacity: 0; animation: sum 5s ease-in-out infinite; transform-box: fill-box; transform-origin: left; }
    @keyframes sum { 0%, 40% { opacity: 0; transform: scaleX(.2); } 50%, 85% { opacity: 1; transform: scaleX(1); } 95%, 100% { opacity: 0; } }
  `;
  return (
    <GridCard title="tl;dr" badge="TS" desc="Read less, TL;DR more: paste anything long, get the part that matters."
      footer={starFooter(live, "TLDR")} css={css} alt="TL;DR: summaries of anything long">
      <rect x={IX} y={IY} width={IW} height={IH} fill={C.cream} />
      <text x="36" y="68" fontSize="40" fontWeight="900" fill={C.ink} letterSpacing="-1">TL;DR</text>
      {lines.map((w, i) => <rect key={i} className="ln" style={d(i * 0.08)} x="36" y={92 + i * 20} width={w} height="9" rx="4.5" fill="#bdb6a8" />)}
      <g className="sum">
        <rect x="30" y="134" width="300" height="40" rx="10" fill={C.red} />
        <text x="46" y="160" fontSize="15" fontWeight="800" fill={C.white}>→ the one line that matters</text>
      </g>
    </GridCard>
  );
}

/** MUSIX: a spinning record and an equalizer. */
export function Musix({ live }: { live: Live }) {
  const css = `
    .spin { transform-box: fill-box; transform-origin: center; animation: spin 3s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .eq { transform-box: fill-box; transform-origin: bottom; animation: eq2 1s ease-in-out infinite; }
    @keyframes eq2 { 0%, 100% { transform: scaleY(.3); } 50% { transform: scaleY(1); } }
  `;
  return (
    <GridCard title="musix" badge="TS" desc="Music that learns your taste and picks for you. Powered by CopilotKit."
      footer={starFooter(live, "webify_music")} css={css} alt="MUSIX: music recommendations app">
      <rect x={IX} y={IY} width={IW} height={IH} fill="#101010" />
      <g className="spin">
        <circle cx="140" cy="130" r="90" fill="#050505" stroke="#222" />
        {[80, 70, 60, 50, 40].map((r) => <circle key={r} cx="140" cy="130" r={r} fill="none" stroke="#1d1d1d" strokeWidth="1.2" />)}
        <circle cx="140" cy="130" r="26" fill={C.red} />
        <rect x="136" y="108" width="8" height="10" rx="2" fill={C.deep} />
        <circle cx="140" cy="130" r="4" fill="#050505" />
      </g>
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} className="eq" style={d(-((i * 0.37) % 1))} x={262 + i * 12} y={70} width="7" height="130" rx="3.5" fill={i % 3 === 1 ? C.red : "#3a3a3a"} />
      ))}
    </GridCard>
  );
}
