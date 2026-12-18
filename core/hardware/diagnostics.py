"""Portable inventory diagnostics. A missing declaration is not a negative result."""

import json
from dataclasses import asdict
from textwrap import fill
from typing import Literal

from core import VERSION
from core.hardware import Adapter, Channel, Diagnostic, Issue, Snapshot, Status

Source = Literal["local", "synthetic"]

_SUMMARY = {
    Diagnostic.OK: "Interface metadata available.",
    Diagnostic.EMPTY: "No wireless interfaces reported.",
    Diagnostic.INVALID: "Invalid or duplicate interface names. Inventory unchanged.",
    Diagnostic.MISSING_DEPENDENCY: "A required provider dependency is unavailable.",
    Diagnostic.PERMISSION_DENIED: "Access to interface metadata denied.",
    Diagnostic.UNAVAILABLE: "Inventory unavailable or changed during the read. Retry.",
    Diagnostic.UNSUPPORTED_PLATFORM: "Local inventory requires Linux.",
}

_MESSAGES = {
    Issue.NO_RADIO_LINK.value: "No radio link for this interface.",
    Issue.MISSING_IW.value: "Optional iw tool missing. Radio details unavailable.",
    Issue.PERMISSION_DENIED.value: "Permission denied while querying local radio details.",
    Issue.TIMEOUT.value: "Local radio query exceeded its deadline.",
    Issue.PROBE_FAILED.value: "Local radio query failed.",
    Issue.INVALID_REPORT.value: "Radio data was missing, ambiguous or malformed.",
    Issue.PARTIAL.value: "Some capability data is unavailable or unrecognized.",
    Issue.RADIO_NOT_LISTED.value: "No matching entry in the radio report.",
    "driver_unknown": "Driver information unavailable.",
    "status_unknown": "Operational state unavailable.",
    "ap_not_listed": "AP mode is absent from the reported mode list.",
    "monitor_not_listed": "Monitor mode is absent from the reported mode list.",
    "all_channels_disabled": "Every reported channel is disabled.",
}


def findings(adapter: Adapter) -> tuple[str, ...]:
    """Describe specific limitations without a blanket compatibility verdict."""
    result = [adapter.issue.value] if adapter.issue is not None else []
    if not adapter.driver:
        result.append("driver_unknown")
    if adapter.status is Status.UNKNOWN:
        result.append("status_unknown")
    if adapter.ap is False:
        result.append("ap_not_listed")
    if adapter.monitor is False:
        result.append("monitor_not_listed")
    if adapter.channels and all(c.disabled for c in adapter.channels):
        result.append("all_channels_disabled")
    return tuple(result)


def json_line(snapshot: Snapshot, source: Source) -> str:
    """One line per observation. Preserve nulls and structured restriction flags."""
    return json.dumps(
        {
            "version": VERSION,
            "source": source,
            "diagnostic": snapshot.diagnostic,
            "removed": snapshot.removed,
            "adapters": [
                {**asdict(a), "bands": a.bands, "findings": findings(a)}
                for a in snapshot.adapters
            ],
        },
        separators=(",", ":"),
    )


def _safe(value: str | None) -> str:
    if not value:
        return "unknown"
    return "".join(char if char.isprintable() else "?" for char in value)


def _channel_label(channel: Channel) -> str:
    flags = [
        name
        for name, active in (
            ("disabled", channel.disabled),
            ("no IR", channel.no_ir),
            ("radar", channel.radar),
        )
        if active
    ]
    return str(channel.number) + (f" ({', '.join(flags)})" if flags else "")


def _flag(value: bool | None) -> str:
    return {True: "listed", False: "not listed", None: "unknown"}[value]


def render(snapshot: Snapshot, source: Source) -> str:
    """Human-readable display with unknown values, grouped channels and changes."""
    lines = [
        f"Hardware inventory  |  {source}  |  {snapshot.diagnostic.value}",
        _SUMMARY[snapshot.diagnostic],
    ]
    if snapshot.removed:
        lines.append("Removed  " + ", ".join(_safe(name) for name in snapshot.removed))
    for a in snapshot.adapters:
        lines.extend(
            [
                "",
                f"{_safe(a.name)}  |  {a.status.value}",
                f"  Driver     {_safe(a.driver)}",
                f"  Model      {_safe(a.chipset)}  [{_safe(a.model_id)}]",
                f"  Modes      {_safe(', '.join(a.modes))}",
                f"  AP         {_flag(a.ap)}",
                f"  Monitor    {_flag(a.monitor)}",
            ]
        )
        if not a.channels:
            lines.append("  Channels   unknown")
        for band in a.bands:
            labels = ", ".join(_channel_label(c) for c in a.channels if c.band == band)
            lines.append(
                fill(
                    labels,
                    width=90,
                    initial_indent=f"  {band.value:<11}",
                    subsequent_indent=" " * 13,
                )
            )
        lines.extend(f"  [{key}] {_MESSAGES[key]}" for key in findings(a))
    return "\n".join(lines)
