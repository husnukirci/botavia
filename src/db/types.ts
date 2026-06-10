/**
 * The database handle type the query layer accepts. Imported as a *type only*
 * (erased at runtime), so query modules typed against it never pull the native
 * expo-sqlite module into the Node test environment. The app passes the real
 * Expo client (src/db/client); tests pass a structurally-compatible
 * better-sqlite3 instance.
 */
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';

import type * as schema from './schema';

export type Database = ExpoSQLiteDatabase<typeof schema>;
