# Wifiphisher 2.0.0 • Development backlog

This is the sole task ledger. Each checkbox inherits its group acceptance test and the definition of done in [AGENTS.md](AGENTS.md). Apply the test separately to every listed feature. Unchecked work includes blocked and locally verified items awaiting push. Review phase evidence before advancing. Physical tests always need actual hardware.

## Project management

- [x] P00.01 Maintain the ten root documents listed in AGENTS.md and README.md. Verify local links, all 18 phases, unique IDs and remote delivery.

## Phase 1 — Repository Audit

**Acceptance** — Map the pinned tree, history, entry paths, packages and test inventory to source locations.

- [x] P01.01 Inspect repository structure
- [x] P01.02 Inspect Git history
- [x] P01.03 Identify existing modules
- [x] P01.04 Identify application entry points
- [x] P01.05 Review existing dependencies
- [x] P01.06 Review existing tests

**Acceptance** — Document source evidence, impact and disposition for each risk class without executing legacy services.

- [x] P01.07 Identify deprecated Python APIs
- [x] P01.08 Identify outdated libraries
- [x] P01.09 Identify security vulnerabilities
- [x] P01.10 Identify resource leaks
- [x] P01.11 Identify duplicated code
- [x] P01.12 Identify threading problems
- [x] P01.13 Identify cleanup problems

**Acceptance** — Reproduce the tracked snapshot, preserve the license blob and review the migration map in docs/AUDIT.md.

- [x] P01.14 Review license obligations
- [x] P01.15 Establish a reproducible baseline
- [x] P01.16 Document existing capabilities
- [x] P01.17 Separate reusable defensive components from legacy offensive components
- [x] P01.18 Produce an audit report

## Phase 2 — Core Architecture

**Acceptance** — Inject fake services through a typed contract and verify zero imports of CLI or legacy modules.

- [x] P02.01 Separate core services from CLI
- [x] P02.02 Define service interfaces
- [x] P02.03 Implement dependency injection

**Acceptance** — Defaults are offline. Reject unknown keys, unsafe modes and out-of-range values before startup.

- [x] P02.04 Implement configuration management

**Acceptance** — Prove startup order, rollback on partial failure and repeatable stop with fake services.

- [x] P02.05 Implement application lifecycle management

**Acceptance** — Assert stable error codes and structured records with no user data or exception text.

- [x] P02.06 Implement structured logging
- [x] P02.07 Implement centralized error handling

**Acceptance** — Show successful completion, fault handling, cancellation and no pending owned tasks on stop.

- [x] P02.08 Implement background task management
- [x] P02.09 Implement cancellation support

**Acceptance** — Test subscription order, unsubscribe and isolation of a failing consumer.

- [x] P02.10 Implement event management

**Acceptance** — Prove reverse cleanup continues after one failure and completes after cancellation.

- [x] P02.11 Implement graceful shutdown
- [x] P02.12 Implement resource cleanup

**Acceptance** — Report the target version and non-sensitive ready or unavailable results using injected probes.

- [x] P02.13 Implement environment validation
- [x] P02.14 Implement dependency health checks
- [x] P02.15 Implement version management

**Acceptance** — Run the isolated unit suite, Ruff and strict type checking on all core files.

- [x] P02.16 Add unit tests

## Phase 3 — Wireless Hardware Manager

[Software coverage](docs/HARDWARE.md) is tracked separately from device acceptance.
The following checkboxes require [Kali evidence](tests/hardware/README.md).

| Tasks | Software under test | Physical result |
| --- | --- | --- |
| P03.01–03, P03.07 | Linux interface markers, driver, bus model and operational state | Pending |
| P03.04–06, P03.08–09 | Radio matching, mode flags, band and channel display | Pending |
| P03.10–11 | Compatibility findings and optional tool diagnostics | Pending |
| P03.12–14 | Snapshot comparison, recovery, text and JSON reports | Pending |

**Acceptance** — Use fixtures covering multiple radios and unknown fields. Verify every displayed field with a physical adapter on Kali.

