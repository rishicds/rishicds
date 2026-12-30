/**
 * Live GitHub numbers for the README cards, fetched from the GraphQL API inside
 * this repo's own workflow (GITHUB_TOKEN). The last good result is kept in
 * snapshot.json so local builds render real numbers too.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export type Live = {
  total: number;   // contributions, past year
  current: number; // current streak (days)
  longest: number; // best streak this year (days)
  repos: number;
  stars: number;
  lastPush: string; // YYYY-MM-DD
  repo: Record<string, { stars: number; forks: number }>;
  weeks: number[][]; // heatmap: weeks × weekdays, level 0–4, -1 = no day
  updated: string;
};

const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { totalContributions weeks { contributionDays { contributionCount weekday } } }
    }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100, orderBy: {field: PUSHED_AT, direction: DESC}) {
      totalCount
      nodes { name stargazerCount forkCount pushedAt }
    }
  }
}`;

export async function fetchLive(login: string, token: string): Promise<Live> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "readme-gen" },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  const json: any = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  const u = json.data.user;
  const cal = u.contributionsCollection.contributionCalendar;
  const counts: number[] = cal.weeks.flatMap((w: any) => w.contributionDays.map((d: any) => d.contributionCount));
  const { current, longest } = streaks(counts);
  const nz = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p: number) => nz[Math.floor(p * (nz.length - 1))] ?? 1;
  const level = (c: number) => (c === 0 ? 0 : c <= q(0.25) ? 1 : c <= q(0.5) ? 2 : c <= q(0.8) ? 3 : 4);
  const weeks: number[][] = cal.weeks.map((w: any) => {
    const col = new Array(7).fill(-1);
    for (const d of w.contributionDays) col[d.weekday] = level(d.contributionCount);
    return col;
  });
  const nodes: any[] = u.repositories.nodes;
  const repo: Live["repo"] = {};
  for (const n of nodes) repo[n.name] = { stars: n.stargazerCount, forks: n.forkCount };
  // the profile repo itself is pushed daily by this workflow, so it doesn't count as "my last push"
  const last = nodes.find((n) => n.name !== login)?.pushedAt ?? nodes[0]?.pushedAt ?? "";
  return {
    total: cal.totalContributions, current, longest, repos: u.repositories.totalCount,
    stars: nodes.reduce((a, n) => a + n.stargazerCount, 0), lastPush: last.slice(0, 10), repo, weeks,
    updated: new Date().toISOString().slice(0, 10),
  };
}

export function streaks(counts: number[]) {
  let longest = 0, run = 0;
  for (const c of counts) { run = c > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let i = counts.length - 1;
  if (i >= 0 && counts[i] === 0) i--; // today isn't over yet
  let current = 0;
  for (; i >= 0 && counts[i] > 0; i--) current++;
  return { current, longest };
}

export function loadSnapshot(path: string): Live {
  if (!existsSync(path)) throw new Error(`missing ${path}`);
  return JSON.parse(readFileSync(path, "utf8"));
}
export function saveSnapshot(path: string, live: Live) {
  writeFileSync(path, JSON.stringify(live, null, 2) + "\n");
}
