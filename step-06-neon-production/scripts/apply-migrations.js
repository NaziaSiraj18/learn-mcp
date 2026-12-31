import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .dev.vars manually if DATABASE_URL is not set in process.env
let DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  const devVarsPath = path.join(__dirname, '..', '.dev.vars');
  if (fs.existsSync(devVarsPath)) {
    const devVarsContent = fs.readFileSync(devVarsPath, 'utf-8');
    for (const line of devVarsContent.split('\n')) {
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

const migrationFiles = fs.readdirSync(migrationsDir)
  .filter(f => f.endsWith('.sql'))
  .sort();

const trackingFile = path.join(migrationsDir, '.applied_migrations.txt');
let appliedMigrations = new Set();
if (fs.existsSync(trackingFile)) {
  const content = fs.readFileSync(trackingFile, 'utf-8');
  appliedMigrations = new Set(content.split('\n').filter(Boolean));
}

console.log(`Found ${migrationFiles.length} migration files`);
console.log(`Already applied: ${appliedMigrations.size}`);

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();

let ranAny = false;

try {
  for (const file of migrationFiles) {
    if (appliedMigrations.has(file)) {
      console.log(`⏭️  Skipping ${file} (already applied)`);
      continue;
    }

    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');

    console.log(`▶️  Running ${file}...`);
    await client.query(sql);

    appliedMigrations.add(file);
    fs.appendFileSync(trackingFile, `${file}\n`);

    console.log(`✅  ${file} completed successfully`);
    ranAny = true;
  }
} catch (err) {
  console.error(`❌  Error running migration:`, err);
  process.exit(1);
} finally {
  await client.end();
}

if (ranAny) {
  console.log('\n🎉  All migrations applied successfully!');
} else {
  console.log('\n📋  No new migrations to apply.');
}
