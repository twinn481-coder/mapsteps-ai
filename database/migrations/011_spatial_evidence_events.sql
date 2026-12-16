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
ALTER TABLE project_evidence_events
  DROP CONSTRAINT IF EXISTS project_evidence_events_event_type_check;
ALTER TABLE project_evidence_events
  ADD CONSTRAINT project_evidence_events_event_type_check CHECK (event_type IN (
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
  ));
CREATE INDEX IF NOT EXISTS project_evidence_timeline
  ON project_evidence_events(project_id,user_id,created_at DESC);

-- Seed an explicit baseline from existing persisted records. These are marked
-- as system-observed records, not newly verified processing events.
INSERT INTO project_evidence_events(user_id,project_id,event_type,actor_type,source_type,source_id,event_data,created_at)
SELECT p.user_id,p.id,'project.created','system','project',p.id,
       jsonb_build_object('source','existing_project_record','software',p.software),p.created_at
FROM projects p
WHERE NOT EXISTS (
  SELECT 1 FROM project_evidence_events e
  WHERE e.user_id=p.user_id AND e.project_id=p.id AND e.event_type='project.created' AND e.source_id=p.id
);

INSERT INTO project_evidence_events(user_id,project_id,event_type,actor_type,source_type,source_id,event_data,created_at)
SELECT d.user_id,d.project_id,'document.uploaded','system','document',d.id,
       jsonb_build_object('source','existing_document_record','name',d.original_name,'mimeType',d.mime_type,'sizeBytes',d.size_bytes,'extractionStatus',d.processing_status),d.created_at
FROM documents d
WHERE NOT EXISTS (
  SELECT 1 FROM project_evidence_events e
  WHERE e.user_id=d.user_id AND e.project_id=d.project_id AND e.event_type='document.uploaded' AND e.source_id=d.id
);

INSERT INTO project_evidence_events(user_id,project_id,event_type,actor_type,source_type,source_id,event_data,created_at)
SELECT l.user_id,l.project_id,'map_layer.uploaded','system','project_layer',l.id,
       jsonb_build_object('source','existing_layer_record','name',l.name,'featureCount',l.feature_count),l.created_at
FROM project_layers l
WHERE NOT EXISTS (
  SELECT 1 FROM project_evidence_events e
  WHERE e.user_id=l.user_id AND e.project_id=l.project_id AND e.event_type='map_layer.uploaded' AND e.source_id=l.id
);

INSERT INTO project_evidence_events(user_id,project_id,event_type,actor_type,source_type,source_id,event_data,created_at)
SELECT v.user_id,v.project_id,'screenshot.assessed','system','screenshot_assessment',v.id,
       jsonb_build_object('source','existing_assessment_record','imageName',v.image_name,'status',v.result->>'status'),v.created_at
FROM verifications v
WHERE NOT EXISTS (
  SELECT 1 FROM project_evidence_events e
  WHERE e.user_id=v.user_id AND e.project_id=v.project_id AND e.event_type='screenshot.assessed' AND e.source_id=v.id
);

INSERT INTO project_evidence_events(user_id,project_id,event_type,actor_type,source_type,source_id,event_data,created_at)
SELECT r.user_id,r.project_id,CASE WHEN r.version=1 THEN 'passport.created' ELSE 'passport.revised' END,'system','passport_revision',r.id,
       jsonb_build_object('source','existing_passport_revision','version',r.version),r.created_at
FROM project_passport_revisions r
WHERE NOT EXISTS (
  SELECT 1 FROM project_evidence_events e
  WHERE e.user_id=r.user_id AND e.project_id=r.project_id AND e.source_type='passport_revision' AND e.source_id=r.id
);

INSERT INTO project_evidence_events(user_id,project_id,event_type,actor_type,source_type,event_data,created_at)
SELECT s.user_id,s.project_id,'workflow.generated','system','existing_workflow_records',
       jsonb_build_object('source','existing_workflow_rows','stepCount',count(*)),min(s.created_at)
FROM workflow_steps s
WHERE NOT EXISTS (
  SELECT 1 FROM project_evidence_events e
  WHERE e.user_id=s.user_id AND e.project_id=s.project_id AND e.event_type='workflow.generated' AND e.source_type='existing_workflow_records'
)
GROUP BY s.user_id,s.project_id;
