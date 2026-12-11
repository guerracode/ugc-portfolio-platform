-- Fictional local fixture only; never executed by migration or deployment.
INSERT INTO tenants(id,slug,display_name,headline,bio,status) VALUES
 ('demo-caro','caro-demo','Creadora Demo','Historias cotidianas, contenido con intención.','Portafolio ficticio para probar la plataforma UGC.','published')
 ON CONFLICT(id) DO NOTHING;
INSERT INTO categories(id,tenant_id,slug,name,status) VALUES
 ('demo-lifestyle','demo-caro','lifestyle','Lifestyle','published') ON CONFLICT(id) DO NOTHING;
INSERT INTO portfolio_items(id,tenant_id,slug,title,description,category_id,status) VALUES
 ('demo-item','demo-caro','rutina-demo','Una rutina con personalidad','Ejemplo de una pieza UGC. Los recursos multimedia se añadirán después.','demo-lifestyle','published') ON CONFLICT(id) DO NOTHING;
INSERT INTO brands(id,tenant_id,name,status) VALUES
 ('demo-brand','demo-caro','Marca de ejemplo','published') ON CONFLICT(id) DO NOTHING;
INSERT INTO services(id,tenant_id,title,description,status) VALUES
 ('demo-service','demo-caro','Video UGC','Concepto, narrativa y edición para una historia breve.','published') ON CONFLICT(id) DO NOTHING;
