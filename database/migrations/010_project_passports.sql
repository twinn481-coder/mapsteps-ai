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
CREATE INDEX IF NOT EXISTS project_passports_owner_project
  ON project_passports(user_id,project_id);
CREATE INDEX IF NOT EXISTS project_passport_revisions_timeline
  ON project_passport_revisions(passport_id,user_id,created_at DESC);

-- Existing projects receive a Passport draft. Its objective is copied from the
-- user-entered project brief; all other source/method/CRS fields remain blank.
INSERT INTO project_passports(user_id,project_id,objective)
SELECT user_id,id,description
FROM projects
ON CONFLICT (project_id,user_id) DO NOTHING;

-- Record the initial draft so later edits have an honest, queryable history.
INSERT INTO project_passport_revisions(passport_id,user_id,project_id,version,snapshot)
SELECT p.id,p.user_id,p.project_id,p.version,
       jsonb_build_object(
         'objective',p.objective,
         'dataSources',p.data_sources,
         'coordinateReferenceSystem',p.coordinate_reference_system,
         'processingMethods',p.processing_methods,
         'technicalNotes',p.technical_notes,
         'limitations',p.limitations,
         'reproducibilityNotes',p.reproducibility_notes
       )
FROM project_passports p
WHERE NOT EXISTS (
  SELECT 1 FROM project_passport_revisions r
  WHERE r.passport_id=p.id AND r.version=p.version
);
