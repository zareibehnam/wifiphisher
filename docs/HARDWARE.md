# Hardware inventory • Phase 3

For Python 3.12+ from the root of the development branch. No installation
or elevated privileges are needed for the synthetic scenarios.

## Try it offline

| Command | Expected result |
| --- | --- |
| `python3 -S -m scripts.hardware` | Luna with three bands and Nova with unknown capabilities |
| `python3 -S -m scripts.hardware --scenario reconnect` | Two adapters, one removal, then both adapters again |
| `python3 -S -m scripts.hardware --scenario missing-iw` | Driver and state remain visible with unknown radio flags |
| `python3 -S -m scripts.hardware --scenario empty --json` | An empty synthetic snapshot |
| `python3 -S -m scripts.hardware --scenario reconnect --json` | Three JSON objects, one per line |

The default is always synthetic. The original `python3 -S -m scripts.demo`
entry point still prints a single synthetic JSON object.

## Read the local Linux host

On an authorized Kali machine, `python3 -S -m scripts.hardware --local`
requests a single snapshot. Add `--samples 3` for repeated observations
or `--json` for machine-readable output. One to ten samples are supported.
There is one second between reads. No changes are made to devices, services
or radio modes. Do not share unsanitized output. Local interface names may
themselves contain identifying information. The viewer writes only to stdout.

* The provider reads wireless markers, operational state, driver and bus model
  metadata from sysfs. A model label comes from an optional local PCI or USB
  catalog. The exact chip may remain unknown.
* The optional local iw query is limited to device declarations. It uses
  /usr/sbin/iw and a three-second timeout. There is no access-point discovery,
  packet capture or traffic generation. The [design](../ARCHITECTURE.md)
  describes the query and its limits.
* Multiple interfaces can share a radio. Reported channels are grouped by band,
  including disabled entries. The viewer preserves disabled, no IR and radar
  indicators. It does not evaluate regulatory permissions or channel availability.
* A missing or malformed mode list leaves support unknown. A false value means
  the exact mode was absent from the returned list. Neither value certifies
  that an operation is possible on this host.
* A stable read compares names with the last successful observation. A missing
  name appears once in removed. Renaming may look like removal. An unstable
  read does not update this history. A brief change between samples may be missed.

## Interpret the result

Each JSON line includes version, source, diagnostic, removed and adapters.
Each adapter has name, operational status, driver, model_id, chipset label,
modes, ap, monitor, bands, channels, issue and findings. An unknown AP or monitor
flag is null. A channel carries number, band, frequency_mhz, disabled, no_ir and
radar. Restrictions describe what the report explicitly mentions.

| Observation | Meaning |
| --- | --- |
| ok | Base inventory available. Check per-adapter issues for missing fields. |
| empty | Successful read with zero wireless interfaces. |
| unsupported_platform | Local provider requested outside Linux. |
| unavailable or permission_denied | Could not establish a stable snapshot. Prior comparison state is retained. |
| missing_iw, timeout, probe_failed | Optional capability query unavailable. Base information is retained. |
| no_radio_link or radio_not_listed | Unable to match this interface to a reported radio. |
| partial_report or invalid_report | Incomplete, ambiguous or malformed declaration. Inspect locally. |
| all_channels_disabled | All parsed frequencies have the disabled flag. No claim about other frequencies. |

Exit codes are 0 for successful or empty inventory, 1 if any base inventory
failed, 2 for invalid arguments and 130 on keyboard interruption. An optional
probe failure is reported in the data. Use the [physical checklist](../tests/hardware/README.md)
before declaring hardware compatibility.
