# Working agreement for Wifiphisher 2.0.0

## Resume before editing

1. Read this file, TODO.md, PROGRESS.md and NEXT_STEPS.md in that order.
2. Run `git status -sb`, `git branch --show-current`, `git log -5 --oneline`.
   Inspect pending changes and upstream divergence. Preserve unrelated work.
3. Work only on `v2-development`. Never edit master, rewrite shared history or force push.
4. Choose the first unchecked, unblocked item in TODO.md. Check previous evidence
   before repeating work. Document blockers and continue independent tasks.
5. Inspect the affected code, docs/AUDIT.md and ARCHITECTURE.md. Review phase
   results before moving on. Record architectural decisions with their rationale.

## Scope

Build a standalone offline defensive desktop application for Kali Linux.
Keep reviewed capabilities where safe. Maintain compatibility with approved data
formats. Never import or launch the inherited program from v2. Avoid the old
installer, legacy test collection, privileged commands and live attack tooling.
Use synthetic fixtures and isolated, deterministic educational simulations.
No real authentication data, external submissions, impersonation, network
interference or credential collection. See SECURITY.md and LICENSE.txt.

## Delivery cycle

* Work in small, independently testable changes. Use type hints, explicit service
  contracts, clear documentation, injected dependencies and bounded cleanup.
  Never embed secrets. Follow CONTRIBUTING.md.
* Write tests for every new component. Run the relevant tests and quality checks,
  repair failures and rerun. Record the actual commands and results, including
  skipped checks and unresolved issues. Never infer hardware behavior from mocks.
* TODO.md alone tracks task state. To close an item require its acceptance check,
  implementation or audit evidence, passing tests and quality checks, updated
  docs, no open critical issue in the deliverable, a commit and verified push.
  Hardware work needs physical evidence. Publication requires release approval.
* Commit each logical change and push verified work to origin/v2-development.
  Check the remote SHA against HEAD. If unavailable, keep the item open and
  record the local commit and blocker. Do not overwrite another contributor.
* Each cycle update TODO.md, PROGRESS.md (files and evidence), NEXT_STEPS.md,
  TEST_REPORT.md and CHANGELOG.md. Commit and verify the handoff. No work
  continues automatically once a session ends.
