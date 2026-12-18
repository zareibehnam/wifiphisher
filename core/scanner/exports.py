"""Render the selected simulation only, without writing any files."""

import csv
import io
import json
import unicodedata

from core import VERSION
from core.scanner import Observation, quality
from core.scanner.selection import Selection

_COLUMNS = (
    "ssid",
    "bssid",
    "band",
    "frequency_mhz",
    "channel",
    "rssi_dbm",
    "quality_pct",
    "security",
    "cipher",
    "pmf",
    "phy",
    "generation",
    "busy_pct",
    "findings",
    "history_dbm",
)


def _record(result: Selection, r: Observation) -> dict[str, object]:
    return dict(
        zip(
            _COLUMNS,
            (
                r.ssid,
                r.bssid,
                r.band,
                r.mhz,
                r.channel,
                r.rssi,
                quality(r.rssi),
                r.auth,
                r.cipher,
                r.pmf,
                r.phy,
                r.generation,
                r.busy_pct,
                r.findings,
                result.history(r),
            ),
            strict=True,
        )
    )


def as_json(result: Selection) -> str:
    usage = result.utilization
    return (
        json.dumps(
            {
                "source": "synthetic",
                "version": VERSION,
                "seconds": result.seconds,
                "networks": [_record(result, r) for r in result.rows],
                "channels": [
                    {"frequency_mhz": mhz, "networks": count, "busy_pct": usage[mhz]}
                    for mhz, count in result.frequencies.items()
                ],
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n"
    )


def _label(name: str) -> str:
    """Encode risky text with a literal prefix. Preserve ordinary Unicode labels."""
    normalized = unicodedata.normalize("NFKC", name).lstrip()
    if (
        name.startswith("text:")
        or normalized.startswith(("=", "+", "-", "@"))
        or not name.isprintable()
    ):
        return "text:" + json.dumps(name, ensure_ascii=True)
    return name


def decode_label(name: str) -> str:
    if name.startswith("text:"):
        value = json.loads(name[5:])
        if not isinstance(value, str):
            raise ValueError("invalid_label")
        return value
    return name


def as_csv(result: Selection) -> str:
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(
        buffer, ("source", "version", "seconds", *_COLUMNS), quoting=csv.QUOTE_ALL
    )
    writer.writeheader()
    for row in result.rows:
        data = _record(result, row)
        data.update(
            source="synthetic",
            version=VERSION,
            seconds=result.seconds,
            ssid=_label(row.ssid),
        )
        for field in ("findings", "history_dbm", "seconds"):
            data[field] = json.dumps(data[field], separators=(",", ":"))
        writer.writerow(data)
    return buffer.getvalue()


def _value(n: int | None, unit: str = "") -> str:
    return "?" if n is None else f"{n}{unit}"


def as_text(result: Selection) -> str:
    lines = [
        f"Wi-Fi lab  |  synthetic  |  {len(result.rows)} networks",
        "Signal samples (s)  " + "  ".join(map(str, result.seconds)),
    ]
    if not result.rows:
        return "\n".join([*lines, "No matches."]) + "\n"
    for r in result.rows:
        label = "".join(c if c.isprintable() else "?" for c in r.ssid) or "[hidden]"
        lines.extend(
            [
                "",
                f"{label}  ·  {r.bssid}  ·  {r.band}  ·  {r.mhz} MHz  ·  ch {r.channel}",
                f"  {_value(r.rssi, ' dBm')}  ·  {_value(quality(r.rssi), '%')} quality  ·  {r.auth} / {r.cipher}  ·  PMF {r.pmf}  ·  Wi-Fi {r.generation} ({r.phy})",
                "  RSSI history  " + "  ".join(_value(n) for n in result.history(r)),
            ]
        )
        if r.findings:
            lines.append("  Indicators  " + ", ".join(r.findings))
    lines.extend(["", "MHz    Simulated busy time        Network count"])
    usage = result.utilization
    for mhz, count in result.frequencies.items():
        busy = usage[mhz]
        bar = "█" * round(busy / 5) if busy is not None else ""
        lines.append(f"{mhz}   {bar:<20}{_value(busy, '%'):>4}   {'▪' * count} {count}")
    return "\n".join(lines) + "\n"