- [ ] P03.01 Detect available wireless interfaces
- [ ] P03.02 Identify interface drivers
- [ ] P03.03 Identify chipset information when available
- [ ] P03.04 Display interface capabilities
- [ ] P03.05 Display supported frequency bands
- [ ] P03.06 Display supported channels
- [ ] P03.07 Display current interface status
- [ ] P03.08 Detect AP Mode support
- [ ] P03.09 Detect Monitor Mode support

**Acceptance** — Exercise missing tools, unsupported modes, hot unplug and recovery using mocks and a recorded physical check.

- [ ] P03.10 Detect hardware compatibility issues
- [ ] P03.11 Detect missing dependencies
- [ ] P03.12 Handle disconnected adapters
- [ ] P03.13 Handle unavailable interfaces
- [ ] P03.14 Provide hardware diagnostics

**Acceptance** — Run without privileges or hardware. Supply a separate dated checklist for real devices.

- [x] P03.15 Provide mock hardware providers
- [x] P03.16 Add hardware-independent tests
- [x] P03.17 Prepare physical hardware test checklist

## Phase 4 — Network Scanner and Analysis

[Offline lab](docs/SCANNER.md) • P04.01 is deferred. P04.02–08 are implemented and
verified with fictional data. Their original acceptance also requires real
observations, so they remain unchecked. There is no live network source.

**Acceptance** — Compare fields with authorized passive read-only observations and synthetic fixtures. Do not initiate traffic.

- [ ] P04.01 Implement authorized passive network discovery
- [ ] P04.02 Display SSID
- [ ] P04.03 Display BSSID
- [ ] P04.04 Display frequency
- [ ] P04.05 Display channel
- [ ] P04.06 Display RSSI
- [ ] P04.07 Display security protocol
- [ ] P04.08 Display signal quality

**Acceptance** — Use known observations to verify stable ordering, filter combinations, time bounds and chart totals.

- [x] P04.09 Implement network filtering
- [x] P04.10 Implement network sorting
- [x] P04.11 Implement network search
- [x] P04.12 Implement signal history
- [x] P04.13 Implement channel utilization visualization
- [x] P04.14 Implement frequency distribution visualization
- [x] P04.15 Analyze WPA2 configuration

**Acceptance** — Test known, mixed and unknown indicators against curated fixtures without inferring unsupported capabilities.

- [x] P04.16 Analyze WPA3 configuration
- [x] P04.17 Analyze PMF indicators
- [x] P04.18 Review Wi-Fi 4 compatibility
- [x] P04.19 Review Wi-Fi 5 compatibility
- [x] P04.20 Review Wi-Fi 6 compatibility
- [x] P04.21 Review Wi-Fi 6E compatibility
- [x] P04.22 Review Wi-Fi 7 compatibility

**Acceptance** — Round-trip synthetic rows with Unicode and escaping. Prevent spreadsheet formula evaluation and pass the mock suite.

- [x] P04.23 Implement mock scanner
- [x] P04.24 Implement JSON export
- [x] P04.25 Implement CSV export
- [x] P04.26 Add scanner tests

## Phase 5 — Defensive Security Modules

**Acceptance** — Compare alerts against synthetic benign roaming and suspicious cases. Duplicate names alone cannot confirm intent.

- [x] P05.01 Implement suspicious access point detection
- [x] P05.02 Implement duplicate SSID analysis
- [x] P05.03 Implement authorized access point inventory
- [x] P05.04 Implement Rogue AP detection
- [x] P05.05 Implement Evil Twin detection
- [x] P05.06 Implement deauthentication event detection
- [x] P05.07 Implement security configuration analysis
- [x] P05.08 Implement security downgrade indicators
- [x] P05.09 Implement security alerts

**Acceptance** — Verify threshold boundaries, history, suppressions, explainable scores and remediation text.

- [x] P05.10 Implement configurable alert thresholds
- [x] P05.11 Implement event history
- [x] P05.12 Implement false-positive handling
- [x] P05.13 Implement defensive risk scoring
- [x] P05.14 Implement remediation recommendations

**Acceptance** — Use offline sanitized fixtures. Reject malformed or oversized input and exclude payloads from UI, logs and exports.

- [x] P05.15 Implement offline PCAP viewer
- [x] P05.16 Implement sanitized packet metadata analysis
- [x] P05.17 Add synthetic network fixtures
- [x] P05.18 Add detection tests

