-- Civilization OS canonical storage prototype (SQLite, offline).
-- All timestamps use UTC ISO 8601; validity periods are half-open [start,end).
PRAGMA foreign_keys = ON;

CREATE TABLE entity (
    id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('state','territory','city','organization','region','grid_cell','other'))
);
CREATE TABLE entity_identifier (
    entity_id TEXT NOT NULL REFERENCES entity(id),
    namespace TEXT NOT NULL,
    external_id TEXT NOT NULL,
    valid_from TEXT NOT NULL,
    valid_to TEXT,
    CHECK (valid_to IS NULL OR valid_from < valid_to),
    PRIMARY KEY (entity_id, namespace, external_id, valid_from)
);
CREATE TABLE entity_version (
    entity_id TEXT NOT NULL REFERENCES entity(id),
    valid_from TEXT NOT NULL,
    valid_to TEXT,
    name TEXT NOT NULL,
    geometry_ref TEXT,
    evidence_ref TEXT NOT NULL,
    CHECK (valid_to IS NULL OR valid_from < valid_to),
    PRIMARY KEY (entity_id, valid_from)
);
CREATE TABLE dataset (
    id TEXT PRIMARY KEY NOT NULL,
    source_id TEXT NOT NULL,
    name TEXT NOT NULL
);
CREATE TABLE indicator (
    dataset_id TEXT NOT NULL REFERENCES dataset(id),
    id TEXT NOT NULL,
    definition TEXT NOT NULL,
    unit TEXT NOT NULL,
    definition_version TEXT NOT NULL,
    PRIMARY KEY (dataset_id, id, definition_version)
);
CREATE TABLE snapshot (
    id TEXT PRIMARY KEY NOT NULL,
    dataset_id TEXT NOT NULL REFERENCES dataset(id),
    retrieved_at TEXT NOT NULL,
    upstream_url TEXT NOT NULL,
    sha256 TEXT NOT NULL CHECK (length(sha256)=64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
    UNIQUE (id, dataset_id)
);
CREATE TABLE observation (
    entity_id TEXT NOT NULL REFERENCES entity(id),
    dataset_id TEXT NOT NULL,
    indicator_id TEXT NOT NULL,
    definition_version TEXT NOT NULL,
    period_start TEXT NOT NULL,
    period_end TEXT NOT NULL,
    revision TEXT NOT NULL,
    snapshot_id TEXT NOT NULL,
    published_at TEXT,
    value REAL,
    missing_reason TEXT,
    method TEXT NOT NULL CHECK (method IN ('observed','estimated','modeled','forecast','unknown')),
    CHECK (period_start < period_end),
    CHECK ((value IS NOT NULL AND missing_reason IS NULL) OR
           (value IS NULL AND missing_reason IS NOT NULL AND length(trim(missing_reason)) > 0)),
    FOREIGN KEY (dataset_id, indicator_id, definition_version) REFERENCES indicator(dataset_id, id, definition_version),
    FOREIGN KEY (snapshot_id, dataset_id) REFERENCES snapshot(id, dataset_id),
    PRIMARY KEY (entity_id, dataset_id, indicator_id, definition_version, period_start, period_end, revision)
);
CREATE INDEX observation_series ON observation(dataset_id, indicator_id, entity_id, period_start);
