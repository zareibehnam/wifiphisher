const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { valid, example, content } = require("./dist/schema.cjs");
const { writeCard, readCard, exchange } = require("./template-files.cjs");
async function run() {
  const dir = await fs.mkdtemp(
    require("node:path").join(require("node:os").tmpdir(), "orbit-card-"),
  );
  const file = dir + "/lesson.orbit.json";
  assert.ok(valid(example));
  await writeCard(file, example);
  assert.deepEqual(await readCard(file), example);
  await assert.rejects(writeCard(file, example));
  const fallback = { ...example, locale: "fa", copy: { en: example.copy.en } };
  assert(valid(fallback));
  assert.equal(content(fallback).language, "en");
  for (const patch of [
    { version: 0 },
    { version: 2 },
    { locale: "xx" },
    { layout: "HTML" },
    { color: "url" },
    { font: "constructor" },
    { size: 99 },
    { form: {} },
    { script: "x" },
    { password: "x" },
    { fields: ["secret"] },
    { copy: {} },
    { copy: { ...example.copy, de: null } },
    { copy: { ...example.copy, en: { ...example.copy.en, token: "x" } } },
  ]) {
    assert(!valid({ ...example, ...patch }));
  }
  for (const v of [
    "",
    "   ",
    null,
    "a".repeat(91),
    "<script>",
    "javascript:demo",
    "https://example.invalid",
    "host.invalid",
    "onload=x",
    "url(x)",
    "a@b",
    "fetch('x')",
    "\u202e",
    {},
  ]) {
    assert(
      !valid({ ...example, copy: { en: { ...example.copy.en, heading: v } } }),
    );
  }
  const bad = dir + "/bad.json";
  for (const text of [
    "{",
    Buffer.from([255]),
    " ".repeat(16385),
    JSON.stringify({ ...example, action: "submit" }),
    JSON.stringify({ ...example, version: 3 }),
  ]) {
    await fs.writeFile(bad, text);
    await assert.rejects(readCard(bad));
  }
  await fs.symlink(file, dir + "/alias.json");
  await assert.rejects(readCard(dir + "/alias.json"));
  await assert.rejects(writeCard(dir + "/x.html", example));
  const cancel = async () => ({ canceled: true });
  assert.equal(
    await exchange(null, { showOpenDialog: cancel }, "card-open"),
    null,
  );
  assert.equal(
    await exchange(null, { showSaveDialog: cancel }, "card-save", example),
    null,
  );
  console.log(
    "PASS: schema, locale fallback, v1 file round-trip, exclusive save, cancel, unsafe content, invalid bytes, oversize and symlink rejection",
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
