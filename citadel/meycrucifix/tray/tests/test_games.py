import os
import sqlite3
import tempfile
import unittest
from unittest.mock import patch

from meycrucifix_tray.controller import Controller
from meycrucifix_tray.games import (
    POE_GAME,
    BattleNetWatcher,
    DetectedGame,
    LutrisGame,
    LutrisWatcher,
    ProcessInfo,
    SteamWatcher,
    detect_battlenet,
    detect_lutris_game,
    detect_steam_poe,
    format_game_name,
    is_poe_game,
    normalize_game_name,
    pick_twitch_game,
    read_lutris_games,
)


GAME = LutrisGame(
    id=3,
    name="Graveyard Keeper 2",
    slug="graveyard-keeper-2",
    directory="/home/annekin/Games/graveyard-keeper-2",
    executable="/home/annekin/Games/graveyard-keeper-2/drive_c/game/GraveyardKeeper2.exe",
    runner="wine",
)


class LutrisPureTests(unittest.TestCase):
    def test_name_formatting(self):
        self.assertEqual(format_game_name("GRAVEYARD KEEPER 2"), "Graveyard Keeper 2")
        self.assertEqual(format_game_name("Graveyard Keeper 2"), "Graveyard Keeper 2")
        self.assertEqual(format_game_name("  DOOM Eternal™  "), "DOOM Eternal")

    def test_roman_and_arabic_match(self):
        self.assertEqual(normalize_game_name("Graveyard Keeper II"), "graveyard keeper 2")
        self.assertEqual(normalize_game_name("Graveyard Keeper 2"), "graveyard keeper 2")
        self.assertNotEqual(normalize_game_name("I Am Fish"), normalize_game_name("1 Am Fish"))

    def test_twitch_category_match(self):
        results = [
            {"id": "497585", "name": "Graveyard Keeper"},
            {"id": "2106755390", "name": "Graveyard Keeper II"},
        ]
        self.assertEqual(pick_twitch_game(results, "Graveyard Keeper 2")["id"], "2106755390")
        self.assertIsNone(pick_twitch_game(results, "A Different Game"))

    def test_detect_explicit_lutris_slug(self):
        processes = [
            ProcessInfo(10, 1, "bwrap --args 47 -- lutris lutris:rungame/graveyard-keeper-2"),
            ProcessInfo(11, 10, "python3 /app/bin/lutris lutris:rungame/graveyard-keeper-2"),
            ProcessInfo(12, 11, "wine .../drive_c/game/GraveyardKeeper2.exe"),
        ]
        detected = detect_lutris_game(processes, [GAME])
        self.assertEqual(detected.game, GAME)
        self.assertEqual(detected.pids, (12,))

    def test_stale_launcher_is_not_a_running_game(self):
        stale = ProcessInfo(10, 1, "bwrap --args 47 -- lutris lutris:rungame/graveyard-keeper-2")
        live = [
            ProcessInfo(20, 1, "bwrap --args 47 -- lutris lutris:rungame/graveyard-keeper-2"),
            ProcessInfo(21, 20, "python3 /app/bin/lutris lutris:rungame/graveyard-keeper-2"),
            ProcessInfo(
                22,
                21,
                "python3 /app/share/lutris/bin/lutris-wrapper Graveyard Keeper 2 0 0 "
                "gamemoderun /home/annekin/Games/graveyard-keeper-2/drive_c/game/GraveyardKeeper2.exe",
            ),
        ]
        detected = detect_lutris_game([stale, *live], [GAME])
        self.assertIsNotNone(detected)
        self.assertEqual(detected.pids, (22,))
        self.assertNotIn(10, detected.pids)
        # Once the live tree is gone the stale launcher must not hold the game open.
        self.assertIsNone(detect_lutris_game([stale], [GAME]))

    def test_ignore_a_shell_mention(self):
        processes = [ProcessInfo(10, 1, "grep lutris:rungame/graveyard-keeper-2 some-file")]
        self.assertIsNone(detect_lutris_game(processes, [GAME]))

    def test_ignore_a_bare_executable_grep(self):
        processes = [ProcessInfo(10, 1, "grep GraveyardKeeper2.exe")]
        self.assertIsNone(detect_lutris_game(processes, [GAME]))

    def test_detect_wine_executable(self):
        processes = [ProcessInfo(12, 1, "wine .../drive_c/game/GraveyardKeeper2.exe")]
        detected = detect_lutris_game(processes, [GAME])
        self.assertEqual(detected.game, GAME)
        self.assertEqual(detected.pids, (12,))

    def test_pid_alive(self):
        self.assertTrue(LutrisWatcher.pid_alive(os.getpid()))
        self.assertFalse(LutrisWatcher.pid_alive(0))

    def test_read_lutris_db(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "pga.db")
            con = sqlite3.connect(path)
            con.execute(
                "CREATE TABLE games (id INTEGER, name TEXT, slug TEXT, directory TEXT, "
                "executable TEXT, runner TEXT)"
            )
            con.execute(
                "INSERT INTO games VALUES (3, 'Graveyard Keeper 2', 'graveyard-keeper-2', "
                "'/games/gk2', '/games/gk2/GraveyardKeeper2.exe', 'wine')"
            )
            con.commit()
            con.close()
            games = read_lutris_games(path)
            self.assertEqual(len(games), 1)
            self.assertEqual(games[0].name, "Graveyard Keeper 2")
            self.assertEqual(games[0].slug, "graveyard-keeper-2")


