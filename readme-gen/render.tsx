/**
 * Renders React components to animated SVGs for the GitHub profile README.
 *
 * GitHub can't run JS in a README, so we do the React part at build time:
 * each component is rendered with react-dom/server into a standalone SVG
 * with CSS keyframe animations baked in. Those play inside <img> tags on
 * GitHub (desktop + mobile). Run: `npm run build` → writes ../assets/*.svg
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { GitHubCard, fetchGitHub, previewData } from "./github";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// ─── theme ────────────────────────────────────────────────────────────────
const C = {
  bg: "#0a0a0a",
  panel: "#111111",
  line: "#262626",
  dim: "#6b6b6b",
  gray: "#9a9a9a",
  light: "#d6d6d6",
  white: "#f5f5f5",
  red: "#e63946",
  deep: "#b3001b",
};
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;
const W = 800; // every card shares a width so they line up and scale together on mobile

const baseCss = `
  text { font-family: ${MONO}; }
  .fade-up { opacity: 0; animation: fadeUp .7s cubic-bezier(.2,.7,.2,1) forwards; }
  .fade { opacity: 0; animation: fade .8s ease forwards; }
  .blink { animation: blink 1s steps(1) infinite; }
  .pulse { transform-box: fill-box; transform-origin: center; animation: pulse 2.2s ease-out infinite; }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  @keyframes fade { to { opacity: 1; } }
  @keyframes blink { 50% { opacity: 0; } }
  @keyframes pulse { 0% { transform: scale(1); opacity: .8; } 100% { transform: scale(3.2); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; }
  }
`;

const d = (s: number): React.CSSProperties => ({ animationDelay: `${s}s` });

function Svg({ h, css = "", title, children }: { h: number; css?: string; title: string; children: React.ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={W} height={h} viewBox={`0 0 ${W} ${h}`} role="img" aria-label={title}>
      <title>{title}</title>
      <style dangerouslySetInnerHTML={{ __html: baseCss + css }} />
      {children}
    </svg>
  );
}

let typedId = 0;
/** Terminal-style typing: an overlay the colour of the background slides off the text in steps. */
function Typed({ x, y, text, size, fill, start, dur, bg = C.bg, weight = 400, cursor = true }: {
  x: number; y: number; text: string; size: number; fill: string; start: number; dur: number;
  bg?: string; weight?: number; cursor?: boolean;
}) {
  const cw = size * 0.62;
  const width = text.length * cw + 8;
  const n = text.length;
  const id = `type${typedId++}`;
  return (
    <g>
      <text x={x} y={y} fontSize={size} fill={fill} fontWeight={weight}>{text}</text>
      <g style={{ animation: `${id} ${dur}s steps(${n}) ${start}s forwards` }}>
        <style dangerouslySetInnerHTML={{ __html: `@keyframes ${id} { to { transform: translateX(${width}px); } } @keyframes ${id}o { to { opacity: 0; } }` }} />
        <rect style={{ animation: `${id}o .01s linear ${start + dur}s forwards` }} x={x - 2} y={y - size} width={width + 4} height={size * 1.35} fill={bg} />
        {cursor && <rect className="blink" x={x} y={y - size * 0.82} width={size * 0.55} height={size * 0.95} fill={C.red} />}
      </g>
    </g>
  );
}

