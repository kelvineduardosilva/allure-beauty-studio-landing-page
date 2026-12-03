import { cpSync, mkdirSync, rmSync } from "node:fs";

const output = new URL("./dist/", import.meta.url);
const entries = ["index.html", "privacidade.html", "assets"];

// Keep the static pages, module imports and media URLs identical to the source.
rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const entry of entries) {
  cpSync(new URL(entry, import.meta.url), new URL(entry, output), { recursive: true });
}
console.log("Site estático preparado em dist/.");
