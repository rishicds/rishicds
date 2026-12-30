/**
 * Renders the README's bento cards (bento.tsx) to animated SVGs in ../assets.
 * GitHub can't run JS in a README, so React runs here at build time and the
 * motion is plain CSS/SMIL baked into each SVG.
 *
 * In CI, GITHUB_TOKEN fetches live numbers and refreshes snapshot.json;
 * locally the last snapshot is used, so the cards always show real data.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BrainBoost, GitHubStats, Header, More, Musix, Namewire, OpenTrace, PerceptionFeatured, Tldr, TrustGraph, Website } from "./bento";
import { fetchLive, loadSnapshot, saveSnapshot, type Live } from "./github";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "assets");
const snap = join(here, "snapshot.json");
mkdirSync(out, { recursive: true });

let live: Live = loadSnapshot(snap);
if (process.env.GITHUB_TOKEN) {
  try {
    live = await fetchLive("rishicds", process.env.GITHUB_TOKEN);
    saveSnapshot(snap, live);
  } catch (e) {
    console.warn("! GitHub fetch failed, using snapshot.json:", (e as Error).message);
  }
}

const files: Record<string, React.ReactElement> = {
  "header.svg": <Header />,
  "website.svg": <Website />,
  "featured-namewire.svg": <Namewire live={live} />,
  "featured-perception.svg": <PerceptionFeatured />,
  "card-trustgraph.svg": <TrustGraph live={live} />,
  "card-opentrace.svg": <OpenTrace live={live} />,
  "card-brainboost.svg": <BrainBoost live={live} />,
  "card-tldr.svg": <Tldr live={live} />,
  "card-musix.svg": <Musix live={live} />,
  "card-more.svg": <More live={live} />,
  "github-stats.svg": <GitHubStats live={live} />,
};
for (const [name, el] of Object.entries(files)) {
  const svg = renderToStaticMarkup(el);
  writeFileSync(join(out, name), svg);
  console.log("✓", name, `${(svg.length / 1024).toFixed(0)}KB`);
}