class GameControllerTests(unittest.TestCase):
    def setUp(self):
        # Keep the live tray debug log out of the test run.
        self._debug_patch = patch("meycrucifix_tray.controller.debug")
        self._debug_patch.start()
        self.addCleanup(self._debug_patch.stop)

        self.controller = Controller(assets_dir="")
        self.controller.twitch_connected = lambda: True
        self.controller._notify = lambda *args, **kwargs: None
        self.controller.game_active = {}
        self.controller.game_restore = {}
        self.controller._game_busy = True
        # Live `ps` scans must not leak into unit tests: PoE may really be
        # running on this laptop while the suite executes.
        class NoSteam:
            enabled = True

            def detect(self):
                return None

            @staticmethod
            def pid_alive(_pid):
                return False

        self.controller.steam_watcher = NoSteam()
        self.saved = []
        self.controller.twitch_save_channel = (
            lambda title, game_id, *args, **kwargs: self.saved.append((title, game_id))
        )

    def test_enter_saves_snapshot_and_switches(self):
        self.controller.twitch_channel = lambda: {
            "title": "MeyAvatar Stream Setup",
            "game_id": "509658",
            "game_name": "Just Chatting",
        }
        self.controller.twitch_search_games = lambda _name: [
            {"id": "2106755390", "name": "Graveyard Keeper II"}
        ]
        self.controller.twitch_search = lambda _name: []
        with patch("meycrucifix_tray.controller.config_mod.save"):
            self.controller._enter_game(DetectedGame(GAME, (123,)))

        self.assertEqual(self.saved, [("Playing Graveyard Keeper 2", "2106755390")])
        self.assertEqual(self.controller.game_restore["title"], "MeyAvatar Stream Setup")
        self.assertEqual(self.controller.game_restore["game_id"], "509658")
        self.assertEqual(self.controller.game_active["name"], "Graveyard Keeper 2")
        self.assertEqual(self.controller.game_active["category_name"], "Graveyard Keeper II")
        self.assertEqual(self.controller.game_active["pids"], [123])
        self.assertFalse(self.controller._game_busy)

    def test_poll_keeps_game_while_a_pid_is_alive(self):
        class Watcher:
            enabled = True

            def detect(self):
                return DetectedGame(GAME, (123,))

            @staticmethod
            def pid_alive(_pid):
                return True

        self.controller.game_watcher = Watcher()
        self.controller.game_active = {"slug": GAME.slug, "pids": [123]}
        self.controller.game_restore = {"title": "Old", "game_id": "509658"}
        self.controller._game_busy = False
        self.controller._game_retry_at = 0
        with patch("meycrucifix_tray.controller.threading.Thread") as thread_cls:
            self.controller._poll_game(0)
        thread_cls.assert_not_called()
        self.assertEqual(self.controller.game_active["pids"], [123])

    def test_poll_restores_when_matched_pids_die(self):
        class Watcher:
            enabled = True

            def detect(self):
                return None

            @staticmethod
            def pid_alive(_pid):
                return False

        self.controller.game_watcher = Watcher()
        self.controller.game_active = {"slug": GAME.slug, "pids": [99999]}
        self.controller.game_restore = {"title": "Old", "game_id": "509658"}
        self.controller._game_busy = False
        self.controller._game_retry_at = 0
        with patch("meycrucifix_tray.controller.threading.Thread") as thread_cls:
            self.controller._poll_game(0)
        thread_cls.assert_called_once()
        self.assertEqual(thread_cls.call_args.kwargs.get("target"), self.controller._leave_game)
        self.assertTrue(self.controller._game_busy)

    def test_leave_restores_saved_channel(self):
        self.controller.game_active = {
            "name": "Graveyard Keeper 2",
            "slug": "graveyard-keeper-2",
            "pids": [123],
        }
        self.controller.game_restore = {
            "title": "MeyAvatar Stream Setup",
            "game_id": "509658",
            "game_name": "Just Chatting",
        }
        with patch("meycrucifix_tray.controller.config_mod.save"):
            self.controller._leave_game()

        self.assertEqual(self.saved, [("MeyAvatar Stream Setup", "509658")])
        self.assertEqual(self.controller.game_active, {})
        self.assertEqual(self.controller.game_restore, {})
        self.assertFalse(self.controller._game_busy)


