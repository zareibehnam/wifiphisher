"""Read local Linux interface metadata. No traffic, privilege or state changes."""

import re
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

from core.hardware import Adapter, Status
from core.hardware.capabilities import describe_radios, probe_local


def _attribute(path: Path) -> str:
    try:
        return path.read_text(encoding="ascii").strip()
    except (FileNotFoundError, UnicodeError):
        return ""


def _link(path: Path) -> str | None:
    try:
        return path.readlink().name
    except FileNotFoundError:
        return None


def _model_id(alias: str) -> str | None:
    """Extract only the public bus model numbers. Discard all other attributes."""
    for bus, pattern in (
        ("pci", r"pci:v0000([0-9a-f]{4})d0000([0-9a-f]{4})"),
        ("usb", r"usb:v([0-9a-f]{4})p([0-9a-f]{4})"),
    ):
        match = re.match(pattern, alias.lower())
        if match:
            return f"{bus}:{match[1]}:{match[2]}"
    return None


def _catalog(directory: Path, model: str) -> str | None:
    """Read an optional local ID database, excluding subsystem-specific entries."""
    bus, vendor, number = model.split(":")
    try:
        with (directory / f"{bus}.ids").open(
            encoding="utf-8", errors="replace"
        ) as data:
            active = False
            for line in data:
                if not line.strip() or line.startswith("#"):
                    continue
                if not line.startswith("\t"):
                    if active:
                        break
                    active = line.split()[0].lower() == vendor
                elif active and not line.startswith("\t\t"):
                    fields = line.split(maxsplit=1)
                    if len(fields) == 2 and fields[0].lower() == number:
                        label = fields[1].strip()
                        if label and label.isprintable():
                            return label[:160]
    except OSError:
        return None
    return None


@dataclass(frozen=True, slots=True)
class _Entry:
    path: Path
    inode: int
    phy: str | None


def _enumerate(net: Path) -> list[_Entry]:
    entries = []
    for path in sorted(net.iterdir()):
        inode = path.stat().st_ino
        phy = _link(path / "phy80211")
        if phy is None:
            try:
                (path / "wireless").stat()
            except FileNotFoundError:
                continue
        entries.append(_Entry(path, inode, phy))
    return entries


@dataclass(frozen=True, slots=True)
class LinuxProvider:
    """Use trusted sysfs and catalog roots. Tests supply temporary directories."""

    net: Path = Path("/sys/class/net")
    ids: Path = Path("/usr/share/misc")

    probe: Callable[[], str] = probe_local

    def read(self) -> tuple[Adapter, ...]:
        """Discard unstable reads rather than reporting false removals."""
        try:
            entries = _enumerate(self.net)
            adapters = tuple(self._describe(entry) for entry in entries)
            adapters = describe_radios(
                adapters, tuple(e.phy for e in entries), self.probe
            )
            if entries != _enumerate(self.net):
                raise OSError("inventory_changed")
            return adapters
        except FileNotFoundError:
            raise OSError("sysfs_unavailable") from None

    def _describe(self, entry: _Entry) -> Adapter:
        path = entry.path
        device = path / "device"
        state = _attribute(path / "operstate")
        model = _model_id(_attribute(device / "modalias"))
        return Adapter(
            name=path.name,
            status=Status(state) if state in Status else Status.UNKNOWN,
            driver=_link(device / "driver"),
            model_id=model,
            chipset=_catalog(self.ids, model) if model else None,
        )
