# Database setup

Create a PostgreSQL database, enable `pgcrypto` and `vector` (pgvector), then apply `schema.sql`:

```powershell
psql "$env:DATABASE_URL" -f .\database\schema.sql
```

The API refuses data operations until `DATABASE_URL` is configured. Never expose the connection string in frontend variables.

For a database created before workflow-step details or document retrieval were introduced, apply migrations in numeric order:

```powershell
psql "$env:DATABASE_URL" -f .\database\migrations\002_workflow_step_details.sql
psql "$env:DATABASE_URL" -f .\database\migrations\003_project_document_search.sql
psql "$env:DATABASE_URL" -f .\database\migrations\004_step_verification.sql
psql "$env:DATABASE_URL" -f .\database\migrations\005_password_reset_tokens.sql
psql "$env:DATABASE_URL" -f .\database\migrations\006_session_revocation.sql
psql "$env:DATABASE_URL" -f .\database\migrations\007_private_knowledge_base.sql
psql "$env:DATABASE_URL" -f .\database\migrations\008_ai_credentials.sql
```

Or apply `schema.sql` and every migration in order with one command (all statements are idempotent):

```powershell
$env:DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/postgres"
npm run db:migrate
```
