import os
import tempfile
import unittest
from unittest.mock import patch

from meycrucifix_tray.controller import Controller
from meycrucifix_tray.wallpaper import WALLPAPER_URL, WallpaperController


class FakeProc:
    def __init__(self):
        self.pid = 4242
        self._alive = True
        self.terminated = False
        self.killed = False

    def poll(self):
        return None if self._alive else 0

    def terminate(self):
        self.terminated = True

    def wait(self, timeout=None):
        self._alive = False
        return 0

    def kill(self):
        self.killed = True
        self._alive = False


class FakeRunner:
    """A scriptable stand-in for subprocess.run/Popen."""

    ICON_UUID = "gtk4-ding@smedius.gitlab.com"

    def __init__(self, fail_popen=False):
        self.fail_popen = fail_popen
        self.launched: list[list[str]] = []
        self.sweeps = 0
        self.procs: list[FakeProc] = []
        self.enabled_extensions = {self.ICON_UUID}
        self.disabled: list[str] = []
        self.enabled: list[str] = []

    def run(self, cmd, **kwargs):
        from types import SimpleNamespace

        if cmd[0] == "pkill":
            self.sweeps += 1
            return SimpleNamespace(returncode=0, stdout="", stderr="")
        if cmd[0] == "gnome-extensions":
            if cmd[1:3] == ["list", "--enabled"]:
                return SimpleNamespace(
                    returncode=0, stdout="\n".join(sorted(self.enabled_extensions)) + "\n", stderr=""
                )
            if cmd[1] == "disable":
                self.enabled_extensions.discard(cmd[2])
                self.disabled.append(cmd[2])
                return SimpleNamespace(returncode=0, stdout="", stderr="")
            if cmd[1] == "enable":
                self.enabled_extensions.add(cmd[2])
                self.enabled.append(cmd[2])
                return SimpleNamespace(returncode=0, stdout="", stderr="")
        return SimpleNamespace(returncode=0, stdout="", stderr="")

    def popen(self, cmd, **kwargs):
        self.launched.append(list(cmd))
        if self.fail_popen:
            raise OSError("no exec")
        proc = FakeProc()
        self.procs.append(proc)
        return proc


def make_controller(**kwargs):
    tmp = tempfile.mkdtemp(prefix="meywallpaper-test-")
    runner = FakeRunner(**kwargs)
    ctrl = WallpaperController(
        run=runner.run,
        popen=runner.popen,
        script_path="/tmp/fake/meywallpaper_player.py",
        data_dir=os.path.join(tmp, "webdata"),
    )
    return ctrl, runner


