CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  session_version integer NOT NULL DEFAULT 0,
  name text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  software text NOT NULL DEFAULT 'AI auto-detect',
  language text NOT NULL DEFAULT 'vi',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  analysis jsonb,
  analysis_language text,
  workflow_language text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
CREATE INDEX IF NOT EXISTS projects_owner_updated ON projects(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS password_reset_tokens_user ON password_reset_tokens(user_id,created_at DESC);

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id uuid NOT NULL,
  original_name text NOT NULL,
  storage_key text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes >= 0),
  content_sha256 char(64) CHECK (content_sha256 IS NULL OR content_sha256 ~ '^[0-9a-f]{64}$'),
  file_content bytea,
  extracted_text text,
  processing_status text NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending','processing','completed','failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id,user_id) REFERENCES projects(id,user_id) ON DELETE CASCADE,
  CONSTRAINT documents_id_user_project_unique UNIQUE (id,user_id,project_id)
);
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

CREATE TABLE IF NOT EXISTS workflow_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  software text,
  position integer NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id,user_id) REFERENCES projects(id,user_id) ON DELETE CASCADE,
  CONSTRAINT workflow_steps_id_user_project_unique UNIQUE (id,user_id,project_id)
);
CREATE INDEX IF NOT EXISTS workflow_steps_project ON workflow_steps(project_id,user_id,position);

CREATE TABLE IF NOT EXISTS verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id uuid NOT NULL,
  step_id uuid NOT NULL,
  image_name text NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id,user_id) REFERENCES projects(id,user_id) ON DELETE CASCADE,
  FOREIGN KEY (step_id,user_id,project_id) REFERENCES workflow_steps(id,user_id,project_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS verifications_step_date ON verifications(step_id,user_id,created_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  language text,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id,user_id) REFERENCES projects(id,user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  model text NOT NULL,
  prompt_tokens integer NOT NULL DEFAULT 0,
  completion_tokens integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_usage_owner_date ON ai_usage(user_id,created_at DESC);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  software text NOT NULL,
  version text,
  source_url text,
  content text NOT NULL,
  embedding vector(1536),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS knowledge_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original_name text NOT NULL,
  storage_key text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes >= 0),
  file_content bytea,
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

CREATE TABLE IF NOT EXISTS project_passports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id uuid NOT NULL,
  objective text NOT NULL DEFAULT '' CHECK (length(objective) <= 30000),
  data_sources jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(data_sources) = 'array'),
  coordinate_reference_system text NOT NULL DEFAULT '' CHECK (length(coordinate_reference_system) <= 500),
  processing_methods jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(processing_methods) = 'array'),
  technical_notes text NOT NULL DEFAULT '' CHECK (length(technical_notes) <= 12000),
  limitations text NOT NULL DEFAULT '' CHECK (length(limitations) <= 12000),
  reproducibility_notes text NOT NULL DEFAULT '' CHECK (length(reproducibility_notes) <= 12000),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id,user_id) REFERENCES projects(id,user_id) ON DELETE CASCADE,
  UNIQUE (project_id,user_id),
  UNIQUE (id,user_id,project_id)
);

CREATE TABLE IF NOT EXISTS project_passport_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  passport_id uuid NOT NULL,
  user_id uuid NOT NULL,
  project_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (passport_id,user_id,project_id)
    REFERENCES project_passports(id,user_id,project_id) ON DELETE CASCADE,
  UNIQUE (passport_id,version)
);
CREATE INDEX IF NOT EXISTS project_passports_owner_project ON project_passports(user_id,project_id);
CREATE INDEX IF NOT EXISTS project_passport_revisions_timeline ON project_passport_revisions(passport_id,user_id,created_at DESC);

CREATE TABLE IF NOT EXISTS project_evidence_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id uuid NOT NULL,
  event_type text NOT NULL CHECK (event_type IN (
    'project.created',
    'document.uploaded',
    'document.ocr_completed',
    'map_layer.uploaded',
    'map_layer.deleted',
    'analysis.completed',
    'workflow.generated',
    'workflow.step_updated',
    'screenshot.assessed',
    'passport.created',
    'passport.revised'
  )),
  actor_type text NOT NULL CHECK (actor_type IN ('user','ai','system')),
  source_type text NOT NULL,
  source_id uuid,
  event_data jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(event_data) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id,user_id) REFERENCES projects(id,user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS project_evidence_timeline ON project_evidence_events(project_id,user_id,created_at DESC);
