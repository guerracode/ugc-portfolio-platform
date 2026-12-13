-- Optional editorial publish date and reach/views metrics per portfolio item.
ALTER TABLE portfolio_items ADD COLUMN published_date TEXT NOT NULL DEFAULT '';
ALTER TABLE portfolio_items ADD COLUMN metrics_label TEXT NOT NULL DEFAULT '';