## Phase 6 — Simulation Engine

**Acceptance** — Run every event against a fictional topology with sockets, subprocesses and device access denied.

- [x] P06.01 Implement virtual access point models
- [x] P06.02 Implement virtual client models
- [x] P06.03 Implement virtual network topology
- [x] P06.04 Implement Evil Twin awareness simulation
- [x] P06.05 Implement virtual network disconnection events
- [x] P06.06 Implement virtual network reconnection events
- [x] P06.07 Implement Captive Portal training simulation
- [x] P06.08 Implement synthetic DHCP events
- [x] P06.09 Implement synthetic DNS events

**Acceptance** — Verify valid transitions and invalid actions. Reset and replay must reproduce the ordered timeline.

- [x] P06.10 Implement scenario lifecycle management
- [x] P06.11 Implement simulation start, pause and stop
- [x] P06.12 Implement simulation reset
- [x] P06.13 Implement event timeline
- [x] P06.14 Implement simulation replay
- [x] P06.15 Implement configurable virtual scenarios

**Acceptance** — A seeded configuration reproduces the same offline outcome. Invalid scenarios fail before execution.

- [x] P06.16 Implement offline operation
- [x] P06.17 Implement deterministic test scenarios
- [x] P06.18 Add simulation unit tests

## Phase 7 — Social Engineering Awareness

**Acceptance** — For each topic test safe and risky choices with fictional identities, feedback and no free-form authentication fields.

- [x] P07.01 Network login awareness scenario
- [x] P07.02 Router firmware update awareness scenario
- [x] P07.03 Public Wi-Fi awareness scenario
- [x] P07.04 Hotel Wi-Fi awareness scenario
- [x] P07.05 Airport Wi-Fi awareness scenario
- [x] P07.06 OAuth permission awareness scenario
- [x] P07.07 SSO awareness scenario
- [x] P07.08 MFA awareness scenario
- [x] P07.09 Passkey awareness scenario
- [x] P07.10 QR Code awareness scenario
- [x] P07.11 Certificate warning awareness scenario
- [x] P07.12 Fake software update awareness scenario

**Acceptance** — Complete both branches at phone and desktop sizes and verify an explanation for every choice.

- [x] P07.13 Mobile training preview
- [x] P07.14 Desktop training preview
- [x] P07.15 Multi-stage educational scenarios
- [x] P07.16 Scenario feedback
- [x] P07.17 Educational explanations

**Acceptance** — Verify anonymous totals with no sensitive input, outbound requests, raw answers or identity retention.

- [x] P07.18 Anonymous interaction metrics
- [x] P07.19 Training result summary
- [x] P07.20 Add privacy and isolation tests

## Phase 8 — Template Designer

**Acceptance** — Edit each supported property and verify the resulting local document in both viewport sizes.

- [x] P08.01 Create visual template editor
- [x] P08.02 Create reusable training components
- [x] P08.03 Implement text editing
- [x] P08.04 Implement color customization
- [x] P08.05 Implement typography customization
- [x] P08.06 Implement layout customization
- [x] P08.07 Implement mobile preview
- [x] P08.08 Implement desktop preview

**Acceptance** — Render all three locales, verify Persian direction and keyboard order, and test missing translations.

- [x] P08.09 Implement multilingual templates
- [x] P08.10 Implement RTL support
- [x] P08.11 Implement Persian language support
- [x] P08.12 Implement English language support
- [x] P08.13 Implement German language support

**Acceptance** — Round-trip a versioned template. Reject unknown versions, executable content, external requests and sensitive fields.

- [x] P08.14 Implement template versioning
- [x] P08.15 Implement template validation
- [x] P08.16 Implement safe local template import
- [x] P08.17 Implement template export
- [x] P08.18 Prevent external form submissions
- [x] P08.19 Prevent collection of sensitive input
- [x] P08.20 Add template tests

## Phase 9 — Scenario Builder

**Acceptance** — Build a branching graph from the keyboard and pointer and verify each path terminates in feedback.

