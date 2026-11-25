import signal
import unittest

from meycrucifix_tray.games import ProcessInfo
from meycrucifix_tray.perf import (
    KilledApp,
    PerfSnapshot,
    _kill_match,
    _relaunch_argv,
    clear_snapshot_file,
    classify,
    engage,
    is_protected,
    load_snapshot_file,
    restore,
    save_snapshot_file,
    unreopened_names,
)


def proc(pid, ppid, args):
    return ProcessInfo(pid=pid, ppid=ppid, args=args)


UID = 1000


def classify_own(processes, **kwargs):
    kwargs.setdefault("uid_of", lambda pid: UID)
    kwargs.setdefault("self_uid", UID)
    return classify(processes, **kwargs)


class PerfClassifyTests(unittest.TestCase):
    def test_spine_is_protected_everything_else_doomed(self):
        processes = [
            proc(1, 0, "/sbin/init"),
            proc(100, 1, "/usr/bin/steam"),
            proc(200, 100, "pressure-vessel Z:/PathOfExile_x64Steam.exe"),
            proc(300, 1, "/usr/lib/firefox/firefox"),
            proc(400, 1, "/usr/bin/gnome-shell"),
            proc(401, 1, "/usr/bin/mutter"),
            proc(402, 1, "/usr/bin/dbus-daemon --session"),
            proc(403, 1, "/usr/bin/pipewire"),
            proc(500, 1, "tmux new-session -c /mey"),
            proc(501, 500, "-zsh"),
            proc(502, 1, "/usr/bin/python3 run.py"),  # tray itself (self_pid)
            proc(503, 1, "npm exec @modelcontextprotocol/server-brave-search"),
        ]
        doomed = classify_own(processes, self_pid=502, game_pids={200})
        doomed_pids = {p.pid for p in doomed}
        for protected in (1, 100, 200, 400, 401, 402, 403, 502):
            self.assertNotIn(protected, doomed_pids, "pid %d must be protected" % protected)
        for gone in (300, 500, 501, 503):
            self.assertIn(gone, doomed_pids, "pid %d must be doomed" % gone)

    def test_lutris_tree_is_not_spine(self):
        processes = [
            proc(230347, 1, "bwrap --args 50 -- lutris lutris:rungame/graveyard-keeper-2"),
            proc(230459, 230347, "python3 /app/bin/lutris lutris:rungame/graveyard-keeper-2"),
        ]
        doomed = classify_own(processes, self_pid=999, game_pids={777})
        self.assertEqual({p.pid for p in doomed}, {230347, 230459})

    def test_terminals_shells_and_agent_have_no_relaunch(self):
        self.assertEqual(_relaunch_argv("-zsh", ("firefox", "brave")), ())
        self.assertEqual(_relaunch_argv("/bin/bash", ("firefox",)), ())
        self.assertEqual(_relaunch_argv("tmux new-session -c /mey", ("firefox",)), ())
        self.assertEqual(
            _relaunch_argv("npm exec @modelcontextprotocol/server-brave-search", ("brave",)),
            (),
        )
        self.assertEqual(
            _relaunch_argv("/usr/bin/python3 /home/u/opencode-agent", ("code",)), ()
        )

    def test_flatpak_browser_bwrap_is_killable_and_relaunchable(self):
        processes = [
            proc(500, 1, "bwrap --args 41 -- flatpak run org.mozilla.firefox"),
        ]
        doomed = classify_own(processes, self_pid=999, game_pids=set())
        self.assertEqual([p.pid for p in doomed], [500])
        self.assertEqual(
            _relaunch_argv(processes[0].args, ("firefox",)), ("firefox",)
        )

    def test_wrapper_relaunch_uses_real_binary(self):
        self.assertEqual(
            _relaunch_argv("/bin/bash /usr/bin/brave-browser-stable --x", ("brave",)),
            ("brave-browser-stable",),
        )

    def test_kernel_threads_and_empty_are_protected(self):
        self.assertTrue(is_protected("[kworker/0:1]", 9, 999, set(), set()))
        self.assertTrue(is_protected("", 50, 999, set(), set()))
        self.assertTrue(is_protected("/usr/bin/ffmpeg -i rtsp://x/screen", 60, 999, set(), set()))

    def test_extra_keep_is_honoured(self):
        processes = [proc(700, 1, "/usr/bin/keepme --work")]
        doomed = classify_own(processes, self_pid=999, game_pids=set(), extra_keep=("keepme",))
        self.assertEqual(doomed, [])

    def test_tray_itself_is_protected(self):
        processes = [proc(999, 1, "/usr/bin/python3 run.py")]
        doomed = classify_own(processes, self_pid=999, game_pids=set())
        self.assertEqual(doomed, [])

    def test_other_uids_are_untouched(self):
        processes = [proc(300, 1, "/usr/lib/firefox/firefox")]
        doomed = classify(
            processes, 999, set(), uid_of=lambda pid: 0, self_uid=UID
        )
        self.assertEqual(doomed, [])

    def test_kill_match_avoids_substring_false_positives(self):
        self.assertIsNone(_kill_match("npm exec @modelcontextprotocol/server-brave-search", ("brave",)))
        self.assertIsNone(_kill_match("knowledge-worker --tasks", ("edge",)))
        self.assertEqual(_kill_match("/opt/brave.com/brave/brave --type=renderer", ("brave",)), "brave")
        self.assertEqual(
            _kill_match("/bin/bash /usr/bin/brave-browser-stable --foo", ("brave",)), "brave"
        )
        self.assertEqual(
            _kill_match("/opt/brave.com/brave/chrome_crashpad_handler --x", ("chrome",)), "chrome"
        )
        self.assertEqual(
            _kill_match("bwrap --args 41 -- flatpak run org.mozilla.firefox", ("firefox",)),
            "firefox",
        )


