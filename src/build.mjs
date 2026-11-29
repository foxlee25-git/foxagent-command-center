import * as esbuild from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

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

  // Use function replacer so '$' sequences in minified JS aren't treated as regex replacements
  const finalHtml = template
    .replace("/*__INLINE_CSS__*/", () => css)
    .replace("/*__INLINE_JS__*/", () => bundledJs);

  const distDir = path.join(ROOT, "dist");
  await fs.mkdir(distDir, { recursive: true });
  const outPath = path.join(distDir, "app.html");
  await fs.writeFile(outPath, finalHtml, "utf-8");
  console.log(`Built ${outPath} (${(Buffer.byteLength(finalHtml, "utf-8") / 1024).toFixed(1)} KB)`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
