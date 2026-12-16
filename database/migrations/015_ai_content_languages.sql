-- Track which interface/AI language generated the saved analysis and workflow.
ALTER TABLE projects ADD COLUMN IF NOT EXISTS analysis_language text;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS workflow_language text;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS language text;
