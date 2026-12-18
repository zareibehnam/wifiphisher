# Synthetic Wi-Fi lab

Use a full development checkout with Python 3.12 or later. These examples
operate on ten fictional entries and eight frames only. They work with
site packages disabled. No device, input file, packet data or network access
is needed. No live discovery source is implemented.

## Explore the timeline

Run from the root of the development branch.

```sh
python3 -S -m scripts.scanner
python3 -S -m scripts.scanner --search Aster --start 1 --end 3
python3 -S -m scripts.scanner --band 5 --security WPA3 --pmf Required
python3 -S -m scripts.scanner --channel 1 --sort rssi --descending
python3 -S -m scripts.scanner --generation 6E --min-rssi -70
python3 -S -m scripts.scanner --hidden
python3 -S -m scripts.scanner --help
```

All filters combine. Search applies Unicode normalization and case folding
to SSIDs and synthetic BSSIDs. The same SSID can appear more than once.
Hidden SSIDs are empty strings. Ties use ascending BSSID and missing sort
values come last in both directions. A signal minimum excludes missing RSSI.

Frames 0 through 7 represent 0 through 35 seconds in five-second steps.
The start and end bounds are inclusive. Filters, signal and counts describe
the last selected frame. Each matching BSSID retains its own history across
the selected interval. Missing samples stay missing. A gap breaks the line.
The visual quality scale clamps 2 × (RSSI + 100) to 0–100 percent. This
display heuristic does not predict throughput.

## Save a report

Use fresh filenames. Shell redirection replaces existing files.

```sh
python3 -S -m scripts.scanner --format html --sort rssi --descending > wifi-lab.html
python3 -S -m scripts.scanner --format json --sort rssi --descending > wifi-lab.json
python3 -S -m scripts.scanner --format csv --sort rssi --descending > wifi-lab.csv
```

Open the HTML locally. Select a row or press Enter on its summary to reveal
cipher, indicators and exact RSSI samples. The stylesheet is embedded and the
report contains no scripts, forms, external requests or saved search terms.
Generate a new selection to change the report.

* Channel utilization shows independent simulated busy time on a 0–100%
  scale. The fixture at 2437 MHz stays at 74% in the final frame even if only
  one of its two entries matches a search.
* Frequency distribution counts selected BSSIDs once per center frequency.
  The scale runs to the highest selected count. Channel 1 appears separately
  at 2412 and 5955 MHz.
* JSON contains relative seconds, one record per BSSID and channel summaries.
  CSV uses quoted UTF-8 fields. Array cells contain JSON. Blank scalar RSSI
  and quality cells denote missing data. Formula-like, control-bearing or
  reserved-prefix names are encoded as a literal text: prefix and a JSON
  string. Use core.scanner.exports.decode_label to recover the original.
  For exact programmatic reuse prefer JSON. See [export policy](../ARCHITECTURE.md).

## Scope of interpretation

These exercises use explicitly declared personal security profiles. PSK, SAE
and mixed fixtures represent WPA2, WPA3 and transition mode. The report
distinguishes open from unknown, marks legacy TKIP and reports PMF as
required, optional, disabled or unknown. A WPA3-only fixture with optional
or disabled PMF is flagged. Mixed mode can advertise optional PMF.
See the [Cisco WPA3 deployment guide](https://www.cisco.com/c/en/us/td/docs/wireless/controller/9800/technical-reference/wpa3-dg.pdf#page=6).
An indicator is a prompt for review, not a vulnerability finding.

Generation labels use the declared PHY and band. The simulation maps
802.11n to Wi-Fi 4 on 2.4 or 5 GHz, 802.11ac to 5 on 5 GHz, 802.11ax to
6 on 2.4 or 5 GHz or 6E on 6 GHz, and 802.11be to 7 on the three modeled
bands. See the [generation table](https://www.cisco.com/c/dam/en_us/training-events/events/engage-tech-days/2026/nyc/the-wifi-buffet-a-high-level-guide-to-wifi.pdf#page=4)
and [Intel's 6 GHz overview](https://www.intel.com/content/www/us/en/support/articles/000099711/wireless.html).
Unknown or inconsistent declarations do not establish a generation.
This model cannot certify device interoperability, other supported bands,
authentication outcomes or backwards compatibility.
