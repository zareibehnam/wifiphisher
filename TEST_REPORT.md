# Test evidence

## 2026-12-18 • P01 static baseline

Darwin arm64, Git 2.52.0, CPython 3.14.2, full clone. Run from repository root
with the tools pinned in requirements-dev.txt in an isolated virtual environment.

| Command | Observed |
| --- | --- |
| `python -m scripts.baseline \| diff -u docs/baseline.json -` | Matched, including three legacy warning locations |
| `python -m unittest discover -s tests/unit` | 3 passed |
| `python -m pytest -q tests/unit` | Same 3 passed |
| `ruff check scripts tests/unit` and `ruff format --check scripts tests/unit` | Passed on 2 files |
| `mypy --strict --explicit-package-bases scripts tests/unit` | Passed on 2 files |

The first run lacked the new baseline module as expected. Corrected import ordering
and a missing list annotation found by Ruff and mypy. Both checks passed on rerun.
The inventory checks syntax, declaration counts, license identity and duplicate
groups without executing source. It cannot certify runtime compatibility.

Legacy setup and test suites were excluded by the [audit](docs/AUDIT.md).
No Kali, hardware, GUI, remote CI, build, package, live service or release
result is implied by these checks.

## 2026-12-18 • P00 recovery documents

Repeated the commands above. Both runners passed the same five tests. The two
new checks cover document links, phase sections, acceptance headings and IDs
for the original 331 tasks. Corrected the regex flag name flagged by Ruff.
Format, lint and strict types passed on three files. Both `git diff --check`
and `git diff --cached --check` passed.

## 2026-12-18 • Core contracts

The new test failed import before implementation. Reran the baseline diff and
both runners from P01. 11 tests passed, including six invalid-setting subcases
inside one test. Verified imports with site packages disabled, failed probes,
event ordering, removal and log privacy. Corrected timeout error typing and
documented the two fault-isolation boundaries flagged by lint.

* `ruff check core scripts tests/unit` passed.
* `ruff format --check core scripts tests/unit` passed on 6 files.
* `mypy --strict --explicit-package-bases core scripts tests/unit` passed on 6 files.

## 2026-12-18 • Service lifetime

The first runtime test failed import before implementation. The regression
command `python -m pytest -q tests/unit/test_runtime.py -k unresponsive`
then exposed early resource release when cancellation exceeded its deadline.
Fixed by retaining services until a stop retry. The full suite covers the
retry, ordered startup, rollback, failure during rollback, a service timeout,
concurrent stops, job failure and cancellation of startup and shutdown.
Moved default settings construction into the instance and documented exception
translation at the service boundaries after lint review.

Repeated the P01 inventory diff, unittest and pytest commands and the three
core quality commands above. Both runners passed 22 tests. Ruff and strict
mypy passed on eight files. No services or wireless adapters were accessed.

## 2026-12-18 • P02 review and P03 synthetic inventory

`python -W error -m unittest discover -s tests/unit` passed 22 tests before
P03. `git diff --exit-code master..HEAD -- wifiphisher/ setup.py LICENSE.txt bin/`
reported no changes. The hardware test initially failed import before
implementation. `python -S -m scripts.demo` printed two fictional adapters
marked synthetic. Corrected the demo formatting after the first format check.

Repeated the P01 inventory diff and both suite commands. The same 28 tests
passed under unittest and pytest. The P02 lint, format and strict type commands
passed on 11 files. Mock coverage includes multi-band channels, unknown flags,
empty inventory, adapter removal, duplicate names, unavailable providers,
missing dependencies and recovery. All [physical cases](tests/hardware/README.md)
remain pending.

## 2026-12-18 • Clean checkout of ee58afb

Cloned the verified repository into a fresh directory using
`git clone --no-local --branch v2-development <local-repository> <empty-directory>`.
From the new checkout, `python -S -W error -m unittest discover -s tests/unit`
passed all 28 tests without site packages. `python -S -m scripts.demo` exited
successfully. Repeated the documented baseline comparison, unittest, pytest,
Ruff, mypy and Git whitespace checks. The snapshot matched, both runners
passed 28 tests, all 11 Python files passed quality checks and the working
tree was clean. This check used the same macOS host.