// ─── hero ─────────────────────────────────────────────────────────────────
function Hero() {
  const name = "RISHI PAUL";
  const size = 92;
  const adv = 60;
  const x0 = (W - adv * name.length) / 2 + adv / 2;
  const css = `
    .grid { animation: drift 8s linear infinite; }
    @keyframes drift { to { transform: translate(-40px, -40px); } }
    .glow { transform-box: fill-box; transform-origin: center; animation: breathe 5s ease-in-out infinite; }
    @keyframes breathe { 0%,100% { opacity: .45; transform: scale(1); } 50% { opacity: .85; transform: scale(1.15); } }
    .letter { opacity: 0; animation: drop .6s cubic-bezier(.2,.9,.25,1.2) forwards; }
    @keyframes drop { from { opacity: 0; transform: translateY(-30px); } to { opacity: 1; transform: none; } }
    .glitch { opacity: 0; animation: glitch 4.5s steps(1) 2.4s infinite; }
    @keyframes glitch {
      0%, 86%, 100% { opacity: 0; transform: none; }
      87% { opacity: .9; transform: translate(-4px, 1px); clip-path: inset(10% 0 60% 0); }
      89% { opacity: .9; transform: translate(5px, -1px); clip-path: inset(55% 0 15% 0); }
      91% { opacity: .9; transform: translate(-2px, 0); clip-path: inset(30% 0 40% 0); }
      93% { opacity: 0; }
    }
    .scan { animation: scan 6s linear infinite; }
    @keyframes scan { from { transform: translateY(-40px); } to { transform: translateY(400px); } }
  `;
  return (
    <Svg h={380} css={css} title="Rishi Paul — software engineer, AI × full-stack">
      <defs>
        <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#171717" strokeWidth="1" />
        </pattern>
        <radialGradient id="rg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={C.deep} stopOpacity=".55" />
          <stop offset="100%" stopColor={C.deep} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sl" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={C.red} stopOpacity="0" />
          <stop offset="100%" stopColor={C.red} stopOpacity=".09" />
        </linearGradient>
        <clipPath id="frame"><rect x="1" y="1" width={W - 2} height="378" rx="16" /></clipPath>
      </defs>

      <g clipPath="url(#frame)">
        <rect width={W} height="380" fill={C.bg} />
        <g className="grid"><rect width={W + 80} height="460" fill="url(#g)" /></g>
        <ellipse className="glow" cx={W / 2} cy="200" rx="340" ry="170" fill="url(#rg)" />
        <rect className="scan" x="0" y="0" width={W} height="40" fill="url(#sl)" />

        {/* window chrome */}
        <rect width={W} height="44" fill="#0f0f0f" />
        <line x1="0" y1="44" x2={W} y2="44" stroke={C.line} />
        <circle cx="26" cy="22" r="6" fill="#2e2e2e" />
        <circle cx="46" cy="22" r="6" fill="#2e2e2e" />
        <circle cx="66" cy="22" r="6" fill={C.red} />
        <text x={W / 2} y="27" fontSize="14" fill={C.dim} textAnchor="middle">~/rishicds — zsh</text>

        {/* prompt */}
        <text x="40" y="96" fontSize="20" fill={C.red}>$</text>
        <Typed x={62} y={96} text="whoami" size={20} fill={C.gray} start={0.3} dur={0.6} cursor={false} />

        {/* name */}
        <g className="glitch" style={{ transformBox: "fill-box" }}>
          {name.split("").map((ch, i) => (
            <text key={`r${i}`} x={x0 + i * adv} y="200" fontSize={size} fontWeight="800" fill={C.red} textAnchor="middle">{ch}</text>
          ))}
        </g>
        {name.split("").map((ch, i) => (
          <text key={i} className="letter" style={d(1 + i * 0.07)} x={x0 + i * adv} y="200" fontSize={size} fontWeight="800" fill={C.white} textAnchor="middle">{ch}</text>
        ))}
        <rect className="fade" style={d(1.9)} x={W / 2 - 60} y="222" width="120" height="3" fill={C.red} />

        {/* role */}
        <Typed x={W / 2 - (34 * 22 * 0.62) / 2} y={270} text="software engineer · ai × full-stack" size={22} fill={C.light} start={2.1} dur={1.6} />

        {/* status line */}
        <g className="fade-up" style={d(3.8)}>
          <circle cx="200" cy="325" r="5" fill={C.red} />
          <circle className="pulse" cx="200" cy="325" r="5" fill={C.red} />
          <text x="216" y="331" fontSize="18" fill={C.gray}>ex-SWE intern @ Mercari, Tokyo · Kolkata, IN</text>
        </g>
      </g>
      <rect x="1" y="1" width={W - 2} height="378" rx="16" fill="none" stroke={C.line} strokeWidth="2" />
    </Svg>
  );
}

