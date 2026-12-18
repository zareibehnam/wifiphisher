import { useState } from "react";
import { Download, ShieldCheck } from "lucide-react";
export type Report = {
  mean: number;
  min: number;
  max: number;
  from: number;
  to: number;
  scope: string;
  policy: string;
  findings: { level: string; title: string; detail: string }[];
  changes: {
    time: number;
    field: string;
    from: string | number;
    to: string | number;
  }[];
};
export function Assessment({ report }: { report: Report }) {
  const [format, pick] = useState("html"),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  async function save() {
    wait(true);
    say("");
    try {
      if (await window.lab.request<boolean>("mac-export", { format }))
        say("Report saved.");
    } catch {
      say("Check that the link is live and choose a new filename.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel assessment" aria-label="Connection assessment">
      <div className="row wrap">
        <div>
          <h2 className="flex">
            <ShieldCheck size={19} />
            Connection assessment
          </h2>
          <small id="live-average">
            {report.to - report.from}s observed · Mean {report.mean} dBm · Range{" "}
            {report.min} to {report.max} dBm
          </small>
        </div>
        <div className="flex">
          <select
            aria-label="Live report format"
            id="live-format"
            value={format}
            onChange={(e) => {
              pick(e.target.value);
              say("");
            }}
          >
            {["html", "csv", "json"].map((f) => (
              <option key={f} value={f}>
                {f.toUpperCase()}
              </option>
            ))}
          </select>
          <button
            className="primary"
            id="live-save"
            disabled={busy}
            onClick={save}
          >
            <Download />
            Save report
          </button>
        </div>
      </div>
      <div role="status">{message}</div>
      {report.findings.map((f) => (
        <div key={f.title} className="link-finding">
          <em className={f.level === "Observed" ? "" : "warn"}>{f.level}</em>
          <div>
            <strong>{f.title}</strong>
            <p>{f.detail}</p>
          </div>
        </div>
      ))}
      <details>
        <summary>
          Band, channel and security changes ({report.changes.length})
        </summary>
        {report.changes.length === 0 && (
          <p>No changes in comparable readings during this window.</p>
        )}
        {report.changes.map((c) => (
          <p key={c.field + c.time}>
            {new Date(c.time * 1000).toLocaleTimeString("en-GB")} · {c.field} ·{" "}
            {c.from} → {c.to}
          </p>
        ))}
        <small>
          {report.scope} {report.policy}
        </small>
      </details>
    </section>
  );
}