class SteamPoeTests(unittest.TestCase):
    def test_game_exe_is_detected(self):
        processes = [
            ProcessInfo(10, 1, "/usr/bin/steam"),
            ProcessInfo(20, 10, "pressure-vessel ... Z:/home/.../PathOfExile_x64Steam.exe"),
        ]
        detected = detect_steam_poe(processes)
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertEqual(detected.game, POE_GAME)
        self.assertEqual(detected.pids, (20,))
        self.assertTrue(is_poe_game(detected.game))

    def test_backslash_windows_path_is_detected(self):
        processes = [
            ProcessInfo(30, 1, r"C:\Program Files\Path of Exile\PathOfExile_x64Steam.exe"),
        ]
        detected = detect_steam_poe(processes)
        self.assertIsNotNone(detected)

    def test_launcher_tree_is_detected_while_starting(self):
        # First launch sits in the launcher for minutes: the live reaper
        # tree counts even before the game binary spawns.
        processes = [
            ProcessInfo(10, 1, "/usr/bin/steam"),
            ProcessInfo(20, 10, "reaper SteamLaunch AppId=238960 -- proton waitforexitandrun PathOfExileSteam.exe"),
            ProcessInfo(21, 20, "srt-bwrap -- proton waitforexitandrun /x/Path of Exile/PathOfExileSteam.exe"),
            ProcessInfo(22, 21, "python3 .../proton waitforexitandrun /x/Path of Exile/PathOfExileSteam.exe"),
            ProcessInfo(23, 22, r"S:\steamapps\common\Path of Exile\PathOfExileSteam.exe --nopatch"),
        ]
        detected = detect_steam_poe(processes)
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertEqual(detected.game, POE_GAME)
        self.assertIn(20, detected.pids)  # reaper outlives the whole tree
        self.assertIn(23, detected.pids)  # leaf kept via launcherish parent

    def test_stale_lone_launcher_is_not_a_game(self):
        processes = [
            ProcessInfo(10, 1, "/usr/bin/steam"),
            ProcessInfo(11, 1, ".../steamapps/common/Path of Exile/PathOfExileSteam.exe"),
        ]
        self.assertIsNone(detect_steam_poe(processes))

    def test_launcher_alone_is_not_a_game(self):
        processes = [
            ProcessInfo(10, 1, "/usr/bin/steam"),
            ProcessInfo(11, 10, ".../steamapps/common/Path of Exile/PathOfExileSteam.exe"),
            ProcessInfo(12, 1, "steam steam://rungameid/238960"),
        ]
        self.assertIsNone(detect_steam_poe(processes))

    def test_grep_does_not_match(self):
        processes = [ProcessInfo(10, 1, "grep PathOfExile_x64Steam.exe")]
        self.assertIsNone(detect_steam_poe(processes))

    def test_plain_steam_is_not_a_game(self):
        processes = [ProcessInfo(10, 1, "/usr/bin/steam --silent")]
        self.assertIsNone(detect_steam_poe(processes))

    def test_lutris_game_is_not_poe(self):
        self.assertFalse(is_poe_game(GAME))
        self.assertTrue(is_poe_game(POE_GAME))

    def test_steam_watcher_disabled(self):
        watcher = SteamWatcher(enabled=False)
        with patch.object(SteamWatcher, "processes", return_value=[]):
            self.assertIsNone(watcher.detect())

    def test_launcher_only_match_is_unverified(self):
        processes = [
            ProcessInfo(10, 1, "/usr/bin/steam"),
            ProcessInfo(20, 10, "reaper SteamLaunch AppId=238960 -- proton waitforexitandrun PathOfExileSteam.exe"),
            ProcessInfo(21, 20, "srt-bwrap -- proton waitforexitandrun /x/Path of Exile/PathOfExileSteam.exe"),
        ]
        detected = detect_steam_poe(processes)
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertFalse(detected.verified)

    def test_game_exe_match_is_verified(self):
        processes = [
            ProcessInfo(10, 1, "/usr/bin/steam"),
            ProcessInfo(20, 10, "pressure-vessel ... Z:/home/.../PathOfExile_x64Steam.exe"),
        ]
        detected = detect_steam_poe(processes)
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertTrue(detected.verified)

    def test_lutris_exe_match_is_verified(self):
        processes = [
            ProcessInfo(12, 1, "wine .../drive_c/game/GraveyardKeeper2.exe"),
        ]
        detected = detect_lutris_game(processes, [GAME])
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertTrue(detected.verified)