// ─── impact numbers ───────────────────────────────────────────────────────
const stats = [
  { n: "+5.2%", l: ["conversions shipped", "at Mercari, Tokyo"] },
  { n: "8×", l: ["faster event pages", "(8s → 1s) at DevRelSquad"] },
  { n: "Top 1%", l: ["Smart India Hackathon", "2025, of 140k+ teams"] },
  { n: "3,000+", l: ["attendees across events", "as GDG on Campus lead"] },
];
function Stats() {
  const cw = (W - 24 * 3) / 2;
  const ch = 160;
  const css = `
    .bar { transform-box: fill-box; transform-origin: left; transform: scaleX(0); animation: grow .9s cubic-bezier(.2,.7,.2,1) forwards; }
    @keyframes grow { to { transform: scaleX(1); } }
    .sheen { animation: sheen 5s ease-in-out infinite; }
    @keyframes sheen { 0% { transform: translateX(-200px); } 60%,100% { transform: translateX(${W + 200}px); } }
  `;
  return (
    <Svg h={ch * 2 + 24 * 3} css={css} title="Impact: +5.2% conversions at Mercari, 8× faster pages, top 1% at SIH 2025, 3,000+ event attendees">
      <defs>
        <linearGradient id="sh" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".05" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="cells">
          {stats.map((_, i) => (
            <rect key={i} x={24 + (i % 2) * (cw + 24)} y={24 + Math.floor(i / 2) * (ch + 24)} width={cw} height={ch} rx="14" />
          ))}
        </clipPath>
      </defs>
      {stats.map((s, i) => {
        const x = 24 + (i % 2) * (cw + 24);
        const y = 24 + Math.floor(i / 2) * (ch + 24);
        return (
          <g key={i} className="fade-up" style={d(0.15 * i)}>
            <rect x={x} y={y} width={cw} height={ch} rx="14" fill={C.panel} stroke={C.line} strokeWidth="1.5" />
            <text x={x + 26} y={y + 64} fontSize="48" fontWeight="800" fill={C.white}>{s.n}</text>
            <rect className="bar" style={d(0.5 + 0.15 * i)} x={x + 26} y={y + 80} width="64" height="3" fill={C.red} />
            <text x={x + 26} y={y + 112} fontSize="21" fill={C.light}>{s.l[0]}</text>
            <text x={x + 26} y={y + 138} fontSize="21" fill={C.gray}>{s.l[1]}</text>
          </g>
        );
      })}
      <g clipPath="url(#cells)">
        <rect className="sheen" x="0" y="0" width="200" height={ch * 2 + 72} fill="url(#sh)" />
      </g>
    </Svg>
  );
}

// ─── experience timeline ──────────────────────────────────────────────────
const jobs = [
  {
    co: "Mercari, Inc.", role: "SWE Intern · Tokyo, onsite", when: "AUG 2026 → OCT 2026",
    pts: ["Checkout, Search & Storefront → +5.2% conversions", "Owned SKU pages end-to-end in Next.js + Go"],
  },
  {
    co: "DevRelSquad", role: "SDE Intern · Remote", when: "AUG 2025 → JUN 2026",
    pts: ["Event pages 8× faster: slow queries → indexes", "Auth, onboarding + an RSVP-prediction model"],
  },
  {
    co: "WEBEL Centre of Excellence", role: "ML & DS Intern · Kolkata", when: "APR 2025 → JUL 2025",
    pts: ["Adaptive AI tutor in multiple languages", "for 7,000+ operators across 3,500+ centers"],
  },
];
function Experience() {
  const step = 186;
  const top = 50;
  const h = top + step * jobs.length - 10;
  const len = step * (jobs.length - 1) + 20;
  const css = `
    .rail { stroke-dasharray: ${len}; stroke-dashoffset: ${len}; animation: draw 1.8s ease forwards .2s; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    .runner { animation: run 3.5s ease-in-out infinite 2s; opacity: 0; }
    @keyframes run { 0% { transform: translateY(0); opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { transform: translateY(${len - 20}px); opacity: 0; } }
  `;
  return (
    <Svg h={h} css={css} title="Experience: Mercari (SWE Intern), DevRelSquad (SDE Intern), WEBEL CoE (ML & DS Intern)">
      <rect x="1" y="1" width={W - 2} height={h - 2} rx="16" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <line x1="40" y1={top} x2="40" y2={top + len} stroke={C.line} strokeWidth="2" />
      <line className="rail" x1="40" y1={top} x2="40" y2={top + len} stroke={C.red} strokeWidth="2" />
      <circle className="runner" cx="40" cy={top} r="3.5" fill={C.white} />
      {jobs.map((j, i) => {
        const y = top + i * step;
        return (
          <g key={i}>
            <circle cx="40" cy={y} r="8" fill={C.bg} stroke={C.red} strokeWidth="2.5" />
            <circle cx="40" cy={y} r="3.5" fill={C.red} />
            {i === 0 && <circle className="pulse" cx="40" cy={y} r="8" fill="none" stroke={C.red} strokeWidth="2" />}
            <g className="fade-up" style={d(0.3 + i * 0.45)}>
              <text x="76" y={y + 8} fontSize="26" fontWeight="700" fill={C.white}>{j.co}</text>
              <text x="76" y={y + 38} fontSize="19" fill={C.gray}>{j.role}  <tspan fill={C.red}>{j.when}</tspan></text>
              {j.pts.map((p, k) => (
                <text key={k} x="76" y={y + 78 + k * 30} fontSize="21" fill={C.light}><tspan fill={C.red}>▸ </tspan>{p}</text>
              ))}
            </g>
          </g>
        );
      })}
    </Svg>
  );
}