- [x] P09.01 Implement graphical scenario editor
- [x] P09.02 Implement node-based workflow
- [x] P09.03 Implement scenario conditions
- [x] P09.04 Implement educational decision branches
- [x] P09.05 Implement virtual network events
- [x] P09.06 Implement training feedback nodes

**Acceptance** — Reject cycles, missing nodes and unknown versions. Saved and reimported graphs replay identically.

- [x] P09.07 Implement scenario validation
- [x] P09.08 Implement scenario preview
- [x] P09.09 Implement scenario save and load
- [x] P09.10 Implement scenario import and export
- [x] P09.11 Implement scenario versioning
- [x] P09.12 Implement scenario replay
- [x] P09.13 Add workflow tests

## Phase 10 — Backend API

**Acceptance** — Start locally with injected dependencies. Test readiness, invalid schemas and teardown.

- [ ] P10.01 Initialize FastAPI
- [ ] P10.02 Define Pydantic models
- [ ] P10.03 Implement health endpoint

**Acceptance** — For each API test valid, invalid and unauthorized requests with fake repositories and no device access.

- [ ] P10.04 Implement hardware information API
- [ ] P10.05 Implement network analysis API
- [ ] P10.06 Implement security detection API
- [ ] P10.07 Implement simulation API
- [ ] P10.08 Implement template API
- [ ] P10.09 Implement scenario API
- [ ] P10.10 Implement reporting API
- [ ] P10.11 Implement settings API

**Acceptance** — Exercise disconnect, reconnect, schema errors and access denial for HTTP and WebSocket. Compare OpenAPI with tests.

- [ ] P10.12 Implement WebSocket event streaming
- [ ] P10.13 Implement WebSocket reconnection
- [ ] P10.14 Implement input validation
- [ ] P10.15 Implement consistent error responses
- [ ] P10.16 Restrict backend access to the local application
- [ ] P10.17 Implement OpenAPI documentation
- [ ] P10.18 Implement API integration tests

## Phase 11 — Database

**Acceptance** — Migrate an empty and a previous temporary database and verify constraints after reopening.

- [ ] P11.01 Initialize SQLite
- [ ] P11.02 Define database schema
- [ ] P11.03 Implement migrations

**Acceptance** — For each repository test persistence, missing rows, isolation and transaction rollback.

- [ ] P11.04 Implement settings repository
- [ ] P11.05 Implement network observation repository
- [ ] P11.06 Implement security event repository
- [ ] P11.07 Implement simulation repository
- [ ] P11.08 Implement template repository
- [ ] P11.09 Implement scenario repository
- [ ] P11.10 Implement report repository

**Acceptance** — Test retention boundaries, safe restore, corrupt backup rejection and preservation of the live database on failure.

- [ ] P11.11 Implement data retention
- [ ] P11.12 Implement local backup
- [ ] P11.13 Implement backup restoration
- [ ] P11.14 Implement database error handling
- [ ] P11.15 Add database tests

## Phase 12 — Desktop Application

**Acceptance** — Build the typed renderer from a clean checkout and render a local accessible chart with networking disabled.

- [ ] P12.01 Initialize Electron
- [ ] P12.02 Initialize React
- [ ] P12.03 Configure TypeScript
- [ ] P12.04 Configure Vite
- [ ] P12.05 Configure Tailwind CSS
- [ ] P12.06 Configure shadcn/ui
- [ ] P12.07 Configure Lucide icons
- [ ] P12.08 Configure charting library

**Acceptance** — Deny untrusted IPC and Node access. Verify startup, failed health checks and shutdown leave no child behind.

- [ ] P12.09 Implement secure Electron preload
- [ ] P12.10 Enable context isolation
- [ ] P12.11 Disable renderer Node.js integration
- [ ] P12.12 Implement restricted IPC
- [ ] P12.13 Implement backend process lifecycle
- [ ] P12.14 Implement startup health checks
- [ ] P12.15 Implement application shutdown

**Acceptance** — Exercise menu actions, loading, failures and retry in desktop tests.

- [ ] P12.16 Implement application menus
- [ ] P12.17 Implement error screens
- [ ] P12.18 Implement loading screens
- [ ] P12.19 Add desktop tests

## Phase 13 — Graphical Interface

**Acceptance** — Check focus, contrast and consistent navigation across themes with a keyboard.