class BattleNetTests(unittest.TestCase):
    def test_sc2_game_exe_is_detected(self):
        processes = [
            ProcessInfo(10, 1, "/opt/battlenet/Battle.net.exe"),
            ProcessInfo(20, 10, "pressure-vessel ... Z:/home/.../StarCraft II/Versions/Base123/SC2_x64.exe"),
        ]
        detected = detect_battlenet(processes)
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertEqual(detected.game.slug, "starcraft-ii")
        self.assertEqual(detected.game.name, "StarCraft II")
        self.assertEqual(detected.pids, (20,))
        self.assertTrue(detected.verified)
        self.assertFalse(is_poe_game(detected.game))

    def test_backslash_windows_path_is_detected(self):
        processes = [
            ProcessInfo(30, 1, r"C:\Program Files (x86)\StarCraft II\Versions\Base123\SC2_x64.exe"),
        ]
        detected = detect_battlenet(processes)
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertEqual(detected.game.slug, "starcraft-ii")

    def test_launcher_only_is_not_a_game(self):
        processes = [
            ProcessInfo(10, 1, "/opt/Battle.net/Battle.net.exe"),
            ProcessInfo(11, 10, "Agent.exe --update"),
            ProcessInfo(12, 1, "Battle.net Launcher.exe"),
        ]
        self.assertIsNone(detect_battlenet(processes))

    def test_grep_does_not_match(self):
        processes = [ProcessInfo(10, 1, "grep SC2_x64.exe")]
        self.assertIsNone(detect_battlenet(processes))

    def test_other_blizzard_games_are_detected(self):
        cases = [
            ("wine .../World of Warcraft/Wow.exe", "world-of-warcraft"),
            ("proton .../Overwatch/Overwatch.exe", "overwatch-2"),
            (r"S:\Diablo IV\Diablo IV.exe", "diablo-iv"),
            ("wine .../drive_c/Hearthstone.exe", "hearthstone"),
        ]
        for args, slug in cases:
            with self.subTest(args=args):
                detected = detect_battlenet([ProcessInfo(20, 1, args)])
                self.assertIsNotNone(detected)
                assert detected is not None
                self.assertEqual(detected.game.slug, slug)
                self.assertTrue(detected.verified)

    def test_watcher_disabled(self):
        watcher = BattleNetWatcher(enabled=False)
        with patch.object(BattleNetWatcher, "processes", return_value=[]):
            self.assertIsNone(watcher.detect())

    def test_watcher_detects_sc2(self):
        watcher = BattleNetWatcher(enabled=True)
        processes = [ProcessInfo(20, 10, "pressure-vessel .../SC2_x64.exe")]
        with patch.object(BattleNetWatcher, "processes", return_value=processes):
            detected = watcher.detect()
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertEqual(detected.game.slug, "starcraft-ii")


