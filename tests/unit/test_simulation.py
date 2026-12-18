import unittest
from unittest.mock import patch

from core.simulation import MODES, Scenario, Simulation


class SimulationTests(unittest.TestCase):
    def test_isolation(self) -> None:
        with (
            patch("socket.socket", side_effect=AssertionError),
            patch("socket.getaddrinfo", side_effect=AssertionError),
            patch("subprocess.Popen", side_effect=AssertionError),
            patch("os.open", side_effect=AssertionError),
            patch("builtins.open", side_effect=AssertionError),
            patch("io.open", side_effect=AssertionError),
        ):
            for mode in MODES:
                for count in (1, 8):
                    sim = Simulation(Scenario(mode, 999999, count))
                    frames = sim.replay()
                    self.assertEqual(frames, sim.replay())
                    self.assertEqual(frames, Simulation(sim.config).replay())
                    kinds = [f.kind for f in frames]
                    self.assertEqual("portal" in kinds, mode in ("portal", "combined"))
                    self.assertEqual(
                        "lookalike" in kinds, mode in ("lookalike", "combined")
                    )
                    self.assertEqual(
                        [f.second for f in frames], list(range(0, len(frames) * 3, 3))
                    )
                    self.assertTrue(all(c.ap != "X" for f in frames for c in f.clients))
                    self.assertTrue(all(c.lease for c in frames[-1].clients))
                    lost = frames[kinds.index("disconnect")].clients[sim.target]
                    self.assertIsNone(lost.ap)
                    self.assertIsNone(lost.lease)
                    self.assertEqual(frames[-1].clients[sim.target].ap, "B")

    def test_invalid(self) -> None:
        for args in [
            ("other", 1, 1),
            ("portal", -1, 3),
            ("combined", 1000000, 1),
            ("portal", 0, 0),
            ("portal", 0, 9),
            ("portal", True, 1),
        ]:
            with self.assertRaises(ValueError):
                Scenario(*args)

    def test_lifecycle(self) -> None:
        sim = Simulation(Scenario())
        for action in ("resume", "pause", "stop", "other"):
            with self.assertRaises(ValueError):
                sim.transition(action)
        sim.transition("start")
        first = sim.step()
        sim.transition("pause")
        with self.assertRaises(ValueError):
            sim.step()
        sim.transition("resume")
        sim.step()
        sim.transition("stop")
        with self.assertRaises(ValueError):
            sim.step()
        sim.reset()
        self.assertFalse(sim.history)
        self.assertEqual(first, sim.replay()[0])
        self.assertEqual(sim.state, "completed")
        with self.assertRaises(ValueError):
            sim.step()
