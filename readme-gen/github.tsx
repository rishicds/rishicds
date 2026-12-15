/**
 * Self-hosted GitHub stats card: replaces the shared public stat services
 * (which rate-limit) with data pulled straight from the GitHub GraphQL API
 * inside this repo's own Action, using its GITHUB_TOKEN.
 */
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

