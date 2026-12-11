-- Local maintenance bookkeeping; no change to already applied migrations.
CREATE TABLE r2_orphan_candidates (
  object_key TEXT PRIMARY KEY,
  etag TEXT NOT NULL,
  observed_at INTEGER NOT NULL
);
CREATE TABLE maintenance_state (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE maintenance_leases (
  name TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