## 2026-12-18 • Local interface metadata

Darwin arm64 and Python 3.14.2. The first targeted pytest run failed because
core.hardware.linux did not exist. Implemented the provider and verified
temporary sysfs trees for wireless identification, sorted multiple interfaces,
state and metadata, catalog matching, denied access, missing roots, unstable
reads, unplug and recovery. No system devices or installed catalogs were used.

The baseline diff and both suite commands from P01 passed with 35 tests.
The three P02 quality commands passed on 13 files. Git whitespace checks passed.

## 2026-12-18 • Capability metadata

The targeted pytest import initially failed before the new types existed.
After implementation, the P01 inventory comparison, unittest and pytest
passed. Both runners executed the same 44 tests. P02 Ruff, format and strict
mypy passed on 15 files. Git whitespace checks passed.

Tests inject a multi-radio report, malformed and conflicting inputs, missing
tool, timeout, denied access and a replaced interface. The subprocess boundary
was mocked to verify its fixed arguments and deadline.

## 2026-12-18 • P03 diagnostic viewer and software review

Darwin arm64, CPython 3.14.2. The diagnostic module initially failed import
before implementation. An additional regression reproduced a false negative
for malformed mode entries. Discarding the invalid mode list preserved valid
channels and returned unknown instead. The regression and full rerun passed.

| Check | Result |
| --- | --- |
| `python -S -W error -m unittest discover -s tests/unit` | 57 passed without site packages |
| `python -m unittest discover -s tests/unit` | Same 57 passed |
| `python -m pytest -q tests/unit` | Same 57 passed, 14 parameter subtests |
| `python -m scripts.baseline \| diff -u docs/baseline.json -` | Matched |
| `ruff check core scripts tests/unit` | Passed |
| `ruff format --check core scripts tests/unit` | 18 files passed |
| `mypy --strict --explicit-package-bases core scripts tests/unit` | 18 files passed |
| `git diff --check` and `git diff --cached --check` | Passed |
| `python -S -m scripts.hardware` | Fictional Luna and Nova displayed |
| `python -S -m scripts.hardware --scenario reconnect --json` | Three lines. Nova removed once and first snapshot restored |
| `python -S -m scripts.hardware --scenario missing-iw` | Metadata retained with unknown mode flags |
| `python -S -m scripts.hardware --scenario empty --json` | Empty synthetic inventory |

The command integration test uses temporary sysfs and catalog trees plus
an injected three-sample probe with an intervening failure. It rejects socket
construction and subprocess.run calls during this test. Text output handles
control characters, restricted channels and diagnostic messages. JSON retains
null flags, per-interface issues and explicitly labeled sources.

P03.01–14 have software coverage only. No live Linux sysfs, real iw invocation,
Kali boot, physical adapter, radio behavior, GUI or hosted CI was tested.
The [physical checklist](tests/hardware/README.md) remains pending.

## 2026-12-18 • P04 synthetic observations and selection

Resumed on Darwin arm64, CPython 3.14.2. The P01 baseline comparison,
both runners and P02 quality commands passed first with 57 tests on 18
files. The two targeted modules initially failed import before implementation.
Ruff fixed import order. Both suites then passed 69 tests including 14 pytest
subtests. Ruff, format and strict mypy passed on 22 files.

Checks cover repeatability without sockets or subprocesses, signal clamping,
unsupported metadata, WPA2, WPA3, PMF, generation mapping, Unicode search,
duplicate names, stable sorting, limits, missing signal, time selection,
frequency counts and channel load. No live observations were made.

## 2026-12-18 • P04 terminal and files

The export test initially failed import before implementation. Reran the
baseline comparison, both suite commands and all three P02 quality commands.
76 tests passed in both runners with 25 pytest subtests. Ruff, format and
strict mypy passed on 25 files. Verified JSON and CSV round trips, control
characters, quotes, Unicode, dangerous cell prefixes, empty results, restricted
arguments and input isolation. No spreadsheet application was run.
`python -S -m scripts.scanner --channel 1` showed separate 2412 and 5955 MHz
rows and independent percentages.

