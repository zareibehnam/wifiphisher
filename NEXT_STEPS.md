# Resume development

Read [AGENTS.md](AGENTS.md), then [TODO.md](TODO.md) and [PROGRESS.md](PROGRESS.md).
Check branch, upstream and recent commits. Reproduce the [checks](CONTRIBUTING.md)
from a full clone. Run `python3 -S -m scripts.demo` for the synthetic inventory.

## First open task • P03.01

Implement a read-only local adapter provider behind core.hardware.Provider.
Start with temporary filesystem fixtures for no device, multiple adapters,
missing permissions, disappearing entries and incomplete metadata. Keep
unknowns explicit. A failed inventory read must preserve the previous valid
state and cannot prove that a device disappeared. Keep the synthetic demo
independent. No legacy imports, device changes, packet capture or traffic.

Use the [physical checklist](tests/hardware/README.md) on an authorized Kali
host. Keep P03.01–14 open until individual physical results are recorded.
Review P03 before progressing to network analysis. Check the release blockers
in [the audit](docs/AUDIT.md) before considering installation or distribution.