class StaleLauncherTests(unittest.TestCase):
    """A hung launch must not pin the game state (title, boost, wallpaper)."""

    def setUp(self):
        self._debug_patch = patch("meycrucifix_tray.controller.debug")
        self._debug_patch.start()
        self.addCleanup(self._debug_patch.stop)

        self.controller = Controller(assets_dir="")
        self.controller.twitch_connected = lambda: True
        self.controller._notify = lambda *args, **kwargs: None
        self.controller.game_active = {}
        self.controller.game_restore = {}
        self.controller._game_busy = False
        self.controller._game_retry_at = 0
        self.controller._pid_alive = lambda _pid: True

        class NoSteam:
            enabled = True

            def detect(self):
                return None

            @staticmethod
            def pid_alive(_pid):
                return False

        self.controller.steam_watcher = NoSteam()

    def _launcher_watcher(self, pids=(111,)):
        class Watcher:
            enabled = True

            def detect(self):
                return DetectedGame(POE_GAME, pids, verified=False)

            @staticmethod
            def pid_alive(_pid):
                return True

        return Watcher()

    def test_fresh_launcher_arms_timer_without_leaving(self):
        self.controller.game_watcher = self._launcher_watcher()
        self.controller.game_active = {"slug": POE_GAME.slug, "pids": [111]}
        self.controller.game_restore = {"title": "Old", "game_id": "509658"}
        self.assertIsNone(self.controller._game_unverified_since)
        with patch("meycrucifix_tray.controller.threading.Thread") as thread_cls:
            self.controller._poll_game(0)
        thread_cls.assert_not_called()
        self.assertIsNotNone(self.controller._game_unverified_since)

    def test_stale_launcher_forces_leave_and_ignores_pids(self):
        self.controller.game_watcher = self._launcher_watcher()
        self.controller.game_active = {"slug": POE_GAME.slug, "pids": [111]}
        self.controller.game_restore = {"title": "Old", "game_id": "509658"}
        self.controller._game_unverified_since = 0.0
        with patch("meycrucifix_tray.controller.threading.Thread") as thread_cls:
            self.controller._poll_game(0)
        thread_cls.assert_called_once()
        self.assertEqual(thread_cls.call_args.kwargs.get("target"), self.controller._leave_game)
        self.assertIn(111, self.controller._game_stale_ignore)
        self.assertIsNone(self.controller._game_unverified_since)

    def test_ignored_tree_stays_suppressed(self):
        self.controller.game_watcher = self._launcher_watcher()
        self.controller._game_stale_ignore = {111: 9999999999.0}
        self.assertIsNone(self.controller._detect_game())

    def test_real_game_is_never_suppressed(self):
        class Watcher:
            enabled = True

            def detect(self):
                return DetectedGame(POE_GAME, (111, 222), verified=True)

            @staticmethod
            def pid_alive(_pid):
                return True

        self.controller.game_watcher = Watcher()
        self.controller._game_stale_ignore = {111: 9999999999.0}
        detected = self.controller._detect_game()
        self.assertIsNotNone(detected)
        assert detected is not None
        self.assertEqual(detected.pids, (111, 222))

    def test_twitch_category_matches_path_of_exile(self):
        results = [{"id": "29307", "name": "Path of Exile"}]
        self.assertEqual(pick_twitch_game(results, "Path of Exile")["id"], "29307")


