-- Durable file bytes for serverless deployments where the local filesystem is ephemeral.
ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS file_content bytea;
ALTER TABLE knowledge_documents
  ADD COLUMN IF NOT EXISTS file_content bytea;
