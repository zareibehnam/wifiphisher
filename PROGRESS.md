# Session history

[TODO.md](TODO.md) is authoritative. This log records evidence for resuming work.

## 2026-12-18 • Initial review

Created v2-development from 8416364. Verified d00335b on GitHub with
`git ls-remote origin refs/heads/v2-development refs/heads/master`.
The original credential helper stalled. A per-command GitHub CLI helper
worked without changing global credentials. No change to master.

* d00335b added docs/AUDIT.md, docs/baseline.json, scripts/baseline.py,
  tests/unit/test_baseline.py, requirements-dev.txt and TEST_REPORT.md.
  Updated .gitignore and scoped .travis.yml to the offline suite.
* Handoff added AGENTS.md, TODO.md, PROGRESS.md, NEXT_STEPS.md,
  ARCHITECTURE.md, CHANGELOG.md, CONTRIBUTING.md, SECURITY.md and
  tests/unit/test_plan.py. Updated README.md and TEST_REPORT.md.
* [Evidence](TEST_REPORT.md) supports proceeding with independent services.
  The inherited key, logging, broad cleanup and packaging are release risks.
  Kali hardware verification and remote CI remain open.

## 2026-12-18 • Core contracts

Confirmed e2b7572 at origin and reviewed the Phase 1 exclusions. Added
core/__init__.py, core/events.py and tests/unit/test_contracts.py. Updated
ARCHITECTURE.md, CONTRIBUTING.md and the session records. Portable health
and settings checks run on the developer host. See TEST_REPORT.md.

## 2026-12-18 • Lifecycle

Verified 352c3f1 at origin. Added core/runtime.py and tests/unit/test_runtime.py.
Extended the isolated import test in tests/unit/test_contracts.py and recorded
the cleanup contract in ARCHITECTURE.md. The new lifetime tests use only
fake collaborators. See TEST_REPORT.md for the regression and fix.

## 2026-12-18 • Phase 2 review and P03 fixtures

Verified 2330e97 on GitHub. Reviewed the service contracts, startup and
cancellation evidence. The 22-test warning-strict run passed and the inherited
runtime and license matched master. Proceeded to mock inventory only.
Added core/hardware/__init__.py, scripts/demo.py, tests/unit/test_hardware.py
and tests/hardware/README.md. Updated README.md, ARCHITECTURE.md and session
records. No physical device or network information was read.

## 2026-12-18 • Reproduction and handoff

The development branch reached ee58afb. Checked both the GitHub branch API
and Git remote SHA. Two stalled HTTPS attempts were stopped after successful
noninteractive delivery using the connected GitHub CLI account. The default
branch remained at 8416364. No global authentication settings were changed.

All 331 phase task descriptions matched the submitted plan in order. A fresh
full local clone reproduced the suite without local untracked files. Updated
TODO.md, TEST_REPORT.md, NEXT_STEPS.md, CHANGELOG.md and this log.
Hardware validation requires a separate Kali host and compatible device.

## 2026-12-18 • P03 Linux metadata

Resumed from a3d8f6b, matching GitHub. All 28 earlier tests passed.
Added core/hardware/linux.py and tests/unit/test_linux.py. Extended
core/hardware/__init__.py with model identifiers, operational states and
permission diagnostics. Updated ARCHITECTURE.md and the session records.
Tests used temporary files only. No physical acceptance was claimed.

## 2026-12-18 • P03 capability metadata

Confirmed 556d316 at origin. Added core/hardware/capabilities.py,
tests/fixtures/hardware/capabilities.txt and tests/unit/test_capabilities.py.
Updated core/hardware/{__init__,linux}.py, tests/unit/test_linux.py,
ARCHITECTURE.md and the session records. Verified ordering, ambiguity,
degraded operation and a disappearing device with injected reports. No live
capability query was made. Physical acceptance remains pending.

## 2026-12-18 • P03 diagnostic viewer

