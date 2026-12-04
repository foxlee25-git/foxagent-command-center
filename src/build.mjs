import * as esbuild from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const THEME_IDS = [
  "obsidian-studio",
  "cyber-bunker",
  "sunlit-atelier",
  "retro-guild",
  "gameboy-lab",
];

async function loadThemeScenes() {
  const scenes = {};
  const themesDir = path.join(ROOT, "assets", "themes");
  for (const id of THEME_IDS) {
    const jpgPath = path.join(themesDir, `${id}.jpg`);
    const pngPath = path.join(themesDir, `${id}.png`);
    try {
      const buf = await fs.readFile(jpgPath);
      scenes[id] = `data:image/jpeg;base64,${buf.toString("base64")}`;
    } catch {
      try {
        const buf = await fs.readFile(pngPath);
        scenes[id] = `data:image/png;base64,${buf.toString("base64")}`;
      } catch {
        scenes[id] = "";
      }
    }
  }
  return scenes;
}

async function build() {
  const result = await esbuild.build({
    entryPoints: [path.join(__dirname, "ui", "app.js")],
    bundle: true,
    minify: true,
    format: "iife",
    target: ["es2022"],
    write: false,
  });

  const bundledJs = result.outputFiles[0].text;
  const css = await fs.readFile(path.join(__dirname, "ui", "styles.css"), "utf-8");
  const template = await fs.readFile(path.join(__dirname, "ui", "template.html"), "utf-8");
  const scenes = await loadThemeScenes();
  const scenesScript = `window.__THEME_SCENES__ = ${JSON.stringify(scenes)};\n`;

  const finalHtml = template
    .replace("/*__INLINE_CSS__*/", () => css)
    .replace("/*__INLINE_JS__*/", () => scenesScript + bundledJs);

  const distDir = path.join(ROOT, "dist");
  await fs.mkdir(distDir, { recursive: true });
  const outPath = path.join(distDir, "app.html");
  await fs.writeFile(outPath, finalHtml, "utf-8");

  // Also mirror theme images into public/assets/themes for Vercel Edge CDN static serving
  const pubThemesDir = path.join(ROOT, "public", "assets", "themes");
  await fs.mkdir(pubThemesDir, { recursive: true });
  for (const id of THEME_IDS) {
    const srcImg = path.join(ROOT, "assets", "themes", `${id}.jpg`);
    try {
      await fs.copyFile(srcImg, path.join(pubThemesDir, `${id}.jpg`));
    } catch {}
  }

  console.log(`Built ${outPath} (${(Buffer.byteLength(finalHtml, "utf-8") / 1024).toFixed(1)} KB)`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
