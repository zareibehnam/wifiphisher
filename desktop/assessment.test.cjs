const assert = require("node:assert/strict");
const { monitor, assess, save, render } = require("./assessment.cjs");
const sample = {
  time: 1,
  band: "5",
  channel: 36,
  rssi: -75,
  noise: -90,
  security: "WPA3",
};
async function test() {
  let t = 1000,
    s = { ...sample };
  const m = monitor(
    async () => s,
    () => t,
  );
  await m.poll();
  await m.poll();
  assert.throws(m.snapshot);
  s.time++;
  await m.poll();
  assert.equal(m.snapshot().samples.length, 2);
  assert.equal(m.snapshot().samples[0].snr, 15);
  assert.equal(m.snapshot().findings.length, 1);
  t += 15001;
  await m.poll();
  assert.throws(m.snapshot);
  s.time++;
  await m.poll();
  assert.throws(m.snapshot);
  for (let i = 0; i < 64; i++) {
    s.time++;
    t += 1000;
    await m.poll();
  }
  assert.equal(m.snapshot().samples.length, 60);
  assert.equal(m.snapshot().findings.length, 1);
  s.security = "Open";
  s.channel = 44;
  s.rssi = -76;
  for (let i = 0; i < 3; i++) {
    s.time++;
    await m.poll();
  }
  const data = m.snapshot();
  assert.equal(data.findings.filter((f) => f.level === "Review").length, 4);
  assert.equal(data.changes.length, 2);
  assert.equal(data.samples.at(-1).snr, 14);
  assert(!render(data, "json").includes("received"));
  assert.equal(render(data, "csv").trim().split("\n").length, 61);
  assert(!render(data, "html").includes("<script"));
  assert.equal(
    await save(
      null,
      { showSaveDialog: async () => ({ canceled: true }) },
      m,
      "html",
    ),
    false,
  );
  await assert.rejects(save(null, null, m, "exe"));
  s = { time: ++s.time };
  await m.poll();
  assert.throws(m.snapshot);
  assert.equal(
    assess([sample, { time: 2, rssi: -50 }]).findings.filter(
      (f) => f.level === "Unknown",
    ).length,
    2,
  );
  s = { ...sample };
  await m.poll();
  s.time++;
  await m.poll();
  m.clear();
  assert.throws(m.snapshot);
  console.log(
    "PASS: receipt freshness, duplicate samples, limits, threshold boundaries, changes, missing values, reset, export formats",
  );
}
test().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
