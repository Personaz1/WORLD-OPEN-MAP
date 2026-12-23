"""Offline checks for the research draft grounding gate."""
import unittest

from grounding import grounding_warnings


OBSERVATIONS = [
    {"year": 2022, "value": 4.294, "unit": "на 1 000 жителей"},
    {"year": 2023, "value": 4.457, "unit": "на 1 000 жителей"},
]


class GroundingTests(unittest.TestCase):
    def test_numbers_from_data_pass(self):
        self.assertEqual(grounding_warnings("В 2022 году — 4,29 врача на 1 000 жителей.", OBSERVATIONS), [])

    def test_invented_number_flagged(self):
        warnings = grounding_warnings("В 2022 году — 9.99 врача на 1 000 жителей.", OBSERVATIONS)
        self.assertTrue(any("9.99" in w for w in warnings))

    def test_unknown_year_flagged(self):
        warnings = grounding_warnings("В 1999 году — 4,29 врача.", OBSERVATIONS)
        self.assertTrue(any("1999" in w for w in warnings))

    def test_topic_numbers_allowed(self):
        topic = "Вакцинация детей 12–23 месяцев от кори"
        self.assertEqual(grounding_warnings("Дети 12–23 месяца.", [], topic=topic), [])

    def test_empty_text_passes(self):
        self.assertEqual(grounding_warnings("", OBSERVATIONS), [])


if __name__ == "__main__":
    unittest.main()
