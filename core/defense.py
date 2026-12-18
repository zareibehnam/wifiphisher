"""Offline defensive review of synthetic observations and USER0 metadata."""

from collections import Counter, deque
from dataclasses import dataclass, replace
from struct import Struct

from core.scanner import PMF, Auth, Cipher, Observation, Phy

BASE = Observation(
    "Orbit",
    "02:00:00:00:00:01",
    5180,
    -51,
    Auth.SAE,
    Cipher.CCMP,
    PMF.REQUIRED,
    Phy.AX,
    20,
)
ROAM = (BASE, replace(BASE, bssid="02:00:00:00:00:02", mhz=5220))
LAB = (
    *ROAM,
    replace(
        BASE,
        bssid="02:00:00:00:00:03",
        auth=Auth.OPEN,
        cipher=Cipher.NONE,
        pmf=PMF.DISABLED,
    ),
    replace(BASE, bssid="02:00:00:00:00:04", ssid="Visitor"),
)
HEADER = Struct("<IHHIIII").pack(0xA1B2C3D4, 2, 4, 0, 0, 2, 147)
RECORD = Struct("<IIIIBB")
LIMIT = len(HEADER) + 4096 * RECORD.size
CAPTURE = HEADER + b"".join(
    RECORD.pack(t, 0, 2, 2, ap, kind)
    for t, ap, kind in [(0, 1, 1), (2, 2, 0), (5, 1, 1), (10, 1, 1)]
)


@dataclass(frozen=True)
class Event:
    second: int
    ap: int
    kind: str


def read_capture(data: bytes) -> tuple[Event, ...]:
    if (
        not data.startswith(HEADER)
        or not len(HEADER) < len(data) <= LIMIT
        or (len(data) - len(HEADER)) % RECORD.size
    ):
        raise ValueError("invalid synthetic capture")
    rows: list[Event] = []
    for second, usec, size, original, ap, code in RECORD.iter_unpack(
        data[len(HEADER) :]
    ):
        if (
            usec
            or size != 2
            or original != 2
            or not 1 <= ap <= 4
            or code > 1
            or (rows and second < rows[-1].second)
        ):
            raise ValueError("invalid metadata")
        rows.append(Event(second, ap, ("roam", "deauth")[code]))
    return tuple(rows)


RULES = {
    "possible_rogue": (25, "Check the inventory for a new or renamed unit."),
    "possible_twin": (30, "Verify the advertised profile with the network owner."),
    "downgrade": (45, "Compare settings with the approved security profile."),
    "weak_configuration": (15, "Review encryption and management frame protection."),
    "deauth_burst": (
        40,
        "Compare disconnect times with maintenance and roaming records.",
    ),
}


@dataclass(frozen=True)
class Policy:
    score: int = 40
    count: int = 3
    window: int = 10
    muted: frozenset[tuple[int, str]] = frozenset()

    def __post_init__(self) -> None:
        if not (
            1 <= self.score <= 100
            and 1 <= self.count <= 4096
            and 1 <= self.window <= 3600
        ) or any(k not in RULES or not 1 <= a <= 255 for a, k in self.muted):
            raise ValueError("invalid policy")


@dataclass(frozen=True)
class Review:
    ap: int
    duplicate: bool
    configuration: tuple[str, ...]
    peak: int
    reasons: dict[str, int]
    muted: tuple[str, ...]
    score: int
    alert: bool
    remediation: tuple[str, ...]


def weaker(obs: Observation, ref: Observation) -> bool:
    auth = [Auth.OPEN, Auth.PSK, Auth.MIXED, Auth.SAE]
    cipher = [Cipher.NONE, Cipher.TKIP, Cipher.CCMP]
    pmf = [PMF.DISABLED, PMF.OPTIONAL, PMF.REQUIRED]
    return (
        (
            obs.auth in auth
            and ref.auth in auth
            and auth.index(obs.auth) < auth.index(ref.auth)
        )
        or (
            obs.cipher in cipher
            and ref.cipher in cipher
            and cipher.index(obs.cipher) < cipher.index(ref.cipher)
        )
        or (
            obs.pmf in pmf
            and ref.pmf in pmf
            and pmf.index(obs.pmf) < pmf.index(ref.pmf)
        )
    )


def identifier(obs: Observation) -> int:
    if not obs.bssid.startswith("02:00:00:00:00:") or obs.bssid.endswith(":00"):
        raise ValueError("invalid lab identifier")
    return int(obs.bssid[-2:], 16)


def index(rows: tuple[Observation, ...]) -> dict[int, Observation]:
    result = {identifier(o): o for o in rows}
    if len(result) != len(rows):
        raise ValueError("duplicate identifier")
    return result


class Monitor:
    def __init__(self, inventory: tuple[Observation, ...], policy: Policy = Policy()):
        self.approved = index(inventory)
        self.policy = policy
        self.history: deque[Review] = deque(maxlen=100)

    def review(
        self, rows: tuple[Observation, ...], events: tuple[Event, ...]
    ) -> tuple[Review, ...]:
        names = Counter(o.ssid for o in rows if o.ssid)
        reports = []
        for ap, o in index(rows).items():
            recent: deque[int] = deque()
            peak = 0
            for e in events:
                if e.ap == ap and e.kind == "deauth":
                    recent.append(e.second)
                    while e.second - recent[0] > self.policy.window:
                        recent.popleft()
                    peak = max(peak, len(recent))
            rules = []
            known = self.approved.get(ap)
            peers = [x for x in self.approved.values() if o.ssid and x.ssid == o.ssid]
            if not known or known.ssid != o.ssid:
                rules.append("possible_rogue")
            refs = [known] if known else peers
            if refs and all(weaker(o, x) for x in refs):
                rules.append("downgrade")
                if not known and peers:
                    rules.append("possible_twin")
            if (
                set(o.findings)
                & {"open", "legacy_cipher", "pmf_disabled", "pmf_required"}
                or o.cipher is Cipher.NONE
            ):
                rules.append("weak_configuration")
            if peak >= self.policy.count:
                rules.append("deauth_burst")
            muted = tuple(r for r in rules if (ap, r) in self.policy.muted)
            active = {r: RULES[r][0] for r in rules if r not in muted}
            score = min(100, sum(active.values()))
            reports.append(
                Review(
                    ap,
                    names[o.ssid] > 1,
                    o.findings,
                    peak,
                    active,
                    muted,
                    score,
                    score >= self.policy.score,
                    tuple(RULES[r][1] for r in active),
                )
            )
        self.history.extend(reports)
        return tuple(reports)
