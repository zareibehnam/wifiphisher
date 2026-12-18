const fs = require("node:fs/promises");
const path = require("node:path");
const { dialog } = require("electron");
const assert = require("node:assert/strict");
module.exports = async (w, run, checks) => {
  const before = { ...checks };
  const oldOpen = dialog.showOpenDialog,
    oldSave = dialog.showSaveDialog;
  const dir = await fs.mkdtemp(
    path.join(require("node:os").tmpdir(), "orbit-designer-"),
  );
  const file = path.join(dir, "card.json");
  dialog.showSaveDialog = async () => ({ filePath: file });
  dialog.showOpenDialog = async () => ({ filePaths: [file] });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => {
    await wait(250);
    await fs.writeFile(
      "../" + name + ".png",
      (await w.webContents.capturePage()).toPNG(),
    );
  };
  try {
    await run(() => document.querySelector('[data-nav="13"]').click());
    await shot("designer");
    await run(async () => {
      const $ = (s) => document.querySelector(s);
      const pause = () => new Promise((r) => setTimeout(r, 55));
      const click = async (s) => {
        $(s).click();
        await pause();
      };
      const check = (v, why) => {
        if (!v) throw Error(why);
      };
      async function edit(s, value) {
        const e = $(s);
        Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(e),
          "value",
        ).set.call(e, value);
        e.dispatchEvent(
          new Event(e.tagName === "SELECT" ? "change" : "input", {
            bubbles: true,
          }),
        );
        await pause();
      }
      for (const field of ["heading", "scene", "signal", "action"]) {
        await edit("#copy-" + field, "Fictional " + field);
      }
      await click('[data-palette="Iris"]');
      await edit("#font", "Serif");
      await edit("#size", "18");
      await edit("#layout", "Stacked");
      for (const screen of ["wide", "narrow"]) {
        await click("#card-" + screen);
        for (const lang of ["en", "de", "fa"]) {
          await edit("#locale", lang);
          await click("#expand-card");
          const card = $("dialog[open] .paper");
          const style = getComputedStyle(card);
          check(
            card.lang === lang &&
              style.direction === (lang === "fa" ? "rtl" : "ltr"),
            "locale",
          );
          check(
            style.fontSize === "18px" &&
              style.fontFamily.includes("Georgia") &&
              style.color === "rgb(94, 70, 184)" &&
              card.querySelector(".Stacked"),
            "styles",
          );
          check(
            card.scrollWidth <= card.clientWidth &&
              (screen === "wide"
                ? card.clientWidth >= 700
                : card.clientWidth === 390),
            "width " + card.clientWidth,
          );
          if (lang === "en")
            for (const key of ["heading", "scene", "signal", "action"])
              check(card.textContent.includes("Fictional " + key), key);
          check(
            !card.querySelector(
              "input,textarea,form,script,iframe,a,button,img,[contenteditable]",
            ),
            "active content",
          );
          await click("dialog button");
        }
      }
      $("#locale").focus();
    });
    for (const id of [
      "copy-heading",
      "copy-scene",
      "copy-signal",
      "copy-action",
    ]) {
      w.webContents.sendInputEvent({ type: "keyDown", keyCode: "Tab" });
      w.webContents.sendInputEvent({ type: "keyUp", keyCode: "Tab" });
      await wait(75);
      assert.equal(await run(() => document.activeElement.id), id);
    }
    await run(() => document.querySelector("#save-card").click());
    await wait(400);
    const doc = JSON.parse(await fs.readFile(file, "utf8"));
    assert.equal(doc.copy.en.heading, "Fictional heading");
    assert.equal(doc.locale, "fa");
    await run(async () => {
      const click = async (s) => {
        document.querySelector(s).click();
        await new Promise((r) => setTimeout(r, 200));
      };
      await click("#new-card");
      await click("#open-card");
      if (
        document.querySelector("#locale").value !== "fa" ||
        document.querySelector("#font").value !== "Serif"
      )
        throw Error("round-trip");
    });
    await fs.writeFile(file, JSON.stringify({ ...doc, version: 99 }));
    await run(() => document.querySelector("#open-card").click());
    await wait(250);
    assert(
      await run(
        () =>
          document
            .querySelector("#card-status")
            .textContent.includes("Cannot open") &&
          document.querySelector("#font").value === "Serif",
      ),
    );
    delete doc.copy.fa;
    await fs.writeFile(file, JSON.stringify(doc));
    await run(() => document.querySelector("#open-card").click());
    await wait(250);
    assert(
      await run(
        () =>
          !!document.querySelector("#fallback") &&
          document.querySelector(".canvas .paper").lang === "en",
      ),
    );
    await run(() => document.querySelector("#new-card").click());
    await wait(120);
    await run(() => document.querySelector("#card-narrow").click());
    await shot("designer-phone");
    await run(() => document.querySelector('[data-nav="0"]').click());
    await wait(150);
    assert.equal(checks.requests, before.requests);
    assert.equal(checks.ipc - before.ipc, 4);
    console.log(
      "PASS: Designer 3 locales x 2 widths, RTL Tab order, edited text, palette, font, size, layout, v1 export/import, invalid version, fallback, no renderer requests; native file pickers stubbed",
    );
  } finally {
    dialog.showOpenDialog = oldOpen;
    dialog.showSaveDialog = oldSave;
  }
};
