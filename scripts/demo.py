"""Print a synthetic inventory. No device discovery or external commands."""

import json
from dataclasses import asdict

from core import VERSION
from core.hardware import Adapter, Band, Channel, Inventory, MockProvider, Status


def main() -> None:
    fixtures = MockProvider(
        (
            Adapter(
                "Luna",
                Status.UP,
                driver="lab-demo",
                chipset="LabChip",
                channels=(Channel(Band.GHZ2, 1), Channel(Band.GHZ5, 36)),
                ap=True,
                monitor=False,
            ),
            Adapter("Nova", Status.DOWN),
        )
    )
    snapshot = Inventory(fixtures).refresh()
    print(
        json.dumps(
            {"source": "synthetic", "version": VERSION, **asdict(snapshot)}, indent=2
        )
    )


if __name__ == "__main__":
    main()
