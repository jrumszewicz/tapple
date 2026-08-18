import { readFile, writeFile } from "node:fs/promises";

const files = ["dist/client/index.html", "dist/client/404.html", "dist/client/index.rsc"];

for (const file of files) {
  const source = await readFile(file, "utf8");
  const portable = source
    .replaceAll('"/./_next', '"./_next')
    .replaceAll("'/./_next", "'./_next")
    .replaceAll('"/favicon.svg"', '"./favicon.svg"')
    .replaceAll('\\"/favicon.svg\\"', '\\"./favicon.svg\\"');
  await writeFile(file, portable);
}
