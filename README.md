# Wifiphisher 2.0.0 • Development branch

This branch is building a local Kali Linux desktop application for defensive
wireless analysis and offline education. No desktop installer is available yet.
Training uses fictional identities and fixed choices. See [Security](SECURITY.md).

## Verify this checkout

Use a full clone of `v2-development` with Python 3.12+ and Git. From the root
run these commands as an ordinary user. No wireless adapter is required.

```sh
python3 -m scripts.baseline
python3 -m unittest discover -s tests/unit
```

The [audit](docs/AUDIT.md) inventories the original source without executing it.
The legacy installer, command line, pages and data remain in the history and
checkout for review. Do not run them to install or test v2.

## Try the hardware inventory with fictional data

Run `python3 -S -m scripts.hardware` for a synthetic, read-only view of
two adapters. Try `--scenario reconnect --json` to replay removal and recovery.
The [hardware guide](docs/HARDWARE.md) covers the optional local Linux
provider and diagnostic codes. [Physical checks](tests/hardware/README.md)
are still pending.

## Explore the synthetic Wi-Fi lab

Run `python3 -S -m scripts.scanner` for the offline timeline or
`python3 -S -m scripts.scanner --format html > wifi-lab.html` for an expandable
local report. Use a fresh output filename. The [lab guide](docs/SCANNER.md)
covers search, filters, charts, security indicators and CSV/JSON exports.
The lab has no live discovery or device input.

## Development guide

| Need | Start here |
| --- | --- |
| Resume a session | [Working agreement](AGENTS.md) · [Session history](PROGRESS.md) · [Next steps](NEXT_STEPS.md) |
| Track scope and acceptance | [Backlog](TODO.md) · [Decisions](ARCHITECTURE.md) |
| Submit or verify a change | [Contributing](CONTRIBUTING.md) · [Test evidence](TEST_REPORT.md) · [Changes](CHANGELOG.md) |

## Credits and license

Based on [Wifiphisher](https://github.com/wifiphisher/wifiphisher) and the
work of its [contributors](https://github.com/wifiphisher/wifiphisher/graphs/contributors),
from an idea by [Dan McInerney](https://github.com/DanMcInerney) in 2015.
Modified for the defensive v2 project on 2026-12-18.
Distributed under [GNU GPL version 3](LICENSE.txt), without warranty.

## Defensive review

Run `python3 -S -m scripts.defense` or follow the [offline guide](docs/DEFENSE.md).

Orbit desktop is available for synthetic review. See [architecture](ARCHITECTURE.md).

## Simulation

Select Simulation in Orbit, choose a lesson, 1–8 clients and a seed from 0 to 999999. Start, pause and select a past event to inspect its state. Leaving the page ends playback. Run `python3 -S -m scripts.simulation --mode combined --seed 42 --clients 3` for JSON.

## Mac Wi-Fi mode

With the Kali VM running, launch desktop/mac/Orbit-WiFi.command on the Mac.
The first run from source requires swiftc. Set ORBIT_VMX to override the
default VM path. An installed copy is also available in outputs/Orbit-Mac.
Keep its Terminal open. In a newly opened Orbit window select Mac Wi-Fi.
Use Control-C in the sender window to stop. Changing tabs only stops
polling in that window. Simulation always uses the fictional fixtures.
The last snapshot can remain visible after the sender stops.

## Awareness lessons

Open a new Orbit window, select Simulation in the header and Awareness
in the sidebar. Choose a lesson and make two decisions. The second scene
depends on the first choice. Use Phone for a 390 px card or Desktop for
the wider layout. Reset clears all totals. Leaving Awareness also clears
progress. Changing lessons discards unfinished steps but keeps the counts
of decisions already made. Repeats count as new attempts.

## Designer

In a new Orbit window, select Simulation in the header, then Designer in
the sidebar. Edit the four plain text blocks and the visual controls.
Use Preview to expand the document. The Phone card is up to 390 CSS pixels
wide. The editor stays in English. Card copy can be English, German or
Persian. Missing translations fall back to English. Editing that fallback
starts a copy for the requested language.

Import the examples from desktop/examples. Use Export JSON with a new
filename before leaving the page. Drafts are temporary. Keep the teaching
text fictional and free of private information. The card is a static local
lesson, with no learner inputs. The file format does not support web pages.

## Scenario Builder

Open Simulation in the header and Builder in the sidebar. Select Preview to
try the guest network example. For a new graph use New, select Feedback and
press Add. Select the decision again and add a second feedback node. Use
Tab and Enter or the mouse. Each new node fills the first unassigned output
of the selected node. Use the right panel to change connections, choose
the entry node or attach a Designer JSON card to a feedback node.

Event nodes select a snapshot from the fictional combined simulation.
Decision nodes use the first choice from an awareness lesson. Conditions
read the latest snapshot or the last decision. Preview runs until a decision
or final feedback. After reaching feedback, use Back to editor and Replay
to repeat the same route. Changing the graph or leaving clears this memory.

Export to a new JSON file before leaving. Import reads the graph, not the
participant's previous selections. The example files are
[Guest network](desktop/examples/guest.scenario.json) and
[Connection recovery](desktop/examples/recovery.scenario.json).

## Normal startup

Orbit opens Mac Wi-Fi by default. Keep Orbit-WiFi.command running on the
Mac with the VM powered on. The live view only reads current-link metrics.
If fresh samples stop, the status changes without loading sample networks.
Select Simulation explicitly to start a separate temporary session. Switching
back discards that session, including unsaved edits. Export drafts first.

## Current-link assessment through phase 9

Start the Kali VM and run Orbit-WiFi.command on the Mac. Open Orbit in
Kali and wait for Live. Connection assessment displays recent signal range,
mean RSSI, reported security mode, changes and local recommendations. Expand
the changes row for the checks and limitations. The last 60 distinct samples
are kept in memory. Save report creates a new local HTML review, JSON with
all fields, or CSV measurements. Choose a new filename for each export.

A single connection cannot establish the identity of nearby access points.
No nearby network or client discovery is performed. When the sender stops,
the last graph remains visible but the assessment and export expire. The
Mac sender is separate from the Kali app. Stop it with Control-C.
