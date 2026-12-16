CREATE UNIQUE INDEX IF NOT EXISTS project_layers_id_user_project_uidx
  ON project_layers(id,user_id,project_id);

CREATE TABLE IF NOT EXISTS project_layer_validations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id uuid NOT NULL,
  layer_id uuid NOT NULL,
  standard text NOT NULL,
  result jsonb NOT NULL CHECK (jsonb_typeof(result) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (layer_id,user_id,project_id)
    REFERENCES project_layers(id,user_id,project_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS project_layer_validations_timeline
  ON project_layer_validations(layer_id,user_id,created_at DESC);

ALTER TABLE project_evidence_events
  DROP CONSTRAINT IF EXISTS project_evidence_events_event_type_check;
ALTER TABLE project_evidence_events
  ADD CONSTRAINT project_evidence_events_event_type_check CHECK (event_type IN (
    'project.created',
    'document.uploaded',
    'document.ocr_completed',
    'map_layer.uploaded',
    'map_layer.deleted',
    'layer.validated',
    'analysis.completed',
    'workflow.generated',
    'workflow.step_updated',
    'screenshot.assessed',
    'passport.created',
    'passport.revised'
  ));