Confirmed 268937f at origin. Added core/hardware/diagnostics.py, scripts/hardware.py,
docs/HARDWARE.md and tests/unit/test_diagnostics.py. Updated hardware types,
capability parsing, scripts/demo.py, the physical checklist, unit tests
(test_capabilities, test_linux, test_plan), README.md, ARCHITECTURE.md and
session records. An integration test covers the command through synthetic
Linux files and injected radio data. A malformed mode list now yields unknown
flags. No physical test or desktop UI result is implied.

## 2026-12-18 • P04 synthetic timeline

Verified d11f711 at origin and reran the P03 checks before advancing. Physical
P03 cases remain open. Added core/scanner/{__init__,selection}.py and
tests/unit/test_{scanner,selection}.py. Updated ARCHITECTURE.md and session
records. Ten fictional entries span eight frames. Evidence in TEST_REPORT.md.

## 2026-12-18 • P04 exports

Verified 2d263d6 on GitHub. Added core/scanner/exports.py, scripts/scanner.py
and tests/unit/test_scanner_exports.py. Updated ARCHITECTURE.md, TODO.md
and session documents. The same selection feeds all formats. Charts separate
center frequencies even when channel numbers coincide.

## 2026-12-18 • P04 visual report

Verified 0b81438 on GitHub. Added core/scanner/report.{py,css},
tests/unit/test_scanner_report.py and docs/SCANNER.md. Updated scripts/scanner.py,
tests/unit/test_plan.py, README.md, ARCHITECTURE.md and session records.
Checked a desktop rendering and a 390 px embedded viewport. Corrected the
frequency chart color and verified distinct scales. The report is local
HTML. No Electron integration was attempted.

## 2026-12-18 • P04 review

Confirmed 8c95748 at origin. Reproduced all three sample formats in a clean
clone. Updated TODO.md, NEXT_STEPS.md, TEST_REPORT.md, CHANGELOG.md and this
log. Closed the independently verified P04.09–26 tasks. P04.01–08 remain
open under the original real-observation acceptance criteria. No physical
P03 check changed and no P05 work was started.

## P05 • Offline defensive review

15e9b9a adds core/defense.py, scripts/defense.py, tests/unit/test_defense.py,
docs/DEFENSE.md and README/architecture guidance. See TEST_REPORT.md for
the Kali run. No live input or external publication. Remote delivery pending.

Orbit preview built on macOS and tested on Kali ARM64 using Electron 40.10.6. Source in desktop/. Guest launcher installed per user.

P06 at 440902c adds core/simulation.py, CLI, isolation tests and desktop/Simulation.tsx. Verified on Kali ARM64.

Added the English Mac Wi-Fi view, Swift helper and fixed Fusion IPC in bd7e79e. Corrected clock skew handling in 27d25dc. Verified the new Kali shortcut and live chart.

P07 adds desktop/Awareness.tsx, lessons.ts, awareness.css and check-awareness.cjs. Verified branch and session privacy checks on Kali ARM64 at dab754b. See TEST_REPORT.md.

P08 adds desktop/Designer.tsx, designer.css, template.ts, template-files.cjs, examples and tests. See TEST_REPORT.md for Kali evidence.

P09 implemented in e92b013 with keyboard test, feedback and navigation refinements through 1803779. See desktop/Builder.tsx, desktop/workflow.ts, the two example scenarios and TEST_REPORT.md.

Verified the phase nine implementation and earlier offline phases at origin/v2-development bf00de9. Recorded the verified synthetic scope in TODO.md and updated the handoff.

Live startup through 50b407e verified on Kali after closing old lab sessions. Generated simulation reports moved to Trash. Keep simulation fixtures isolated.

Through phase 9, verified the current Mac link review and exports at 18761d1 in Kali. See TEST_REPORT.md. The guest hardware provider independently reported an empty inventory. Phase 10 was not started.
