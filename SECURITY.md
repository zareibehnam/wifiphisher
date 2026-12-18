# Security policy for v2

The inherited 1.4 program can modify the host and handle sensitive data.
Keep it out of the v2 runtime and package. Never trust the certificate material
checked into the legacy tree. If deployed elsewhere, retire and replace it.
See the [migration audit](docs/AUDIT.md) for exclusions.

Use only authorized defensive analysis. Default to mock providers. Training runs
offline with fictional brands, virtual clients, fixed choices and synthetic
events. Never request, store or transmit passwords, tokens or real identities.
Do not transmit management frames, impersonate real networks, disrupt clients,
load legacy pages, or allow third-party requests from training content.

Use a private maintainer channel or GitHub private vulnerability reporting if
enabled. Include the revision, environment, impact and a minimal synthetic
reproduction. Do not post private keys, live identifiers, packet captures,
sensitive logs or personal information in public issues. Release review must
check dependencies, secret scanning, data retention and artifact isolation.
