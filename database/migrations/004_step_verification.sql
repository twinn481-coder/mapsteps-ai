DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='workflow_steps_id_user_project_unique') THEN
    ALTER TABLE workflow_steps ADD CONSTRAINT workflow_steps_id_user_project_unique UNIQUE (id,user_id,project_id);
  END IF;
END $$;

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
