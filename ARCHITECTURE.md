# Architecture decisions • 2026-12-18

Target 2.0.0 on Kali Linux. Only completed items in [TODO.md](TODO.md)
describe available functionality.

## ADR 1 • Separate the v2 runtime

The [audit](docs/AUDIT.md) found import side effects and unsafe host-wide
cleanup. Keep the legacy tree in place for review. New Python services live
in core/ and depend on typed contracts. Construct adapters at the application
boundary. Core must work without the CLI, networking libraries, root, database
or desktop. Avoid package auto-discovery in the v2 build.

## ADR 2 • Local process ownership

Planned data path from the renderer to storage

```text
frontend/ React + TypeScript
  -> desktop/preload (typed IPC allowlist)
  -> desktop/main (Electron owner of backend lifetime)
  -> backend/ local FastAPI + Pydantic, WebSocket events
  -> core/ services -> injected repositories or read-only providers
  -> backend/database/ SQLite, SQLAlchemy + Alembic
```

Prefer a user-private socket and per-launch authorization held by main.
Reject unauthorized HTTP and WebSocket sessions before dispatch. Renderer
has context isolation, sandboxing and no Node integration. Main checks health,
closes streams and stops only the child it owns. The backend owns startup,
task cancellation and reverse cleanup. Do not expose a LAN listener.

## ADR 3 • Data boundaries

Keep simulation separate from hardware. Inject a virtual clock and fictional
objects. Templates and scenarios are validated, versioned data with no arbitrary
HTML, scripts or external targets. Store choice IDs and aggregated feedback only.
Use sanitized metadata for offline analysis. Inventory, event history and reports
need retention controls, explicitly scoped exports and safe handling of untrusted
labels. Plugins start with no permissions. Isolate faults and deny access to
credentials, raw device control and inherited modules.

## ADR 4 • Proposed clients and packaging

Vite, React, Tailwind, shadcn/ui, Lucide, Zustand and Recharts are candidates.
Evaluate React Flow for workflows and Monaco only if structured editing needs it.
Test RTL Persian, English and German with Vitest and Playwright. Use pytest for
Python checks. Verify licenses, offline behavior, package contents and a clean
Kali install before adopting electron-builder and Debian distribution.

## ADR 5 • Core contracts

Use Python 3.12+ standard-library types in core. Settings.parse accepts only
offline operation and a 1–30 second per-operation timeout, defaulting to five.
An injected Service must tolerate stop after partial startup. Health checks
the interpreter and SQLite binding without touching a database. Readiness
does not certify Linux, hardware or desktop support. Events are synchronous
and ordered. Only fixed event codes and version enter logs. Subscribers must
be nonblocking. Each registration returns an idempotent removal function.

## ADR 6 • Application lifetime

One core.runtime.Runtime owns an ordered sequence of services for a single
event loop. A health probe runs before acquisition. A service is registered
before start so rollback includes the partially started service. Cancel the
startup task to interrupt startup. Only admit jobs after startup succeeds.

The application calls stop in its shutdown path. Concurrent callers share
cleanup. Workers are cancelled first. If a worker exceeds its timeout the
owner receives stop_failed and must retry stop after the worker finishes.
Services stop in reverse order, each with a separate cooperative timeout.
A service error is surfaced after attempting the remaining releases.
An adapter that blocks the event loop or suppresses cancellation cannot be
forcibly stopped by asyncio. Keep blocking work out of these contracts.

## ADR 7 • Hardware inventory

A read-only Provider returns immutable snapshots of local adapter metadata.
Inventory compares interface names across successful reads. A rename therefore
looks like removal and addition. A provider failure never implies disconnection.
Unknown flags remain distinct from false. Channels include band identity.
Fixtures are separate from physical evidence. Do not retain persistent hardware
identifiers, capture traffic or change radio state.

## ADR 8 • Local Linux inventory

