const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const execute = promisify(execFile);
const fields = {
  time: (v) => Number.isSafeInteger(v) && v > 0 && v < 4102444800,
  rssi: (v) => Number.isInteger(v) && v >= -127 && v < 0,
  noise: (v) => Number.isInteger(v) && v >= -127 && v < 0,
  rate: (v) => Number.isFinite(v) && v > 0 && v <= 100000,
  channel: (v) => Number.isInteger(v) && v > 0 && v <= 233,
  band: (v) => ["2.4", "5", "6"].includes(v),
  security: (v) =>
    ["Open", "WEP", "WPA", "WPA2", "WPA3", "WPA2/WPA3"].includes(v),
};
function decode(text, now = Date.now() / 1000) {
  const raw = text.trim();
  if (raw.length > 512 || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw))
    throw Error("Invalid sample");
  const data = JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
  if (
    !data ||
    typeof data !== "object" ||
    !fields.time(data.time) ||
    data.time > now + 86400 ||
    Object.entries(data).some(
      ([k, v]) => !Object.hasOwn(fields, k) || !fields[k](v),
    )
  )
    throw Error("Invalid metric");
  if (data.rssi == null ? Object.keys(data).length > 1 : !data.channel)
    throw Error("Incomplete link");
  return data;
}
async function readLink() {
  const { stdout } = await execute(
    "/usr/bin/vmtoolsd",
    ["--cmd", "info-get guestinfo.orbitlink"],
    { timeout: 1800, maxBuffer: 1024 },
  );
  return decode(stdout);
}
module.exports = { decode, readLink };
