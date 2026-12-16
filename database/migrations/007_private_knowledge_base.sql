CREATE TABLE IF NOT EXISTS knowledge_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_name text NOT NULL,
  storage_key text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes >= 0),
  extracted_text text,
  processing_status text NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending','completed','failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS knowledge_documents_owner_date ON knowledge_documents(user_id,created_at DESC);

CREATE TABLE IF NOT EXISTS knowledge_document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  content text NOT NULL,
  search_vector tsvector GENERATED ALWAYS AS (to_tsvector('simple',content)) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(document_id,chunk_index)
);
CREATE INDEX IF NOT EXISTS knowledge_document_chunks_search ON knowledge_document_chunks USING gin(search_vector);
CREATE INDEX IF NOT EXISTS knowledge_document_chunks_owner ON knowledge_document_chunks(user_id,document_id);
