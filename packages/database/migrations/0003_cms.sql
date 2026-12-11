ALTER TABLE tenants ADD COLUMN storage_limit_bytes INTEGER NOT NULL DEFAULT 8000000000 CHECK(storage_limit_bytes >= 0);
ALTER TABLE media ADD COLUMN byte_size INTEGER NOT NULL DEFAULT 0 CHECK(byte_size >= 0);
ALTER TABLE media ADD COLUMN mime_type TEXT;
ALTER TABLE media ADD COLUMN file_name TEXT;
ALTER TABLE media ADD COLUMN purpose TEXT NOT NULL DEFAULT 'asset' CHECK(purpose IN ('asset','thumbnail'));
ALTER TABLE media ADD COLUMN upload_state TEXT NOT NULL DEFAULT 'legacy' CHECK(upload_state IN ('legacy','initializing','pending','writing','completing','ready','deleting','failed'));
ALTER TABLE media ADD COLUMN multipart_id TEXT;
ALTER TABLE media ADD COLUMN upload_session_id TEXT;
ALTER TABLE media ADD COLUMN expires_at INTEGER;
ALTER TABLE media ADD COLUMN lease_until INTEGER NOT NULL DEFAULT 0;
ALTER TABLE media ADD COLUMN operation_id TEXT;
ALTER TABLE media ADD COLUMN next_part INTEGER NOT NULL DEFAULT 1;
CREATE INDEX media_cleanup ON media(upload_state,expires_at,lease_until);
CREATE TABLE media_parts (
  media_id TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  part_number INTEGER NOT NULL,
  etag TEXT NOT NULL,
  PRIMARY KEY(media_id,part_number)
);
CREATE UNIQUE INDEX items_tenant_id ON portfolio_items(tenant_id,id);
CREATE TABLE project_thumbnails (
  tenant_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  media_id TEXT NOT NULL,
  PRIMARY KEY(tenant_id,project_id),
  FOREIGN KEY(tenant_id,project_id) REFERENCES portfolio_items(tenant_id,id) ON DELETE CASCADE,
  FOREIGN KEY(tenant_id,media_id) REFERENCES media(tenant_id,id) ON DELETE CASCADE
);
CREATE INDEX thumbnails_media ON project_thumbnails(tenant_id,media_id);
-- D1 serializes writes. Reservations and finalized files consume the same quota;
-- bytes are released only after R2 cleanup succeeds and the record is deleted.
CREATE TRIGGER media_quota_insert BEFORE INSERT ON media BEGIN
  SELECT CASE WHEN NEW.byte_size > (SELECT storage_limit_bytes FROM tenants WHERE id=NEW.tenant_id)
    - COALESCE((SELECT SUM(byte_size) FROM media WHERE tenant_id=NEW.tenant_id),0)
    THEN RAISE(ABORT,'storage_quota_exceeded') END;
END;
CREATE TRIGGER media_size_immutable BEFORE UPDATE OF byte_size,tenant_id,object_key ON media
WHEN NEW.byte_size != OLD.byte_size OR NEW.tenant_id != OLD.tenant_id OR NEW.object_key != OLD.object_key
BEGIN SELECT RAISE(ABORT,'immutable_media_identity');
END;
