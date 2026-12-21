import path from 'node:path';
import { serve } from '@hono/node-server';
import { createApiApp } from './app.js';
import { createSqliteDatabase } from './db/client.js';
import { DrizzleRumboRepository } from './adapters/drizzle-rumbo-repository.js';

const dbPath = process.env.DB_PATH ?? 'rumbo.db';
const uploadsDir =
  process.env.UPLOADS_DIR ?? path.resolve(process.cwd(), 'uploads');
const port = Number(process.env.PORT ?? 3001);

const { db } = createSqliteDatabase(dbPath);
const repo = new DrizzleRumboRepository(db);
const app = createApiApp(repo, { uploadsDir });

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Rumbo API listening on http://localhost:${info.port}`);
});
