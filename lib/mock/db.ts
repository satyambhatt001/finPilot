// A small in-browser stand-in for the Supabase client. It supports exactly the
// query-builder calls finPilot uses (select / insert / update / upsert / delete,
// eq / neq / order, single / maybeSingle, count) and keeps the tables in
// localStorage, so the frontend runs on its own with no backend.
import { buildSeed } from "./seed";
import { delay, loadJSON, saveJSON, uid } from "./storage";

const DB_KEY = "finpilot.demo.db.v1";
type Row = Record<string, any>;
type Tables = Record<string, Row[]>;

let tables: Tables = loadJSON<Tables | null>(DB_KEY, null) ?? buildSeed();
saveJSON(DB_KEY, tables);

const persist = () => saveJSON(DB_KEY, tables);

export function resetDemoData() {
  tables = buildSeed();
  persist();
}

const PRIMARY_KEY: Record<string, string> = { users: "clerk_id" };

function withDefaults(table: string, row: Row): Row {
  const now = new Date().toISOString();
  const base: Row = { created_at: now };
  if (!PRIMARY_KEY[table]) base.id = uid();
  if (table === "transactions")
    Object.assign(base, {
      description: null, status: "COMPLETED", voice_transcript: null,
      is_flagged: false, flag_reason: null, updated_at: now,
    });
  if (table === "budgets") Object.assign(base, { last_alert_sent: null, updated_at: now });
  if (table === "users") Object.assign(base, { currency: null, image_url: null, name: null });
  return { ...base, ...row };
}

type Filter = { col: string; val: any; op: "eq" | "neq" };
type Op = "select" | "insert" | "update" | "upsert" | "delete";

class Query implements PromiseLike<any> {
  private op: Op = "select";
  private filters: Filter[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private payload: any = null;
  private conflict?: string;
  private returning = false;
  private mode: "many" | "single" | "maybeSingle" = "many";
  private countOpt = false;
  private head = false;

  constructor(private table: string) {}

  select(_cols?: string, opts?: { count?: string; head?: boolean }) {
    if (this.op === "select") {
      this.countOpt = !!opts?.count;
      this.head = !!opts?.head;
    } else this.returning = true;
    return this;
  }
  insert(values: Row | Row[]) { this.op = "insert"; this.payload = values; return this; }
  update(values: Row) { this.op = "update"; this.payload = values; return this; }
  upsert(values: Row | Row[], opts?: { onConflict?: string }) {
    this.op = "upsert"; this.payload = values; this.conflict = opts?.onConflict; return this;
  }
  delete() { this.op = "delete"; return this; }
  eq(col: string, val: any) { this.filters.push({ col, val, op: "eq" }); return this; }
  neq(col: string, val: any) { this.filters.push({ col, val, op: "neq" }); return this; }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, asc: opts?.ascending ?? true }); return this;
  }
  single() { this.mode = "single"; return this; }
  maybeSingle() { this.mode = "maybeSingle"; return this; }

  private match = (r: Row) =>
    this.filters.every((f) => (f.op === "eq" ? r[f.col] === f.val : r[f.col] !== f.val));

  private sort(rows: Row[]) {
    return [...rows].sort((a, b) => {
      for (const { col, asc } of this.orders) {
        const x = a[col], y = b[col];
        if (x === y) continue;
        const cmp = x > y ? 1 : -1;
        return asc ? cmp : -cmp;
      }
      return 0;
    });
  }

  private run(): { data: any; error: any; count?: number | null } {
    const list = (tables[this.table] ??= []);
    let result: Row[] = [];

    if (this.op === "select") {
      result = this.sort(list.filter(this.match));
      if (this.head) return { data: null, error: null, count: result.length };
    } else if (this.op === "insert") {
      const rows = (Array.isArray(this.payload) ? this.payload : [this.payload]).map((r: Row) =>
        withDefaults(this.table, r)
      );
      list.push(...rows);
      result = rows;
    } else if (this.op === "update") {
      const now = new Date().toISOString();
      list.forEach((r, i) => {
        if (this.match(r)) {
          list[i] = { ...r, ...this.payload, ...("updated_at" in r ? { updated_at: now } : {}) };
          result.push(list[i]);
        }
      });
    } else if (this.op === "upsert") {
      const key = this.conflict ?? PRIMARY_KEY[this.table] ?? "id";
      const rows = Array.isArray(this.payload) ? this.payload : [this.payload];
      for (const r of rows) {
        const idx = list.findIndex((x) => x[key] === r[key]);
        if (idx >= 0) list[idx] = { ...list[idx], ...r, updated_at: new Date().toISOString() };
        else list.push(withDefaults(this.table, r));
        result.push(idx >= 0 ? list[idx] : list[list.length - 1]);
      }
    } else if (this.op === "delete") {
      result = list.filter(this.match);
      tables[this.table] = list.filter((r) => !this.match(r));
      if (this.table === "accounts") {
        const ids = new Set(result.map((r) => r.id));
        tables.transactions = (tables.transactions ?? []).filter((t) => !ids.has(t.account_id));
      }
    }

    if (this.op !== "select") persist();
    if (this.op !== "select" && !this.returning && this.mode === "many")
      return { data: null, error: null };

    const copy = result.map((r) => ({ ...r }));
    if (this.mode === "single") {
      if (copy.length !== 1)
        return { data: null, error: { code: "PGRST116", message: "Expected a single row" } };
      return { data: copy[0], error: null };
    }
    if (this.mode === "maybeSingle") return { data: copy[0] ?? null, error: null };
    return { data: copy, error: null, count: this.countOpt ? copy.length : null };
  }

  then<A = any, B = never>(
    onfulfilled?: ((value: any) => A | PromiseLike<A>) | null,
    onrejected?: ((reason: any) => B | PromiseLike<B>) | null
  ): PromiseLike<A | B> {
    // Small delay so loading states are visible, like a real network call.
    return delay(120).then(() => this.run()).then(onfulfilled, onrejected);
  }
}

export const mockSupabase = {
  from: (table: string) => new Query(table),
};

export type MockSupabaseClient = typeof mockSupabase;
