ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS content_sha256 char(64)
  CHECK (content_sha256 IS NULL OR content_sha256 ~ '^[0-9a-f]{64}$');

ALTER TABLE project_layers
  ADD COLUMN IF NOT EXISTS content_sha256 char(64)
  CHECK (content_sha256 IS NULL OR content_sha256 ~ '^[0-9a-f]{64}$');
