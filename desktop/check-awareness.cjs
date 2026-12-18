const fs = require("node:fs/promises");
module.exports = async (w, run, counters) => {
  const before = JSON.stringify(counters);
  await run(async () => {
    const press = async (s) => {
      document.querySelector(s).click();
      await new Promise((r) => setTimeout(r, 80));
    };
    await press('[data-nav="12"]');
    if (document.querySelectorAll("[data-topic]").length !== 12)
      throw Error("missing lessons");
  });
  await fs.writeFile(
    "../awareness.png",
    (await w.webContents.capturePage()).toPNG(),
  );
  const result = await run(async () => {
    const find = (s) => document.querySelector(s);
    const all = (s) => Array.from(document.querySelectorAll(s));
    const storage = () =>
      JSON.stringify([localStorage, sessionStorage, document.cookie]);
    const prior = storage();
    const check = (v, why) => {
      if (!v) throw Error(why);
    };
    async function press(elt) {
      const target = typeof elt === "string" ? find(elt) : elt;
      check(target, "missing button " + elt);
      target.click();
      await new Promise((resolve) => setTimeout(resolve, 12));
      const panel = find(".lesson");
      if (panel) check(panel.scrollWidth <= panel.clientWidth, "overflow");
      check(
        !find(
          ".training input,.training textarea,.training form,.training a,.training iframe,.training [contenteditable]",
        ),
        "unexpected input",
      );
    }
    const totals = () =>
      all(".tally strong")
        .map((x) => Number(x.innerText))
        .join();
    let paths = 0;
    for (const screen of ["desktop", "phone"]) {
      await press("#" + screen + "-preview");
      const width = find(".lesson").getBoundingClientRect().width;
      check(
        screen === "phone" ? width === 390 : width > 500,
        "bad preview " + width,
      );
      for (let topic = 0; topic < 12; topic++) {
        const prompts = new Set();
        for (const a of [0, 1])
          for (const b of [0, 1]) {
            await press(all("[data-topic]")[topic]);
            let score = 0;
            for (const [step, choice] of [a, b].entries()) {
              const correct = choice === (topic + step) % 2;
              score += Number(correct);
              if (step) prompts.add(find(".scene").innerText);
              await press(all(".decision")[choice]);
              check(
                find(".explanation strong")?.textContent ===
                  (correct ? "Safe choice" : "Risky choice"),
                "feedback",
              );
              check(
                find(".explanation p")?.textContent.length > 20,
                "missing explanation",
              );
              await press("#advance");
            }
            check(
              find("#summary h3")?.textContent === score + " of 2 safe choices",
              "result",
            );
            paths++;
          }
        check(prompts.size === 2, "branches must differ");
      }
    }
    check(totals() === "96,192,96,96", "tally " + totals());
    await press("#training-reset");
    check(totals() === "0,0,0,0", "reset");
    await press(all("[data-topic]")[7]);
    await press(all(".decision")[0]);
    check(storage() === prior, "persisted state");
    return paths;
  });
  await fs.writeFile(
    "../awareness-phone.png",
    (await w.webContents.capturePage()).toPNG(),
  );
  await run(async () => {
    for (const id of [0, 12, 0]) {
      document.querySelector('[data-nav="' + id + '"]').click();
      await new Promise((r) => setTimeout(r, 80));
      if (
        id === 12 &&
        [...document.querySelectorAll(".tally strong")].some(
          (n) => n.innerText !== "0",
        )
      )
        throw Error("state survived navigation");
    }
  });
  if (before !== JSON.stringify(counters))
    throw Error("unexpected requests or IPC");
  console.log(
    "PASS: " +
      result +
      " complete paths, 192 decisions, both preview widths, feedback, totals, reset, no authentication fields, no IPC or requests, unchanged web storage",
  );
};
