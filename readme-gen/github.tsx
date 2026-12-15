/**
 * Self-hosted GitHub stats card: replaces the shared public stat services
 * (which rate-limit) with data pulled straight from the GitHub GraphQL API
 * inside this repo's own Action, using its GITHUB_TOKEN.
 */
import React from "react";

export type Day = { date: string; count: number };
export type GitHubData = {
  login: string;
  days: Day[]; // last ~year, oldest first
  total: number;
  repos: number;
  stars: number;
  followers: number;
  langs: { name: string; pct: number }[];
  updated: string;
};

const QUERY = `query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100, orderBy: {field: PUSHED_AT, direction: DESC}) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 8, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name } } }
      }
    }
  }
}`;

export async function fetchGitHub(login: string, token: string): Promise<GitHubData> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "readme-gen" },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  const json: any = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  const u = json.data.user;
  const cal = u.contributionsCollection.contributionCalendar;
  const days: Day[] = cal.weeks.flatMap((w: any) => w.contributionDays.map((d: any) => ({ date: d.date, count: d.contributionCount })));

  const bytes = new Map<string, number>();
  let stars = 0;
  for (const r of u.repositories.nodes) {
    stars += r.stargazerCount;
    for (const e of r.languages.edges) bytes.set(e.node.name, (bytes.get(e.node.name) ?? 0) + e.size);
  }
  // Notebooks and markup skew byte counts; keep the languages people care about.
  for (const skip of ["Jupyter Notebook", "HTML", "CSS", "SCSS"]) bytes.delete(skip);
  const sum = [...bytes.values()].reduce((a, b) => a + b, 0) || 1;
  const langs = [...bytes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, b]) => ({ name, pct: (b / sum) * 100 }));

  return {
    login, days, total: cal.totalContributions, repos: u.repositories.totalCount, stars,
    followers: u.followers.totalCount, langs, updated: new Date().toISOString().slice(0, 10),
  };
}

export function streaks(days: Day[]) {
  let longest = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--; // today not over yet
  let current = 0;
  for (; i >= 0 && days[i].count > 0; i--) current++;
  return { current, longest };
}

/** Deterministic fake data, only for local previews (never committed). */
export function previewData(): GitHubData {
  const days: Day[] = [];
  const start = new Date("2025-12-14");
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 371; i++) {
    const dt = new Date(start.getTime() + i * 864e5);
    const busy = Math.sin(i / 23) + rnd() * 1.6;
    days.push({ date: dt.toISOString().slice(0, 10), count: busy > 1 ? Math.floor(rnd() * 14) + 1 : 0 });
  }
  return {
    login: "rishicds", days, total: days.reduce((a, d) => a + d.count, 0), repos: 82, stars: 17, followers: 0,
    langs: [{ name: "TypeScript", pct: 71 }, { name: "Python", pct: 12 }, { name: "Go", pct: 8 }, { name: "JavaScript", pct: 5 }, { name: "C++", pct: 4 }],
    updated: "preview",
  };
}

