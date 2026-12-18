const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs/promises");
const { dialog } = require("electron");
module.exports = async (w, checks) => {
  const run = (fn) =>
    w.webContents.executeJavaScript("(" + fn.toString() + ")()");
  const result = await run(async () => {
    for (let i = 0; i < 200; i++) {
      const status = document.querySelector("#link-state")?.textContent;
      const count = parseInt(
        document.querySelector("#sample-count")?.textContent,
      );
      if (document.querySelector("aside,.shell"))
        throw Error("Unexpected simulation view");
      if (
        status === "Live" &&
        count >= 7 &&
        document.querySelector("#live-save")
      )
        return {
          status,
          count,
          summary: document.querySelector("#live-average").textContent,
        };
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    throw Error(
      document.querySelector("#link-state")?.textContent || "No live view",
    );
  });
  const folder = await fs.mkdtemp(
    path.join(require("node:os").tmpdir(), "orbit-live-"),
  );
  const original = dialog.showSaveDialog;
  try {
    dialog.showSaveDialog = async (_, opts) => ({
      filePath: path.join(folder, "link" + path.extname(opts.defaultPath)),
    });
    await run(async () => {
      for (const format of ["json", "csv", "html"]) {
        const el = document.querySelector("#live-format");
        Object.getOwnPropertyDescriptor(
          HTMLSelectElement.prototype,
          "value",
        ).set.call(el, format);
        el.dispatchEvent(new Event("change", { bubbles: true }));
        await new Promise((r) => setTimeout(r, 40));
        const save = document.querySelector("#live-save");
        save.click();
        await new Promise((r) => setTimeout(r, 60));
        for (let i = 0; i < 80 && save.disabled; i++)
          await new Promise((r) => setTimeout(r, 60));
        if (
          !document
            .querySelector(".assessment")
            .textContent.includes("Report saved.")
        )
          throw Error(format + " export");
      }
    });
  } finally {
    dialog.showSaveDialog = original;
  }
  const read = (fmt) => fs.readFile(path.join(folder, "link." + fmt), "utf8");
  const data = JSON.parse(await read("json"));
  const csv = (await read("csv")).trim().split("\r\n");
  const html = await read("html");
  assert(data.samples.length >= 7);
  assert.equal(
    data.mean,
    Math.round(
      (10 * data.samples.reduce((a, s) => a + s.rssi, 0)) / data.samples.length,
    ) / 10,
  );
  assert(result.summary.includes("Mean " + data.mean + " dBm"));
  assert(csv.length >= 8);
  assert(html.includes(data.source) && !html.includes("<script"));
  assert(csv[1].startsWith(new Date(data.from * 1000).toISOString()));
  assert(!JSON.stringify(data).match(/ssid|password|credential|received/i));
  assert.equal(checks.unexpected, undefined);
  assert(checks.ipc >= 7);
  await fs.writeFile(
    path.join(folder, "window.png"),
    (await w.webContents.capturePage()).toPNG(),
  );
  console.log(
    "PASS: live assessment and HTML, CSV, JSON exports",
    JSON.stringify(result),
  );
  console.log("Folder", folder);
};
