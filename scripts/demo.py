"""Print a synthetic inventory. No device discovery or external commands."""

from core.hardware import Adapter, Band, Channel, Inventory, MockProvider, Status
from core.hardware.diagnostics import json_line


def fixtures() -> tuple[Adapter, ...]:
    return (
        Adapter(
            "Luna",
            Status.UP,
            driver="lab-demo",
            chipset="LabChip",
            channels=(
                Channel(Band.GHZ2, 1, 2412),
                Channel(Band.GHZ5, 36, 5180),
                Channel(Band.GHZ5, 52, 5260, no_ir=True, radar=True),
                Channel(Band.GHZ6, 1, 5955, disabled=True),
            ),
            ap=True,
            monitor=False,
            modes=("managed", "AP"),
        ),
        Adapter("Nova", Status.DOWN),
    )


def main() -> None:
    print(json_line(Inventory(MockProvider(fixtures())).refresh(), "synthetic"))


if __name__ == "__main__":
    main()
