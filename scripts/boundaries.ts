// Download NYC boundary GeoJSON files for the map layers.
// Run with: npm run boundaries
//
// Idempotent — skips any file that already exists on disk.
//
// Fresh downloads are simplified with mapshaper before they are saved. The raw
// exports carry ~97k (CD) and ~80k (zip) vertices; every month step refills
// per-vertex elevation and colour for the extruded layer, so vertex count is
// directly frame cost. 15% retention with keep-shapes (no feature or island is
// dropped; shared borders stay topologically matched) keeps piers and
// shorelines recognisable at the maximum zoom, cutting vertices ~6x.
// Coordinates are rounded to 5 decimals (~1 m).

import { execFileSync } from "node:child_process";
import { access, writeFile, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAPSHAPER = "mapshaper@0.6.121";
const SIMPLIFY_ARGS = ["-simplify", "15%", "keep-shapes", "-o", "precision=0.00001", "format=geojson"];

const THIS_DIR = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(THIS_DIR, "..", "public", "data");

const BOUNDARIES = [
  {
    name: "MODZCTA (zip areas)",
    url: "https://data.cityofnewyork.us/api/geospatial/pri4-ifjk?method=export&format=GeoJSON",
    file: "zip-boundaries.geojson",
  },
  {
    name: "Community Districts (clipped to shoreline)",
    url: "https://data.cityofnewyork.us/api/geospatial/5crt-au7u?method=export&format=GeoJSON",
    file: "cd-boundaries.geojson",
  },
] as const;

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  console.log("=== On Location — boundary download ===\n");

  await mkdir(DATA_DIR, { recursive: true });

  for (const boundary of BOUNDARIES) {
    const dest = join(DATA_DIR, boundary.file);

    if (await fileExists(dest)) {
      console.log(`  ⏭ ${boundary.name} — already exists, skipping.`);
      continue;
    }

    console.log(`  Downloading ${boundary.name}…`);
    const res = await fetch(boundary.url);
    if (!res.ok) {
      throw new Error(
        `Failed to download ${boundary.name}: ${res.status} ${res.statusText}`,
      );
    }

    const text = await res.text();
    const rawPath = `${dest}.raw`;
    await writeFile(rawPath, text);
    console.log(`  Simplifying ${boundary.file}…`);
    execFileSync("npx", ["--yes", MAPSHAPER, rawPath, ...SIMPLIFY_ARGS, dest], { stdio: "inherit" });
    await rm(rawPath);
    console.log(`  ✓ Saved ${dest}`);
  }

  console.log("\nDone.");
}

main().catch((err: unknown) => {
  console.error("Boundary download failed:", err);
  process.exit(1);
});
