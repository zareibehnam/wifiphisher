import { Builder } from "./Builder";
import { Designer } from "./Designer";
import { Awareness } from "./Awareness";
import { MacLink, Source } from "./MacLink";
import { Simulation } from "./Simulation";
import { Workflow, GraduationCap, PanelsTopLeft, Network } from "lucide-react";
import { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Orbit,
  LayoutDashboard,
  Wifi,
  Activity,
  ChartColumn,
  ShieldCheck,
  Bell,
  FileChartColumn,
  Settings,
  Sun,
  Moon,
  Download,
  Play,
  Pause,
  ScrollText,
  Cpu,
  FileSearch,
  ChevronRight,
  Check,
  RotateCcw,
} from "lucide-react";

import "./ui.css";

type Net = {
  ssid: string;
  bssid: string;
  band: string;
  channel: number;
  frequency_mhz: number;
  rssi_dbm: number | null;
  history_dbm: (number | null)[];
  quality_pct: number | null;
  security: string;
  cipher: string;
  pmf: string;
  phy: string;
  generation: string;
  busy_pct: number;
  findings: string[];
};
type Scan = {
  networks: Net[];
  channels: { frequency_mhz: number; busy_pct: number; networks: number }[];
  seconds: number[];
};
type HW = {
  diagnostic: string;
  removed: string[];
  adapters: {
    name: string;
    driver: string;
    status: string;
    chipset: string;
    modes: string[];
    findings: string[];
    channels: {
      frequency_mhz: number;
      number: number;
      disabled: boolean;
      no_ir: boolean;
      radar: boolean;
    }[];
  }[];
};
type Review = {
  authorized: number[];
  events: { second: number; ap: number; kind: string }[];
  history: {
    ap: number;
    score: number;
    alert: boolean;
    peak: number;
    duplicate: boolean;
    configuration: string[];
    reasons: Record<string, number>;
    muted: string[];
    remediation: string[];
  }[];
};
type Policy = {
  score: number;
  window: number;
  count: number;
  mutes: string[];
  mode: string;
};
declare global {
  interface Window {
    lab: {
      startLink: boolean;
      training: boolean;
      designer: boolean;
      builder: boolean;
      request<T>(op: string, o?: object): Promise<T>;
    };
  }
}
const ask = window.lab.request;
const icons = [
  LayoutDashboard,
  Wifi,
  ChartColumn,
  Activity,
  Cpu,
  ShieldCheck,
  Bell,
  FileSearch,
  FileChartColumn,
  ScrollText,
  Settings,
  Workflow,
  GraduationCap,
  PanelsTopLeft,
  Network,
];
const colors = ["#29d6b2", "#9990ff", "#ffa56e", "#55bcff"];
const initial: Policy = {
  score: 40,
  count: 3,
  window: 10,
  mutes: [],
  mode: "suspect",
};
function App() {
  const [mac, setMac] = state(window.lab.startLink);
  const [light, setLight] = state(localStorage.theme === "light");

  useEffect(() => {
    document.body.classList.toggle("light", light);
    localStorage.theme = light ? "light" : "dark";
  }, [light]);
  const toggles = (
    <>
      <button
        id="theme"
        aria-label={"Toggle theme"}
        onClick={() => setLight(!light)}
      >
        {light ? <Moon /> : <Sun />}
      </button>
    </>
  );
  if (mac) return <MacLink back={() => setMac(false)} theme={toggles} />;
  return <LabSession toggles={toggles} onLive={() => setMac(true)} />;
}
// Synthetic datasets and histories belong only to a mounted lab session.
function LabSession({
  toggles,
  onLive,
}: {
  toggles: React.ReactNode;
  onLive: () => void;
}) {
  const labels =
    "Overview|Networks|Channels|Signal monitor|Hardware|Security|Alerts|PCAP viewer|Reports|Activity log|Settings|Simulation|Awareness|Designer|Builder".split(
      "|",
    );
  const [page, go] = state(
      window.lab.builder
        ? 14
        : window.lab.designer
          ? 13
          : window.lab.training
            ? 12
            : 0,
    ),
    [scan, setScan] = state<Scan>(),
    [hw, setHW] = state<HW[]>([]),
    [review, setReview] = state<Review>(),
    [policy, setPolicy] = state(initial),
    [draft, edit] = state(initial),
    [logs, log] = state<string[]>([]),
    [error, fail] = state(false),
    [busy, wait] = state(false),
    [msg, say] = state(""),
    [mode, setMode] = state("demo");
  const [frame, seek] = state(7),
    [playing, play] = state(false),
    [chosen, choose] = state(0),
    [q, search] = state(""),
    [band, filter] = state(""),
    [auth, security] = state(""),
    [pmf, setPmf] = state(""),
    [generation, setGeneration] = state(""),
    [hidden, setHidden] = state(false),
    [min, setMin] = state(""),
    [channel, setChannel] = state(""),
    [sort, order] = state("rssi_dbm"),
    [alerts, remember] = state<string[]>([]);
  function note(text: string) {
    log((old) =>
      [new Date().toLocaleTimeString("en-GB") + "   " + text, ...old].slice(
        0,
        100,
      ),
    );
  }
  function nav(n: number) {
    go(n);
    say("");
    play(false);
    document.querySelector("main")?.scrollTo(0, 0);
  }
  async function task(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail(false);
    say("");
    try {
      await fn();
    } catch {
      fail(true);
      note("Request failed");
    } finally {
      wait(false);
    }
  }
  async function hardware(value: string) {
    const result = await ask<HW[]>("hardware", { mode: value });
    setHW(result);
    setMode(value);
    note("Hardware · " + value);
  }
  async function analyze(opts: Policy) {
    const r = await ask<Review | null>("review", opts);
    if (!r) return;
    const next = { ...opts, mode: opts.mode === "open" ? "file" : opts.mode };
    setReview(r);
    setPolicy(next);
    edit(next);
    const summary =
      next.mode +
      " · " +
      r.history
        .map((x) => "AP" + x.ap + " " + x.score + (x.alert ? " !" : ""))
        .join("   ");
    remember((a) => [summary, ...a].slice(0, 100));
    note(summary);
  }
  function load() {
    void task(async () => {
      setScan(await ask<Scan>("scan"));
      note("Synthetic scan · OK");
      await hardware(mode);
      await analyze(policy);
    });
  }
  useEffect(load, []);
  useEffect(() => {
    document
      .querySelector('aside [aria-current="page"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [page]);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      if (frame === 7) play(false);
      else seek(frame + 1);
    }, 850);
    return () => clearInterval(id);
  }, [playing, frame]);
  const nets = scan?.networks || [],
    picked = nets[chosen],
    rows = review?.history || [],
    warnings = rows.filter((r) => r.alert),
    channels = scan?.channels || [];
  const name = (n: Net) => n.ssid || "Hidden";
  const empty = <p className="empty">{"Nothing to display"}</p>;
  const heading = (title: string, target?: number) => (
    <div className="row">
      <h2>{title}</h2>
      {target != null && (
        <button className="link" onClick={() => nav(target)}>
          {"View all"} <ChevronRight />
        </button>
      )}
    </div>
  );
  const metric = (n: number, value: number, idx: number) => {
    const Icon = icons[n];
    return (
      <button key={n} className="metric panel" onClick={() => nav(n)}>
        <i style={{ color: colors[idx] }}>
          <Icon />
        </i>
        <span>
          {labels[n]}
          <strong>{value}</strong>
        </span>
      </button>
    );
  };
  function chart(series: Net[]) {
    return (
      <section className="panel chart">
        {heading("Signal history", page === 0 ? 3 : undefined)}
        <div className="legend">
          {series.map((n, i) => (
            <button
              key={n.bssid}
              onClick={() => {
                choose(nets.indexOf(n));
                nav(3);
              }}
            >
              <b style={{ background: colors[i] }} />
              {name(n)} · {n.channel}
            </button>
          ))}
        </div>
        <svg role="img" aria-label="RSSI dBm" viewBox="0 0 580 188">
          {[-30, -45, -60, -75, -90].map((x, i) => (
            <g key={x}>
              <text x="0" y={19 + i * 35}>
                {x}
              </text>
              <path
                d={"M34 " + (15 + i * 35) + "h530"}
                stroke="var(--line)"
                strokeDasharray="4 4"
              />
            </g>
          ))}
          {scan?.seconds.map((s, i) => (
            <text key={s} x={35 + i * 74} y={181}>
              {s}s
            </text>
          ))}
          {series.map((n, j) => {
            const pts = n.history_dbm
              .slice(0, frame + 1)
              .map((x, i) =>
                x === null ? null : [40 + i * 74, 15 + ((-30 - x) * 35) / 15],
              );
            return (
              <g key={n.bssid}>
                {pts.map(
                  (v, i) =>
                    v && (
                      <g key={i}>
                        {i > 0 && pts[i - 1] && (
                          <line
                            x1={pts[i - 1]![0]}
                            y1={pts[i - 1]![1]}
                            x2={v[0]}
                            y2={v[1]}
                            stroke={colors[j]}
                            strokeWidth="2.6"
                          />
                        )}
                        <circle
                          cx={v[0]}
                          cy={v[1]}
                          r={i === frame ? 5 : 3}
                          fill={colors[j]}
                        >
                          <title>{n.history_dbm[i]} dBm</title>
                        </circle>
                      </g>
                    ),
                )}
              </g>
            );
          })}
        </svg>
        <div className="flex" dir="ltr">
          <button
            id="play"
            aria-label={"Play or pause"}
            onClick={() => {
              if (frame === 7) seek(0);
              play(!playing);
            }}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <input
            aria-label="Time"
            type="range"
            min="0"
            max="7"
            value={frame}
            onChange={(e) => {
              play(false);
              seek(+e.target.value);
            }}
          />
          <small>{frame * 5}s / 35s</small>
        </div>
      </section>
    );
  }
  const list = nets
    .filter(
      (n) =>
        (n.ssid + " " + n.bssid).toLowerCase().includes(q.toLowerCase()) &&
        (!band || n.band === band) &&
        (!auth || n.security === auth) &&
        (!hidden || !n.ssid) &&
        (!pmf || pmf === n.pmf) &&
        (!generation || generation === n.generation) &&
        (min === "" || (n.rssi_dbm !== null && n.rssi_dbm >= Number(min))) &&
        (!channel || String(n.channel) === channel),
    )
    .sort((a, b) =>
      sort === "ssid"
        ? a.ssid.localeCompare(b.ssid)
        : sort === "channel"
          ? a.channel - b.channel
          : (b.rssi_dbm ?? -999) - (a.rssi_dbm ?? -999),
    );
  function table(items: Net[]) {
    return (
      <section className="panel">
        {heading(
          page === 0 ? "Strongest networks" : labels[1] + " · " + items.length,
          page === 0 ? 1 : undefined,
        )}
        {items.length ? (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "SSID",
                    "Band",
                    "Channel",
                    "Security",
                    "RSSI",
                    "Quality",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((n) => (
                  <tr key={n.bssid}>
                    <td>
                      <button
                        className="link"
                        onClick={() => {
                          choose(nets.indexOf(n));
                          seek(7);
                          nav(3);
                        }}
                      >
                        <Wifi />
                        <bdi>{name(n)}</bdi>
                      </button>
                    </td>
                    <td dir="ltr">{n.band}</td>
                    <td>{n.channel}</td>
                    <td>{n.security}</td>
                    <td dir="ltr">{n.rssi_dbm ?? "—"}</td>
                    <td>
                      <meter min="0" max="100" value={n.quality_pct ?? 0} />{" "}
                      {n.quality_pct ?? "—"}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          empty
        )}
      </section>
    );
  }
  function select(
    title: string,
    values: string[],
    v: string,
    set: (s: string) => void,
  ) {
    return (
      <select
        aria-label={title}
        value={v}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">{title}</option>
        {values.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    );
  }
  const policyControls = (
    <div className="flex wrap">
      {(["score", "count", "window"] as const).map((key, i) => (
        <label key={key}>
          {["Threshold", "Count", "Window (s)"][i]}{" "}
          <input
            id={key}
            type="number"
            min={1}
            max={[100, 4096, 3600][i]}
            value={draft[key]}
            onChange={(e) => edit({ ...draft, [key]: +e.target.value })}
          />
        </label>
      ))}
      <button
        id="apply"
        className="primary"
        disabled={busy}
        onClick={() => task(() => analyze(draft))}
      >
        <Check />
        {"Apply"}
      </button>
      <button aria-label="Reset" onClick={() => task(() => analyze(initial))}>
        <RotateCcw />
      </button>
    </div>
  );
  const scenario = (
    <div className="flex wrap">
      <select
        id="case"
        aria-label="Scenario"
        value={policy.mode}
        onChange={(e) =>
          task(() => analyze({ ...policy, mode: e.target.value }))
        }
      >
        <option value="suspect">{"Suspicious"}</option>
        <option value="benign">{"Benign roaming"}</option>
        {policy.mode === "file" && <option value="file">PCAP</option>}
      </select>
      <small>{"Separate security lab • Authorized"} AP 1, 2</small>
    </div>
  );
  function findings(short: boolean) {
    return (
      <section className="panel">
        {heading(
          short ? "Security alerts" : labels[page],
          short ? 6 : undefined,
        )}
        {short ? (
          <small>
            {"Independent security scenario"} · {policy.mode}
          </small>
        ) : (
          scenario
        )}
        {(short || page === 6 ? warnings : rows).map((r) => (
          <article key={r.ap}>
            <div className="row">
              <strong dir="ltr">
                AP {r.ap} ·{" "}
                {review?.authorized.includes(r.ap) ? "Approved" : "Unknown"}
              </strong>
              <em className={r.alert ? "warn" : ""}>{r.score} / 100</em>
            </div>
            {short ? (
              <p>
                {r.reasons.possible_twin
                  ? "Weaker lookalike"
                  : r.reasons.deauth_burst
                    ? "Disconnect burst"
                    : "Review required"}
              </p>
            ) : (
              <>
                <p>
                  {"Peak disconnects"} {r.peak} ·{" "}
                  {r.duplicate ? "Duplicate name" : "Unique name"}{" "}
                  {r.configuration.join(" · ")}
                </p>
                {[...Object.keys(r.reasons), ...r.muted].map((k, i) => {
                  const key = r.ap + ":" + k;
                  const muted = r.muted.includes(k);
                  return (
                    <div className="rule" key={k}>
                      <div>
                        <bdi>
                          {k} +{r.reasons[k] ?? 0}
                        </bdi>
                        <p dir="auto">{r.remediation[i]}</p>
                      </div>
                      <button
                        disabled={busy}
                        onClick={() =>
                          task(() =>
                            analyze({
                              ...policy,
                              mutes: muted
                                ? policy.mutes.filter((m) => m !== key)
                                : [...policy.mutes, key],
                            }),
                          )
                        }
                      >
                        {muted ? "Restore" : "Mute"}
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </article>
        ))}
        {(short || page === 6) && !warnings.length && empty}
      </section>
    );
  }

  return (
    <div className="shell">
      <aside>
        <div className="brand" dir="ltr">
          <Orbit />
          <div>
            Orbit<small>WI-FI LAB</small>
          </div>
        </div>
        {icons.map((Icon, i) => (
          <button
            key={i}
            title={labels[i]}
            data-nav={i}
            aria-current={page === i ? "page" : undefined}
            onClick={() => nav(i)}
          >
            <Icon />
            <span>{labels[i]}</span>
            {i === 6 && <em className="warn">{warnings.length}</em>}
          </button>
        ))}
        <footer>v2.0 · Offline</footer>
      </aside>
      <main>
        <header>
          <h1>{labels[page]}</h1>
          <Source
            mac={false}
            change={(on) => {
              play(false);
              if (on) onLive();
            }}
          />
          <div className="flex">
            {toggles}
            <button aria-label={labels[6]} onClick={() => nav(6)}>
              <Bell />
              {warnings.length}
            </button>
          </div>
        </header>
        {busy && <p role="status">{"Loading…"}</p>}
        {error && (
          <div role="alert">
            {"Request failed. Check input, file or destination."}{" "}
            <button onClick={load}>{"Reload"}</button>
          </div>
        )}
        {review && scan && (
          <>
            {page === 0 && (
              <>
                <div className="metrics">
                  {metric(1, nets.length, 0)}
                  {metric(2, channels.length, 1)}
                  {metric(6, warnings.length, 2)}
                  {metric(4, hw.at(-1)?.adapters.length || 0, 3)}
                </div>
                <div className="split">
                  {chart(nets.slice(0, 3))}
                  {findings(true)}
                </div>
                {table(nets.slice(0, 5))}
              </>
            )}
            {page === 1 && (
              <>
                <div className="flex wrap">
                  <input
                    id="search"
                    placeholder={"Search SSID or BSSID"}
                    value={q}
                    onChange={(e) => search(e.target.value)}
                  />
                  {select(
                    "All bands",
                    [...new Set(nets.map((n) => n.band))],
                    band,
                    filter,
                  )}
                  {select(
                    "Security",
                    [...new Set(nets.map((n) => n.security))],
                    auth,
                    security,
                  )}
                  {select(
                    "Channel",
                    [...new Set(nets.map((n) => String(n.channel)))],
                    channel,
                    setChannel,
                  )}
                  <select
                    aria-label="Sort"
                    value={sort}
                    onChange={(e) => order(e.target.value)}
                  >
                    <option value="rssi_dbm">RSSI ↓</option>
                    <option value="ssid">SSID</option>
                    <option value="channel">CH ↑</option>
                  </select>
                </div>
                <details>
                  <summary>Advanced filters</summary>
                  <div className="flex wrap">
                    {select(
                      "PMF",
                      [...new Set(nets.map((n) => n.pmf))],
                      pmf,
                      setPmf,
                    )}
                    {select(
                      "Generation",
                      [...new Set(nets.map((n) => n.generation))],
                      generation,
                      setGeneration,
                    )}
                    <label>
                      Min RSSI{" "}
                      <input
                        type="number"
                        min="-127"
                        max="0"
                        value={min}
                        onChange={(e) => setMin(e.target.value)}
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={hidden}
                        onChange={(e) => setHidden(e.target.checked)}
                      />{" "}
                      Hidden only
                    </label>
                    <button
                      onClick={() => {
                        setMin("");
                        setPmf("");
                        setGeneration("");
                        setHidden(false);
                        search("");
                        security("");
                        filter("");
                        setChannel("");
                        order("rssi_dbm");
                      }}
                    >
                      Reset all
                    </button>
                  </div>
                </details>
                {table(list)}
              </>
            )}
            {page === 2 && (
              <section className="panel">
                {heading("Channel utilization")}
                {channels.map((c) => (
                  <article key={c.frequency_mhz}>
                    <div className="row">
                      <strong dir="ltr">
                        {c.frequency_mhz} MHz · CH{" "}
                        {
                          nets.find((n) => n.frequency_mhz === c.frequency_mhz)
                            ?.channel
                        }
                      </strong>
                      <span>
                        {c.networks} {labels[1]} · {c.busy_pct}%
                      </span>
                    </div>
                    <progress max="100" value={c.busy_pct} />
                  </article>
                ))}
              </section>
            )}
            {page === 3 && (
              <>
                <select
                  aria-label="SSID"
                  value={chosen}
                  onChange={(e) => choose(+e.target.value)}
                >
                  {nets.map((n, i) => (
                    <option key={i} value={i}>
                      {name(n)} · {n.frequency_mhz} MHz
                    </option>
                  ))}
                </select>
                {chart([picked])}
                <section className="panel" dir="ltr">
                  <h2>
                    {name(picked)} · {picked.bssid}
                  </h2>
                  <p>
                    {picked.history_dbm[frame] ?? "—"} dBm · {picked.band} · CH{" "}
                    {picked.channel} · {picked.phy} · Wi-Fi {picked.generation}
                  </p>
                  <p>
                    {picked.security} / {picked.cipher} · PMF {picked.pmf} ·{" "}
                    {picked.findings.join(" · ")}
                  </p>
                  <p>
                    RSSI (dBm) ·{" "}
                    {picked.history_dbm.map((v) => v ?? "—").join(" / ")}
                  </p>
                </section>
              </>
            )}
            {page === 4 && (
              <>
                <select
                  id="hardware"
                  aria-label="Hardware"
                  value={mode}
                  onChange={(e) => task(() => hardware(e.target.value))}
                >
                  {["demo", "reconnect", "empty", "missing-iw"].map((m, i) => (
                    <option key={m} value={m}>
                      {["Normal", "Reconnect", "Empty", "missing-iw"][i]}
                    </option>
                  ))}
                </select>
                {hw.map((h, i) => (
                  <section key={i} className="panel">
                    <h2>
                      {i + 1} · {h.diagnostic}{" "}
                      {h.removed.length > 0 && "− " + h.removed.join()}
                    </h2>
                    {!h.adapters.length && empty}
                    {h.adapters.map((a) => (
                      <article dir="ltr" key={a.name}>
                        <strong>
                          {a.name} · {a.status}
                        </strong>
                        <p>
                          {a.driver || "—"} · {a.chipset || "—"} ·{" "}
                          {a.modes.join(", ")} · {a.findings.join()}
                        </p>
                        {a.channels.map((c) => (
                          <p key={c.frequency_mhz}>
                            CH {c.number} · {c.frequency_mhz} MHz{" "}
                            {c.disabled && "Disabled"} {c.no_ir && "No IR"}{" "}
                            {c.radar && "Radar"}
                          </p>
                        ))}
                      </article>
                    ))}
                  </section>
                ))}
              </>
            )}
            {page === 5 && policyControls}
            {(page === 5 || page === 6) && findings(false)}
            {page === 7 && (
              <section className="panel">
                {scenario}
                <p>{"Synthetic USER0 only · max 4096 records"}</p>
                <button
                  className="primary"
                  onClick={() =>
                    task(() => analyze({ ...policy, mode: "open" }))
                  }
                >
                  <FileSearch />
                  {"Open PCAP"}
                </button>
                <pre>
                  {review.events
                    .map(
                      (e) =>
                        e.second + " s      AP " + e.ap + "      " + e.kind,
                    )
                    .join("\n")}
                </pre>
              </section>
            )}
            {page === 8 && (
              <section className="panel">
                {heading("Export full scan")}
                <p>{"All networks and samples · choose a new file"}</p>
                <div className="flex">
                  {["html", "csv", "json"].map((format) => (
                    <button
                      key={format}
                      onClick={() =>
                        task(async () => {
                          if (await ask("export", { format })) {
                            note("Saved " + format);
                            say("Saved");
                          }
                        })
                      }
                    >
                      <Download />
                      {format.toUpperCase()}
                    </button>
                  ))}
                </div>
                <p role="status">{msg}</p>
              </section>
            )}
            {page === 9 && (
              <section className="panel">
                {heading("Session review history")}
                <pre>{alerts.join("\n")}</pre>
                {heading(labels[9])}
                <pre>{logs.join("\n")}</pre>
              </section>
            )}
            {page === 11 && <Simulation note={note} />}
            {page === 12 && <Awareness />}
            {page === 13 && <Designer />}
            {page === 14 && <Builder />}
            {page === 10 && (
              <section className="panel">
                <div className="flex">{toggles}</div>
                <article>
                  {heading("Alert policy")}
                  {policyControls}
                </article>
                <p>Orbit · Wi-Fi Lab · Python / Electron</p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
