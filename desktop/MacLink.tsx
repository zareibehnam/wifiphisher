import { Assessment, type Report } from "./LinkAssessment";
import { useEffect, useState } from "react";
import { Orbit, Wifi, Activity, Gauge, Radio } from "lucide-react";
type Sample = {
  time: number;
  rssi?: number;
  noise?: number;
  rate?: number;
  channel?: number;
  band?: string;
  security?: string;
};
export function Source({
  mac,
  change,
}: {
  mac: boolean;
  change: (on: boolean) => void;
}) {
  return (
    <div className="source" role="group" aria-label="Data source">
      <button
        aria-pressed={!mac}
        id="use-simulation"
        onClick={() => change(false)}
      >
        Simulation
      </button>
      <button aria-pressed={mac} id="use-mac" onClick={() => change(true)}>
        Mac Wi-Fi
      </button>
    </div>
  );
}
export function MacLink({
  back,
  theme,
}: {
  back: () => void;
  theme: React.ReactNode;
}) {
  const [rows, update] = useState<(Sample & { received: number })[]>([]),
    [report, review] = useState<Report | null>(null),
    [error, setError] = useState(false),
    [now, tick] = useState(Date.now());
  useEffect(() => {
    let done = false,
      timer: number;
    async function poll() {
      try {
        const result = await window.lab.request<{
          rows: (Sample & { received: number })[];
          report: Report | null;
        }>("mac-link");
        if (done) return;
        setError(false);
        update(result.rows);
        review(result.report);
      } catch {
        if (!done) setError(true);
      }
      if (!done) timer = window.setTimeout(poll, 2000);
    }
    void poll();
    const clock = setInterval(() => tick(Date.now()), 1000);
    return () => {
      done = true;
      clearTimeout(timer);
      void window.lab.request("mac-clear").catch(() => {});
      clearInterval(clock);
    };
  }, []);
  const last = rows.at(-1);
  const age = last ? Math.max(0, Math.floor((now - last.received) / 1000)) : 0;
  const status = error
    ? "Bridge unavailable"
    : !last
      ? "Connecting"
      : last && (now - last.received > 15000 || now < last.received - 1500)
        ? "Stale snapshot"
        : !last.rssi
          ? "No active link"
          : rows.length < 2
            ? "Waiting for update"
            : "Live";
  const cards = [
    ["Signal", last?.rssi, "dBm", Wifi],
    ["Noise", last?.noise, "dBm", Activity],
    [
      "Signal / noise",
      last?.rssi && last.noise ? last.rssi - last.noise : undefined,
      "dB",
      Radio,
    ],
    ["Transmit rate", last?.rate, "Mbps", Gauge],
  ] as const;
  const x = (i: number) =>
    50 +
    (545 * (rows[i].time - rows[0].time)) /
      Math.max(30, (last?.time || 0) - rows[0].time);
  const y = (v: number) => 15 - v * 1.6;
  return (
    <main className="mac">
      <header>
        <Orbit color="var(--accent)" />
        <h1>Orbit</h1>
        <Source
          mac
          change={(on) => {
            if (!on) back();
          }}
        />
        <div className="flex">{theme}</div>
      </header>
      <div className="row">
        <div>
          <h2>Mac Wi-Fi · Current connection</h2>
          <small>CoreWLAN / VMware Tools · Read only · Last 60 samples</small>
        </div>
        <em
          id="link-state"
          className={status === "Live" ? "" : "warn"}
          role="status"
        >
          {status}
        </em>
      </div>
      {status !== "Live" &&
        status !== "Connecting" &&
        status !== "Waiting for update" && (
          <section className="panel">
            {status === "No active link"
              ? "Check the Mac Wi-Fi connection."
              : "Run Orbit-WiFi.command on your Mac to refresh this view."}{" "}
            {last && "Values below are from the last sample."}
          </section>
        )}
      <div className="metrics">
        {cards.map(([label, value, unit, Icon]) => (
          <div key={label} className="metric panel flex">
            <i style={{ color: "var(--accent)" }}>
              <Icon />
            </i>
            <span>
              {label}
              <strong>
                {value ?? "—"} <small>{unit}</small>
              </strong>
            </span>
          </div>
        ))}
      </div>
      {status === "Live" && report && <Assessment report={report} />}
      <div className="split">
        <section className="panel chart">
          <div className="row">
            <h2>Link history</h2>
            <small id="sample-count">{rows.length} samples</small>
          </div>
          <div className="legend">
            <span>● Signal</span>
            <span style={{ color: "var(--muted)" }}>● Noise</span>
            <small>dBm</small>
          </div>
          <svg
            role="img"
            aria-label="Connection measurements over time"
            viewBox="0 0 620 248"
          >
            {[0, -25, -50, -75, -100, -125].map((v) => (
              <g key={v}>
                <text y={y(v) + 4} x="2">
                  {v}
                </text>
                <path
                  d={"M50 " + y(v) + "h550"}
                  stroke="var(--line)"
                  strokeDasharray="4 4"
                />
              </g>
            ))}
            {(["rssi", "noise"] as const).map((key) => (
              <g
                key={key}
                fill={key === "rssi" ? "var(--accent)" : "var(--muted)"}
              >
                {rows.map((r, i) => {
                  const v = r[key],
                    prev = rows[i - 1]?.[key];
                  if (!v) return null;
                  return (
                    <g key={r.time}>
                      {prev && (
                        <line
                          x1={x(i - 1)}
                          x2={x(i)}
                          y1={y(prev)}
                          y2={y(v)}
                          stroke={
                            key === "rssi" ? "var(--accent)" : "var(--muted)"
                          }
                          strokeWidth={2}
                        />
                      )}
                      <circle cx={x(i)} cy={y(v)} r={3}>
                        <title>
                          {new Date(r.time * 1000).toLocaleTimeString()} · {v}{" "}
                          dBm
                        </title>
                      </circle>
                    </g>
                  );
                })}
              </g>
            ))}
            {last && (
              <>
                <text x="50" y="239">
                  {new Date(rows[0].time * 1000).toLocaleTimeString("en-GB")}
                </text>
                <text x="595" y="239" textAnchor="end">
                  {Math.max(30, last.time - rows[0].time)} s window
                </text>
              </>
            )}
          </svg>
        </section>
        <section className="panel">
          <h2>Link details</h2>
          {[
            ["Band", last?.band ? last.band + " GHz" : "—"],
            ["Channel", last?.channel],
            ["Security", last?.security],
            [
              "Captured",
              last
                ? new Date(last.time * 1000).toLocaleTimeString("en-GB")
                : "—",
            ],
            ["Since receipt", last ? age + " s" : "—"],
          ].map(([label, value]) => (
            <article className="row" key={label}>
              <small>{label}</small>
              <strong>{value ?? "—"}</strong>
            </article>
          ))}
        </section>
      </div>
      <small>
        Transmit rate is the wireless link rate, not an internet speed test. No
        network identifiers or traffic are collected.
      </small>
    </main>
  );
}
