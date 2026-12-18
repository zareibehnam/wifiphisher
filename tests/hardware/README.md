# Physical inventory checklist • Prepared 2026-12-18

**Pending.** No Kali machine or physical radio has been verified. This sheet
is for an authorized lab host running the [read-only provider](../../docs/HARDWARE.md).
A synthetic demonstration cannot satisfy these checks.

Record date, reviewer, commit, Kali release, kernel, Python, driver, adapter
model, firmware, connection type and reference documentation. Omit serials,
addresses, network names and personal identifiers. Record expected and actual
values, pass/fail, and sanitized evidence per case. Record unknowns explicitly.

For a single observation run `python3 -S -m scripts.hardware --local`.
Use `--samples 5` on an isolated spare adapter for change detection. Compare
with independent OS and manufacturer information. Do not change host
permissions, remove tools or interrupt connectivity to create failure cases.
Use a prepared test environment for those cases.

| Case | Expected observation | Result |
| --- | --- | --- |
| No adapter | Empty inventory, no guessed hardware | Pending |
| One built-in and one USB device | Distinct names and correct driver, chipset if known | Pending |
| Frequency support | Bands and channel numbers match trusted local device information | Pending |
| Capability metadata | AP and monitor flags match published capability information. Unknown stays unknown. Do not change modes. | Pending |
| Status | Up, down and unknown match local OS state without altering it | Pending |
| Unsupported device | Clear compatibility diagnostic with no inferred features | Pending |
| Missing dependency or permission | Report unavailable or missing dependency, no false unplug | Pending |
| Optional spare USB disconnected and reattached | Only the removed adapter disappears, then returns once | Pending |
| Shutdown | No radio changes, external traffic, leftover jobs, open handles or changes to host services | Pending |

Use a spare test adapter that is not carrying connectivity. Do not perform
live discovery, capture, association, transmission, disruption or privilege
escalation. Leave unobserved checks pending in the test report.
