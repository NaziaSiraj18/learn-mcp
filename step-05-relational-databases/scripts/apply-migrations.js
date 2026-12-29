import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .dev.vars manually if DATABASE_URL is not set in process.env
let DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  const devVarsPath = path.join(__dirname, '..', '.dev.vars');
  if (fs.existsSync(devVarsPath)) {
    const devVarsContent = fs.readFileSync(devVarsPath, 'utf-8');
    for (const line of devVarsContent.split(/\r?\n/)) {
      const match = line.match(/^DATABASE_URL\s*=\s*(['"]?)(.*?)\1$/);
      if (match) {
        DATABASE_URL = match[2];
        break;
      }
    }
  }
}

if (!DATABASE_URL) {
  console.error('ERROR: DATABASE_URL environment variable is required');
  process.exit(1);
}

const migrationsDir = path.join(__dirname, '..', 'db', 'migrations');
if (!fs.existsSync(migrationsDir)) {
  console.log('No db/migrations directory found.');
  process.exit(0);
}

const migrationFiles = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const client = new pg.Client({ connectionString: DATABASE_URL });
// Attach an error listener so dropped connections are logged cleanly
client.on('error', (err) => {
  console.error('Postgres client error:', err.message);
});

await client.connect();

let ranAny = false;

try {
  // Track applied migrations inside Postgres (not a local file) so each
  // Neon branch accurately records which migrations have run on it.
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const appliedRes = await client.query('SELECT filename FROM public.schema_migrations');
  const appliedMigrations = new Set(appliedRes.rows.map((r) => r.filename));

  console.log(`Found ${migrationFiles.length} migration file(s)`);
  console.log(`Already applied on this database: ${appliedMigrations.size}`);

  for (const file of migrationFiles) {
    if (appliedMigrations.has(file)) {
      console.log(`Skipping ${file} (already applied)`);
      continue;
    }

    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');

    console.log(`Running ${file}...`);
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query(
        'INSERT INTO public.schema_migrations (filename) VALUES ($1)',
        [file],
      );
      await client.query('COMMIT');
    } catch (migrationErr) {
      await client.query('ROLLBACK');
      throw migrationErr;
    }

    console.log(`Applied ${file}`);
    ranAny = true;
  }
} catch (err) {
  console.error('Error running migration:', err);
  process.exitCode = 1;
} finally {
  await client.end();
}

if (!process.exitCode) {
  console.log(ranAny ? '\nAll migrations applied successfully!' : '\nNo new migrations to apply.');
}
