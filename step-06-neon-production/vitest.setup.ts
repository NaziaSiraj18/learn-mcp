import { beforeAll, afterAll } from 'vitest';
import dotenv from 'dotenv';

// Load .env first, then .dev.vars
dotenv.config({ path: '.env' });
dotenv.config({ path: '.dev.vars' });

// OAuth provider initialization requires a valid absolute base URL in tests.
if (!process.env.BETTER_AUTH_URL) {
  process.env.BETTER_AUTH_URL = 'http://localhost:8787';
}

beforeAll(() => {
  // DATABASE_URL is loaded from .dev.vars by dotenv.config above
  // If still not set, that's OK - tests will use mocks
  if (!process.env.DATABASE_URL) {
    console.warn('⚠️  DATABASE_URL not set - tests requiring database will use mocks');
  }
});

afterAll(async () => {
  // Cleanup if needed
});