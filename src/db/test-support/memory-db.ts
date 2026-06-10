/**
 * Builds an in-memory SQLite database with the real generated migration applied,
 * for exercising the query layer in Node (CLAUDE.md §4, Tier 1). Test-only.
 */
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import * as schema from '@/db/schema';
import type { Database as BotaviaDatabase } from '@/db/types';

const MIGRATION = join(__dirname, '../../../drizzle/0000_broken_riptide.sql');

export function createMemoryDb(): BotaviaDatabase {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');

  const ddl = readFileSync(MIGRATION, 'utf8');
  for (const statement of ddl.split('--> statement-breakpoint')) {
    const trimmed = statement.trim();
    if (trimmed) sqlite.exec(trimmed);
  }

  // better-sqlite3 and expo-sqlite are both synchronous SQLite drivers; the
  // query layer uses only the shared Drizzle surface, so this stands in for the
  // app's handle. The cast bridges the two nominal driver types.
  return drizzle(sqlite, { schema }) as unknown as BotaviaDatabase;
}