class WallpaperUnitTests(unittest.TestCase):
    def test_start_launches_player_with_url_and_data_dir(self):
        ctrl, runner = make_controller()
        ok, message = ctrl.start()
        self.assertTrue(ok, message)
        self.assertEqual(len(runner.launched), 1)
        cmd = runner.launched[0]
        self.assertTrue(cmd[1].endswith("meywallpaper_player.py"))
        self.assertEqual(cmd[2], WALLPAPER_URL)
        self.assertTrue(cmd[3].endswith("webdata"))
        self.assertTrue(ctrl.is_running())

    def test_start_passes_url_through_untouched(self):
        ctrl, _runner = make_controller()
        ok, _message = ctrl.start("https://example.com/page")
        self.assertTrue(ok)
        self.assertEqual(ctrl.url, "https://example.com/page")

    def test_start_keeps_existing_params(self):
        ctrl, _runner = make_controller()
        ok, _message = ctrl.start("https://example.com/page?x=1")
        self.assertTrue(ok)
        self.assertEqual(ctrl.url, "https://example.com/page?x=1")

    def test_start_twice_keeps_first_process(self):
        ctrl, runner = make_controller()
        self.assertTrue(ctrl.start()[0])
        self.assertTrue(ctrl.start()[0])
        self.assertEqual(len(runner.launched), 1)

    def test_start_reloads_new_url(self):
        ctrl, runner = make_controller()
        self.assertTrue(ctrl.start("https://example.com/a")[0])
        self.assertTrue(ctrl.start("https://example.com/b")[0])
        self.assertEqual(len(runner.launched), 2)
        self.assertEqual(ctrl.url, "https://example.com/b")

    def test_restart_relaunches_same_url(self):
        ctrl, runner = make_controller()
        self.assertTrue(ctrl.start()[0])
        ok, _message = ctrl.restart()
        self.assertTrue(ok)
        self.assertEqual(len(runner.launched), 2)
        self.assertTrue(ctrl.is_running())

    def test_restart_when_down_starts(self):
        ctrl, runner = make_controller()
        ok, _message = ctrl.restart()
        self.assertTrue(ok)
        self.assertEqual(len(runner.launched), 1)
        self.assertTrue(ctrl.is_running())

    def test_start_reports_launch_failure(self):
        ctrl, _runner = make_controller(fail_popen=True)
        ok, message = ctrl.start()
        self.assertFalse(ok)
        self.assertIn("no exec", message)
        self.assertFalse(ctrl.is_running())

    def test_stop_terminates_and_sweeps(self):
        ctrl, runner = make_controller()
        self.assertTrue(ctrl.start()[0])
        ctrl.stop()
        self.assertFalse(ctrl.is_running())
        self.assertTrue(runner.procs[0].terminated)
        self.assertGreaterEqual(runner.sweeps, 1)

    def test_pause_kills_player(self):
        ctrl, runner = make_controller()
        self.assertTrue(ctrl.start()[0])
        ok, _message = ctrl.pause()
        self.assertTrue(ok)
        self.assertFalse(ctrl.is_running())
        self.assertGreaterEqual(runner.sweeps, 1)

    def test_stop_when_down_is_quiet(self):
        ctrl, runner = make_controller()
        ctrl.stop()
        self.assertGreaterEqual(runner.sweeps, 1)

    def test_start_parks_desktop_icons(self):
        ctrl, runner = make_controller()
        self.assertTrue(ctrl.start()[0])
        self.assertEqual(runner.disabled, [FakeRunner.ICON_UUID])
        self.assertNotIn(FakeRunner.ICON_UUID, runner.enabled_extensions)

    def test_stop_restores_parked_icons(self):
        ctrl, runner = make_controller()
        self.assertTrue(ctrl.start()[0])
        ctrl.stop()
        self.assertEqual(runner.enabled, [FakeRunner.ICON_UUID])
        self.assertIn(FakeRunner.ICON_UUID, runner.enabled_extensions)

    def test_pause_keeps_icons_parked(self):
        ctrl, runner = make_controller()
        self.assertTrue(ctrl.start()[0])
        self.assertTrue(ctrl.pause()[0])
        self.assertEqual(runner.enabled, [])
        self.assertNotIn(FakeRunner.ICON_UUID, runner.enabled_extensions)

    def test_start_leaves_unrelated_extensions_alone(self):
        ctrl, runner = make_controller()
        runner.enabled_extensions.add("user-theme@gnome-shell-extensions.gcampax.github.com")
        self.assertTrue(ctrl.start()[0])
        self.assertEqual(runner.disabled, [FakeRunner.ICON_UUID])


class FakeWallpaper:
    def __init__(self):
        self.url = WALLPAPER_URL
        self._running = False
        self.starts = 0
        self.pauses = 0
        self.stops = 0

    def is_running(self):
        return self._running

    def start(self, url=""):
        self.starts += 1
        if url:
            self.url = url
        self._running = True
        return True, "wallpaper started"

    def restart(self):
        self.starts += 1
        self._running = True
        return True, "wallpaper started"

    def pause(self):
        self.pauses += 1
        self._running = False
        return True, "wallpaper paused"

    def stop(self):
        self.stops += 1
        self._running = False


