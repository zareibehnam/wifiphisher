# Resume development

Read the recovery documents in [AGENTS.md](AGENTS.md). Compare the development
branch with GitHub and repeat the [checks](CONTRIBUTING.md). Reproduce the
[offline reports](docs/SCANNER.md) using the commands in the guide.

The [P03 physical checklist](tests/hardware/README.md) is pending. P04.01 has
no live implementation. P04.02–08 lack full radio acceptance. The Mac link supplies only a subset.
Keep real acceptance separate. P05 synthetic checks passed. Review
[results](TEST_REPORT.md) and [limitations](docs/DEFENSE.md).

P05–P09 offline work reached origin at bf00de9. Hold at the phase nine checkpoint
and preserve isolation of simulation inputs. Keep the P03 physical checklist
open. Use README.md to retest the optional Mac connection display.
The GTK HTML save path passed. Other native pickers and full accessibility
coverage remain separate desktop checks.

Use desktop --verify-live for a live-only startup check with the sender running. Use --lab-test only for explicit synthetic test runs.
