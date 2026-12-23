"""Offline checks for council chat relevance filtering."""
import unittest

from council_chat import _canned_answer, _relevant_facts


FACTS = {
    "SH.STA.BASS.ZS": {"title": "Доступ к санитарным услугам", "year": 2024, "value": 99.9, "unit": "%"},
    "IT.NET.USER.ZS": {"title": "Использование интернета", "year": 2024, "value": 85.0, "unit": "%"},
    "NY.GDP.PCAP.PP.KD": {"title": "ВВП на душу населения", "year": 2024, "value": 30000, "unit": "$"},
}


class ChatFilterTests(unittest.TestCase):
    def test_relevant_facts_selected(self):
        got = _relevant_facts("Что с санитарными услугами и доступом?", FACTS)
        self.assertEqual(list(got), ["SH.STA.BASS.ZS"])

    def test_nonsense_question_gives_empty(self):
        self.assertEqual(_relevant_facts("здарова", FACTS), {})

    def test_numbers_only_gives_empty(self):
        self.assertEqual(_relevant_facts("99.9%", FACTS), {})

    def test_gdp_question_selects_gdp(self):
        self.assertIn("NY.GDP.PCAP.PP.KD", _relevant_facts("ВВП на душу населения?", FACTS))

    def test_canned_answer_follows_question_language(self):
        self.assertIn("нет", _canned_answer("а что с санитарными?"))
        self.assertIn("have data", _canned_answer("what about sanitation?"))


if __name__ == "__main__":
    unittest.main()