// ─── project cards ────────────────────────────────────────────────────────
type Project = { idx: string; name: string; tag: string; body: string[]; stack: string[]; cta: string };
const projects: Record<string, Project> = {
  trustgraph: {
    idx: "01", name: "TrustGraph", tag: "resumes are self-reported. this isn't.",
    body: ["Pulls real evidence from GitHub, Stack Overflow,", "Devpost & Devfolio into one verified profile", "with a transparent trust score."],
    stack: ["Go", "Next.js", "MongoDB", "Clerk", "Stripe"], cta: "open live ↗",
  },
  opentrace: {
    idx: "02", name: "Open Trace", tag: "product analytics, minus the bloat.",
    body: ["Tiny tracker + REST/WebSocket API powering", "session replays, rage-click heatmaps, funnels", "and a live event stream."],
    stack: ["Node", "Socket.io", "MongoDB", "React", "TS"], cta: "open live ↗",
  },
  perception: {
    idx: "03", name: "Perception", tag: "what the internet thinks of your brand.",
    body: ["Agentic scrapers → live sentiment per brand vs.", "competitors. Built Genie, an AI analyst that", "answers business questions in plain English."],
    stack: ["Next.js", "Go", "Python", "pgvector", "AWS"], cta: "case study ↗",
  },
};
function ProjectCard({ p }: { p: Project }) {
  const h = 356;
  const per = 2 * (W - 4 + h - 4);
  const css = `
    .trace { stroke-dasharray: 160 ${per - 160}; animation: trace 6s linear infinite; }
    @keyframes trace { to { stroke-dashoffset: -${per}; } }
    .cta { animation: nudge 2.4s ease-in-out infinite 1.5s; }
    @keyframes nudge { 0%,100% { transform: none; } 50% { transform: translateX(4px); } }
  `;
  let cx = 32;
  return (
    <Svg h={h} css={css} title={`${p.name}: ${p.tag}`}>
      <defs>
        <radialGradient id="cg" cx="100%" cy="0%" r="70%">
          <stop offset="0" stopColor={C.deep} stopOpacity=".28" />
          <stop offset="1" stopColor={C.deep} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width={W - 4} height={h - 4} rx="16" fill={C.panel} />
      <rect x="2" y="2" width={W - 4} height={h - 4} rx="16" fill="url(#cg)" />
      <rect x="2" y="2" width={W - 4} height={h - 4} rx="16" fill="none" stroke={C.line} strokeWidth="2" />
      <rect className="trace" x="2" y="2" width={W - 4} height={h - 4} rx="16" fill="none" stroke={C.red} strokeWidth="2.5" strokeLinecap="round" />

      <g className="fade-up">
        <text x="32" y="58" fontSize="16" fill={C.dim}>{p.idx} /</text>
        <text x="32" y="104" fontSize="40" fontWeight="800" fill={C.white}>{p.name}</text>
        <text x="32" y="138" fontSize="20" fill={C.red}>{p.tag}</text>
      </g>
      <g className="fade-up" style={d(0.25)}>
        {p.body.map((line, i) => (
          <text key={i} x="32" y={184 + i * 31} fontSize="21" fill={C.light}>{line}</text>
        ))}
      </g>
      <g className="fade-up" style={d(0.5)}>
        {p.stack.map((s) => {
          const w = s.length * 11 + 26;
          const x = cx;
          cx += w + 8;
          return (
            <g key={s}>
              <rect x={x} y="288" width={w} height="36" rx="8" fill="#1a1a1a" stroke={C.line} />
              <text x={x + w / 2} y="312" fontSize="17" fill={C.gray} textAnchor="middle">{s}</text>
            </g>
          );
        })}
      </g>
      <g className="fade-up" style={d(0.7)}>
        <g className="cta">
          <rect x={W - 32 - 156} y="286" width="156" height="40" rx="20" fill={C.red} />
          <text x={W - 32 - 78} y="312" fontSize="18" fontWeight="700" fill={C.white} textAnchor="middle">{p.cta}</text>
        </g>
      </g>
    </Svg>
  );
}

