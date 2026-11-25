import unittest

from meycrucifix_tray.camera import CLOSED, OPEN, ShutterWatcher, Sample


def watcher(threshold=22.0):
    events = []
    w = ShutterWatcher(
        device="/dev/null",
        rtsp_url="",
        threshold=threshold,
        probe_interval=2.0,
        sample_interval=1.5,
        on_change=lambda state, initial: events.append((state, initial)),
    )
    return w, events


def feed(w, mean, count=2):
    for _ in range(count):
        w._classify(Sample(mean=mean, stddev=50.0, source="device", ts=0))


class ClassifyTests(unittest.TestCase):
    def test_two_dark_frames_close_and_mark_initial(self):
        w, events = watcher()
        feed(w, 4)
        self.assertEqual(events, [(CLOSED, True)])

    def test_two_bright_frames_open_after_closed(self):
        w, events = watcher()
        feed(w, 4)
        feed(w, 110)
        self.assertEqual(events, [(CLOSED, True), (OPEN, False)])

    def test_single_dark_frame_does_not_flap(self):
        w, events = watcher()
        feed(w, 110)
        feed(w, 4, count=1)
        self.assertEqual(events, [(OPEN, True)])

    def test_hysteresis_band_is_ignored(self):
        w, events = watcher(threshold=20.0)
        feed(w, 110)
        feed(w, 26)  # between 20 and 30: no decision
        self.assertEqual(events, [(OPEN, True)])

    def test_open_needs_threshold_plus_hysteresis(self):
        w, events = watcher(threshold=20.0)
        feed(w, 28)
        self.assertEqual(events, [])
        feed(w, 30)
        self.assertEqual(events, [(OPEN, True)])


if __name__ == "__main__":
    unittest.main()
