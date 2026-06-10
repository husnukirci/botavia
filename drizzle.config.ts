import type { Config } from 'drizzle-kit';

// drizzle-kit reads this to generate SQL migrations from src/db/schema.ts into
// drizzle/. Migrations are applied at runtime by the app (see src/db/client).
export default {
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/db/schema.ts',
  out: './drizzle',
} satisfies Config;
