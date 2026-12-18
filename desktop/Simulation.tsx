import { useState, useEffect } from "react";
import { Radio, Monitor } from "lucide-react";
export type Run = {
  aps: { id: string; name: string; trusted: boolean }[];
  frames: {
    second: number;
    kind: string;
    message: string;
    clients: { id: string; ap: string | null; lease: string | null }[];
  }[];
};
export function Simulation({ note }: { note: (s: string) => void }) {
  const [mode, setMode] = useState("combined"),
    [clients, count] = useState("3"),
    [seed, setSeed] = useState("42"),
    [data, set] = useState<Run>(),
    [status, state] = useState("Ready"),
    [index, seek] = useState(0),
    [speed, rate] = useState(1000);
  const running = status === "Running",
    paused = status === "Paused",
    locked = running || paused || status === "Loading";
  const frame = data?.frames[index];
  useEffect(() => {
    if (!running || !data) return;
    if (index === data.frames.length - 1) {
      state("Completed");
      note("Simulation completed · " + mode);
      return;
    }
    const timer = setTimeout(() => seek((i) => i + 1), speed);
    return () => clearTimeout(timer);
  }, [running, index, speed, data]);
  function reset() {
    set(undefined);
    seek(0);
    state("Ready");
  }
  async function start() {
    state("Loading");
    try {
      const result = await window.lab.request<Run>("simulate", {
        mode,
        seed: Number(seed),
        clients: Number(clients),
      });
      set(result);
      seek(0);
      state("Running");
      note("Simulation · " + mode + " · seed " + seed);
    } catch {
      state("Failed");
    }
  }
  return (
    <>
      <section className="panel">
        <div className="row">
          <h2>Scenario lab</h2>
          <em id="sim-state">{status}</em>
        </div>
        <p>Fictional topology · No radio traffic or external services</p>
        <div className="flex wrap">
          <select
            aria-label="Scenario"
            id="mode"
            disabled={locked}
            value={mode}
            onChange={(e) => {
              reset();
              setMode(e.target.value);
            }}
          >
            {["combined", "recovery", "lookalike", "portal"].map((m, i) => (
              <option value={m} key={m}>
                {
                  [
                    "Combined lesson",
                    "Connection recovery",
                    "Evil twin awareness",
                    "Portal awareness",
                  ][i]
                }
              </option>
            ))}
          </select>
          <label>
            Clients{" "}
            <input
              id="clients"
              type="number"
              min={1}
              max={8}
              disabled={locked}
              value={clients}
              onChange={(e) => {
                reset();
                count(e.target.value);
              }}
            />
          </label>
          <label>
            Seed{" "}
            <input
              type="number"
              min={0}
              max={999999}
              disabled={locked}
              value={seed}
              onChange={(e) => {
                reset();
                setSeed(e.target.value);
              }}
            />
          </label>
          <select
            id="speed"
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => rate(+e.target.value)}
          >
            <option value="2000">0.5×</option>
            <option value="1000">1×</option>
            <option value="250">4×</option>
          </select>
        </div>
        <article className="flex wrap">
          <button
            className="primary"
            id="start"
            disabled={locked || !seed || !clients}
            onClick={start}
          >
            {data ? "Replay" : "Start"}
          </button>
          <button
            id="pause"
            disabled={!running && !paused}
            onClick={() => state(paused ? "Running" : "Paused")}
          >
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            id="stop"
            disabled={!running && !paused}
            onClick={() => state("Stopped")}
          >
            Stop
          </button>
          <button id="reset" disabled={status === "Loading"} onClick={reset}>
            Reset
          </button>
          {frame && (
            <small>
              {frame.second}s · Event {index + 1} of {data?.frames.length}
            </small>
          )}
        </article>
        {status === "Failed" && (
          <p role="alert">
            Check clients (1–8) and seed (0–999999). Use whole numbers.
          </p>
        )}
      </section>
      {data && frame ? (
        <div className="split">
          <section className="panel">
            <h2>Virtual topology</h2>
            {data.aps.map((a) => (
              <article key={a.id}>
                <div className="row">
                  <strong className="flex">
                    <Radio /> {a.name} · AP {a.id}
                  </strong>
                  <em className={a.trusted ? "" : "warn"}>
                    {a.trusted ? "Approved" : "Unlisted"}
                  </em>
                </div>
                {frame.clients
                  .filter((c) => c.ap === a.id)
                  .map((c) => (
                    <p className="flex" key={c.id}>
                      <Monitor size={16} /> {c.id} → {a.id} ·{" "}
                      {c.lease ?? "Awaiting lease"}
                    </p>
                  ))}
              </article>
            ))}
            {frame.clients
              .filter((c) => !c.ap)
              .map((c) => (
                <p className="warn" key={c.id}>
                  {c.id} · Disconnected
                </p>
              ))}
          </section>
          <section className="panel">
            <h2>Event timeline</h2>
            <progress max={data.frames.length} value={index + 1} />
            <p id="lesson">{frame.message}</p>
            {data.frames
              .slice(0, index + 1)
              .reverse()
              .map((f) => (
                <button
                  key={f.second}
                  className="link"
                  disabled={running}
                  onClick={() => {
                    seek(data.frames.indexOf(f));
                    state("Paused");
                  }}
                >
                  {f.second}s · {f.kind.toUpperCase()}
                </button>
              ))}
          </section>
        </div>
      ) : (
        <section className="panel">
          <h2>Playback guide</h2>
          <p>
            Start a lesson to track clients and synthetic leases. Pause to
            inspect an event. Replay uses the same seed. Leaving this page ends
            the session.
          </p>
        </section>
      )}
    </>
  );
}
