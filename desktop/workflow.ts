import { lessons } from "./lessons";
import { valid, type Template } from "./template";
import type { Run } from "./Simulation";

export const events = [
  "baseline",
  "dhcp",
  "dns",
  "lookalike",
  "disconnect",
  "reconnect",
  "portal",
] as const;
export const conditions = [
  "Client disconnected",
  "All clients have leases",
  "Last decision was safe",
] as const;
export const kinds = ["Event", "Decision", "Condition", "Feedback"] as const;
export type Kind = (typeof kinds)[number];
export type Step = {
  id: number;
  kind: Kind;
  option: number;
  to: number[];
  card?: Template;
};
export type Graph = { version: 1; start: number; seed: number; nodes: Step[] };
export const exampleGraph: Graph = {
  version: 1,
  start: 1,
  seed: 42,
  nodes: [
    { id: 1, kind: "Event", option: 3, to: [2] },
    { id: 2, kind: "Decision", option: 2, to: [3, 4] },
    { id: 3, kind: "Feedback", option: 0, to: [] },
    { id: 4, kind: "Feedback", option: 1, to: [] },
  ],
};
export const choices = {
  Event: events,
  Decision: lessons.map((l) => l.title),
  Condition: conditions,
  Feedback: ["Key takeaway", "Review the warning", "Debrief"],
};
export const ports = {
  Event: ["Next"],
  Decision: ["Safe", "Risky"],
  Condition: ["Yes", "No"],
  Feedback: [],
};
export const maxNodes = 16;
function dict(
  value: unknown,
  keys: string[],
): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).every((k) => keys.includes(k))
  );
}
function int(x: unknown, min: number, max: number): x is number {
  return typeof x === "number" && Number.isInteger(x) && x >= min && x <= max;
}
export function problem(g: unknown): string {
  if (!dict(g, ["version", "start", "seed", "nodes"]) || g.version !== 1)
    return "Unsupported scenario format or version.";
  if (!int(g.seed, 0, 999999))
    return "Seed must be an integer from 0 to 999999.";
  if (!Array.isArray(g.nodes) || !int(g.nodes.length, 1, maxNodes))
    return "Use 1 to 16 nodes.";
  const nodes = new Map<number, number[]>();
  for (const n of g.nodes) {
    if (
      !dict(n, ["id", "kind", "option", "to", "card"]) ||
      !int(n.id, 1, maxNodes) ||
      nodes.has(n.id) ||
      !kinds.some((k) => k === n.kind)
    )
      return "Invalid or duplicate node.";
    const type = n.kind as Kind;
    if (
      !int(n.option, 0, choices[type].length - 1) ||
      ("card" in n && (type !== "Feedback" || !valid(n.card)))
    )
      return "Invalid node settings.";
    if (
      !Array.isArray(n.to) ||
      n.to.length !== ports[type].length ||
      !n.to.every((x) => int(x, 1, maxNodes))
    )
      return "Connect every output on node " + n.id + ".";
    if (n.to.length === 2 && n.to[0] === n.to[1])
      return "Select distinct paths for node " + n.id + ".";
    nodes.set(n.id, n.to);
  }
  if (!int(g.start, 1, maxNodes) || !nodes.has(g.start))
    return "Choose a start node.";
  for (const edges of nodes.values())
    if (edges.some((id) => !nodes.has(id)))
      return "A connection targets a missing node.";
  const done = new Set<number>(),
    active = new Set<number>();
  function visit(id: number): boolean {
    if (active.has(id)) return false;
    if (done.has(id)) return true;
    active.add(id);
    if (!nodes.get(id)!.every(visit)) return false;
    active.delete(id);
    done.add(id);
    return true;
  }
  if (!visit(g.start)) return "Cycle detected. Route each branch to feedback.";
  if (done.size !== nodes.size) return "Connect or remove unreachable nodes.";
  return "";
}
export function validGraph(g: unknown): g is Graph {
  return !problem(g);
}
export function title(n: Step) {
  return choices[n.kind][n.option];
}
export type Visit = { id: number; message: string; via?: string };
// Pure traversal. A preview stops at the next unanswered choice.
export function walk(
  graph: Graph,
  frames: Run["frames"],
  answers: readonly number[],
): Visit[] {
  const issue = problem(graph);
  if (issue) throw Error(issue);
  let id = graph.start,
    index = 0,
    safe = false;
  let frame = frames[0],
    feedback = "";
  const trace: Visit[] = [];
  while (true) {
    const n = graph.nodes.find((x) => x.id === id)!;
    let path = 0;
    let message = "";
    switch (n.kind) {
      case "Event": {
        const sample = frames.find((f) => f.kind === events[n.option]);
        if (!sample) throw Error("Missing virtual event");
        frame = sample;
        message = frame.message;
        break;
      }
      case "Decision": {
        const l = lessons[n.option];
        message = l.scene;
        if (index === answers.length) return [...trace, { id, message }];
        path = answers[index++];
        if (path !== 0 && path !== 1) throw Error("Invalid choice");
        safe = path === 0;
        feedback = l.first[safe ? "safe" : "risky"][1];
        message = l.scene + " — " + l.first[safe ? "safe" : "risky"][0];
        break;
      }
      case "Condition": {
        const match = [
          frame.clients.some((c) => !c.ap),
          frame.clients.every((c) => !!c.lease),
          safe,
        ][n.option];
        path = match ? 0 : 1;
        message = "Condition evaluated against the current simulation state.";
        break;
      }
      case "Feedback":
        return [
          ...trace,
          {
            id,
            message:
              (feedback ? feedback + " " : "") +
              [
                "Verify unexpected requests through an independent channel.",
                "Pause and check the source before acting.",
                "Review what changed in the virtual network.",
              ][n.option],
          },
        ];
    }
    trace.push({ id, message, via: ports[n.kind][path] });
    id = n.to[path];
  }
}