Identify wireless interfaces from the phy80211 link or wireless directory
under /sys/class/net. Compare the interface name, inode and radio link before
and after reading metadata. Reject unstable reads. Use the driver link and
[operational state](https://docs.kernel.org/networking/operstates.html).
Only extract the vendor and model codes from PCI or USB aliases. The optional
[PCI](https://manpages.debian.org/trixie/pciutils/pci.ids.5.en.html) and
[USB](https://packages.debian.org/trixie/all/usb.ids/filelist) catalogs in
/usr/share/misc can provide a device label. The label may describe an adapter
family rather than a precise chip revision. Never infer a chip from a driver.

## ADR 9 • Optional radio declarations

The local Linux provider requests [hardware declarations](https://wireless.docs.kernel.org/en/latest/en/users/documentation/iw.html)
once per refresh using a [fixed executable](https://packages.debian.org/trixie/amd64/iw/filelist),
no user arguments, a C locale and a three-second timeout. There is no network
discovery. Join Wiphy sections to sysfs by the radio link, never by order.
Only exact entries of the supported interface modes section determine AP
and monitor flags. A missing section gives unknown. Keep disabled frequencies
and reported restrictions distinct. Do not infer permission to use a channel.

The text format can vary across tool versions. Reject duplicate radio blocks
and conflicting rows. A failed probe leaves base metadata intact. Use injected
reports in tests. Run this synchronous provider outside the event loop in a
future backend.

## ADR 10 • Hardware presentation

The phase 3 viewer is a standalone diagnostic command. The default source
is synthetic. The local Linux source requires an explicit option and cannot
be combined with synthetic scenarios. Keep observation history in memory.
Emit structured attributes separately from human-readable text. Escape
terminal controls in text and encode JSON with the standard library.
The report and domain types can be reused by future API and desktop clients.

## ADR 11 • Synthetic observations only

Phase 4 uses a fixed, fictional timeline. No hardware provider, network
library, external file, packet input or legacy scanner is connected.
Only the shared Band enum is reused from the v2 inventory. BSSIDs use a
locally administered fixture prefix. Time is relative to frame zero.
A query selects the final frame in an inclusive range. Earlier history is
joined by synthetic BSSID to preserve duplicate names and missing readings.

RF quality is a clamped visual scale from the [audit](docs/AUDIT.md).
Channel busy time is an independent fixture series per center frequency.
Only selected rows contribute to network counts. A filter cannot change
the channel's simulated busy percentage. No measure describes real traffic.

## ADR 12 • Safe export boundary

The synthetic viewer writes one selection to stdout in the requested format.
JSON preserves literal names. CSV quotes all cells and marks formula-like
or control-bearing SSIDs with a reversible text prefix. Only SSIDs contain
free-form text. Other fields are constrained identifiers, numbers, enums or
machine-generated arrays. See [CSV injection risks](https://community.owasp.org/attacks/CSV_Injection).
No spreadsheet client or re-export behavior is assumed.

## ADR 13 • Portable chart view

The same Selection feeds terminal, CSV, JSON and HTML. For offline use,
embed trusted CSS and inline signal graphics at generation time. The HTML
allows native keyboard disclosure without scripts, forms or external assets.
Package report.css alongside report.py in any future v2 distribution.

## ADR 14 • Offline defensive evidence

Use phase four Observation objects and an injected inventory. Keep windows
per replay and bounded reviews per monitor to avoid carrying event counts
between independent examples. A strict private USER0 schema eliminates
payloads at the input boundary. See [defensive review](docs/DEFENSE.md).

## Orbit desktop
The English-only React renderer uses a sandboxed Electron preload with a
fixed lab request interface. Python runs per request with bounded output
and timeout. Synthetic hardware, scanner and independent defense fixtures
remain separate. Build in desktop with npm ci and npm run build. Run npm
start or npm test with a graphical session (xvfb-run -a npm test on Linux).

## Phase 6
The pure Python engine precomputes immutable frames. Orbit controls playback locally. Seed selects the affected client. DHCP and DNS are symbolic and portal training is text only.

## Mac connection view

The Mac helper reads only current-link CoreWLAN measurements and publishes
one bounded sample every five seconds to Fusion guestVar orbitlink. Base64
is for transport only. Treat the guest variable as untrusted telemetry.
Electron polls one fixed vmtoolsd command in Mac mode and validates keys
and ranges. No network listener, credentials, network identifiers, packet
bodies or discovery requests are used by the bridge. Up to 60 samples
remain in memory until leaving the view. Two advancing host timestamps
establish freshness. Local receipt age over 15 seconds marks a stale value.
An absent link or unreadable metrics can produce a timestamp-only sample.
No data is fed into the simulation or detection rules.

## Phase 7 • Decision cards

Fixed English content in desktop/lessons.ts feeds Awareness.tsx. The
renderer computes the next prompt and keeps only current feedback, lesson
progress and anonymous counters in component state. Navigation unmounts
the lesson. This path has no link to CoreWLAN, Python, the activity log,
persistent storage or external services. Training uses fictional examples
and never displays a credential form or working QR code.

Background reading for maintainers includes the FTC guides to
[phishing](https://consumer.ftc.gov/articles/how-recognize-and-avoid-phishing-scams)
and [QR code safety](https://consumer.ftc.gov/consumer-alerts/2023/12/scammers-hide-harmful-links-qr-codes-steal-your-information).

## Phase 8 • Local teaching documents

The UI and Electron main process share desktop/template.ts. The build
emits the Node validator alongside the renderer in dist. Version 1 has
fixed translation keys and allowlisted presentation options. English is
required. Paired notes stack in narrow containers. React renders text
nodes and trusted icons. The preview has no links, forms, script hooks,
remote media, or dynamic CSS text. Content filters complement the closed
schema. They cannot detect every possible secret in ordinary prose.

Only the native dialog selects paths. Reads require a regular JSON file
and a bounded UTF-8 read up to 16384 bytes. Writes create new files only.
The editor operates independently of Mac telemetry and all legacy assets.

## Phase 9 • Offline workflow graphs

Builder uses native controls and automatically arranges nodes by distance
from the entry point. The renderer and main process share workflow.ts.
Format v1 fixes the event, lesson, condition and feedback indices. Preserve
their order when extending this schema. Accept 1–16 distinct nodes, an
integer seed from 0 to 999999, and only the expected output count per type.
Reject missing targets, duplicate branches, unreachable nodes and cycles.
Only feedback can have zero outputs, so every structural path must end there.

The seeded combined scenario runs with three fictional clients. Event nodes
select the first matching frame. The initial frame is the baseline. A safe
choice condition is false before a decision. A structurally valid branch
may not execute for a given snapshot. Answers are transient route indices.
Saved graphs contain only the definition and optional static v1 cards.
The maximum scenario file size is 256 KiB. No network or telemetry inputs.

The default view mounts only MacLink. LabSession initializes fixtures on explicit selection and unmounts on return to live metrics. The dedicated --verify-live run rejects all IPC except mac-link.

## Read-only assessment

Electron main maintains a per-window buffer of at most 60 validated
measurements from CoreWLAN over the guest variable. A gap above 15 seconds,
a loss of link, an invalid read or a switch to Simulation ends the window.
The display requires advancing host timestamps and checks freshness against
guest receipt time. The assessment makes no assertion about network identity.
It compares only consecutive known band, channel and security readings.
The -75 dBm and 15 dB thresholds are display heuristics requiring three
successive weak readings. Missing readings do not trigger weak-signal rules.
Security mode guidance follows [Apple router recommendations](https://support.apple.com/en-us/102766).
Cipher, PMF, router software and nearby network details are unavailable.

The export IPC accepts a format only. Electron freezes its own readings
before showing the file dialog. Reports exclude identifiers, history of
training answers, internal receipt times and raw frames. HTML is static.
Save creates a new user-only file. No database or background upload is used.