// ─── footer CTA ───────────────────────────────────────────────────────────
function Footer() {
  const css = `
    .ring { transform-box: fill-box; transform-origin: center; animation: ring 2.4s ease-out infinite; }
    @keyframes ring { from { transform: scale(1); opacity: .7; } to { transform: scale(1.25, 1.6); opacity: 0; } }
  `;
  return (
    <Svg h={190} css={css} title="Building something ambitious? Say hi.">
      <rect x="1" y="1" width={W - 2} height="188" rx="16" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <text className="fade-up" x={W / 2} y="50" fontSize="20" fill={C.gray} textAnchor="middle">building something ambitious?</text>
      <g className="fade-up" style={d(0.3)}>
        <rect className="ring" x={W / 2 - 110} y="82" width="220" height="60" rx="30" fill="none" stroke={C.red} strokeWidth="2" />
        <rect x={W / 2 - 110} y="82" width="220" height="60" rx="30" fill={C.red} />
        <text x={W / 2} y="120" fontSize="22" fontWeight="800" fill={C.white} textAnchor="middle">say hi ↗</text>
      </g>
    </Svg>
  );
}

// ─── write files ──────────────────────────────────────────────────────────
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
mkdirSync(out, { recursive: true });
const files: Record<string, React.ReactElement> = {
  "hero.svg": <Hero />,
  "stats.svg": <Stats />,
  "experience.svg": <Experience />,
  "project-trustgraph.svg": <ProjectCard p={projects.trustgraph} />,
  "project-opentrace.svg": <ProjectCard p={projects.opentrace} />,
  "project-perception.svg": <ProjectCard p={projects.perception} />,
  "footer.svg": <Footer />,
};

// GitHub card: real data in CI (GITHUB_TOKEN), fake data only for PREVIEW_DIR previews.
// Without either, the committed card is left untouched rather than overwritten with fake numbers.
const token = process.env.GITHUB_TOKEN;
const previewDir = process.env.PREVIEW_DIR;
if (token) {
  try {
    files["github.svg"] = <GitHubCard g={await fetchGitHub("rishicds", token)} Svg={Svg} W={W} />;
  } catch (e) {
    console.warn("! GitHub fetch failed, keeping the last github.svg:", (e as Error).message);
  }
} else if (previewDir) {
  mkdirSync(previewDir, { recursive: true });
  writeFileSync(join(previewDir, "github.svg"), renderToStaticMarkup(<GitHubCard g={previewData()} Svg={Svg} W={W} />));
  console.log("✓ github.svg (preview data) →", previewDir);
}
if (!files["github.svg"] && !existsSync(join(out, "github.svg"))) {
  files["github.svg"] = (
    <Svg h={120} title="GitHub stats syncing">
      <rect x="1" y="1" width={W - 2} height="118" rx="16" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <circle cx="44" cy="60" r="6" fill={C.red} />
      <circle className="pulse" cx="44" cy="60" r="6" fill={C.red} />
      <text x="64" y="67" fontSize="20" fill={C.light}>syncing live stats from GitHub…</text>
    </Svg>
  );
}

for (const [name, el] of Object.entries(files)) {
  writeFileSync(join(out, name), renderToStaticMarkup(el));
  console.log("✓", name);
}
