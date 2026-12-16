DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='documents_id_user_project_unique') THEN
    ALTER TABLE documents ADD CONSTRAINT documents_id_user_project_unique UNIQUE (id,user_id,project_id);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id uuid NOT NULL,
  document_id uuid NOT NULL,
  chunk_index integer NOT NULL,
  content text NOT NULL,
  search_vector tsvector GENERATED ALWAYS AS (to_tsvector('simple',content)) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id,user_id) REFERENCES projects(id,user_id) ON DELETE CASCADE,
  FOREIGN KEY (document_id,user_id,project_id) REFERENCES documents(id,user_id,project_id) ON DELETE CASCADE,
  UNIQUE (document_id,chunk_index)
);
CREATE INDEX IF NOT EXISTS document_chunks_search ON document_chunks USING gin(search_vector);
CREATE INDEX IF NOT EXISTS document_chunks_project ON document_chunks(project_id,user_id,document_id);
