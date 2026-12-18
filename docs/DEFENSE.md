# Phase 5 offline review

Run from the project root with Python 3.12+.

    python3 -S -m scripts.defense --benign
    python3 -S -m scripts.defense
    python3 -S -m scripts.defense --count 3 --window 10 --score 40 --mute 1:deauth_burst
    python3 -S -m scripts.defense --pcap lab.pcap

The first scenario has two approved Orbit units and one roaming event.
The second adds a weaker lookalike and a separate visitor unit. It also
models three disconnect events at seconds 0, 5 and 10 on unit 1.
An alert requests review. It cannot determine intent or prove an incident.

Monitor accepts approved synthetic observations indexed by unique lab IDs.
Duplicate visible names within a snapshot carry zero weight. An absent ID or
changed name adds 25 points. A weaker known profile adds 45. For an unknown
unit sharing a visible approved name, require weaker settings than every
approved peer before adding the downgrade and possible twin (30) findings.
The classroom order from weak to strong is Open, WPA2, mixed, WPA3 for
authentication, None, TKIP, CCMP for cipher and disabled, optional, required
for PMF. Unknown values do not establish a downgrade. Weak settings add
15 once. These correlated weights are illustrative and uncalibrated.

A per-unit burst adds 40 once at the configured count (1–4096) in an
inclusive time span (1–3600 seconds) within one replay. Repeat --mute
to exclude individual unit/rule pairs before summing. Scores cap at 100.
Alert at or above the threshold (1–100). The last 100 unit reviews remain
in memory per monitor. Redirect stdout to retain the JSON after exit.

## Sanitized classic PCAP

Only little-endian microsecond PCAP 2.4 USER0 (147) is accepted. Both
reserved fields are zero, snaplen is 2. Each of 1–4096 records has an
ordered whole-second timestamp, zero fractional part and both lengths 2.
The two bytes encode lab unit 1–4 and event 0 (roam) or 1 (deauth).
Maximum size is 73752 bytes. No packet bodies, radio frames, arbitrary
labels or general captures are supported. To create the included sample run

    python3 -c 'from core.defense import CAPTURE; open("lab.pcap","xb").write(CAPTURE)'
