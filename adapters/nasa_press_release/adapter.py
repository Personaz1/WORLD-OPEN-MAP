"""Curated claim from NASA press release 25-002; not a temperature measurement."""
import json

SOURCE_ID = "nasa_press_release"
EXPECTED = {
    "id": 799137,
    "date_gmt": "2025-01-10T16:01:30",
    "status": "publish",
    "type": "press-release",
    "link": "https://www.nasa.gov/news-release/temperatures-rising-nasa-confirms-2024-warmest-year-on-record/",
    "title": {
        "rendered": "Temperatures Rising: NASA Confirms 2024 Warmest Year on Record"
    }
}

def unique(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError("duplicate key")
        result[key] = value
    return result

def parse(raw):
    data = json.loads(raw.decode("utf-8"), object_pairs_hook=unique)
    if type(data) is not dict or type(data.get("id")) is not int or data != EXPECTED:
        raise ValueError("unexpected release metadata")
    yield dict(kind="news_claim", published_at=data["date_gmt"] + "Z",
               tags=[SOURCE_ID, "global-temperature"],
               payload=dict(publisher="NASA", language="en",
                            claim="NASA reported in January 2025 that 2024 was the warmest year in its global surface temperature record.",
                            claim_status="reported_by_publisher", release_id="25-002",
                            source_item_id=data["id"], publication_url=data["link"],
                            source_type="publisher_press_release", reference_year=2024))