class PerfEngageRestoreTests(unittest.TestCase):
    def test_engage_term_kill_and_restore(self):
        signals = []

        def fake_kill(pid, sig):
            signals.append((pid, sig))
            if sig == 0 and pid == 302:
                raise ProcessLookupError()  # exited after TERM — ideal

        processes = [
            proc(300, 1, "/usr/lib/firefox/firefox"),
            proc(301, 1, "/usr/bin/spotify"),
            proc(302, 1, "/usr/bin/discord"),
            proc(303, 1, "-zsh"),
        ]
        snapshot = engage(
            processes,
            self_pid=999,
            game_pids=set(),
            kill_func=fake_kill,
            term_wait=0.0,
            sleep_func=lambda _s: None,
            uid_of=lambda pid: UID,
            self_uid=UID,
        )
        termed = {s[0] for s in signals if s[1] == signal.SIGTERM}
        self.assertEqual(termed, {300, 301, 302, 303})
        # 302 already exited after TERM (probe raised): no KILL needed.
        self.assertIn((300, signal.SIGKILL), signals)
        self.assertIn((301, signal.SIGKILL), signals)
        self.assertNotIn((302, signal.SIGKILL), signals)
        # Shells die without a relaunch entry; apps come back.
        relaunches = sorted(tuple(app.relaunch) for app in snapshot.killed)
        self.assertEqual(relaunches, [("discord",), ("firefox",), ("spotify",)])

        launched = []
        result = restore(
            snapshot,
            popen_func=lambda argv: launched.append(tuple(argv)) or object(),
        )
        self.assertEqual(result, {"relaunched": 3})
        self.assertIn(("firefox",), launched)

    def test_wrapper_relaunch_dedupes(self):
        def fake_kill(pid, sig):
            if sig == 0:
                raise ProcessLookupError()

        processes = [
            proc(400, 1, "/bin/bash /usr/bin/brave-browser-stable --disable-features=X"),
            proc(401, 400, "/opt/brave.com/brave/brave --type=renderer"),
        ]
        snapshot = engage(
            processes,
            self_pid=999,
            game_pids=set(),
            kill_list=("brave",),
            kill_func=fake_kill,
            term_wait=0.0,
            sleep_func=lambda _s: None,
            uid_of=lambda pid: UID,
            self_uid=UID,
        )
        relaunches = [tuple(app.relaunch) for app in snapshot.killed]
        self.assertNotIn(("bash",), relaunches)
        self.assertEqual(relaunches, [("brave-browser-stable",)])

    def test_engage_never_raises_and_restore_empty(self):
        def boom(_pid, _sig):
            raise PermissionError()

        snapshot = engage([proc(300, 1, "/x")], self_pid=999, kill_func=boom,
                          uid_of=lambda pid: UID, self_uid=UID)
        self.assertEqual(snapshot, PerfSnapshot(killed=(), started=snapshot.started))
        self.assertEqual(restore(None), {"relaunched": 0})
        self.assertEqual(
            restore(PerfSnapshot(killed=(KilledApp("x", ("x",)),)), kill_func=boom,
                    popen_func=lambda argv: (_ for _ in ()).throw(OSError())),
            {"relaunched": 0},
        )

    def test_snapshot_file_round_trip_and_unreopened(self):
        import tempfile

        snapshot = PerfSnapshot(
            killed=(KilledApp(name="firefox", relaunch=("firefox",)),),
            started=1.0,
        )
        with tempfile.TemporaryDirectory() as tmp:
            path = tmp + "/poe-boost.json"
            save_snapshot_file(snapshot, path)
            loaded = load_snapshot_file(path)
            self.assertIsNotNone(loaded)
            assert loaded is not None
            self.assertEqual(loaded.killed[0].relaunch, ("firefox",))
            self.assertEqual(unreopened_names(loaded), ["firefox"])
            self.assertEqual(unreopened_names(None), [])
            self.assertIsNone(load_snapshot_file(tmp + "/missing.json"))
            clear_snapshot_file(path)
            self.assertIsNone(load_snapshot_file(path))


if __name__ == "__main__":
    unittest.main()
