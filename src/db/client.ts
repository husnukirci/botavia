/**
 * The live database handle for the app (architecture invariant #1: SQLite is the
 * source of truth). Native module — imported only from app runtime code, never
 * from the Node-tested query layer.
 */
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

const DATABASE_NAME = 'botavia.db';

// enableChangeListener powers Drizzle's useLiveQuery, so screens re-render when
// rows change.
const expoDb = openDatabaseSync(DATABASE_NAME, { enableChangeListener: true });

// Enforce the cascade-delete foreign keys declared in the schema (off by
// default in SQLite).
expoDb.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(expoDb, { schema });
export { expoDb };
