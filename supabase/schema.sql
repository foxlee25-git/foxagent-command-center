-- ============================================================================
-- Fox AI Office — Supabase Multi-Tenant Schema (v5.0)
-- Paste into Supabase SQL Editor to enable production Auth + Postgres billing
-- ============================================================================

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  plan text not null default 'free' check (plan in ('free', 'starter', 'pro')),
  credits integer not null default 50 check (credits >= 0),
  total_spent_credits integer not null default 0,
  total_estimated_cost_usd numeric(12, 6) not null default 0,
  daily_cap_credits integer not null default 200,
  today_date date not null default current_date,
  today_spent_credits integer not null default 0,
  byok_enabled boolean not null default false,
  theme text not null default 'obsidian-studio',
  persona text not null default 'all',
  lang text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles(user_id) on delete cascade,
  order_id text unique, -- Enforces strict webhook idempotency (prevents double credit grants)
  tx_type text not null check (tx_type in ('grant', 'spend', 'topup', 'refund')),
  credits_delta integer not null,
  cost_usd numeric(12, 6) not null default 0,
  model_used text not null default '-',
  label text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_credit_ledger_user_time
  on public.credit_ledger (user_id, created_at desc);

create table if not exists public.user_workspaces (
  user_id uuid primary key references public.user_profiles(user_id) on delete cascade,
  state_json jsonb not null default '{}'::jsonb,
  encrypted_byok_key text not null default '',
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.user_profiles enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.user_workspaces enable row level security;

create policy "Users view own profile" on public.user_profiles
  for select using (auth.uid() = user_id);
create policy "Users view own ledger" on public.credit_ledger
  for select using (auth.uid() = user_id);
create policy "Users manage own workspace" on public.user_workspaces
  for all using (auth.uid() = user_id);

-- Atomic credit spend (prevents race-condition overdrafts & enforces daily cap)
create or replace function public.spend_credits_atomic(
  p_user_id uuid,
  p_cost integer,
  p_cost_usd numeric,
  p_model text,
  p_label text
) returns table(ok boolean, remaining_credits integer, error_code text)
language plpgsql security definer as $$
declare
  v_row public.user_profiles%rowtype;
begin
  select * into v_row from public.user_profiles where user_id = p_user_id for update;
  if not found then
    return query select false, 0, 'USER_NOT_FOUND';
    return;
  end if;

  if v_row.today_date <> current_date then
    v_row.today_date := current_date;
    v_row.today_spent_credits := 0;
  end if;

  if v_row.credits < p_cost then
    return query select false, v_row.credits, 'INSUFFICIENT_CREDITS';
    return;
  end if;

  if v_row.today_spent_credits + p_cost > v_row.daily_cap_credits then
    return query select false, v_row.credits, 'DAILY_CAP_REACHED';
    return;
  end if;

  update public.user_profiles
  set credits = credits - p_cost,
      total_spent_credits = total_spent_credits + p_cost,
      total_estimated_cost_usd = total_estimated_cost_usd + coalesce(p_cost_usd, 0),
      today_date = current_date,
      today_spent_credits = v_row.today_spent_credits + p_cost,
      updated_at = now()
  where user_id = p_user_id;

  insert into public.credit_ledger(user_id, tx_type, credits_delta, cost_usd, model_used, label)
  values (p_user_id, 'spend', -p_cost, coalesce(p_cost_usd, 0), coalesce(p_model, '-'), p_label);

  return query select true, (v_row.credits - p_cost), null::text;
end;
$$;

-- Idempotent webhook credit top-up (safe against Polar / Lemon Squeezy retries)
create or replace function public.topup_credits_idempotent(
  p_user_id uuid,
  p_order_id text,
  p_credits integer,
  p_amount_usd numeric,
  p_plan text,
  p_label text
) returns table(applied boolean, new_credits integer)
language plpgsql security definer as $$
declare
  v_credits integer;
begin
  if exists (select 1 from public.credit_ledger where order_id = p_order_id) then
    select credits into v_credits from public.user_profiles where user_id = p_user_id;
    return query select false, coalesce(v_credits, 0);
    return;
  end if;

  insert into public.credit_ledger(user_id, order_id, tx_type, credits_delta, cost_usd, label)
  values (p_user_id, p_order_id, 'topup', p_credits, coalesce(p_amount_usd, 0), p_label);

  update public.user_profiles
  set credits = credits + p_credits,
      plan = case when plan = 'pro' then 'pro' when p_plan in ('starter', 'pro') then p_plan else plan end,
      updated_at = now()
  where user_id = p_user_id
  returning credits into v_credits;

  return query select true, coalesce(v_credits, 0);
end;
$$;
