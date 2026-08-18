import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("exports the playable game as a static page", async () => {
  const html = await readFile(new URL("dist/client/index.html", root), "utf8");
  assert.match(html, /Letter Rush/);
  assert.match(html, /THINK FAST/);
  assert.match(html, /WHO.S PLAYING/);
  assert.doesNotMatch(html, /codex-preview/);
  await access(new URL("dist/client/404.html", root));
});

test("ships the game mechanics in the client bundle", async () => {
  const source = await readFile(new URL("app/page.tsx", root), "utf8");
  assert.match(source, /Date\.now\(\) \+ 10_000/);
  assert.match(source, /setUsedLetters/);
  assert.match(source, /score: player\.score \+ 1/);
  assert.match(source, /"game-over"/);
  assert.match(source, /2–6 players/);
});
