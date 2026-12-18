const fs = require("node:fs/promises");
const { readLink } = require("./link.cjs");
const formats = ["html", "json", "csv"];
const scope =
  "Mac current-link samples only. No nearby networks, clients or traffic were inspected. A change can reflect roaming. These readings cannot verify access point identity or rule out an attack.";
const policy =
  "Review signal below -75 dBm or SNR below 15 dB for three consecutive samples. These are local display thresholds.";
const snr = (s) => (s.noise == null ? null : s.rssi - s.noise);
function assess(rows) {
  const last = rows.at(-1);
  if (!last?.rssi || rows.length < 2) return null;
  const strengths = rows.map((s) => s.rssi);
  const mean =
    Math.round((10 * strengths.reduce((a, b) => a + b, 0)) / rows.length) / 10;
  const changes = [];
  for (let i = 1; i < rows.length; i++) {
    for (const key of ["security", "band", "channel"]) {
      const a = rows[i - 1][key],
        b = rows[i][key];
      if (a != null && b != null && a !== b)
        changes.push({ time: rows[i].time, field: key, from: a, to: b });
    }
  }
  const findings = [];
  const add = (level, title, detail) => findings.push({ level, title, detail });
  if (!last.security)
    add(
      "Unknown",
      "Security mode unavailable",
      "Check the router configuration before drawing conclusions.",
    );
  else if (["Open", "WEP", "WPA"].includes(last.security))
    add(
      "Review",
      last.security + " network",
      "Check the network with its operator. On your own router, prefer WPA3 or WPA2 with AES.",
    );
  else if (last.security === "WPA3")
    add(
      "Observed",
      "WPA3 reported",
      "The current link reports WPA3. Router firmware and management frame settings were not checked.",
    );
  else
    add(
      "Check",
      last.security + " reported",
      "Check the router for WPA3 support and verify AES is used for WPA2. Cipher details are unavailable here.",
    );
  if (changes.some((e) => e.field === "security"))
    add(
      "Review",
      "Security mode changed",
      "Confirm whether a network switch or router update was expected.",
    );
  const recent = rows.slice(-3);
  if (recent.length === 3 && recent.every((s) => s.rssi < -75))
    add(
      "Review",
      "Sustained weak signal",
      "Move closer to the access point and compare the next readings.",
    );
  if (recent.length === 3 && recent.every((s) => snr(s) != null && snr(s) < 15))
    add(
      "Review",
      "Low signal-to-noise ratio",
      "Compare readings at another location and check for local interference.",
    );
  if (last.noise == null)
    add(
      "Unknown",
      "Noise unavailable",
      "Signal-to-noise ratio cannot be calculated for the latest sample.",
    );
  return {
    source: "CoreWLAN via VMware Tools",
    scope,
    policy,
    from: rows[0].time,
    to: last.time,
    mean,
    min: Math.min(...strengths),
    max: Math.max(...strengths),
    changes,
    findings,
  };
}
// Keep only measurements read by the main process. A stalled bridge never
// refreshes the receipt time just because the same value was read again.
function monitor(read = readLink, clock = Date.now) {
  let rows = [],
    generation = 0,
    reading = false;
  function clear() {
    generation++;
    rows = [];
  }
  async function poll() {
    if (reading) throw Error("Read in progress");
    reading = true;
    const session = generation;
    try {
      const s = await read();
      if (session !== generation) throw Error("Ended session");
      const prev = rows.at(-1),
        now = clock();
      if (
        !prev ||
        now < prev.received ||
        s.time < prev.time ||
        s.time - prev.time > 15 ||
        !s.rssi ||
        !prev.rssi
      ) {
        if (!prev || s.time !== prev.time) rows = [{ ...s, received: now }];
      } else if (s.time !== prev.time) {
        if (now - prev.received > 15000) rows = [];
        rows = [...rows.slice(-59), { ...s, received: now }];
      }
      return { rows, report: assess(rows) };
    } catch (e) {
      if (session === generation) clear();
      throw e;
    } finally {
      reading = false;
    }
  }
  function snapshot() {
    const report = assess(rows);
    const age = clock() - (rows.at(-1)?.received ?? 0);
    if (!report || age > 15000 || age < 0) throw Error("No fresh measurements");
    return {
      ...report,
      version: 1,
      samples: rows.map(({ received, ...s }) => ({ ...s, snr: snr(s) })),
    };
  }
  return { poll, snapshot, clear };
}
const columns = [
  "time",
  "band",
  "channel",
  "security",
  "rssi",
  "noise",
  "snr",
  "rate",
];
const labels = [
  "UTC",
  "Band (GHz)",
  "Channel",
  "Security",
  "RSSI (dBm)",
  "Noise (dBm)",
  "SNR (dB)",
  "Tx (Mbps)",
];
const iso = (t) => new Date(t * 1000).toISOString();
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
function render(data, format) {
  if (format === "json") return JSON.stringify(data, null, 2);
  const values = data.samples.map((s) =>
    columns.map((k) => (k === "time" ? iso(s.time) : (s[k] ?? ""))),
  );
  if (format === "csv")
    return (
      [labels, ...values].map((line) => line.join(",")).join("\r\n") + "\r\n"
    );
  if (format !== "html") throw Error("Unsupported format");
  const table = (row, tag) =>
    "<tr>" +
    row.map((v) => "<" + tag + ">" + escape(v) + "</" + tag + ">").join("") +
    "</tr>";
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Orbit · Link report</title><style>body{font:16px/1.55 system-ui;max-width:980px;margin:4% auto;padding:0 20px;color:#15273d}h1{margin:0}strong,h2{color:#086259}section{border-left:4px solid #188876;padding:10px 20px;background:#eff8f6;margin:1em 0}article{overflow:auto}table{border-collapse:collapse;font-size:14px;width:100%}td,th{padding:10px;border-bottom:1px solid #cad6db;text-align:left}small{color:#546577}</style>
 <strong>ORBIT · MAC WI-FI</strong><h1>Current connection report</h1>
 <small>${data.source} · ${iso(data.from)} to ${iso(data.to)}</small>
 <p>${values.length} samples · Average signal ${data.mean} dBm · Range ${data.min} to ${data.max} dBm</p>
 ${data.findings.map((f) => `<section><strong>${escape(f.level)} · ${escape(f.title)}</strong><br>${escape(f.detail)}</section>`).join("")}
 <h2>Changes in this window</h2>${data.changes.map((e) => `<p>${iso(e.time)} · ${e.field} · ${escape(e.from)} → ${escape(e.to)}</p>`).join("") || "No changes observed in comparable band, channel or security readings."}
 <p>${data.scope}</p><small>${data.policy} Tx is the wireless transmit rate, not internet throughput. Blank values are unavailable.</small>
 <h2>Measurements</h2><article><table>${table(labels, "th")}${values.map((row) => table(row, "td")).join("")}</table></article></html>`;
}
async function save(w, dialog, source, format) {
  if (!formats.includes(format)) throw Error("Invalid format");
  const data = source.snapshot();
  const pick = await dialog.showSaveDialog(w, {
    defaultPath: "Orbit-Link-" + data.to + "." + format,
    filters: [{ name: "Mac Wi-Fi", extensions: [format] }],
  });
  if (pick.canceled || !pick.filePath) return false;
  if (!pick.filePath.endsWith("." + format))
    throw Error("Unexpected extension");
  await fs.writeFile(pick.filePath, render(data, format), {
    flag: "wx",
    mode: 0o600,
  });
  return true;
}
module.exports = { monitor, assess, render, save };
