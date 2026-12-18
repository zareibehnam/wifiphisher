const { app, BrowserWindow, ipcMain, dialog, session } = require("electron");
const { execFile } = require("node:child_process");
const path = require("node:path"),
  fs = require("node:fs/promises");
const url = require("node:url").pathToFileURL(
  path.join(__dirname, "index.html"),
).href;
const verifyLive = process.argv.includes("--verify-live");
const test = process.argv.includes("--lab-test") || verifyLive;
if (test)
  app.setPath(
    "userData",
    path.join(app.getPath("temp"), "orbit-test-" + process.pid),
  );
const jobs = new Set();
const checks = { ipc: 0, requests: 0 };
function python(mod, args) {
  if (jobs.size >= 10) throw Error();
  return new Promise((resolve, reject) => {
    const job = execFile(
      "python3",
      ["-S", "-B", "-m", "scripts." + mod, ...args],
      { cwd: path.dirname(__dirname), timeout: 10000, maxBuffer: 1048576 },
      (err, out) => {
        jobs.delete(job);
        if (err) reject(Error("Lab input failed"));
        else resolve(out);
      },
    );
    jobs.add(job);
  });
}
app.on("before-quit", () => {
  for (const job of jobs) job.kill();
});
app.on("window-all-closed", () => app.quit());
app.whenReady().then(async () => {
  const w = new BrowserWindow({
    width: 1380,
    height: 900,
    minWidth: 760,
    minHeight: 550,
    backgroundColor: "#0c1019",
    autoHideMenuBar: true,
    webPreferences: {
      additionalArguments: process.argv.includes("--builder-view")
        ? ["--start-builder"]
        : process.argv.includes("--designer-view")
          ? ["--start-designer"]
          : process.argv.includes("--mac-view")
            ? ["--start-link"]
            : process.argv.includes("--awareness-view")
              ? ["--start-awareness"]
              : test && !verifyLive
                ? []
                : ["--start-link"],
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });
  session.defaultSession.setPermissionRequestHandler((_, __, cb) => cb(false));
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => {
    if (test) checks.requests++;
    cb({ cancel: !d.url.startsWith("file:") && !d.url.startsWith("data:") });
  });
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-navigate", (e) => e.preventDefault());
  const assessment = require("./assessment.cjs");
  const live = assessment.monitor();
  let capture;
  ipcMain.handle("lab", async (e, op, o = {}) => {
    if (test) checks.ipc++;
    if (verifyLive && !["mac-link", "mac-export", "mac-clear"].includes(op)) {
      checks.unexpected = op;
      throw Error("Non-link request during live startup");
    }
    if (
      e.sender !== w.webContents ||
      e.senderFrame !== w.webContents.mainFrame ||
      e.senderFrame.url !== url
    )
      throw Error();
    if (["card-open", "card-save", "graph-open", "graph-save"].includes(op))
      return require("./template-files.cjs").exchange(w, dialog, op, o);
    if (op === "mac-link") return live.poll();
    if (op === "mac-clear") {
      live.clear();
      return;
    }
    if (op === "mac-export") return assessment.save(w, dialog, live, o.format);
    if (op === "simulate") {
      if (
        !["combined", "recovery", "lookalike", "portal"].includes(o.mode) ||
        !Number.isInteger(o.clients) ||
        o.clients < 1 ||
        o.clients > 8 ||
        !Number.isInteger(o.seed) ||
        o.seed < 0 ||
        o.seed > 999999
      )
        throw Error("Invalid scenario");
      return JSON.parse(
        await python("simulation", [
          "--mode",
          o.mode,
          "--seed",
          String(o.seed),
          "--clients",
          String(o.clients),
        ]),
      );
    }
    if (op === "scan")
      return JSON.parse(
        await python("scanner", [
          "--format",
          "json",
          "--sort",
          "rssi",
          "--descending",
        ]),
      );
    if (
      op === "hardware" &&
      ["demo", "reconnect", "empty", "missing-iw"].includes(o.mode)
    )
      return (await python("hardware", ["--scenario", o.mode, "--json"]))
        .trim()
        .split("\n")
        .map((s) => JSON.parse(s));
    if (op === "export" && ["html", "csv", "json"].includes(o.format)) {
      const out = await python("scanner", [
        "--format",
        o.format,
        "--sort",
        "rssi",
        "--descending",
      ]);
      const { filePath } = await dialog.showSaveDialog(w, {
        defaultPath: "wifi-lab." + o.format,
      });
      if (!filePath) return false;
      if (!filePath.endsWith("." + o.format)) throw Error();
      await fs.writeFile(filePath, out, { flag: "wx" });
      return true;
    }
    if (op === "review") {
      const args = [];
      for (const [key, max] of [
        ["score", 100],
        ["window", 3600],
        ["count", 4096],
      ]) {
        if (!Number.isInteger(o[key]) || o[key] < 1 || o[key] > max)
          throw Error();
        args.push("--" + key, String(o[key]));
      }
      if (!Array.isArray(o.mutes) || o.mutes.length > 20) throw Error();
      for (const m of o.mutes) {
        if (typeof m !== "string" || !/^([1-4]):[a-z_]{1,30}$/.test(m))
          throw Error();
        args.push("--mute", m);
      }
      let file = capture;
      if (o.mode === "open") {
        const pick = await dialog.showOpenDialog(w, {
          filters: [{ name: "USER0", extensions: ["pcap"] }],
          properties: ["openFile"],
        });
        if (pick.canceled) return null;
        file = pick.filePaths[0];
      }
      if (o.mode === "benign") args.push("--benign");
      else if (["file", "open"].includes(o.mode) && file)
        args.push("--pcap", file);
      else if (o.mode !== "suspect") throw Error();
      const data = JSON.parse(await python("defense", args));
      if (o.mode === "open") capture = file;
      return data;
    }
    throw Error();
  });
  await w.loadURL(url);
  if (test)
    (verifyLive ? require("./verify-live.cjs") : require("./test.cjs"))(
      w,
      checks,
    )
      .then(() => app.quit())
      .catch((err) => {
        console.error(err);
        app.exit(1);
      });
});
