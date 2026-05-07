# Architecture

## System Diagram

```mermaid
flowchart TD
  Visitor["Cold visitor"] --> Form["Next.js React form"]
  Form --> LocalStorage["localStorage form persistence"]
  Form --> AuditAPI["POST /api/audits"]
  AuditAPI --> Validator["Input validation + rate limit"]
  Validator --> Engine["Deterministic audit engine"]
  Engine --> Summary["LLM summary generator"]
  Summary -->|Anthropic/OpenAI fails| Fallback["Templated summary"]
  Summary --> Store["Supabase audits table"]
  Store --> PublicPage["/audit/:id public report"]
  PublicPage --> OG["Dynamic Open Graph metadata"]
  PublicPage --> LeadForm["Email capture form"]
  LeadForm --> LeadAPI["POST /api/leads"]
  LeadAPI --> Abuse["Honeypot + rate limit"]
  Abuse --> Leads["Supabase leads table"]
  LeadAPI --> Email["Resend transactional email"]
  PublicPage --> Credex["Credex consultation CTA for >$500/mo savings"]
```

## Data Flow

The user enters team size, primary use case, and one or more paid AI tools. The browser persists the form in `localStorage` so a refresh does not erase work. Submitting calls `POST /api/audits`, where the server validates tool IDs, plan IDs, spend, seats, and team size before running the audit engine.

The audit engine compares the user-entered spend with current official list pricing, same-vendor downgrade paths, cheaper API model routing, and overlapping tool categories. It returns per-tool actions plus total monthly and annual savings. The LLM summary receives only non-identifying audit facts. If Anthropic or OpenAI fails, the deterministic fallback summary is returned. The audit is stored without email or company name, then shown at `/audit/:id`.

Lead capture is a separate `POST /api/leads` call after value is shown. It stores email and optional company details in the leads table, sends a Resend confirmation email, and keeps the public report free of identifying details.

## Stack Choice

I chose Next.js with TypeScript because this assignment needs both a polished frontend and deployable server routes. Next gives API routes, server-rendered share pages, metadata generation, and Vercel deployment without a separate backend service. TypeScript is important here because the audit engine has pricing, plan, and recommendation branches that should fail loudly when a tool or plan changes.

## 10k Audits/Day

At 10k audits/day I would move rate limiting to Upstash Redis or Supabase edge functions, queue LLM summary generation so audit math never waits on model latency, add a materialized analytics table for aggregate savings metrics, and generate OG images asynchronously. Supabase would need indexes on `audits.created_at`, `leads.audit_id`, and `leads.email`, plus a retention policy for anonymous audits. I would also add event instrumentation for completed audits, email captures, share clicks, and booked consultations.

## Supabase Schema

```sql
create table audits (
  id text primary key,
  input jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create table leads (
  id text primary key,
  audit_id text not null references audits(id),
  email text not null,
  company_name text,
  role text,
  team_size integer,
  created_at timestamptz not null default now()
);

alter table audits enable row level security;
alter table leads enable row level security;
```

No public RLS policies are required because the app uses server-side service-role calls only.
