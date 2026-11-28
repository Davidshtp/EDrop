import { readdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const publicDir = "src/app/(public)";
const outputPath = "src/generated/landings.manifest.json";

function detectLandings() {
  if (!existsSync(publicDir)) return [];
  return readdirSync(publicDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !name.startsWith("[") && !name.startsWith("("))
    .filter((name) => existsSync(join(publicDir, name, "page.tsx")))
    .map((slug) => ({
      slug,
      configPath: `${publicDir}/${slug}/page.tsx`,
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

const landings = detectLandings();

writeFileSync(
  outputPath,
  `${JSON.stringify(
    { generatedAt: new Date().toISOString(), landings },
    null,
    2,
  )}\n`,
);

console.log(`[landings] ${landings.length} landing(s) detectada(s): ${landings.map((l) => l.slug).join(", ") || "ninguna"}`);