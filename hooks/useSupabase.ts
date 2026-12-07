import { mockSupabase } from "@/lib/mock/db";

// Frontend-only build: returns the in-browser mock database client.
export function useSupabase() {
  return mockSupabase as any;
}
