// Frontend-only build: no Supabase connection. The app talks to an
// in-browser mock database with the same query API (see lib/mock/db.ts).
import { mockSupabase } from "@/lib/mock/db";

export const supabase = mockSupabase as any;

export function createClerkSupabaseClient(_getToken: () => Promise<string | null>) {
  return mockSupabase as any;
}
