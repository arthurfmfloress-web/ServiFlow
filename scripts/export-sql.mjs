/** Exports the schema and RLS policies to supabase/ so they can be pasted into Supabase. */
import { mkdir, writeFile } from 'node:fs/promises';
import { RLS_SQL, SCHEMA_SQL } from '../src/lib/schema.ts';

await mkdir('supabase', { recursive: true });
await writeFile(
  'supabase/schema.sql',
  `-- ServiFlow schema (Postgres / Supabase)\n-- Run this file first in the Supabase SQL editor.\n\n${SCHEMA_SQL}\n`,
);
await writeFile(
  'supabase/rls.sql',
  `-- ServiFlow row level security.\n-- Requires the application to set app.tenant_id per request:\n--   select set_config('app.tenant_id', '<tenant uuid>', true);\n\n${RLS_SQL}\n`,
);
console.log('supabase/schema.sql e supabase/rls.sql atualizados.');