const C = {
  bg: "#0a0a0a", panel: "#111111", line: "#262626", dim: "#6b6b6b", gray: "#9a9a9a",
  light: "#d6d6d6", white: "#f5f5f5", red: "#e63946", deep: "#b3001b",
};
const HEAT = ["#1a1a1a", "#3d0a12", "#6e0f1c", "#b3001b", "#e63946"];
const LANG = ["#e63946", "#b3001b", "#7a0f1e", "#6b6b6b", "#3a3a3a"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (n: number) => n.toLocaleString("en-US");

export function GitHubCard({ g, Svg, W }: { g: GitHubData; Svg: any; W: number }) {
  const { current, longest } = streaks(g.days);

  // heatmap geometry: columns = weeks (Sunday-start like GitHub)
  const first = new Date(g.days[0].date + "T00:00:00Z").getUTCDay();
  const cols = Math.ceil((g.days.length + first) / 7);
  const gx = 40, gy = 222, pitch = (W - gx * 2) / cols, cell = pitch - 3;
  const nonzero = g.days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p: number) => nonzero[Math.floor(p * (nonzero.length - 1))] ?? 1;
  const level = (c: number) => (c === 0 ? 0 : c <= q(0.25) ? 1 : c <= q(0.5) ? 2 : c <= q(0.8) ? 3 : 4);
  const gridH = 7 * pitch;
  const ly = gy + gridH + 62;

  const metrics = [
    { n: fmt(g.total), l: "contributions", s: "past year" },
    { n: `${current}d`, l: "current streak", s: current > 0 ? "and counting" : "time to ship" },
    { n: `${longest}d`, l: "longest streak", s: "past year" },
    { n: fmt(g.repos), l: "repositories", s: `${fmt(g.stars)} stars` },
  ];
  const mw = (W - 80) / 4;
  const legendRows = (() => { let x = 0, rows = 1; for (const l of g.langs) { const w = `${l.name} ${l.pct.toFixed(0)}%`.length * 10.5 + 44; if (x + w > W - 80 && x > 0) { rows++; x = 0; } x += w; } return rows; })();
  const h = ly + 36 + legendRows * 32;

  const css = `
    .col { opacity: 0; animation: fade .35s ease forwards; }
    .scan { animation: scan 7s linear infinite 2.5s; opacity: 0; }
    @keyframes scan { 0% { transform: translateX(0); opacity: 0; } 5% { opacity: 1; } 95% { opacity: 1; } 100% { transform: translateX(${W - gx * 2}px); opacity: 0; } }
    .seg { transform-box: fill-box; transform-origin: left; transform: scaleX(0); animation: grow 1s cubic-bezier(.2,.7,.2,1) forwards; }
    @keyframes grow { to { transform: scaleX(1); } }
  `;

  const weeks: React.ReactNode[] = [];
  const monthLabels: React.ReactNode[] = [];
  let lastMonth = -1;
  for (let c = 0; c < cols; c++) {
    const cells: React.ReactNode[] = [];
    for (let r = 0; r < 7; r++) {
      const i = c * 7 + r - first;
      if (i < 0 || i >= g.days.length) continue;
      const day = g.days[i];
      cells.push(<rect key={r} x={gx + c * pitch} y={gy + r * pitch} width={cell} height={cell} rx="2.5" fill={HEAT[level(day.count)]} />);
      if (r === 0 || (c === 0 && cells.length === 1)) {
        const m = new Date(day.date + "T00:00:00Z").getUTCMonth();
        if (m !== lastMonth && c < cols - 2) {
          monthLabels.push(<text key={c} x={gx + c * pitch} y={gy - 10} fontSize="14" fill={C.dim}>{MONTHS[m]}</text>);
          lastMonth = m;
        }
      }
    }
    weeks.push(<g key={c} className="col" style={{ animationDelay: `${0.4 + c * 0.025}s` }}>{cells}</g>);
  }

  let lx = gx;
  return (
    <Svg h={h} css={css} title={`GitHub: ${fmt(g.total)} contributions in the past year, current streak ${current} days, longest ${longest} days, ${g.repos} repositories`}>
      <defs>
        <linearGradient id="scanG" x1="0" x2="1">
          <stop offset="0" stopColor={C.red} stopOpacity="0" />
          <stop offset="1" stopColor={C.red} stopOpacity=".35" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width={W - 2} height={h - 2} rx="16" fill={C.panel} stroke={C.line} strokeWidth="2" />

      <g className="fade-up">
        <text x={gx} y="48" fontSize="18" fill={C.red}>▍<tspan fill={C.white} fontWeight="700">github.com/{g.login}</tspan></text>
        <text x={W - gx} y="48" fontSize="14" fill={C.dim} textAnchor="end">synced {g.updated}</text>
      </g>

      {metrics.map((m, i) => (
        <g key={i} className="fade-up" style={{ animationDelay: `${0.1 + i * 0.12}s` }}>
          <text x={gx + i * mw} y="112" fontSize="34" fontWeight="800" fill={C.white}>{m.n}</text>
          <text x={gx + i * mw} y="142" fontSize="18" fill={C.light}>{m.l}</text>
          <text x={gx + i * mw} y="166" fontSize="17" fill={C.gray}>{m.s}</text>
        </g>
      ))}

      {monthLabels}
      {weeks}
      <rect className="scan" x={gx - 24} y={gy - 4} width="24" height={gridH + 4} fill="url(#scanG)" />

      {/* languages */}
      <text className="fade-up" style={{ animationDelay: "1.2s" }} x={gx} y={ly - 22} fontSize="17" fill={C.gray}>languages by code written</text>
      {g.langs.map((l, i) => {
        const w = ((W - gx * 2) * l.pct) / 100;
        const x = lx;
        lx += w;
        return <rect key={l.name} className="seg" style={{ animationDelay: `${1.3 + i * 0.12}s` }} x={x} y={ly - 8} width={Math.max(w - 2, 1)} height="10" rx="3" fill={LANG[i]} />;
      })}
      <g className="fade-up" style={{ animationDelay: "1.9s" }}>
        {(() => {
          let tx = gx, row = 0;
          return g.langs.map((l, i) => {
            const label = `${l.name} ${l.pct.toFixed(0)}%`;
            const w = label.length * 10.5 + 44;
            if (tx + w > W - gx && tx > gx) { row++; tx = gx; }
            const x = tx, y = ly + 32 + row * 32;
            tx += w;
            return (
              <g key={l.name}>
                <circle cx={x + 7} cy={y} r="7" fill={LANG[i]} />
                <text x={x + 22} y={y + 6} fontSize="17" fill={C.light}>{label}</text>
              </g>
            );
          });
        })()}
      </g>
    </Svg>
  );
}
