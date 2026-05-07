import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AuditInput, AuditResult } from "./audit-engine";

export interface StoredAudit {
  id: string;
  input: AuditInput;
  result: AuditResult;
  createdAt: string;
}

export interface StoredLead {
  id: string;
  auditId: string;
  email: string;
  companyName?: string;
  role?: string;
  teamSize?: number;
  createdAt: string;
}

interface LocalStore {
  audits: StoredAudit[];
  leads: StoredLead[];
}

const STORE_PATH = join(process.cwd(), ".data", "store.json");

export async function saveAudit(audit: StoredAudit): Promise<void> {
  if (hasSupabase()) {
    await supabaseRequest("audits", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        id: audit.id,
        input: audit.input,
        result: audit.result,
        created_at: audit.createdAt
      })
    });
    return;
  }

  const store = await readLocalStore();
  store.audits = [audit, ...store.audits.filter((item) => item.id !== audit.id)].slice(0, 500);
  await writeLocalStore(store);
}

export async function getAudit(id: string): Promise<StoredAudit | null> {
  if (hasSupabase()) {
    const rows = await supabaseRequest<DbAudit[]>(
      `audits?id=eq.${encodeURIComponent(id)}&select=id,input,result,created_at&limit=1`
    );
    const row = rows[0];

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      input: row.input,
      result: row.result,
      createdAt: row.created_at
    };
  }

  const store = await readLocalStore();
  return store.audits.find((audit) => audit.id === id) ?? null;
}

export async function saveLead(lead: StoredLead): Promise<void> {
  if (hasSupabase()) {
    await supabaseRequest("leads", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        id: lead.id,
        audit_id: lead.auditId,
        email: lead.email,
        company_name: lead.companyName ?? null,
        role: lead.role ?? null,
        team_size: lead.teamSize ?? null,
        created_at: lead.createdAt
      })
    });
    return;
  }

  const store = await readLocalStore();
  store.leads = [lead, ...store.leads].slice(0, 1000);
  await writeLocalStore(store);
}

function hasSupabase(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function supabaseRequest<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!baseUrl || !key) {
    throw new Error("Supabase is not configured.");
  }

  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...init.headers
    }
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Supabase request failed: ${response.status} ${details}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    return { audits: [], leads: [] };
  }
}

async function writeLocalStore(store: LocalStore): Promise<void> {
  await mkdir(join(process.cwd(), ".data"), { recursive: true });
  await writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

interface DbAudit {
  id: string;
  input: AuditInput;
  result: AuditResult;
  created_at: string;
}
