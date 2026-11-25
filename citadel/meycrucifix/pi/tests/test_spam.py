import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from server import is_spam, parse_privmsg  # noqa: E402


class SpamFilterTests(unittest.TestCase):
    def test_observed_math_bold_campaign(self):
        message = "helleo 𝘨𝘦𝘵 𝘢𝘭𝘰𝘵 𝘰𝘧 𝘷𝘭𝘦𝘸𝘦𝘳𝘴 𝘗𝘶𝘴𝘩𝘍𝘺𝘱 . 𝘤𝘰𝘮"
        self.assertTrue(is_spam(message))

    def test_campaign_tokens(self):
        self.assertTrue(is_spam("helleo"))
        self.assertTrue(is_spam("vlewers"))
        self.assertTrue(is_spam("PushFyp"))

    def test_domain_is_caught(self):
        self.assertTrue(is_spam("PushFyp . com"))

    def test_fullwidth_and_accented(self):
        self.assertTrue(is_spam("ｖｉｅｗｅｒｓ"))
        self.assertTrue(is_spam("vïewers"))

    def test_lookalike_cyrillic(self):
        self.assertTrue(is_spam("vіewers"))  # Cyrillic і
        self.assertTrue(is_spam("viеwers"))  # Cyrillic е

    def test_math_bold_viewers(self):
        self.assertTrue(is_spam("𝘐 𝘩𝘢𝘷𝘦 𝘷𝘪𝘦𝘸𝘦𝘳𝘴"))

    def test_zero_width(self):
        self.assertTrue(is_spam("view\u200bers"))

    def test_normal_chat_is_not_spam(self):
        self.assertFalse(is_spam("hello everyone"))
        self.assertFalse(is_spam("what are you viewing?"))
        self.assertFalse(is_spam("this game looks great"))


class SpamParsingTests(unittest.TestCase):
    def test_tagged_privmsg_carries_id_and_room(self):
        line = (
            "@badge-info=;badges=;display-name=SpamBot;emotes=;id=abc-123;mod=0;"
            "room-id=1609983592;tmi-sent-ts=1;user-id=42; :spambot!spambot@"
            "spambot.tmi.twitch.tv PRIVMSG #meygodemperor :buy viewers at spam.com"
        )
        self.assertEqual(
            parse_privmsg(line),
            ("spambot", "buy viewers at spam.com", "abc-123", "1609983592"),
        )

    def test_untagged_privmsg(self):
        line = ":nick!nick@nick.tmi.twitch.tv PRIVMSG #chan :hello"
        self.assertEqual(parse_privmsg(line), ("nick", "hello", "", ""))

    def test_non_privmsg_is_ignored(self):
        self.assertIsNone(parse_privmsg("PING :tmi.twitch.tv"))
        self.assertIsNone(parse_privmsg(":tmi.twitch.tv CAP * ACK :twitch.tv/tags"))


if __name__ == "__main__":
    unittest.main()
