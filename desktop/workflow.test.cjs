const assert = require("node:assert/strict");
const {
  exampleGraph: g,
  validGraph,
  problem,
  walk,
} = require("./dist/workflow.cjs");
const { example } = require("./dist/schema.cjs");
const { readGraph, writeGraph } = require("./template-files.cjs");
const { execFileSync } = require("node:child_process");
const { frames } = JSON.parse(
  execFileSync("python3", ["-S", "-m", "scripts.simulation"], {
    cwd: require("node:path").dirname(__dirname),
  }),
);
const clone = () => structuredClone(g);
const route = (graph, answers) => walk(graph, frames, answers).map((x) => x.id);
assert.deepEqual(route(g, []), [1, 2]);
assert.deepEqual(route(g, [0]), [1, 2, 3]);
assert.deepEqual(route(g, [1]), [1, 2, 4]);
for (const change of [
  (x) => (x.version = 2),
  (x) => (x.url = "remote"),
  (x) => (x.seed = -1),
  (x) => (x.start = 12),
  (x) => (x.nodes = []),
  (x) => x.nodes.push(x.nodes[1]),
  (x) => (x.nodes[0].to = [16]),
  (x) => (x.nodes[1].to = [1, 4]),
  (x) => (x.nodes[1].to = [4, 4]),
  (x) => (x.nodes[2].to = [1]),
  (x) => (x.nodes[0].kind = "Script"),
  (x) => (x.nodes[2].card = { ...example, form: true }),
  (x) => (x.nodes[2].option = 999),
  (x) => (x.nodes[0].card = example),
  (x) => x.nodes.push({ id: 9, kind: "Feedback", option: 0, to: [] }),
]) {
  const graph = clone();
  change(graph);
  assert(!validGraph(graph));
  assert.throws(() => walk(graph, frames, []));
}
const conditional = clone();
conditional.nodes[1].kind = "Condition";
conditional.nodes[1].option = 0;
conditional.nodes[0].option = 4;
assert.deepEqual(route(conditional, []), [1, 2, 3]);
conditional.nodes[0].option = 5;
assert.deepEqual(route(conditional, []), [1, 2, 4]);
conditional.nodes[1].option = 1;
conditional.nodes[0].option = 1;
assert.deepEqual(route(conditional, []), [1, 2, 3]);
const nested = clone();
nested.nodes[2].card = example;
nested.nodes[1].to = [5, 4];
nested.nodes.push({ id: 5, kind: "Condition", option: 2, to: [3, 4] });
assert.equal(problem(nested), "");
assert.deepEqual(route(nested, [0]), [1, 2, 5, 3]);
async function test() {
  const dir = await require("node:fs/promises").mkdtemp(
    require("node:path").join(require("node:os").tmpdir(), "orbit-flow-"),
  );
  const file = dir + "/lesson.json";
  await writeGraph(file, nested);
  await assert.rejects(writeGraph(file, nested));
  const restored = await readGraph(file);
  assert.deepEqual(restored, nested);
  for (const path of [[0], [1]])
    assert.deepEqual(walk(nested, frames, path), walk(restored, frames, path));
  console.log(
    "PASS: workflow validation, event conditions, feedback, embedded card, round trip and replay",
  );
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