class PoeBoostControllerTests(unittest.TestCase):
    def setUp(self):
        self._debug_patch = patch("meycrucifix_tray.controller.debug")
        self._debug_patch.start()
        self.addCleanup(self._debug_patch.stop)

        self.controller = Controller(assets_dir="")
        self.controller.twitch_connected = lambda: True
        self.controller._notify = lambda *args, **kwargs: None
        self.controller.game_active = {}
        self.controller.game_restore = {}
        self.controller.perf_snapshot = None
        self.controller._game_busy = True
        # Live `ps` scans must not leak into unit tests.
        class NoSteam:
            enabled = True

            def detect(self):
                return None

            @staticmethod
            def pid_alive(_pid):
                return False

        self.controller.steam_watcher = NoSteam()
        self.saved = []
        self.controller.twitch_save_channel = (
            lambda title, game_id, *args, **kwargs: self.saved.append((title, game_id))
        )

    def test_poe_enter_engages_boost(self):
        self.controller.twitch_channel = lambda: {
            "title": "Old",
            "game_id": "509658",
            "game_name": "Just Chatting",
        }
        self.controller.twitch_search_games = lambda _name: [{"id": "29307", "name": "Path of Exile"}]
        self.controller.twitch_search = lambda _name: []
        engaged = []
        with (
            patch("meycrucifix_tray.controller.config_mod.save"),
            patch("meycrucifix_tray.controller.perf_mod.engage") as engage,
            patch("meycrucifix_tray.controller.perf_mod.restore") as restore,
            patch("meycrucifix_tray.controller.perf_mod.save_snapshot_file"),
            patch("meycrucifix_tray.controller.perf_mod.clear_snapshot_file"),
        ):
            from meycrucifix_tray.perf import PerfSnapshot

            engage.return_value = PerfSnapshot(killed=())
            self.controller._enter_game(DetectedGame(POE_GAME, (99999,)))
            engaged = engage.call_args
            # Leave restores the boost and the channel.
            self.controller._game_busy = True
            self.controller._leave_game()
        self.assertIsNotNone(engaged)
        self.assertEqual(self.saved[0][0], "Playing Path of Exile")
        restore.assert_called_once()
        self.assertIsNone(self.controller.perf_snapshot)

    def test_lutris_enter_does_not_engage_boost(self):
        self.controller.twitch_channel = lambda: {
            "title": "Old",
            "game_id": "509658",
            "game_name": "Just Chatting",
        }
        self.controller.twitch_search_games = lambda _name: []
        self.controller.twitch_search = lambda _name: []
        with (
            patch("meycrucifix_tray.controller.config_mod.save"),
            patch("meycrucifix_tray.controller.perf_mod.engage") as engage,
        ):
            self.controller._enter_game(DetectedGame(GAME, (123,)))
        engage.assert_not_called()
        self.assertIsNone(self.controller.perf_snapshot)

    def test_poe_unverified_does_not_engage_boost(self):
        self.controller.twitch_channel = lambda: {
            "title": "Old",
            "game_id": "509658",
            "game_name": "Just Chatting",
        }
        self.controller.twitch_search_games = lambda _name: [{"id": "29307", "name": "Path of Exile"}]
        self.controller.twitch_search = lambda _name: []
        with (
            patch("meycrucifix_tray.controller.config_mod.save"),
            patch("meycrucifix_tray.controller.perf_mod.engage") as engage,
            patch("meycrucifix_tray.controller.perf_mod.save_snapshot_file"),
            patch("meycrucifix_tray.controller.perf_mod.clear_snapshot_file"),
        ):
            self.controller._enter_game(DetectedGame(POE_GAME, (99999,), verified=False))
        engage.assert_not_called()
        self.assertIsNone(self.controller.perf_snapshot)

    def test_leave_restores_boost_without_twitch(self):
        from meycrucifix_tray.perf import PerfSnapshot

        self.controller.twitch_connected = lambda: False
        self.controller.game_active = {"slug": POE_GAME.slug, "pids": [99999]}
        self.controller.game_restore = {"title": "Old", "game_id": "509658"}
        self.controller.perf_snapshot = PerfSnapshot(killed=())
        self.controller._game_busy = True
        with (
            patch("meycrucifix_tray.controller.config_mod.save"),
            patch("meycrucifix_tray.controller.perf_mod.restore") as restore,
            patch("meycrucifix_tray.controller.perf_mod.clear_snapshot_file"),
        ):
            self.controller._leave_game()
        restore.assert_called_once()
        self.assertIsNone(self.controller.perf_snapshot)


if __name__ == "__main__":
    unittest.main()
