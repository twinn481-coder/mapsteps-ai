# Database setup and migrations

MAPSTEPS requires PostgreSQL with `pgcrypto` and `vector` (pgvector). Local development can use the bundled PGlite service; production should use a managed PostgreSQL instance that supports pgvector.

The supported migration command applies `schema.sql` followed by **every** numbered migration in order:

```powershell
$env:DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/postgres"
npm run db:migrate
```

The migration runner uses Node.js and the backend's installed `pg` dependency, so it is available in production containers as well as local development. The Docker Compose API service runs this migration command before starting the API. Statements are designed to be idempotent; still take a database backup before applying schema changes to production.

For manual administration, first apply `schema.sql`, then apply each `database/migrations/*.sql` file in lexical/numeric order. Do not skip migrations: `010_project_passports.sql` backfills versioned Passport drafts for existing projects, `011_spatial_evidence_events.sql` seeds an explicitly marked baseline from existing persisted records, `012_spatial_content_hashes.sql` adds hashes for newly processed files/layers, and `013_geojson_validations.sql` creates stored structural validation results for GeoJSON layers.

The API refuses data operations until `DATABASE_URL` is configured. Keep connection strings, database passwords and provider keys on the server; never put them in frontend `VITE_` variables.
