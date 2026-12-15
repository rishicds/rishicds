/**
 * Renders the README's ASCII-art cards (ascii.tsx) to animated SVGs in ../assets.
 * GitHub can't run JS in a README, so the React happens here, at build time:
 * every frame is precomputed and played back with CSS keyframes.
 *
 *   npm run build                       → all cards (github card needs GITHUB_TOKEN)
 *   PREVIEW_DIR=/tmp/x npm run build    → also writes a github card with fake data there
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { About, Activity, Footer, Hero, Svg, W, C, WorkCard, works } from "./ascii";
import { fetchGitHub, previewData } from "./github";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
mkdirSync(out, { recursive: true });

const files: Record<string, React.ReactElement> = {
  "hero.svg": <Hero />,
  "about.svg": <About />,
  "work-trustgraph.svg": <WorkCard w={works.trustgraph} />,
  "work-opentrace.svg": <WorkCard w={works.opentrace} />,
  "work-perception.svg": <WorkCard w={works.perception} />,
  "footer.svg": <Footer />,
};

// Activity card: real data in CI; fake data only into PREVIEW_DIR; never overwrite real data with fakes.
const token = process.env.GITHUB_TOKEN;
const previewDir = process.env.PREVIEW_DIR;
if (token) {
  try {
    files["github.svg"] = <Activity g={await fetchGitHub("rishicds", token)} />;
  } catch (e) {
    console.warn("! GitHub fetch failed, keeping the last github.svg:", (e as Error).message);
  }
}
if (previewDir) {
  mkdirSync(previewDir, { recursive: true });
  writeFileSync(join(previewDir, "github.svg"), renderToStaticMarkup(<Activity g={previewData()} />));
  console.log("✓ github.svg (preview data) →", previewDir);
}
if (!files["github.svg"] && !existsSync(join(out, "github.svg"))) {
  files["github.svg"] = (
    <Svg h={110} title="GitHub activity syncing">
      <rect x="1" y="1" width={W - 2} height="108" rx="14" fill={C.panel} stroke={C.line} strokeWidth="2" />
      <text x="36" y="62" fontSize="17" fill={C.gray}><tspan fill={C.red}>$</tspan> syncing activity from github<tspan className="blink" fill={C.red}>_</tspan></text>
    </Svg>
  );
}

for (const [name, el] of Object.entries(files)) {
  const svg = renderToStaticMarkup(el);
  writeFileSync(join(out, name), svg);
  console.log("✓", name, `${(svg.length / 1024).toFixed(0)}KB`);
}
