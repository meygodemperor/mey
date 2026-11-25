import unittest
from unittest.mock import Mock, patch

from meycrucifix_tray.controller import Controller
from meycrucifix_tray.twitch import SCOPES, TwitchClient


class TwitchModerationTests(unittest.TestCase):
    def setUp(self):
        self.client = TwitchClient(
            "client-id", "client-secret", {"access_token": "token"}, lambda tokens: None
        )
        self.calls = []
        self.client._helix = lambda method, path: self.calls.append((method, path)) or {}

    def test_delete_scope_is_requested(self):
        self.assertIn("moderator:manage:chat_messages", SCOPES)

    def test_delete_chat_message_path(self):
        self.client.delete_chat_message("1609983592", "1609983592", "abc-123")
        self.assertEqual(self.calls[0][0], "DELETE")
        path = self.calls[0][1]
        self.assertIn("broadcaster_id=1609983592", path)
        self.assertIn("moderator_id=1609983592", path)
        self.assertIn("message_id=abc-123", path)

    def test_scopes_normalized(self):
        self.client.tokens["scopes"] = "one two"
        self.assertEqual(self.client.scopes, ["one", "two"])
        self.client.tokens["scopes"] = ["one"]
        self.assertEqual(self.client.scopes, ["one"])


class SpamControllerTests(unittest.TestCase):
    def setUp(self):
        self._debug = patch("meycrucifix_tray.controller.debug")
        self._debug.start()
        self.addCleanup(self._debug.stop)
        self.controller = Controller(assets_dir="")
        self.controller.twitch_connected = lambda: True
        self.controller.twitch_user_id = lambda: "1609983592"
        self.controller.twitch_can_delete = lambda: True
        self.controller._notify = lambda *args, **kwargs: None
        self.controller.twitch = Mock()

    def test_spam_is_deleted_with_broadcaster_and_moderator(self):
        self.controller._delete_spam({"id": "abc-123", "room_id": "1609983592", "nick": "bot"})
        self.controller.twitch.delete_chat_message.assert_called_once_with(
            "1609983592", "1609983592", "abc-123"
        )

    def test_missing_scope_does_not_call_twitch(self):
        self.controller.twitch_can_delete = lambda: False
        self.controller._delete_spam({"id": "abc-123", "room_id": "1609983592", "nick": "bot"})
        self.controller.twitch.delete_chat_message.assert_not_called()
        self.assertTrue(self.controller._spam_notified)


if __name__ == "__main__":
    unittest.main()
