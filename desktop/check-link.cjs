const fs = require("node:fs/promises");
module.exports = async (w) => {
  const run = (fn) =>
    w.webContents.executeJavaScript("(" + fn.toString() + ")()");
  const sample = await run(async () => {
    const wait = async (cond) => {
      for (let i = 0; i < 160; i++) {
        if (cond()) return;
        await new Promise((r) => setTimeout(r, 150));
      }
      throw Error(document.body.innerText.slice(0, 250));
    };
    const el = (s) => document.querySelector(s);
    el("#use-mac").click();
    await wait(() => el("#link-state")?.textContent === "Live");
    await wait(() => parseInt(el("#sample-count").textContent) >= 3);
    const value = (await window.lab.request("mac-link")).rows.at(-1);
    await wait(() =>
      [value.rssi, value.channel, value.noise, value.rate]
        .filter((x) => x != null)
        .every((x) => el("main").innerText.includes(String(x))),
    );
    if (el("aside") || el("#link-state.warn") || !value.rssi)
      throw Error("unexpected simulation data");
    return value;
  });
  await fs.writeFile(
    "../mac-wifi.png",
    (await w.webContents.capturePage()).toPNG(),
  );
  console.log(
    "PASS: live samples and rendered link metrics",
    JSON.stringify(sample),
  );
  await run(async () => {
    const now = Date.now;
    try {
      Date.now = () => now() + 30000;
      await new Promise((r) => setTimeout(r, 1500));
      if (
        document.querySelector("#link-state").textContent !== "Stale snapshot"
      )
        throw Error("stale detection");
    } finally {
      Date.now = now;
    }
    document.querySelector("#use-simulation").click();
    await new Promise((r) => setTimeout(r, 300));
    if (
      !document.querySelector("aside") ||
      document.querySelector("#link-state")
    )
      throw Error("switch back");
  });
  console.log("PASS: stale clock test and switch back to simulation");
};