- [ ] P13.01 Create design system
- [ ] P13.02 Create typography system
- [ ] P13.03 Create color palette
- [ ] P13.04 Create reusable UI components
- [ ] P13.05 Create sidebar
- [ ] P13.06 Create navigation
- [ ] P13.07 Create status bar
- [ ] P13.08 Create notification center

**Acceptance** — For every page verify navigation, empty, loaded and error states with local fixtures.

- [ ] P13.09 Create Dashboard
- [ ] P13.10 Create Network Scanner page
- [ ] P13.11 Create Network Details page
- [ ] P13.12 Create Hardware Manager page
- [ ] P13.13 Create Channel Analyzer page
- [ ] P13.14 Create Signal Monitor page
- [ ] P13.15 Create Security Analyzer page
- [ ] P13.16 Create Threat Detection page
- [ ] P13.17 Create Virtual Access Point Manager
- [ ] P13.18 Create Simulation Center
- [ ] P13.19 Create Template Designer
- [ ] P13.20 Create Scenario Builder
- [ ] P13.21 Create Virtual Client Monitor
- [ ] P13.22 Create PCAP Viewer
- [ ] P13.23 Create Reports page
- [ ] P13.24 Create Live Logs page
- [ ] P13.25 Create Plugin Manager page
- [ ] P13.26 Create Settings page

**Acceptance** — Run keyboard, RTL, resize and contrast checks in both themes and verify preference persistence.

- [ ] P13.27 Implement Dark Mode
- [ ] P13.28 Implement Light Mode
- [ ] P13.29 Implement responsive layouts
- [ ] P13.30 Implement accessibility
- [ ] P13.31 Implement keyboard navigation
- [ ] P13.32 Add frontend tests

## Phase 14 — Plugin Architecture

**Acceptance** — Reject incompatible, untrusted or overprivileged plugins. Exercise startup, a fault and cleanup without host failure.

- [ ] P14.01 Define plugin interface
- [ ] P14.02 Define plugin metadata
- [ ] P14.03 Define plugin lifecycle
- [ ] P14.04 Implement plugin discovery
- [ ] P14.05 Implement plugin compatibility checks
- [ ] P14.06 Implement plugin configuration
- [ ] P14.07 Implement plugin error isolation
- [ ] P14.08 Implement explicit plugin permissions

**Acceptance** — Load both reviewed examples using documented permissions and prove undeclared operations are denied.

- [ ] P14.09 Implement trusted plugin management
- [ ] P14.10 Implement defensive analysis plugin example
- [ ] P14.11 Implement educational simulation plugin example
- [ ] P14.12 Document plugin development
- [ ] P14.13 Add plugin tests

## Phase 15 — Reporting

**Acceptance** — Compare every report with expected synthetic totals and verify identifiers are redacted.

- [ ] P15.01 Implement network inventory report
- [ ] P15.02 Implement wireless security report
- [ ] P15.03 Implement threat detection report
- [ ] P15.04 Implement hardware compatibility report
- [ ] P15.05 Implement simulation summary report
- [ ] P15.06 Implement educational assessment report
- [ ] P15.07 Implement event timeline report

**Acceptance** — Verify each local format against the preview including Unicode, escaping, formula safety and offline rendering.

- [ ] P15.08 Implement JSON export
- [ ] P15.09 Implement CSV export
- [ ] P15.10 Implement HTML export
- [ ] P15.11 Implement PDF export
- [ ] P15.12 Implement report preview
- [ ] P15.13 Add reporting tests

## Phase 16 — Testing and Quality Assurance

**Acceptance** — Run each tool in an isolated checkout with pinned inputs and ensure a deliberate local failure is caught.

- [ ] P16.01 Configure pytest
- [ ] P16.02 Configure frontend unit testing
- [ ] P16.03 Configure end-to-end testing
- [ ] P16.04 Configure Ruff
- [ ] P16.05 Configure mypy
- [ ] P16.06 Configure ESLint
- [ ] P16.07 Configure Prettier
- [ ] P16.08 Configure pre-commit hooks
- [ ] P16.09 Configure dependency auditing
- [ ] P16.10 Configure secret scanning