## 2026-12-18 • Offline chart review

The initial report test failed import before implementation. Reran the
P01 snapshot comparison and both suites. Unittest and pytest passed the
same 79 tests, with 25 pytest subtests. The P02 lint, format and strict
type commands passed on 27 files. Tests cover a single missing sample,
escaped HTML, empty selections, filtered chart totals and the absence of
scripts, handlers, forms and external resources.

Generated the three [sample formats](docs/SCANNER.md) with site packages
disabled. Inspected Chrome screenshots at desktop width and inside a 390 px
viewport. Fixed a CSS rule that made both chart series the same color. No
hardware, radio traffic, actual network observations or live security tests
were involved.

## 2026-12-18 • P04 clean clone at 8c95748

Cloned the verified branch with `git clone --no-local --branch v2-development`
from the local repository into a fresh directory. Ran `python -S -W error -m
unittest discover -s tests/unit`, the P01 comparison, both normal runners,
P02 quality checks and Git whitespace checks. All 79 tests passed in each
run. The same 27 Python files passed Ruff, formatting and strict mypy.
For each of csv, json and html, piped `python -S -m scripts.scanner --format
"$fmt" --sort rssi --descending` into cmp against the corresponding sample.
All three files matched byte for byte. The clone remained clean.

## Phase 5 • Kali ARM64 and macOS

At 15e9b9a on Kali Linux aarch64 with Python 3.14.7, ran
python -S -W error -m unittest discover -s tests/unit and the baseline,
pytest, Ruff, formatting, strict mypy and whitespace commands in CONTRIBUTING.md.
91 tests passed in both runners, including 12 new tests. pytest additionally
reported 25 subtests. All checks passed on 30 Python sources. The same checks
passed locally during implementation. The first test run before implementation
failed as expected on the missing module. Corrected lint findings before rerun.

scripts.defense with --benign yielded scores 0,0. Default yielded 40,0,100,25.
With --mute 1:deauth_burst only unit 3 alerted. Tests cover malformed inputs,
the 4096 record limit and bounded history. Only synthetic USER0 data was used.
No physical performance or detection accuracy is implied.

## Orbit desktop
npm run build passed on macOS. Electron --lab-test on Kali ARM64 under Xvfb passed 11 views, search, empty state, playback, hardware scenarios, threshold, mute, isolation, IPC rejection, theme and resize. File dialogs were stubbed for valid and malformed USER0 files and three byte-identical scanner exports. A separate gio launch on XFCE produced the Orbit window at 1270x735 despite a D-Bus scope warning.

## P06 Kali ARM64
440902c passed python -S -W error -m unittest discover -s tests/unit and pytest on 94 cases plus 25 pytest subtests. Baseline, Ruff, formatting and strict mypy passed on 33 sources. Electron --lab-test under Xvfb passed 12 views, invalid client count, start, pause, resume, stop, replay and reset. Unit tests guard file, socket and subprocess entry points during replay. No physical tests.

## Mac Wi-Fi bridge on Kali ARM64

Compiled Link.swift on macOS and built desktop with npm run build.
Initial live test rejected valid samples because the guest clock lagged
the host by about 24 seconds. Switched freshness checks to local receipt
time and distinct sample timestamps. Reran on 27d25dc with the sender active.
94 tests and 25 pytest subtests passed. The Electron Node runtime passed
desktop/link.test.cjs. Under Xvfb, Electron desktop --lab-test --check-link
verified three real samples, rendered values, simulated stale clock,
switching back to fixtures and the 12-page regression suite. The XFCE
shortcut also showed Live in a separate window. Expected negative IPC
and malformed input cases logged errors. A D-Bus scope warning did not
prevent launch. No nearby networks or client devices were surveyed.

## Phase 7 • Kali ARM64

