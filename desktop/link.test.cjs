const assert = require("node:assert/strict");
const { decode } = require("./link.cjs");
const encode = (x) => Buffer.from(JSON.stringify(x)).toString("base64");
const ok = {
  time: 1234,
  rssi: -55,
  channel: 149,
  noise: -93,
  band: "5",
  rate: 864,
  security: "WPA3",
};
assert.deepEqual(decode(encode(ok), 1235), ok);
assert.deepEqual(decode(encode(ok), 1200), ok);
assert.deepEqual(decode(encode({ time: 1234 }), 1235), { time: 1234 });
for (const x of [
  { ssid: "invalid" },
  { rssi: 0 },
  { noise: "0" },
  { band: "other" },
  { time: 999999 },
  { channel: 0 },
  { rate: -10 },
  { security: "unknown" },
  { constructor: 1 },
]) {
  assert.throws(() => decode(encode({ ...ok, ...x }), 1235));
}
for (const x of [
  "",
  "!",
  "A".repeat(513),
  encode({ time: 1234, noise: -90 }),
  encode({ rssi: -50, time: 1234 }),
])
  assert.throws(() => decode(x));
console.log(
  "PASS: fixed schema, disconnected, unexpected fields, invalid ranges, oversized and malformed input",
);
