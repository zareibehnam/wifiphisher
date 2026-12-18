# Resume development

Read [AGENTS.md](AGENTS.md), then [TODO.md](TODO.md) and [PROGRESS.md](PROGRESS.md).
Compare local and remote branch history. Reproduce the [quality checks](CONTRIBUTING.md)
from a full clone. Run the [synthetic inventory scenarios](docs/HARDWARE.md).

## P03 physical acceptance

The local provider, diagnostics and command are implemented. The first open
task is P03.01 on a compatible Kali host. Follow the [hardware checklist](tests/hardware/README.md)
for P03.01–14 and record individual evidence in TEST_REPORT.md. Compare local
output with independent device information. Keep unavailable cases pending.
Test additional output formats with anonymized fixtures if needed. Avoid
device changes, legacy execution and network discovery.

Review the phase before advancing. See [the audit](docs/AUDIT.md) before
considering distribution. No background work is scheduled.
