const fs = require("node:fs/promises");
const { constants } = require("node:fs");
const { valid } = require("./dist/schema.cjs");
const limit = 16384;
function verify(doc) {
  if (!valid(doc)) throw Error("Unsupported card");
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
async function exchange(w, dialog, op, doc) {
  if (op === "card-open") {
    const pick = await dialog.showOpenDialog(w, {
      properties: ["openFile"],
      filters: [{ name: "Orbit training card", extensions: ["json"] }],
    });
    if (pick.canceled) return null;
    return readCard(pick.filePaths[0]);
  }
  verify(doc);
  const pick = await dialog.showSaveDialog(w, {
    defaultPath: "lesson.orbit.json",
    filters: [{ name: "Training JSON", extensions: ["json"] }],
  });
  if (pick.canceled || !pick.filePath) return null;
  await writeCard(pick.filePath, doc);
  return true;
}
module.exports = { exchange, readCard, writeCard };
