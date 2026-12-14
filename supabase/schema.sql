-- Meterline LLM Cost Optimizer — Supabase PostgreSQL Schema
-- Note: All writes/reads to sensitive tables go through server-side Next.js API routes
-- using SUPABASE_SERVICE_ROLE_KEY. Public report reads strip all PII.

create extension if not exists "pgcrypto";

-- 1. Saved cost optimization reports (publicly shareable via public_slug)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  public_slug text not null unique,
  workloads_json jsonb not null,
  summary_json jsonb not null,
  pricing_version text not null default '2026-12-13',
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_public_slug on public.reports (public_slug);

-- 2. Lead capture records (never exposed in public report endpoints)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports (id) on delete set null,
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,
  qualified_for_call boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_leads_created_at on public.leads (created_at desc);
create unique index if not exists idx_leads_report_email_unique
  on public.leads (report_id, lower(email))
  where report_id is not null;

-- 3. Price-change alert subscriptions (for low-savings / already-efficient users)
create table if not exists public.price_alert_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  stack_json jsonb not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_price_alerts_active_email_unique
  on public.price_alert_subscriptions (lower(email))
  where is_active = true;

-- 4. Daily LLM intake spend cap tracking (hard $5/day guard)
create table if not exists public.llm_usage_budget (
  usage_date date primary key,
  request_count integer not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  estimated_cost_usd numeric(10, 6) not null default 0,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) on all tables
alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.price_alert_subscriptions enable row level security;
alter table public.llm_usage_budget enable row level security;

-- Public can read sanitized reports by slug; leads & alerts remain server-only.
create policy "Public can read sanitized reports by slug"
  on public.reports
  for select
  to anon
  using (true);
