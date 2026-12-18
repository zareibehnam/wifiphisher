const fs = require("node:fs/promises");
const path = require("node:path");
const { dialog } = require("electron");
const assert = require("node:assert/strict");
module.exports = async (w, run, checks) => {
  const before = checks.requests;
  const dir = await fs.mkdtemp(
    path.join(require("node:os").tmpdir(), "orbit-graph-"),
  );
  const file = path.join(dir, "lesson.json");
  const oldOpen = dialog.showOpenDialog,
    oldSave = dialog.showSaveDialog;
  let chosen = file;
  dialog.showOpenDialog = async () => ({ filePaths: [chosen] });
  dialog.showSaveDialog = async () => ({ filePath: file });
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const click = async (selector) => {
    const pos = await w.webContents.executeJavaScript(
      "(()=>{const e=document.querySelector(" +
        JSON.stringify(selector) +
        '); e.scrollIntoView({block:"nearest"}); const b=e.getBoundingClientRect();return {x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)}})()',
    );
    for (const type of ["mouseDown", "mouseUp"])
      w.webContents.sendInputEvent({
        type,
        ...pos,
        button: "left",
        clickCount: 1,
      });
    await pause(120);
  };
  const enter = async (selector) => {
    await w.webContents.executeJavaScript(
      "document.querySelector(" + JSON.stringify(selector) + ").focus()",
    );
    for (const type of ["keyDown", "char", "keyUp"])
      w.webContents.sendInputEvent({
        type,
        keyCode: type === "char" ? "\r" : "Enter",
      });
    await pause(100);
  };
  const waitFor = async (fn) => {
    for (let i = 0; i < 60; i++) {
      if (await run(fn)) return;
      await pause(80);
    }
    throw Error(
      await run(() => document.querySelector("main").innerText.slice(-450)),
    );
  };
  try {
    await click('[data-nav="14"]');
    await waitFor(() => !!document.querySelector("#blank"));
    await click('[data-node="2"]');
    await fs.writeFile(
      "../builder.png",
      (await w.webContents.capturePage()).toPNG(),
    );
    await click("#blank");
    assert(await run(() => document.querySelector("#play-flow").disabled));
    await enter("#add-node");
    assert.equal(
      await run(() => document.querySelectorAll("[data-node]").length),
      2,
      "add by keyboard",
    );
    await enter('[data-node="1"]');
    assert.equal(
      await run(
        () =>
          document.querySelector("[data-node][aria-pressed=true]").dataset.node,
      ),
      "1",
      "select by keyboard",
    );
    await click("#add-node");
    await waitFor(() => !document.querySelector("#save-flow").disabled);
    chosen = path.join(__dirname, "examples", "cafe.orbit.json");
    await click("#attach");
    await waitFor(() => document.body.innerText.includes("Detach card"));
    await click("#save-flow");
    await waitFor(
      () =>
        document.querySelector("#flow-status").innerText === "Scenario saved.",
    );
    const saved = JSON.parse(await fs.readFile(file, "utf8"));
    assert.equal(saved.nodes[2].card.version, 1);
    await click("#play-flow");
    await waitFor(() => !!document.querySelector("[data-answer]"));
    await enter('[data-answer="1"]');
    await waitFor(() => !!document.querySelector(".paper"));
    const result = await run(
      () => document.querySelector(".flow-preview ol").innerText,
    );
    await fs.writeFile(
      "../scenario-result.png",
      (await w.webContents.capturePage()).toPNG(),
    );
    await click("#edit-graph");
    await click("#replay-flow");
    await waitFor(() => !!document.querySelector("#terminal"));
    assert.equal(
      await run(() => document.querySelector(".flow-preview ol").innerText),
      result,
    );
    await click("#edit-graph");
    await click("#blank");
    chosen = file;
    await click("#load-flow");
    await waitFor(() => !document.querySelector("#play-flow").disabled);
    await click("#play-flow");
    await waitFor(() => !!document.querySelector("[data-answer]"));
    await click('[data-answer="1"]');
    assert.equal(
      await run(() => document.querySelector(".flow-preview ol").innerText),
      result,
    );
    await click("#again");
    await click('[data-answer="0"]');
    assert.equal(
      await run(() => document.querySelector("#terminal").innerText),
      "Feedback reached · #2",
    );
    await click("#edit-graph");
    await fs.writeFile(file, JSON.stringify({ ...saved, version: 99 }));
    await click("#load-flow");
    await waitFor(() =>
      document.querySelector("#flow-status").innerText.includes("failed"),
    );
    chosen = path.join(__dirname, "examples", "recovery.scenario.json");
    await click("#load-flow");
    await waitFor(() => document.querySelectorAll("[data-node]").length === 7);
    await click("#play-flow");
    await waitFor(() => !!document.querySelector("[data-answer]"));
    await click('[data-answer="1"]');
    await waitFor(() => !!document.querySelector(".paper"));
    assert.equal(
      await run(() => document.querySelector("#terminal").textContent),
      "Feedback reached · #7",
    );
    assert.equal(
      await run(() => document.querySelectorAll(".flow-preview li").length),
      5,
    );
    assert.equal(checks.requests, before);
    await click('[data-nav="0"]');
    console.log(
      "PASS: Builder keyboard and mouse edits, both endings, simulated disconnect condition and recovery, card, preview, export/import, replay, invalid version, no renderer requests; native file pickers stubbed",
    );
  } finally {
    dialog.showOpenDialog = oldOpen;
    dialog.showSaveDialog = oldSave;
  }
};
