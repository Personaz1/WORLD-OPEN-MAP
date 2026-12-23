"""Strict five-field parser for the independently reviewed 2024-06469 notice."""
import json

SOURCE_ID = "us_federal_register_notice"
EXPECTED = {
    "document_number": "2024-06469",
    "publication_date": "2024-03-29",
    "title": "Revisions to OMB's Statistical Policy Directive No. 15: Standards for Maintaining, Collecting, and Presenting Federal Data on Race and Ethnicity",
    "type": "Notice",
    "pdf_url": "https://www.govinfo.gov/content/pkg/FR-2024-03-29/pdf/2024-06469.pdf"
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
    if data != EXPECTED:
        raise ValueError("metadata differs from reviewed GovInfo edition")
    yield dict(kind="official_document", published_at=None, tags=[SOURCE_ID, "statistical-standards"],
               payload=dict(publisher="Office of Management and Budget",
                            document_id=data["document_number"], title=data["title"], language="en",
                            published_date=data["publication_date"], document_type=data["type"],
                            official_edition_url=data["pdf_url"],
                            acquisition_source="FederalRegister.gov API (unofficial rendition)",
                            source_jurisdiction="US"))
