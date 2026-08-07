import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the starter shell has been replaced by the link studio", async () => {
  const [page, layout] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(page, /AI & Beyond Link Studio/);
  assert.match(page, /go\.aiandbeyond\.ai/);
  assert.match(page, /Create a short link/);
  assert.match(layout, /AI & Beyond Link Studio/);
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview|react-loading-skeleton/);
});