**Acceptance** — Record exact commands, platform and pass or fail evidence per suite. Include resource ownership after failures.

- [ ] P16.11 Execute unit tests
- [ ] P16.12 Execute integration tests
- [ ] P16.13 Execute frontend tests
- [ ] P16.14 Execute end-to-end tests
- [ ] P16.15 Execute database tests
- [ ] P16.16 Execute security tests
- [ ] P16.17 Execute resource cleanup tests

**Acceptance** — Record measured loads and memory, offline behavior, isolation and CI evidence. Verify no real input collection.

- [ ] P16.18 Execute memory profiling
- [ ] P16.19 Execute performance tests
- [ ] P16.20 Execute offline operation tests
- [ ] P16.21 Verify simulation isolation
- [ ] P16.22 Verify absence of credential collection
- [ ] P16.23 Verify hardware-independent CI tests

**Acceptance** — Attach dated physical Kali results, failures, device details and limitations separately from mocks.

- [ ] P16.24 Execute manual Kali Linux tests
- [ ] P16.25 Document actual test results

## Phase 17 — Kali Linux Packaging

**Acceptance** — Document the support matrix. Test missing dependencies and reversible install in a clean Kali environment.

- [ ] P17.01 Define supported Kali Linux versions
- [ ] P17.02 Detect system requirements
- [ ] P17.03 Create dependency manifest
- [ ] P17.04 Create Python virtual environment setup
- [ ] P17.05 Create installation script
- [ ] P17.06 Create uninstall script
- [ ] P17.07 Create desktop launcher

**Acceptance** — Inspect the package file list, icon, launcher and metadata. Fail on any legacy runtime, secrets or templates.

- [ ] P17.08 Create application icon
- [ ] P17.09 Configure Electron packaging
- [ ] P17.10 Create Debian package

**Acceptance** — Record install, upgrade, launch and removal on clean Kali. Confirm user data policy and troubleshooting steps.

- [ ] P17.11 Test installation
- [ ] P17.12 Test uninstallation
- [ ] P17.13 Test upgrade process
- [ ] P17.14 Test clean Kali Linux environment
- [ ] P17.15 Document troubleshooting
- [ ] P17.16 Document hardware requirements

## Phase 18 — GitHub and Release

**Acceptance** — Verify required checks on a real branch run, including failed-check behavior and artifact inspection.

- [ ] P18.01 Configure GitHub Actions
- [ ] P18.02 Configure Python CI
- [ ] P18.03 Configure frontend CI
- [ ] P18.04 Configure integration tests
- [ ] P18.05 Configure package build
- [ ] P18.06 Configure security checks

**Acceptance** — Match version, notices, build instructions, source offer and checksums to the exact candidate.

- [ ] P18.07 Define release versioning
- [ ] P18.08 Review GPLv3 compliance
- [ ] P18.09 Generate release notes
- [ ] P18.10 Generate installation documentation
- [ ] P18.11 Verify release artifacts

**Acceptance** — Require recorded approval, successful clean installs and verification of published hashes against reviewed artifacts.

- [ ] P18.12 Create release candidate
- [ ] P18.13 Perform final review
- [ ] P18.14 Publish approved v2.0.0 release

### P05–P09 verification status

P05.01–18 implemented for the synthetic scope in 15e9b9a and tested on
Kali ARM64. See TEST_REPORT.md and docs/DEFENSE.md.

Orbit preview provides partial P12/P13 evidence. English only by user request. No full phase closure.

P06.01–18 synthetic implementation tested at 440902c.

Mac link display verified independently of P03/P04 hardware acceptance. Real scanner and accuracy checks remain open.

P07.01–20 implemented and tested locally at dab754b.

P08.01–20 implemented for static lesson cards and tested on Kali at 3b68656.

P09.01–13 tested locally and on Kali through 1803779. See TEST_REPORT.md for acceptance evidence.

Verified origin/v2-development at bf00de9 including P05–P08 through 82253ac. Closure applies to the documented offline scope only.

Live startup verification covers current-link telemetry only and does not change physical scanner tasks.

The Mac connection provides real readings and local analysis for one current link. It does not satisfy the physical adapter and passive discovery acceptance groups. P03.01–14 and P04.01–08 remain open.
