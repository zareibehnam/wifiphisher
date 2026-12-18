# Phase 1 • Static migration audit

Reviewed 2026-12-18 at [8416364](https://github.com/zareibehnam/wifiphisher/tree/8416364ebcc3282d3b8d144b3419c9c03c4f0bb2).
Paths and line numbers below refer to that tree. Treat the inherited program as unsafe
to run on a workstation. No live network, device, interception, or installation tests
are needed for this review. Findings are observations in source, not a penetration test.

## Reproduce

Use a full Git clone on the development branch, Git and CPython 3.14.2.
Run from the root without elevated permissions.

```sh
git rev-parse --is-shallow-repository
git log -5 --format='%h %cs %s' 8416364
python3 -m scripts.baseline | diff -u docs/baseline.json -
python3 -m unittest discover -s tests/unit
```

The [snapshot](baseline.json) reads blobs at a fixed commit independently of the
checkout. Python warnings can vary by interpreter. A shallow clone fails explicitly.
It parses 35 Python files and the executable wrapper. 136 files, 801 reachable commits,
81 data files, and 21 groups of identical data blobs. Examples include duplicated
jQuery and Bootstrap files under both HTML and static directories. A matching hash
does not establish redistribution rights.

Recent changes touched desktop-specific page behavior (8416364, Dec 2026), a
sniffer (4ae3365, May 2026) and documentation (b11da35, Feb 2025).
The last setup change was 2bd0751 in April 2020. No local tag was present.
Version 1.4 comes from setup.py:143 and the original README.

## Migration map

| Area at baseline | Decision for v2 |
| --- | --- |
| bin/wifiphisher, setup.py:152 and wifiphisher/pywifiphisher.py:782 | Both entry points call run. The engine constructs concrete services inline. Keep outside the new process. |
| common/interfaces.py, recon.py | Review adapter capability fields and signal display math as specifications. The formula at 248–257 can go below zero. Test bounds on synthetic data before reuse. Exclude device mutations and capture. |
| common/macmatcher.py, constants.py | Consider the offline lookup idea only. The parser assumes three columns, imports global state, and uses data with separate provenance questions. Defer asset reuse. |
| common/opmode.py, tui.py, globals.py, uimethods.py, utilities.py | Coupled to terminal, shared state and host commands. Replace with explicit interfaces and immutable inputs. |
| common/extensions.py and extensions/ | Keep the idea of lifecycle hooks. Exclude dynamic legacy loading, transmission, verification and association behaviors. |
| common/accesspoint.py, firewall.py, phishinghttp.py, phishingpage.py, sniffer.py, victim.py and data/ | Exclude the whole path from v2 imports, resources and distributions. Training uses fictional choices and in-memory events. No bridging to these services. |
| docs/, CHANGELOG, tests/ | Historical material. Preserve provenance and useful assertions about data shapes. Create independent tests under tests/unit. |

## Findings and disposition

| Priority | Evidence | Consequence and control |
| --- | --- | --- |
| Release blocker | data/cert/server.pem has a private key header. MANIFEST.in includes all data. | Treat it as public. Retire any deployments relying on it. Exclude inherited assets and inspect built artifacts. No claim about external use. |
| Release blocker | pywifiphisher.py:346–356 and common/phishinghttp.py:145–154 | Sensitive values can reach files, logs and console. No real inputs in v2. Use fixed event codes, no payload logging. |
| High | setup.py:43, 161–166 | Installation probes native software, then deletes a relative tmp directory without proving ownership. Avoid invoking setup, including metadata collection. Build v2 from an explicit package list. |
| High | common/accesspoint.py:162–166 and firewall.py:25–32 | Cleanup affects unrelated processes and host rules. No host changes in simulation or diagnostics. |
| High | setup.py:153–156 | HTTP branch archives and unconstrained requirements lack reproducible provenance. Discard these links, resolve and audit a separate v2 dependency set. |
| High | Vendored jQuery 2.1.3 and 2.1.4, Bootstrap 3.3.6 in page headers | Predate [jQuery's security fix](https://blog.jquery.com/2020/04/10/jquery-3-5-0-released/) and [Bootstrap's fix](https://blog.getbootstrap.com/2019/02/13/bootstrap-4-3-1-and-3-4-1/). Do not ship. Reachability was not tested. |
| Medium | common/constants.py:52, pywifiphisher.py:358–377 and 782–790 | Import opens a long-lived descriptor. One cleanup failure can skip later services. EOF lacks a matching stop. Require reverse-order cleanup after partial startup and exceptions. |
| Medium | common/extensions.py:264–271, recon.py:169–175, pywifiphisher.py:748–761 | Timed joins lack a final termination check. Daemon workers may outlive cleanup. Track tasks, cancel and await them before releasing services. |
| Medium | setup.py:19–22 and :144–149, common/sniffer.py:58,59,63 | [distutils was removed from the standard library in 3.12](https://docs.python.org/3/library/distutils.html). Python 2 classifiers contradict the wrapper. Three invalid escape warnings on 3.14.2. Keep new code independent. |

## Dependencies and tests

The runtime declares pbkdf2, scapy, tornado>=5.0.0, roguehostapd and pyric.
The CLI directly imports six without declaring it. Setup checks dnsmasq, netlink
and OpenSSL. The old Travis recipe targets Python 3.7, hostapd, dnsmasq,
libnl headers, flake8, pylint and pytest. There is no resolved environment to
certify against advisory databases. No legacy dependency was installed.

The six suites define 128 test functions or methods. Interfaces has 82 declarations
including a shadowed name at tests/test_interfaces.py:255 and 284. Extension
tests write into the source tree and remove a shared directory (85–94, 162).
Several suites import third-party mock. The page tests also reference Node.
The remainder covers legacy behavior, including client state and active extensions.
These counts are static. No legacy tests were run. The branch Travis recipe now
targets the isolated suite only. Hosted execution remains unverified.

## License and phase review

LICENSE.txt is GPLv3. The LGPLv3 classifier at setup.py:145 contradicts it and
the README. Keep LICENSE.txt unchanged. Follow [GPLv3 §§4–6](https://opensource.org/license/gpl-3.0)
for notices, dated modifications, licensing and corresponding source, including
build and installation scripts when distributing binaries. Review interface notices,
third-party rights, installation information where applicable and package metadata
before release. Do not infer a grant to relicense.

**Decision:** proceed with independent, offline core services. No legacy runtime,
installer, test imports, executable templates or data assets passed the reuse
review. Retain the source for history and follow-up review. Block any distribution
until the built file list, dependency audit and license review are verified.
