"""Offline checks for council chat relevance filtering."""
import unittest

from council_chat import _canned_answer, _relevant_facts, _reply_language


FACTS = {
    "SH.STA.BASS.ZS": {"title": "Доступ к санитарным услугам", "year": 2024, "value": 99.9, "unit": "%"},
    "IT.NET.USER.ZS": {"title": "Использование интернета", "year": 2024, "value": 85.0, "unit": "%"},
    "NY.GDP.PCAP.PP.KD": {"title": "ВВП на душу населения", "year": 2024, "value": 30000, "unit": "$"},
}

FACTS_EN = {
    "EG.ELC.ACCS.ZS": {"title": "Access to electricity (% of population)", "year": 2024, "value": 100.0, "unit": "%"},
    "SH.STA.BASS.ZS": {"title": "Population using at least basic sanitation services (% of population)",
                       "year": 2024, "value": 99.9, "unit": "%"},
    "NY.GDP.MKTP.CD": {"title": "GDP (current US$)", "year": 2024, "value": 1000000, "unit": "$"},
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


class BilingualFilterTests(unittest.TestCase):
    def test_russian_question_matches_english_title(self):
        self.assertEqual(list(_relevant_facts("санитарные услуги", FACTS_EN)),
                         ["SH.STA.BASS.ZS"])

    def test_gdp_russian_question(self):
        self.assertIn("NY.GDP.MKTP.CD", _relevant_facts("ВВП в долларах", FACTS_EN))

    def test_electricity_russian_question(self):
        self.assertIn("EG.ELC.ACCS.ZS", _relevant_facts("электричество", FACTS_EN))


if __name__ == "__main__":
    unittest.main()


class LanguageTests(unittest.TestCase):
    def test_country_language(self):
        self.assertEqual(_reply_language("ES"), "Spanish")
        self.assertEqual(_reply_language("FR"), "French")
        self.assertEqual(_reply_language("XX"), "English")
