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

// ─── featured cards ──────────────────────────────────────────────────────
const FW = 800, FH = 420;
function FeaturedShell({ id, title, badge, badgeFill, cta, desc, alt, css = "", children }: {
  id: string; title: string; badge: string; badgeFill?: string; cta: string; desc: string; alt: string; css?: string; children: React.ReactNode;
}) {
  const shared = `
    .float { animation: float 5s ease-in-out infinite; }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
    .shine { animation: shine 3.5s ease-in-out infinite 1s; }
    @keyframes shine { 0% { transform: translateX(-80px); } 40%, 100% { transform: translateX(300px); } }
  `;
  return (
    <Svg w={FW} h={FH} css={shared + css} title={alt}>
      <defs>
        <clipPath id={`fi${id}`}><rect x="14" y="14" width={FW - 28} height="300" rx="16" /></clipPath>
        <linearGradient id={`sh${id}`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <rect x="1" y="1" width={FW - 2} height={FH - 2} rx="22" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <g clipPath={`url(#fi${id})`}>{children}</g>
      <Badge x={30} y={338} label={badge} fill={badgeFill} />
      <text x="68" y="358" fontSize="22" fontWeight="800" fill={C.white}>{title}</text>
      <text x={FW - 32} y="358" fontSize="14" fontWeight="700" fill={C.white} textAnchor="end">{cta}</text>
      <text x="30" y="392" fontSize="15" fill={C.gray}>{desc}</text>
    </Svg>
  );
}
/** Black button with a light sweep; x/y/w are its box. */
function Button({ id, x, y, w, label }: { id: string; x: number; y: number; w: number; label: string }) {
  return (
    <g>
      <defs><clipPath id={`b${id}`}><rect x={x} y={y} width={w} height="40" rx="9" /></clipPath></defs>
      <rect x={x} y={y} width={w} height="40" rx="9" fill={C.ink} />
      <g clipPath={`url(#b${id})`}><rect className="shine" x={x} y={y} width="70" height="40" fill={`url(#sh${id})`} /></g>
      <text x={x + w / 2} y={y + 25} fontSize="14" fontWeight="700" fill={C.white} textAnchor="middle">{label}</text>
    </g>
  );
}
function Chips({ x, y, items }: { x: number; y: number; items: string[] }) {
  return (
    <g>
      <text x={x} y={y} fontSize="12" fill="#8a8a8a">Built with</text>
      {items.map((t, i) => {
        const cx = x + (i % 2) * 104, cy = y + 12 + Math.floor(i / 2) * 36;
        return (
          <g key={t} className="up" style={d(0.4 + i * 0.1)}>
            <rect x={cx} y={cy} width="98" height="28" rx="7" fill={i % 3 === 0 ? "#fde2e4" : "#ececec"} />
            <text x={cx + 49} y={cy + 19} fontSize="12.5" fontWeight="700" fill={i % 3 === 0 ? C.deep : "#333"} textAnchor="middle">{t}</text>
          </g>
        );
      })}
    </g>
  );
}

/** Namewire: its real CLI run plays out in a terminal, next to a floating info card. */
export function Namewire({ live }: { live: Live }) {
  const stars = live.repo["namewire"]?.stars ?? 0;
  const lines: [string, string][] = [
    ["$ npx namewire connect", C.white],
    ["◇  Where does this site run?     Vercel", C.light],
    ["◇  Which domain should point at it?", C.light],
    ["   namewire.rishipaul.com", C.white],
    ["◇  Where is your domain managed? Cloudflare", C.light],
    ["◇  Plan: point it at your Vercel site", "#ff8a94"],
    ["   + CNAME → …vercel-dns-017.com", C.gray],
    ["◇  Apply this plan?  Yes", C.light],
    ["✓  Live over HTTPS", "#7ee2a8"],
  ];
  const cycle = 9, step = 0.55;
  const css = lines.map((_, i) => {
    const a = ((0.4 + i * step) / cycle) * 100;
    return `.nl${i} { animation: nl${i} ${cycle}s linear infinite; } @keyframes nl${i} { 0%, ${a.toFixed(1)}% { opacity: 0; } ${(a + 1.5).toFixed(1)}%, 90% { opacity: 1; } 96%, 100% { opacity: 0; } }`;
  }).join("\n");
  return (
    <FeaturedShell id="nw" title="namewire" badge="TS" cta="⊕ Visit website" alt="namewire: point any domain at any site, via CLI, MCP server or web app"
      desc="Point any domain at any site. See the plan, say yes, you're live. CLI, MCP server and web app." css={css}>
      <defs><pattern id="nwg" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#e2ddd2" /></pattern></defs>
      <rect x="14" y="14" width={FW - 28} height="300" fill={C.cream} />
      <rect x="14" y="14" width={FW - 28} height="300" fill="url(#nwg)" />
      <rect x="38" y="40" width="476" height="262" rx="12" fill="#121212" />
      <circle cx="56" cy="58" r="4.5" fill="#3a3a3a" /><circle cx="72" cy="58" r="4.5" fill="#3a3a3a" /><circle cx="88" cy="58" r="4.5" fill={C.red} />
      <text x="276" y="62" fontSize="11.5" fill={C.dim} textAnchor="middle" className="mono">~/my-site — namewire</text>
      {lines.map(([t, fill], i) => (
        <text key={i} className={`mono nl${i}`} x="56" y={92 + i * 23} fontSize="13" fill={fill} xmlSpace="preserve">{t}</text>
      ))}
      <rect x="532" y="56" width="236" height="300" rx="14" fill="#e3ddd0" transform="rotate(3 650 200)" />
      <g className="float">
        <rect x="528" y="48" width="236" height="300" rx="14" fill="#ffffff" />
        <Chips x={548} y={82} items={["TypeScript", "MCP server", "CLI", "Next.js"]} />
        <Button id="nw" x={548} y={180} w={200} label="Visit website" />
        <text x="548" y="246" fontSize="12.5" fill="#8a8a8a"><tspan fill="#d4a017">★</tspan> {stars} stars on GitHub</text>
        <text x="548" y="272" fontSize="12" fill="#8a8a8a" className="mono">npx namewire connect</text>
      </g>
    </FeaturedShell>
  );
}

/** Perception: a sentiment dashboard with a line chart drawing itself and Genie answering. */
export function PerceptionFeatured() {
  const brand = "M88 250 C 130 236, 160 210, 200 218 S 270 170, 310 182 S 380 140, 420 150";
  const comp = "M88 232 C 130 240, 170 236, 210 232 S 280 222, 320 214 S 390 208, 420 214";
  const css = `
    .draw { stroke-dasharray: 420; stroke-dashoffset: 420; animation: draw 7s ease-in-out infinite; }
    @keyframes draw { 0% { stroke-dashoffset: 420; } 35%, 90% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: 0; opacity: 0; } }
    .typing { animation: typing 7s steps(1) infinite; }
    @keyframes typing { 0%, 30% { opacity: 1; } 31%, 100% { opacity: 0; } }
    .reply { opacity: 0; animation: reply 7s ease infinite; }
    @keyframes reply { 0%, 30% { opacity: 0; transform: translateY(6px); } 36%, 92% { opacity: 1; transform: none; } 100% { opacity: 0; } }
    .dot { animation: blink 1s steps(1) infinite; }
  `;
  return (
    <FeaturedShell id="pc" title="perception" badge="AI" badgeFill={C.maroon} cta="⊕ Read case study" alt="Perception: live brand sentiment from agentic scrapers, with Genie, an AI analyst"
      desc="Agentic scrapers turn social, forum and review chatter into live sentiment. Genie explains it." css={css}>
      <defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a1020" /><stop offset="1" stopColor="#4a0812" /></linearGradient></defs>
      <rect x="14" y="14" width={FW - 28} height="300" fill="url(#pg)" />
      <rect x="70" y="58" width="660" height="290" rx="16" fill="#f3c9ce" transform="rotate(-2.2 400 200)" />
      <g className="float">
        <rect x="56" y="50" width="688" height="300" rx="16" fill="#ffffff" />
        <text x="88" y="98" fontSize="22" fontWeight="800" fill={C.ink}>What the internet</text>
        <text x="88" y="126" fontSize="22" fontWeight="800" fill={C.deep}>feels about you.</text>
        {[160, 195, 230, 265].map((y) => <line key={y} x1="88" y1={y} x2="420" y2={y} stroke="#eeeeee" />)}
        <path className="draw" d={comp} fill="none" stroke="#b5b5b5" strokeWidth="2.5" strokeLinecap="round" />
        <path className="draw" d={brand} fill="none" stroke={C.red} strokeWidth="3" strokeLinecap="round" />
        <circle cx="88" cy="292" r="4" fill={C.red} /><text x="98" y="296" fontSize="11.5" fill="#666">your brand</text>
        <circle cx="180" cy="292" r="4" fill="#b5b5b5" /><text x="190" y="296" fontSize="11.5" fill="#666">competitors</text>

        <text x="470" y="92" fontSize="12" fill="#8a8a8a">Ask Genie</text>
        <rect x="470" y="102" width="246" height="38" rx="10" fill="#efefef" />
        <text x="484" y="126" fontSize="13" fill="#333">Who's gaining on us this week?</text>
        <g className="typing">
          <rect x="470" y="150" width="64" height="30" rx="10" fill="#fde2e4" />
          {[490, 502, 514].map((x, i) => <circle key={x} className="dot" style={d(i * 0.2)} cx={x} cy="165" r="3" fill={C.deep} />)}
        </g>
        <g className="reply">
          <rect x="470" y="150" width="246" height="52" rx="10" fill="#fde2e4" />
          <text x="484" y="172" fontSize="13" fill={C.deep} fontWeight="600">Here's the breakdown,</text>
          <text x="484" y="191" fontSize="13" fill={C.deep} fontWeight="600">with sources and quotes →</text>
        </g>
        <Button id="pc" x={470} y={222} w={246} label="Read case study" />
      </g>
    </FeaturedShell>
  );
}

// ─── more grid cards ─────────────────────────────────────────────────────
/** TrustGraph: a verified profile whose trust ring fills as sources check in. */
export function TrustGraph({ live }: { live: Live }) {
  const circ = 2 * Math.PI * 34;
  const css = `
    .ring { stroke-dasharray: ${circ.toFixed(1)}; stroke-dashoffset: ${circ.toFixed(1)}; animation: ring 6s ease-in-out infinite; }
    @keyframes ring { 0%, 10% { stroke-dashoffset: ${circ.toFixed(1)}; } 55%, 90% { stroke-dashoffset: ${(circ * 0.13).toFixed(1)}; } 100% { stroke-dashoffset: ${circ.toFixed(1)}; } }
    .src { opacity: 0; animation: src 6s ease infinite; }
    @keyframes src { 0% { opacity: 0; transform: translateX(-6px); } 12%, 90% { opacity: 1; transform: none; } 100% { opacity: 0; } }
  `;
  const sources = ["GitHub", "Stack Overflow", "Devpost", "Devfolio"];
  return (
    <GridCard title="trustgraph" badge="Go" desc="Proof, not promises: real evidence from four platforms, one trust score."
      footer={starFooter(live, "trust-graph")} css={css} alt="TrustGraph: verified developer profiles with a trust score">
      <rect x={IX} y={IY} width={IW} height={IH} fill={C.red} />
      <rect x="40" y="40" width="320" height="182" rx="14" fill="#ffffff" />
      <circle cx="104" cy="104" r="34" fill="none" stroke="#f1f1f1" strokeWidth="8" />
      <circle className="ring" cx="104" cy="104" r="34" fill="none" stroke={C.red} strokeWidth="8" strokeLinecap="round" transform="rotate(-90 104 104)" />
      <text x="104" y="110" fontSize="13" fontWeight="800" fill={C.ink} textAnchor="middle">trust</text>
      <text x="104" y="168" fontSize="12" fill="#888" textAnchor="middle">verified profile</text>
      {sources.map((t, i) => (
        <g key={t} className="src" style={d(0.5 + i * 0.5)}>
          <rect x="166" y={62 + i * 36} width="170" height="28" rx="8" fill="#f6f6f6" />
          <text x="180" y={81 + i * 36} fontSize="13" fill="#333">{t}</text>
          <text x="322" y={81 + i * 36} fontSize="14" fontWeight="800" fill="#1f9d55" textAnchor="end">✓</text>
        </g>
      ))}
    </GridCard>
  );
}

/** A scrolling `ls` of the rest of the repos. */
export function More({ live }: { live: Live }) {
  const names = ["beacon/", "converse/", "garage64/", "praxis-connect/", "all-for-one-scraper/", "syncora/", "weave-ai/", "aptos-donation/", "fashionstyler/", "eauction/", "orinai/", "logiclens/"];
  const lh = 24, span = names.length * lh;
  const css = `.scroll { animation: scroll 14s linear infinite; } @keyframes scroll { to { transform: translateY(-${span}px); } }`;
  return (
    <GridCard title="more on github" badge="↗" badgeFill="#3a3a3a" desc={`${fmt(live.repos)} repositories: experiments, hackathon builds and half-finished ideas.`}
      footer={live.stars > 0 ? String(live.stars) : ""} css={css} alt={`${live.repos} repositories on GitHub`}>
      <rect x={IX} y={IY} width={IW} height={IH} fill="#0b0b0b" />
      <defs><clipPath id="ls"><rect x="12" y="62" width="376" height="186" /></clipPath></defs>
      <text x="36" y="48" fontSize="13" fill={C.dim} className="mono"><tspan fill={C.red}>$</tspan> ls ~/rishicds</text>
      <g clipPath="url(#ls)">
        <g className="scroll">
          {[...names, ...names].map((n, i) => (
            <text key={i} x="36" y={84 + i * lh} fontSize="14" fill={i % names.length === 0 ? C.white : C.gray} className="mono">{n}</text>
          ))}
        </g>
      </g>
      <rect x="12" y="62" width="376" height="30" fill="url(#lsTop)" />
      <defs>
        <linearGradient id="lsTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b0b0b" /><stop offset="1" stopColor="#0b0b0b" stopOpacity="0" /></linearGradient>
        <linearGradient id="lsBot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b0b0b" stopOpacity="0" /><stop offset="1" stopColor="#0b0b0b" /></linearGradient>
      </defs>
      <rect x="12" y="208" width="376" height="40" fill="url(#lsBot)" />
    </GridCard>
  );
}

// ─── GitHub stats, full width ────────────────────────────────────────────
export function GitHubStats({ live }: { live: Live }) {
  const W = 800, H = 350;
  const pills: [string, string][] = [
    [fmt(live.total), "contributions, past year"],
    [`${live.longest}d`, "best streak"],
    [`${live.current}d`, "current streak"],
    [fmt(live.stars), "stars across repos"],
  ];
  const pw = (W - 48 - 3 * 12) / 4;
  const weeks = live.weeks ?? [];
  const pitch = (W - 48) / Math.max(weeks.length, 1), cell = pitch - 3;
  const HEAT = ["#1f1f1f", "#4a0c14", "#8a1020", "#c81d2e", "#ff4d5e"];
  const gy = 200;
  let lastW = weeks.length - 1, lastR = 6;
  while (lastR >= 0 && weeks[lastW]?.[lastR] === -1) lastR--;
  const css = `
    .col { opacity: 0; animation: up .4s ease forwards; }
    .today { transform-box: fill-box; transform-origin: center; animation: today 1.6s ease-in-out infinite; }
    @keyframes today { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.35); } }
  `;
  return (
    <Svg w={W} h={H} css={css} title={`GitHub: ${fmt(live.total)} contributions in the past year, ${live.longest}-day best streak, ${live.stars} stars`}>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="22" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <Badge x={24} y={26} label="GH" fill="#3a3a3a" />
      <text x="62" y="46" fontSize="22" fontWeight="800" fill={C.white}>GitHub</text>
      <text x={W - 24} y="46" fontSize="13" fill={C.dim} textAnchor="end">synced daily · {fmtDate(live.updated)}</text>
      <rect x="12" y="70" width={W - 24} height="104" rx="14" fill="#d9d6cf" />
      {pills.map(([big, small], i) => (
        <g key={i} className="up" style={d(0.1 + i * 0.12)}>
          <rect x={24 + i * (pw + 12)} y="84" width={pw} height="76" rx="12" fill="#ffffff" />
          <text x={42 + i * (pw + 12)} y="122" fontSize="26" fontWeight="800" fill={i === 0 ? C.deep : C.ink}>{big}</text>
          <text x={42 + i * (pw + 12)} y="144" fontSize="12.5" fill="#777">{small}</text>
        </g>
      ))}
      {weeks.map((col, c) => (
        <g key={c} className="col" style={d(0.5 + c * 0.02)}>
          {col.map((lv, r) => (lv < 0 ? null : (
            <rect key={r} className={c === lastW && r === lastR ? "today" : undefined} x={(24 + c * pitch).toFixed(1)} y={(gy + r * pitch).toFixed(1)}
              width={cell.toFixed(1)} height={cell.toFixed(1)} rx="2.5" fill={HEAT[lv]} />
          )))}
        </g>
      ))}
      <text x="24" y={H - 22} fontSize="13" fill={C.gray}>{fmt(live.repos)} repositories · last push {fmtDate(live.lastPush)}</text>
      <text x={W - 24 - 5 * 16 - 40} y={H - 22} fontSize="12" fill={C.dim} textAnchor="end">less</text>
      {HEAT.map((f, i) => <rect key={i} x={W - 24 - 5 * 16 - 32 + i * 16} y={H - 33} width="12" height="12" rx="2.5" fill={f} />)}
      <text x={W - 24} y={H - 22} fontSize="12" fill={C.dim} textAnchor="end">more</text>
    </Svg>
  );
}
