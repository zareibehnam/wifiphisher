const fs = require("node:fs/promises");
const { constants } = require("node:fs");
const { valid } = require("./dist/schema.cjs");
const { validGraph } = require("./dist/workflow.cjs");
function store(validator, limit) {
  function verify(doc) {
    if (!validator(doc)) throw Error("Invalid local document");
    return doc;
  }
  async function readCard(file) {
    if (!file.endsWith(".json") || !(await fs.lstat(file)).isFile())
      throw Error("Select regular JSON");
    const handle = await fs.open(
      file,
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
    );
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size > limit) throw Error("Invalid file");
      const data = Buffer.alloc(limit + 1);
      const { bytesRead } = await handle.read(data, 0, data.length, 0);
      if (bytesRead !== info.size || bytesRead > limit)
        throw Error("File changed");
      return verify(
        JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(
            data.subarray(0, bytesRead),
          ),
        ),
      );
    } finally {
      await handle.close();
    }
  }
  async function writeCard(file, doc) {
    const data = JSON.stringify(verify(doc), null, 2);
    if (!file.endsWith(".json") || Buffer.byteLength(data) > limit)
      throw Error("Invalid export");
    await fs.writeFile(file, data, { flag: "wx", mode: 0o600 });
  }
  return { read: readCard, write: writeCard, verify };
}
const cards = store(valid, 16384),
  graphs = store(validGraph, 262144);
async function exchange(w, dialog, op, doc) {
  const scenario = op === "graph-open" || op === "graph-save";
  const { read, write, verify } = scenario ? graphs : cards;
  if (op === "card-open" || op === "graph-open") {
    const pick = await dialog.showOpenDialog(w, {
      properties: ["openFile"],
      filters: [
        {
          name: scenario ? "Orbit scenario" : "Orbit training card",
          extensions: ["json"],
        },
      ],
    });
    if (pick.canceled) return null;
    return read(pick.filePaths[0]);
  }
  verify(doc);
  const pick = await dialog.showSaveDialog(w, {
    defaultPath: scenario ? "scenario.orbit.json" : "lesson.orbit.json",
    filters: [{ name: "Training JSON", extensions: ["json"] }],
  });
  if (pick.canceled || !pick.filePath) return null;
  await write(pick.filePath, doc);
  return true;
}
module.exports = {
  exchange,
  readCard: cards.read,
  writeCard: cards.write,
  readGraph: graphs.read,
  writeGraph: graphs.write,
};
