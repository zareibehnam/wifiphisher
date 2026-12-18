const fs = require("node:fs/promises");
module.exports = async (w, checks) => {
  const run = (fn) =>
    w.webContents.executeJavaScript("(" + fn.toString() + ")()");
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  await run(async () => {
    const el = (s) => document.querySelector(s);
    const wait = async (fn) => {
      for (let i = 0; i < 160; i++) {
        if (fn()) return;
        await new Promise((r) => setTimeout(r, 60));
      }
      throw Error(document.body.innerText.slice(0, 300));
    };
    await wait(() => el(".metrics"));
    if (window.require || window.process || el(".warn").textContent !== "2")
      throw Error("initial state");
    if (
      await window.lab.request("shell").then(
        () => true,
        () => false,
      )
    )
      throw Error("unknown IPC");
    if (
      await window.lab.request("hardware", { mode: "local" }).then(
        () => true,
        () => false,
      )
    )
      throw Error("local access");
  });
  if (process.argv.includes("--check-link"))
    await require("./check-link.cjs")(w);
  await require("./check-builder.cjs")(w, run, checks);
  await require("./check-designer.cjs")(w, run, checks);
  await require("./check-awareness.cjs")(w, run, checks);
  await pause(350);
  await fs.writeFile(
    "../orbit.png",
    (await w.webContents.capturePage()).toPNG(),
  );
  await run(async () => {
    const el = (s) => document.querySelector(s),
      click = (s) => el(s).click();
    const delay = () => new Promise((r) => setTimeout(r, 70));
    const wait = async (fn) => {
      for (let i = 0; i < 100; i++) {
        await delay();
        if (fn()) return;
      }
      throw Error(document.body.innerText.slice(0, 350));
    };
    const nav = async (i) => {
      click('[data-nav="' + i + '"]');
      await wait(
        () =>
          el("main .panel") && el("[aria-current]").dataset.nav === String(i),
      );
    };
    const change = async (s, v) => {
      let e = el(s);
      Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(e),
        "value",
      ).set.call(e, v);
      e.dispatchEvent(
        new Event(e.tagName === "INPUT" ? "input" : "change", {
          bubbles: true,
        }),
      );
      await delay();
    };
    for (let i = 0; i < 12; i++) await nav(i);
    await change("#clients", "9");
    click("#start");
    await wait(() => el("#sim-state").textContent === "Failed");
    await change("#clients", "3");
    click("#start");
    await wait(() => el("#lesson"));
    click("#pause");
    await wait(() => el("#pause").textContent === "Resume");
    click("#pause");
    await wait(() => el("#pause").textContent === "Pause");
    click("#stop");
    await wait(() => el("#sim-state").textContent === "Stopped");
    await change("#speed", "250");
    click("#start");
    await wait(() => el("#sim-state").textContent === "Completed");
    const last = el("#lesson").textContent;
    click("#reset");
    await wait(() => !el("#lesson"));
    click("#start");
    await wait(
      () =>
        el("#sim-state").textContent === "Completed" &&
        el("#lesson").textContent === last,
    );
    await nav(1);
    await change("#search", "Aster");
    await wait(() => document.querySelectorAll("tbody tr").length === 2);
    await change("#search", "absent");
    await wait(() => el(".empty"));
    await nav(3);
    click("#play");
    await wait(() => el("input[type=range]").value === "1");
    await nav(4);
    await change("#hardware", "reconnect");
    await wait(() => document.querySelectorAll("section").length === 3);
    await change("#hardware", "empty");
    await wait(() => el(".empty"));
    await nav(5);
    await change("#case", "benign");
    await wait(() => el("aside em").textContent === "0");
    await change("#case", "suspect");
    await wait(() => el("aside em").textContent === "2");
    await change("#score", "41");
    click("#apply");
    await wait(() => el("aside em").textContent === "1");
    click(".rule button");
    await wait(() => document.body.innerText.includes("Restore"));
    await nav(7);
    await wait(() => el("pre").textContent.includes("deauth"));
    click("#theme");
    await wait(() => document.body.classList.contains("light"));
    await nav(0);
  });
  const { dialog } = require("electron");
  const path = require("node:path");
  const scratch = await fs.mkdtemp(
    path.join(require("node:os").tmpdir(), "orbit-"),
  );
  const sample = path.join(scratch, "sample.pcap");
  const { promisify } = require("node:util");
  const { stdout } = await promisify(require("node:child_process").execFile)(
    "python3",
    ["-S", "-c", "from core.defense import CAPTURE;print(CAPTURE.hex())"],
    { cwd: path.dirname(__dirname) },
  );
  await fs.writeFile(sample, Buffer.from(stdout.trim(), "hex"));
  dialog.showOpenDialog = async () => ({ filePaths: [sample] });
  dialog.showSaveDialog = async (_, opts) => ({
    filePath: path.join(scratch, opts.defaultPath),
  });
  await run(async () => {
    const r = await window.lab.request("review", {
      mode: "open",
      mutes: [],
      count: 3,
      window: 10,
      score: 40,
    });
    if (r.events.length !== 4) throw Error("PCAP");
    for (const format of ["csv", "json", "html"])
      if (!(await window.lab.request("export", { format })))
        throw Error(format);
  });
  for (const fmt of ["csv", "html", "json"]) {
    const out = await fs.readFile(
      path.join(scratch, "wifi-lab." + fmt),
      "utf8",
    );
    const expected = await promisify(require("node:child_process").execFile)(
      "python3",
      [
        "-S",
        "-m",
        "scripts.scanner",
        "--format",
        fmt,
        "--sort",
        "rssi",
        "--descending",
      ],
      { cwd: path.dirname(__dirname) },
    );
    if (out !== expected.stdout) throw Error(fmt);
  }
  await fs.writeFile(sample, "malformed");
  if (
    await run(() =>
      window.lab
        .request("review", {
          mode: "open",
          mutes: [],
          count: 3,
          window: 10,
          score: 40,
        })
        .then(
          () => true,
          () => false,
        ),
    )
  )
    throw Error("accepted malformed PCAP");
  console.log(
    "PASS: file dialogs stubbed, valid and malformed PCAP, 3 byte-identical exports",
  );
  await run(() => document.querySelector('[data-nav="11"]').click());
  await pause(250);
  await run(() => document.querySelector("#start").click());
  await pause(3500);
  await run(() => document.querySelector("#pause").click());
  await pause(200);
  await fs.writeFile(
    "../simulation.png",
    (await w.webContents.capturePage()).toPNG(),
  );
  console.log(
    "PASS: simulation validation, start, pause, resume, stop, replay, reset",
  );
  w.setSize(800, 650);
  await pause(350);
  if (
    await run(
      () =>
        document.querySelector("main").scrollWidth >
        document.querySelector("main").clientWidth,
    )
  )
    throw Error("overflow");
  console.log(
    "PASS: 15 pages, isolation, IPC rejection, search, empty, replay, hardware, scenarios, threshold, mute, PCAP, theme, resize",
  );
};
