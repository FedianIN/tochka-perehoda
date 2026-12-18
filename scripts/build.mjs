// Сборка сайта: копирует публикуемые файлы в dist/ и проверяет локальные ссылки.
// Запуск: node scripts/build.mjs
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist");

// Только то, что нужно сайту в проде. Документы, PDF, PNG-макеты и CLAUDE.md не попадают.
const publish = [
  "index.html",
  "oferta.html",
  "privacy.html",
  "404.html",
  "css",
  "js",
  "assets",
  ".well-known",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "site.webmanifest",
  "CNAME",
  ".nojekyll",
];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const item of publish) {
  const src = join(root, item);
  if (!existsSync(src)) throw new Error(`Нет файла для публикации: ${item}`);
  cpSync(src, join(out, item), { recursive: true });
}

// Проверка: локальные src/href в HTML должны указывать на существующие файлы в dist/.
const htmlFiles = ["index.html", "oferta.html", "privacy.html", "404.html"];
const attr = /(?:src|href)="([^"#?]+)"/g;
const missing = [];
for (const file of htmlFiles) {
  const text = readFileSync(join(out, file), "utf8");
  for (const [, ref] of text.matchAll(attr)) {
    if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(ref)) continue;
    const target = ref.startsWith("/") ? join(out, ref) : join(out, ref);
    if (!existsSync(target) || (statSync(target).isDirectory() && !existsSync(join(target, "index.html")))) {
      missing.push(`${file} -> ${ref}`);
    }
  }
}
if (missing.length) {
  console.error("Битые локальные ссылки:\n" + missing.join("\n"));
  process.exit(1);
}

console.log(`Сборка готова: ${out}`);