At dab754b, npm run build on macOS and Electron --lab-test on Kali
under Xvfb passed. desktop/check-awareness.cjs ran 12 lessons × 4
combinations of decisions × 2 widths. All 96 paths ended in a summary.
The aggregate was 192 decisions, 96 safe and 96 risky. Verified explanations,
distinct follow-ups, no horizontal overflow, no input fields, no new
renderer requests or lab IPC during lessons, unchanged local and session
storage and cookies, reset and clearing after navigation. The Phone card
was 390 CSS pixels inside Electron. No phone OS or physical phone was used.

All 13 views passed the desktop suite. Both Python runners passed 94
tests with 25 additional pytest subtests. Baseline, Ruff, formatting and
strict mypy passed on 33 Python files. Expected negative IPC and PCAP cases
logged errors. A D-Bus warning did not prevent launch. Verified the new
Awareness window separately on the Kali XFCE desktop. Mac telemetry was
excluded from this run.

## Phase 8 • Kali ARM64

At 3b68656 the Mac build and npm run test:cards passed. The same file
suite passed on Kali via Electron in Node mode. Tested v1 round trip,
missing locale fallback, invalid structure, forbidden fields, non-text
inputs, invalid bytes, oversize, symlink, cancel and existing destination.
Electron --lab-test under Xvfb exercised four text edits, accent, type,
size and layout in three languages at two widths, RTL Tab order, import
and export, malformed version, fallback, and no new renderer requests.
File selection dialogs used test doubles. Files were read and written on
disk. Phone preview is an Electron layout test.

All 14 pages passed. The 96 awareness paths, 94 Python cases, 25 subtests,
baseline, Ruff, formatting and strict mypy on 33 sources passed. Expected
negative cases logged errors. A D-Bus warning did not prevent launch.
Confirmed Designer in a separate XFCE window. No radio or host link test
was required.

## Phase 9 • Kali ARM64

At 1803779 built on macOS with npm run build. Ran npm run test:graphs
and npm run test:cards locally, then the same Node suites via Electron on
Kali. Confirmed v1 round trips, conditional routes, embedded cards,
replay and rejection of cycles, dangling references and unknown versions.
The first keyboard test sent only key-down and key-up. The resulting graph
had an unassigned output and correctly blocked preview. Added the character
event and assertions for node creation and selection.

Under Xvfb, Electron --lab-test built a graph by keyboard and pointer,
verified safe and risky endings, attached a real sample card, tested
preview, export/import, replay and invalid import. The seven-node recovery
example followed the simulated disconnect branch to reconnection and
feedback. File pickers were stubbed. File operations used local JSON.
No new renderer resource requests occurred during the Builder test.
Negative IPC, invalid import and PCAP tests logged expected errors.

All 15 views passed, including 96 awareness paths. Both Python runners
passed 94 tests, pytest reported 25 subtests. Baseline, Ruff, formatting
and strict mypy passed on 33 Python files. Verified the Builder XFCE window
separately. No real network interaction was used in the scenario.

## Live startup on Kali ARM64

At 50b407e, npm run build passed on the Mac. Electron desktop --verify-live
under Xvfb received three distinct current-link samples. The test rejected
any IPC except mac-link and checked that the lab shell was absent.
Confirmed Live in a separate XFCE window with five samples. No nearby
network inventory or other physical hardware acceptance was performed.

## Current-link assessment checkpoint

At 18761d1, npm run build on macOS and node link.test.cjs and
node assessment.test.cjs passed. Repeated the Node tests on Kali ARM64
using ELECTRON_RUN_AS_NODE. Python pytest passed 94 tests and 25 subtests.
Ruff checks, formatting and strict mypy passed on 33 sources.

The local hardware provider returned diagnostic empty, matching the absence
of a guest wireless interface. Xvfb --verify-live captured seven distinct
current-link readings, checked the displayed mean against the JSON, verified
CSV rows and static HTML and rejected non-link IPC. This test substituted
the destination picker. Separately, a real GTK Save dialog in a dedicated
Kali graphical session created an HTML report checked for the CoreWLAN
source label. Initial dialog targeting failed until the visible window size
and GTK control positions were verified. D-Bus portal warnings were present.
The XFCE view was inspected separately. No identifying data or real reports
are committed. This run does not verify physical adapter behavior, nearby
discovery or live attack detection.
