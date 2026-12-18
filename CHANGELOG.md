# Changes for 2.0.0 • Unreleased

## 2026-12-18

* Added a reproducible static inventory and [migration audit](docs/AUDIT.md).
* Isolated the branch test command from legacy dependencies and installation.
* Documented 18 phases, acceptance criteria, project decisions, safety limits
  and session recovery. Replaced the development branch introduction.
* Defined typed service contracts, offline settings, health checks and fixed event codes.
* Added service rollback, background jobs and graceful shutdown with cancellation.
* Added a mock inventory, offline JSON demonstration and physical checklist.
* Verified offline checks in a fresh clone and recorded the P03 handoff.
* Added a read-only Linux interface provider and synthetic filesystem tests.
* Matched radio capabilities and restricted frequencies to local interfaces.
* Added hardware diagnostics, text and JSON views, and offline recovery scenarios.

* Added an offline timeline, profile checks and filtered signal histories.

* Added synthetic text, CSV and JSON views with time and label handling.
* Added an offline HTML report with channel load, frequency counts and expandable signal histories.

* Verified byte-identical synthetic HTML, JSON and CSV exports from a full clean clone.

Earlier history remains in [CHANGELOG](CHANGELOG).

## P05 • Offline security review

Added synthetic inventory comparisons, scoped suppressions, risk explanations, bounded event history and a restricted PCAP metadata viewer.

Orbit desktop preview covers synthetic hardware, signals, channels, alert policies, PCAP and reports.

Added four offline Simulation lessons with deterministic topology playback.

Added an optional read-only Mac link chart, a simulation switch and stale data indication.

Added twelve branching awareness lessons, phone and desktop previews, decision feedback and temporary session totals.

Added the English Designer with multilingual teaching cards, responsive previews and local v1 JSON files.

Added Builder for offline decision graphs, conditions, simulation events, attached training cards, validation, JSON files and replay.

Default to current Mac Wi-Fi metrics and release temporary lab state when leaving Simulation.

Added live current-link assessment, mode change history, signal checks and local HTML, CSV and JSON reports.
