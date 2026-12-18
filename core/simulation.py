"""Pure classroom timeline. No device, packet, service or wall clock."""

from dataclasses import dataclass, replace
from random import Random

MODES = ("recovery", "lookalike", "portal", "combined")


@dataclass(frozen=True)
class Scenario:
    mode: str = "combined"
    seed: int = 42
    clients: int = 3

    def __post_init__(self) -> None:
        if (
            self.mode not in MODES
            or type(self.seed) != int
            or not 0 <= self.seed <= 999999
            or type(self.clients) != int
            or not 1 <= self.clients <= 8
        ):
            raise ValueError("invalid scenario")


@dataclass(frozen=True)
class AccessPoint:
    id: str
    name: str
    trusted: bool


@dataclass(frozen=True)
class Client:
    id: str
    ap: str | None
    lease: str | None = None


@dataclass(frozen=True)
class Frame:
    second: int
    kind: str
    message: str
    clients: tuple[Client, ...]


class Simulation:
    def __init__(self, config: Scenario):
        self.config = config
        self.aps: tuple[AccessPoint, ...] = (
            AccessPoint("A", "Orbit", True),
            AccessPoint("B", "Orbit", True),
        )
        if config.mode in ("lookalike", "combined"):
            self.aps += (AccessPoint("X", "Orbit", False),)
        self.initial = tuple(Client(f"C{i + 1}", "A") for i in range(config.clients))
        self.reset()

    def reset(self) -> None:
        self.state = "ready"
        self.history: list[Frame] = []
        self.clients = self.initial
        self.queue = ["baseline", "dhcp", "dns"]
        if len(self.aps) > 2:
            self.queue.append("lookalike")
        self.queue.extend(["disconnect", "reconnect", "dhcp"])
        if self.config.mode in ("portal", "combined"):
            self.queue.append("portal")
        self.queue.append("complete")
        self.target = Random(self.config.seed).randrange(self.config.clients)

    def transition(self, action: str) -> None:
        choices = {
            ("ready", "start"): "running",
            ("running", "pause"): "paused",
            ("paused", "resume"): "running",
            ("running", "stop"): "stopped",
            ("paused", "stop"): "stopped",
        }
        new = choices.get((self.state, action))
        if not new:
            raise ValueError("invalid transition")
        self.state = new

    def step(self) -> Frame:
        if self.state != "running":
            raise ValueError("not running")
        kind = self.queue[len(self.history)]
        i = self.target
        c = self.clients[i]
        message = {
            "baseline": "Authorized roaming pair A and B share one name.",
            "dhcp": "Synthetic lease assigned from the documentation range.",
            "dns": "Simulated lookup of lesson.invalid. No query sent.",
            "lookalike": "Evil twin awareness: X is unlisted. Verify ownership before joining. A shared name alone proves nothing.",
            "disconnect": f"{c.id} disconnected. Its lease was cleared.",
            "reconnect": f"{c.id} rejoined approved AP B.",
            "portal": "Captive portal awareness: verify the operator independently. Never enter secrets into an unexpected prompt.",
            "complete": "All clients are attached to approved access points.",
        }[kind]
        if kind == "dhcp":
            self.clients = tuple(
                replace(x, lease=f"192.0.2.{j + 1}") for j, x in enumerate(self.clients)
            )
        if kind in ("disconnect", "reconnect"):
            self.clients = (
                *self.clients[:i],
                Client(c.id, None if kind == "disconnect" else "B"),
                *self.clients[i + 1 :],
            )
        if kind == "complete":
            self.state = "completed"
        frame = Frame(3 * len(self.history), kind, message, self.clients)
        self.history.append(frame)
        return frame

    def replay(self) -> tuple[Frame, ...]:
        self.reset()
        self.transition("start")
        while self.state == "running":
            self.step()
        return tuple(self.history)
