-- LOCAL ONLY: no credentials, no membership reassignment, no public sample work.
INSERT INTO tenants(id,slug,display_name,headline,status)
SELECT 'daniela-local','daniela-morales','Daniela Morales','Creadora UGC ? Storytelling digital','draft'
WHERE NOT EXISTS(SELECT 1 FROM tenants WHERE slug='daniela-morales');