class WallpaperPollTests(unittest.TestCase):
    def setUp(self):
        self._debug_patch = patch("meycrucifix_tray.controller.debug")
        self._debug_patch.start()
        self.addCleanup(self._debug_patch.stop)
        self._save_patch = patch("meycrucifix_tray.controller.config_mod.save")
        self._save_patch.start()
        self.addCleanup(self._save_patch.stop)

        self.controller = Controller(assets_dir="")
        self.controller.wallpaper = FakeWallpaper()
        self.controller.game_active = {}
        self.controller.game_restore = {}
        self.events = []
        self.controller.listener = lambda event, payload: self.events.append(
            (event, payload)
        )
        self.controller.config["wallpaper"] = {
            "enabled": True,
            "auto_pause": True,
            "url": WALLPAPER_URL,
            "grace_seconds": 0,
        }
        self.controller._wallpaper_resume_at = 0.0

    def test_starts_when_enabled_and_idle(self):
        self.controller._poll_wallpaper()
        self.assertEqual(self.controller.wallpaper.starts, 1)
        self.assertTrue(self.events)
        self.assertEqual(self.events[-1][0], "wallpaper")

    def test_pauses_not_quits_when_game_starts(self):
        self.controller.wallpaper._running = True
        self.controller.game_active = {"name": "Doom", "slug": "doom", "pids": [99]}
        self.controller._poll_wallpaper()
        self.assertEqual(self.controller.wallpaper.pauses, 1)
        self.assertEqual(self.controller.wallpaper.stops, 0)
        self.assertEqual(
            self.controller.wallpaper_state.get("paused_for_game"), "Doom"
        )

    def test_returns_after_game_with_no_grace(self):
        self.controller.wallpaper._running = True
        self.controller.game_active = {"name": "Doom", "slug": "doom", "pids": [99]}
        self.controller._poll_wallpaper()
        self.controller.game_active = {}
        self.controller._wallpaper_resume_at = 0.0
        self.controller._poll_wallpaper()
        self.assertEqual(self.controller.wallpaper.starts, 1)
        self.assertEqual(
            self.controller.wallpaper_state.get("paused_for_game"), ""
        )

    def test_grace_delays_return(self):
        self.controller.wallpaper._running = True
        self.controller.game_active = {"name": "Doom", "slug": "doom", "pids": [99]}
        self.controller.config["wallpaper"]["grace_seconds"] = 111
        self.controller._poll_wallpaper()
        self.controller.game_active = {}
        self.controller._poll_wallpaper()
        self.assertEqual(self.controller.wallpaper.starts, 0)

    def test_manual_disable_quits(self):
        self.controller.wallpaper._running = True
        self.controller.config["wallpaper"]["enabled"] = False
        self.controller._poll_wallpaper()
        self.assertEqual(self.controller.wallpaper.stops, 1)
        self.assertEqual(self.controller.wallpaper.pauses, 0)

    def test_no_auto_pause_keeps_running_in_game(self):
        self.controller.wallpaper._running = True
        self.controller.config["wallpaper"]["auto_pause"] = False
        self.controller.game_active = {"name": "Doom", "slug": "doom", "pids": [99]}
        self.controller._poll_wallpaper()
        self.assertEqual(self.controller.wallpaper.pauses, 0)
        self.assertEqual(self.controller.wallpaper.stops, 0)

    def test_url_validation(self):
        ok, _message = self.controller.set_wallpaper_url("not a url")
        self.assertFalse(ok)
        ok, _message = self.controller.set_wallpaper_url(WALLPAPER_URL)
        self.assertTrue(ok)

    def test_spacing_strips_legacy_param(self):
        self.controller.config["wallpaper"]["enabled"] = False
        self.controller.config["wallpaper"]["url"] = (
            "https://meyavatar.meyempire.com/transcend?wallpaper=1"
        )
        ok, _message = self.controller.set_wallpaper_spacing(True)
        self.assertTrue(ok)
        self.assertEqual(
            self.controller.config["wallpaper"]["url"],
            "https://meyavatar.meyempire.com/transcend",
        )

    def test_spacing_leaves_plain_url_alone(self):
        self.controller.config["wallpaper"]["enabled"] = False
        self.controller.config["wallpaper"]["url"] = (
            "https://meyavatar.meyempire.com/transcend"
        )
        ok, _message = self.controller.set_wallpaper_spacing(False)
        self.assertTrue(ok)
        self.assertEqual(
            self.controller.config["wallpaper"]["url"],
            "https://meyavatar.meyempire.com/transcend",
        )


if __name__ == "__main__":
    unittest.main()
