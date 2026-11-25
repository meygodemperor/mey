import unittest

from meycrucifix_tray.state import CONNECTING, FAILING, LIVE, OFFLINE, derive


class DeriveTests(unittest.TestCase):
    def test_unreachable_is_offline(self):
        self.assertEqual(derive(None, False).state, OFFLINE)

    def test_desired_off_is_offline_even_if_helix_lags(self):
        status = derive({"desired": False, "live": True}, True)
        self.assertEqual(status.state, OFFLINE)

    def test_desired_and_live_is_live(self):
        status = derive({"desired": True, "live": True, "pusher_ok": True, "viewers": "12"}, True)
        self.assertEqual(status.state, LIVE)
        self.assertEqual(status.viewers, "12")

    def test_desired_not_live_is_connecting(self):
        status = derive({"desired": True, "live": False, "pusher_ok": None}, True)
        self.assertEqual(status.state, CONNECTING)

    def test_starting_with_no_health_is_connecting(self):
        status = derive({"desired": True, "live": False, "pusher_ok": None, "running": True}, True)
        self.assertEqual(status.state, CONNECTING)

    def test_unhealthy_pusher_is_failing(self):
        status = derive(
            {"desired": True, "live": False, "pusher_ok": False, "push_note": "ended"}, True
        )
        self.assertEqual(status.state, FAILING)
        self.assertIn("rejected", status.detail)

    def test_failing_never_reports_offline(self):
        for note in ("", "stalled", "no-audio", "ended", "control-lost"):
            status = derive({"desired": True, "live": False, "pusher_ok": False, "push_note": note}, True)
            self.assertEqual(status.state, FAILING, note)


if __name__ == "__main__":
    unittest.main()
