-- Per-user AI provider credentials, stored server-side only.
-- The API key is encrypted with AES-256-GCM before it touches the database, so a
-- database dump alone does not reveal working keys. One row per user.
CREATE TABLE IF NOT EXISTS ai_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  base_url text NOT NULL,
  api_key_encrypted text NOT NULL,
  model text NOT NULL,
  vision_model text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
