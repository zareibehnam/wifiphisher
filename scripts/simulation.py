"""Generate one bounded synthetic replay."""

import argparse
import json
from dataclasses import asdict

from core.simulation import MODES, Scenario, Simulation


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=MODES, default="combined")
    p.add_argument("--seed", type=int, default=42)
    p.add_argument("--clients", type=int, default=3)
    try:
        sim = Simulation(Scenario(**vars(p.parse_args())))
    except ValueError:
        p.error("invalid scenario")
    print(
        json.dumps(
            {
                "aps": [asdict(a) for a in sim.aps],
                "frames": [asdict(f) for f in sim.replay()],
            }
        )
    )


if __name__ == "__main__":
    main()
