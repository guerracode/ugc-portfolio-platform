-- Modular site configuration per tenant (theme, copy, sections, animations, and private tarifario).
CREATE TABLE tenant_site_config (
  tenant_id TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  config_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Tracks ready media assets referenced by a tenant's site configuration so
-- /api/public/media/:id can serve them safely while keeping unreferenced files private.
CREATE TABLE tenant_config_media (
  tenant_id TEXT NOT NULL,
  media_id TEXT NOT NULL,
  PRIMARY KEY (tenant_id, media_id),
  FOREIGN KEY (tenant_id, media_id) REFERENCES media(tenant_id, id) ON DELETE CASCADE
);
