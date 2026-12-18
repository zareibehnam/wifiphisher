"""Portable HTML with native disclosures, no scripts or external resources."""

from html import escape
from pathlib import Path

from core import VERSION
from core.scanner import Observation, quality
from core.scanner.selection import Selection

_NOTES = {
    "open": "Open profile in this scenario.",
    "transition": "Mixed personal profile lists both WPA2 and WPA3.",
    "legacy_cipher": "Legacy TKIP cipher listed.",
    "security_unknown": "Security protocol unspecified.",
    "cipher_unknown": "Cipher unspecified.",
    "pmf_unknown": "Protected management frame policy unspecified.",
    "pmf_disabled": "Protected management frames disabled.",
    "pmf_required": "WPA3-only profile lacks required PMF.",
    "phy_unknown": "No generation indicator supplied.",
    "band_phy_mismatch": "Generation indicator inconsistent with the band.",
}


def _spark(values: tuple[int | None, ...]) -> str:
    if all(v is None for v in values):
        return "<small>No signal sample</small>"
    points = []
    previous = None
    for i, dbm in enumerate(values):
        if dbm is None:
            previous = None
            continue
        x = 4 + round(108 * i / max(1, len(values) - 1))
        y = 33 - round(30 * (max(-100, min(-35, dbm)) + 100) / 65)
        if previous is not None:
            points.append(
                f'<path d="M{previous} L{x} {y}" stroke="currentColor" stroke-width="2"/>'
            )
        points.append(f'<circle cx="{x}" cy="{y}" r="2" fill="currentColor"/>')
        previous = f"{x} {y}"
    return '<svg viewBox="0 0 116 38" aria-hidden="true">' + "".join(points) + "</svg>"


def _bar(name: str, percent: int, value: str) -> str:
    return f'<div class="bar"><span>{name}</span><div><i style="width:{percent}%"></i></div><b>{value}</b></div>'


def _charts(result: Selection) -> str:
    usage = result.utilization
    counts = result.frequencies
    peak = max(counts.values())
    refs = {row.mhz: row for row in result.rows}
    left = []
    right = []
    for freq, count in counts.items():
        row = refs[freq]
        busy = usage[freq]
        left.append(
            _bar(
                f"{row.band} · Ch {row.channel}",
                busy or 0,
                f"{busy}%" if busy is not None else "—",
            )
        )
        right.append(_bar(f"{freq} MHz", round(100 * count / peak), str(count)))
    return f"""<section class="charts">
    <article><h2>Channel utilization</h2><p>Simulated busy time · 0–100%</p>{"".join(left)}</article>
    <article><h2>Frequency distribution</h2><p>Networks per center frequency · 0–{peak}</p>{"".join(right)}</article>
    </section>"""


def _entry(result: Selection, row: Observation) -> str:
    label = escape(row.ssid) or "Hidden SSID"
    values = result.history(row)
    samples = "".join(
        f"<span>{t}s <b>{v if v is not None else '—'}</b></span>"
        for t, v in zip(result.seconds, values, strict=True)
    )
    notes = (
        " ".join(_NOTES[code] for code in row.findings)
        or "No flagged indicators in this fixture."
    )
    strength = f"{row.rssi} dBm" if row.rssi is not None else "Unknown"
    level = f"{quality(row.rssi)}% quality" if row.rssi is not None else "No reading"
    generation = (
        f"Wi-Fi {row.generation}" if row.generation.value != "Unknown" else "Unknown"
    )
    return f"""<details>
    <summary class="grid">
    <span class="name"><bdi>{label}</bdi><small>{row.bssid}</small></span>
    <span>{row.band} · Ch {row.channel}<small>{row.mhz} MHz</small></span>
    <span>{row.auth}<small>PMF {row.pmf.lower()}</small></span>
    <span>{generation}<small>{row.phy}</small></span>
    <span>{strength}<small>{level}</small></span>
    <span class="spark">{_spark(values)}</span><span class="plus" aria-hidden="true">+</span>
    </summary>
    <div class="info"><strong>Cipher · {row.cipher}</strong> &nbsp; {notes}
    <div class="readings">RSSI (dBm) {samples}</div></div></details>"""


def as_html(result: Selection) -> str:
    css = Path(__file__).with_name("report.css").read_text(encoding="utf-8")
    n = len(result.rows)
    timeline = (
        f"{result.seconds[0]}–{result.seconds[-1]} s"
        if len(result.seconds) > 1
        else f"{result.seconds[0]} s"
    )
    body = "<article><h2>No matches</h2><p>Try a wider selection.</p></article>"
    if n:
        body = (
            _charts(result)
            + f"""<section class="inventory">
        <h2>Network inventory</h2><p>Expand a row for signal samples and configuration notes.</p>
        <div class="grid labels" aria-hidden="true"><span>SSID / BSSID</span><span>Radio</span>
        <span>Security</span><span>Generation</span><span>Signal</span><span>History</span></div>
        {"".join(_entry(result, row) for row in result.rows)}</section>"""
        )
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Wi-Fi overview · Synthetic lab</title><style>{css}</style></head>
<body><main><header><div class="brand"><svg aria-hidden="true" viewBox="0 0 32 32"><path d="M3 11 Q16 0 29 11 M8 16 Q16 9 24 16 M12 21 Q16 18 20 21" fill="none" stroke="white" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="26" r="1.8" fill="white"/></svg>
Wifiphisher <small>v{VERSION}</small></div><b class="badge">Synthetic data</b></header>
<div class="title"><h1>Wi-Fi overview</h1><p>{n} network{"s" if n != 1 else ""} &nbsp; / &nbsp; {len(result.frequencies)} frequencies &nbsp; / &nbsp; {timeline}</p></div>
{body}
<footer>Offline simulation · All names and readings are fictional. Signal quality is an estimate. A dash indicates missing data.</footer>
</main></body></html>"""
