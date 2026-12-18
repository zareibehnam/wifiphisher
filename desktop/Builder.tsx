import { useState } from "react";
import {
  Play,
  FilePlus,
  Download,
  FolderOpen,
  Plus,
  Trash2,
  GitFork,
  Radio,
  Flag,
  Split,
  RotateCcw,
} from "lucide-react";
import { Card } from "./Designer";
import type { Template } from "./template";
import type { Run } from "./Simulation";
import { lessons } from "./lessons";
import {
  type Graph,
  type Step,
  type Kind,
  exampleGraph,
  choices,
  ports,
  title,
  kinds,
  maxNodes,
  problem,
  walk,
} from "./workflow";
import "./builder.css";

const symbols = {
  Event: Radio,
  Decision: GitFork,
  Condition: Split,
  Feedback: Flag,
};
function Diagram({
  graph,
  active,
  select,
}: {
  graph: Graph;
  active: number;
  select: (id: number) => void;
}) {
  const levels = new Map<number, number>();
  const queue = [graph.start];
  levels.set(graph.start, 0);
  for (const id of queue) {
    const node = graph.nodes.find((n) => n.id === id);
    for (const to of node?.to ?? [])
      if (to && !levels.has(to)) {
        levels.set(to, levels.get(id)! + 1);
        queue.push(to);
      }
  }
  const last = Math.max(...levels.values()) + 1;
  const rows = Array.from({ length: last + 1 }, (_, i) =>
    graph.nodes.filter((n) => (levels.get(n.id) ?? last) === i),
  );
  const width = Math.max(2, ...rows.map((r) => r.length)) * 225;
  const height = rows.filter((r) => r.length).length * 133;
  const positions = new Map<number, { x: number; y: number }>();
  rows.forEach((row, i) =>
    row.forEach((n, j) =>
      positions.set(n.id, {
        x: width / 2 + (j - (row.length - 1) / 2) * 225,
        y: 20 + i * 133,
      }),
    ),
  );
  return (
    <div className="graph-scroll">
      <div className="graph-paper" style={{ width, height }}>
        <svg width={width} height={height} aria-hidden="true">
          {graph.nodes.map((n) =>
            n.to.map((id, i) => {
              const start = positions.get(n.id)!,
                end = positions.get(id);
              if (!end) return null;
              const x = start.x + (n.to.length === 2 ? (i ? 45 : -45) : 0),
                y = start.y + 76;
              const color =
                n.to.length === 2 && i ? "var(--danger)" : "var(--accent)";
              return (
                <g key={n.id + "-" + i} fill={color}>
                  <path
                    d={
                      "M" +
                      x +
                      " " +
                      y +
                      " C" +
                      x +
                      " " +
                      (y + 32) +
                      " " +
                      end.x +
                      " " +
                      (end.y - 32) +
                      " " +
                      end.x +
                      " " +
                      (end.y - 5)
                    }
                    stroke={color}
                    fill="none"
                    strokeWidth="2"
                  />
                  <path d={"M" + end.x + " " + end.y + "l-5 -8h10z"} />
                </g>
              );
            }),
          )}
        </svg>
        {graph.nodes.map((n) => {
          const pos = positions.get(n.id)!,
            Icon = symbols[n.kind];
          return (
            <button
              key={n.id}
              data-node={n.id}
              aria-pressed={n.id === active}
              onClick={() => select(n.id)}
              style={{ left: pos.x - 99, top: pos.y }}
            >
              <small>
                <Icon />
                {n.id === graph.start ? "START · " : ""}
                {n.kind} #{n.id}
              </small>
              <strong>{title(n)}</strong>
              <span>
                {n.kind === "Feedback"
                  ? n.card
                    ? "Card attached"
                    : "End"
                  : ports[n.kind]
                      .map((p, i) => p + " → " + (n.to[i] || "?"))
                      .join("    ")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Builder() {
  const [graph, set] = useState<Graph>(exampleGraph),
    [selected, select] = useState(1),
    [kind, type] = useState<Kind>("Feedback"),
    [status, say] = useState(""),
    [busy, wait] = useState(false),
    [dirty, mark] = useState(false);
  const [frames, load] = useState<Run["frames"]>(),
    [answers, respond] = useState<number[]>([]),
    [previous, remember] = useState<number[]>();
  const current = graph.nodes.find((n) => n.id === selected)!;
  const issue = problem(graph);
  const trace = frames ? walk(graph, frames, answers) : [];
  const end = trace.at(-1);
  const step = graph.nodes.find((n) => n.id === end?.id);
  function change(next: Graph, id = selected) {
    set(next);
    select(id);
    mark(true);
    say("");
    remember(undefined);
    load(undefined);
    respond([]);
  }
  function patch(updated: Partial<Step>) {
    change({
      ...graph,
      nodes: graph.nodes.map((n) =>
        n.id === selected ? { ...n, ...updated } : n,
      ),
    });
  }
  function add() {
    let id = 1;
    while (graph.nodes.some((n) => n.id === id)) id++;
    if (id > maxNodes) return;
    const node = { id, kind, option: 0, to: ports[kind].map(() => 0) };
    const slot = current.to.indexOf(0);
    const nodes = graph.nodes.map((n) =>
      n === current && slot !== -1
        ? { ...n, to: n.to.map((to, i) => (i === slot ? id : to)) }
        : n,
    );
    change({ ...graph, nodes: [...nodes, node] }, id);
  }
  function remove() {
    const nodes = graph.nodes
      .filter((n) => n.id !== selected)
      .map((n) => ({ ...n, to: n.to.map((id) => (id === selected ? 0 : id)) }));
    change(
      {
        ...graph,
        nodes,
        start: graph.start === selected ? nodes[0].id : graph.start,
      },
      nodes[0].id,
    );
  }
  async function task(fn: () => Promise<void>) {
    wait(true);
    say("");
    try {
      await fn();
    } catch {
      say(
        "Operation failed. Check the file format, destination or simulation engine.",
      );
    } finally {
      wait(false);
    }
  }
  function replace(doc: Graph) {
    if (dirty && !window.confirm("Replace your unsaved scenario?")) return;
    change(doc, doc.start);
    mark(false);
  }
  async function preview(replay = false) {
    const sample = await window.lab.request<Run>("simulate", {
      mode: "combined",
      clients: 3,
      seed: graph.seed,
    });
    const path = replay && previous ? previous : [];
    walk(graph, sample.frames, path);
    document.querySelector("main")?.scrollTo(0, 0);
    load(sample.frames);
    respond(path);
  }
  function close() {
    if (step?.kind === "Feedback") remember(answers);
    load(undefined);
    respond([]);
  }
  if (end && step) {
    const lesson = lessons[step.option];
    return (
      <section className="panel flow-preview">
        <div className="row wrap">
          <h2>Scenario preview</h2>
          <button id="edit-graph" onClick={close}>
            Back to editor
          </button>
        </div>
        <p>Offline simulation · Seed {graph.seed}</p>
        <ol>
          {trace.map((v) => (
            <li key={v.id}>
              <strong>
                #{v.id} · {title(graph.nodes.find((n) => n.id === v.id)!)}
              </strong>
              {v.via && (
                <em className={v.via === "Risky" ? "warn" : ""}>{v.via}</em>
              )}
              <p>{v.message}</p>
            </li>
          ))}
        </ol>
        {step.kind === "Decision" ? (
          <div className="flex wrap">
            {(["safe", "risky"] as const).map((key, i) => (
              <button
                key={key}
                data-answer={i}
                onClick={() => respond([...answers, i])}
              >
                {lesson.first[key][0]}
              </button>
            ))}
          </div>
        ) : (
          <>
            {step.card && (
              <div className="paper-box">
                <Card doc={step.card} />
              </div>
            )}
            <article className="row wrap">
              <strong id="terminal">Feedback reached · #{step.id}</strong>
              <button id="again" onClick={() => respond([])}>
                Try another path
              </button>
            </article>
          </>
        )}
      </section>
    );
  }
  return (
    <div className="flow">
      <div className="row wrap">
        <div>
          <h2>Scenario builder</h2>
          <small>Fictional events · Save before leaving</small>
        </div>
        <div className="flex wrap">
          <button
            disabled={busy}
            id="blank"
            onClick={() =>
              replace({
                version: 1,
                start: 1,
                seed: 42,
                nodes: [{ id: 1, kind: "Decision", option: 0, to: [0, 0] }],
              })
            }
          >
            <FilePlus />
            New
          </button>
          <button
            disabled={busy}
            id="load-flow"
            onClick={() =>
              task(async () => {
                const doc = await window.lab.request<Graph | null>(
                  "graph-open",
                );
                if (doc) replace(doc);
              })
            }
          >
            <FolderOpen />
            Import
          </button>
          <button
            id="save-flow"
            disabled={busy || !!issue}
            onClick={() =>
              task(async () => {
                if (await window.lab.request("graph-save", graph)) {
                  say("Scenario saved.");
                  mark(false);
                }
              })
            }
          >
            <Download />
            Export
          </button>
          <button
            id="replay-flow"
            disabled={busy || !previous}
            onClick={() => task(() => preview(true))}
          >
            <RotateCcw />
            Replay
          </button>
          <button
            id="play-flow"
            className="primary"
            disabled={!!issue || busy}
            onClick={() => task(() => preview())}
          >
            <Play />
            Preview
          </button>
        </div>
      </div>
      <div className="flow-grid">
        <section className="panel flow-canvas">
          <div className="row wrap">
            <strong>{graph.nodes.length} / 16 nodes</strong>
            <div className="flex">
              <select
                id="new-kind"
                aria-label="New node type"
                value={kind}
                onChange={(e) => type(e.target.value as Kind)}
              >
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <button
                id="add-node"
                disabled={busy || graph.nodes.length >= maxNodes}
                onClick={add}
              >
                <Plus />
                Add
              </button>
            </div>
          </div>
          <Diagram
            graph={graph}
            active={selected}
            select={(id) => {
              if (!busy) select(id);
            }}
          />
          <div
            role="status"
            id="flow-status"
            className={issue ? "invalid" : ""}
          >
            {status ||
              issue ||
              (dirty
                ? "Valid · Unsaved changes"
                : "Valid · All paths end in feedback")}
          </div>
        </section>
        <fieldset className="panel flow-panel" disabled={busy}>
          <div className="row">
            <h2>
              {current.kind} #{selected}
            </h2>
            <button
              aria-label="Remove node"
              id="remove-node"
              onClick={remove}
              disabled={graph.nodes.length === 1}
            >
              <Trash2 />
            </button>
          </div>
          <label>
            Start node
            <select
              id="entry"
              value={graph.start}
              onChange={(e) =>
                change({ ...graph, start: Number(e.target.value) })
              }
            >
              {graph.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  #{n.id} · {title(n)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Simulation seed
            <input
              id="graph-seed"
              type="number"
              min={0}
              max={999999}
              value={Number.isNaN(graph.seed) ? "" : graph.seed}
              onChange={(e) =>
                change({ ...graph, seed: e.target.valueAsNumber })
              }
            />
          </label>
          <article>
            <label>
              {current.kind} settings
              <select
                id="node-option"
                value={current.option}
                onChange={(e) => patch({ option: Number(e.target.value) })}
              >
                {choices[current.kind].map((k, i) => (
                  <option key={k} value={i}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
          </article>
          {ports[current.kind].map((port, i) => (
            <label key={port}>
              {port} →
              <select
                id={"target-" + i}
                value={current.to[i]}
                onChange={(e) =>
                  patch({
                    to: current.to.map((v, j) =>
                      j === i ? Number(e.target.value) : v,
                    ),
                  })
                }
              >
                <option value={0}>Choose destination</option>
                {graph.nodes
                  .filter((n) => n.id !== selected)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      #{n.id} · {title(n)}
                    </option>
                  ))}
              </select>
            </label>
          ))}
          {current.kind === "Feedback" && (
            <>
              <button
                id="attach"
                onClick={() =>
                  task(async () => {
                    const card = await window.lab.request<Template | null>(
                      "card-open",
                    );
                    if (card) patch({ card });
                  })
                }
              >
                Attach Designer card
              </button>
              {current.card && (
                <button
                  onClick={() => {
                    const copy = { ...current };
                    delete copy.card;
                    change({
                      ...graph,
                      nodes: graph.nodes.map((n) => (n === current ? copy : n)),
                    });
                  }}
                >
                  Detach card
                </button>
              )}
            </>
          )}
          <small>
            Choose a node to edit it. Add fills its first open output.
            Conditions use the latest virtual snapshot or decision.
          </small>
        </fieldset>
      </div>
    </div>
  );
}
