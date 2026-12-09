-- JinWriter database schema. Safe to run more than once (npm run db:setup).
-- Requires PostgreSQL 13+ (gen_random_uuid is built in).

create table if not exists users (
  id            uuid        primary key default gen_random_uuid(),
  email         text        not null unique,          -- always stored lowercase
  name          text        not null,
  password_hash text        not null,                 -- scrypt, see src/lib/auth/password.ts
  is_admin      boolean     not null default false,   -- grant with: npm run db:make-admin -- you@example.com
  failed_logins integer     not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text        primary key,                 -- sha256 of the cookie token; the token itself is never stored
  user_id    uuid        not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_id_idx    on sessions (user_id);
create index if not exists sessions_expires_at_idx on sessions (expires_at);

-- ---- Admin panel (added later; every statement is safe to re-run) ----

-- When the user was last active (refreshed at most every few minutes), and
-- whether an admin has suspended the account (suspended users can't sign in).
alter table users add column if not exists last_seen_at timestamptz;
alter table users add column if not exists suspended_at timestamptz;

-- Device info for the admin "Sessions" view.
alter table sessions add column if not exists last_seen_at timestamptz not null default now();
alter table sessions add column if not exists user_agent   text;
alter table sessions add column if not exists ip           text;

create index if not exists users_created_at_idx   on users (created_at);
create index if not exists users_last_seen_at_idx on users (last_seen_at);

-- Every change an admin makes, kept even if the admin's account is later deleted.
create table if not exists admin_audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references users(id) on delete set null,
  actor_email text        not null,
  action      text        not null,                 -- e.g. user.suspend, settings.update
  target_id   text,                                 -- usually a user id
  target_label text,                                -- e.g. the user's email at the time
  details     jsonb       not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists admin_audit_log_created_at_idx on admin_audit_log (created_at desc);
create index if not exists admin_audit_log_target_idx     on admin_audit_log (target_id);

-- Site-wide switches controlled from /admin/settings (see src/lib/settings.ts).
create table if not exists site_settings (
  key        text        primary key,
  value      jsonb       not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references users(id) on delete set null
);

-- ---- Billing: plans, payments, subscriptions, gateways, usage ----

-- Plans shown on the pricing page and enforced in the app. Edited in /admin/plans.
create table if not exists plans (
  id                text        primary key,              -- free, starter, plus, pro
  name              text        not null,
  description       text        not null default '',
  price_month_cents integer     not null default 0,
  price_year_cents  integer,                              -- null = no yearly option
  humanize_per_day  integer     not null,
  scans_per_day     integer     not null,
  words_per_input   integer     not null,
  features          jsonb       not null default '[]'::jsonb,
  highlighted       boolean     not null default false,
  active            boolean     not null default true,    -- inactive plans can't be bought
  sort              integer     not null default 0,
  updated_at        timestamptz not null default now()
);

insert into plans (id, name, description, price_month_cents, humanize_per_day, scans_per_day, words_per_input, features, highlighted, sort) values
  ('free',    'Free',    'Get started with limited daily usage', 0,     10,  10,  1000, '["V2 Detector","Deep Scan"]'::jsonb, false, 0),
  ('starter', 'Starter', 'For regular content creators',         2000,  50,  50,  5000, '["V2 Detector","Deep Scan","Priority processing"]'::jsonb, false, 1),
  ('plus',    'Plus',    'For professionals and teams',          5000,  150, 150, 5000, '["V2 Detector","Deep Scan","Priority processing","Alternative rewrites"]'::jsonb, true, 2),
  ('pro',     'Pro',     'For high-volume users',                10000, 350, 350, 5000, '["V2 Detector","Deep Scan","Priority processing","Alternative rewrites","API access"]'::jsonb, false, 3)
on conflict (id) do nothing;

-- The plan a user is on. A paid plan with plan_expires_at in the past counts as Free.
-- plan_source says what granted it: 'payment:<id>', 'stripe:<sub id>', 'paddle:<sub id>' or 'admin'.
alter table users add column if not exists plan_id         text not null default 'free' references plans(id);
alter table users add column if not exists plan_expires_at timestamptz;
alter table users add column if not exists plan_interval   text;
alter table users add column if not exists plan_source     text;

-- Auto-renewing card subscriptions (Stripe, Paddle).
create table if not exists subscriptions (
  id                       uuid        primary key default gen_random_uuid(),
  user_id                  uuid        not null references users(id) on delete cascade,
  provider                 text        not null,          -- stripe | paddle
  provider_subscription_id text        not null,
  provider_customer_id     text,
  plan_id                  text        not null references plans(id),
  interval                 text        not null,          -- month | year
  status                   text        not null,          -- active | past_due | canceled | ...
  cancel_at_period_end     boolean     not null default false,
  current_period_end       timestamptz,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (provider, provider_subscription_id)
);
create index if not exists subscriptions_user_idx on subscriptions (user_id);

-- Every payment attempt and every renewal charge.
create table if not exists payments (
  id                 uuid        primary key default gen_random_uuid(),
  ref                text        not null unique,         -- short code shown to people, e.g. JW-7K3F9Q
  user_id            uuid        references users(id) on delete set null,
  user_email         text        not null,
  plan_id            text        not null references plans(id),
  interval           text        not null,                -- month | year
  provider           text        not null,                -- stripe | paddle | cryptomus | crypto | manual
  status             text        not null default 'pending', -- pending | review | paid | failed | expired | canceled
  amount_cents       integer     not null,                -- price in USD cents
  currency           text        not null default 'USD',
  provider_ref       text,                                -- checkout session / transaction / invoice id
  checkout_url       text,
  -- Direct USDT/USDC payments
  crypto_network     text,
  crypto_token       text,
  crypto_amount      text,                                -- exact amount to send, e.g. '20.0037'
  crypto_units       text,                                -- same amount in token base units
  crypto_address     text,
  crypto_start_block bigint,
  tx_hash            text,
  -- Manual payments
  manual_method      text,
  manual_reference   text,
  manual_note        text,
  admin_note         text,
  reviewed_by        uuid        references users(id) on delete set null,
  reviewed_at        timestamptz,
  -- Outcome
  period_end         timestamptz,                         -- plan access granted until
  expires_at         timestamptz,                         -- deadline to pay
  paid_at            timestamptz,
  raw                jsonb       not null default '{}'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists payments_user_idx    on payments (user_id, created_at desc);
create index if not exists payments_status_idx  on payments (status, created_at desc);
create index if not exists payments_created_idx on payments (created_at desc);
create unique index if not exists payments_provider_ref_uq on payments (provider, provider_ref) where provider_ref is not null;
-- A blockchain transaction can only ever pay one order.
create unique index if not exists payments_tx_uq on payments (crypto_network, lower(tx_hash)) where provider = 'crypto' and tx_hash is not null;
-- Two open orders can't share the same exact amount on the same network and token.
create unique index if not exists payments_crypto_amount_uq on payments (crypto_network, crypto_token, crypto_amount) where provider = 'crypto' and status = 'pending';

-- Webhook events already handled (providers retry, so each is processed once).
create table if not exists payment_events (
  provider    text        not null,
  event_id    text        not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);

-- Gateway settings from /admin/gateways. API keys live in `secrets`, encrypted (src/lib/billing/secretbox.ts).
create table if not exists payment_gateways (
  id         text        primary key,                     -- stripe | paddle | cryptomus | crypto | manual
  enabled    boolean     not null default false,
  mode       text        not null default 'test',         -- test | live (Paddle)
  config     jsonb       not null default '{}'::jsonb,
  secrets    text,
  updated_at timestamptz not null default now(),
  updated_by uuid        references users(id) on delete set null
);

-- How far each blockchain has been scanned for incoming payments.
create table if not exists crypto_scan_state (
  network    text        primary key,
  last_block bigint,
  checked_at timestamptz not null default now()
);

-- Daily usage per user and tool, for plan limits (days in UTC).
create table if not exists usage_daily (
  user_id uuid    not null references users(id) on delete cascade,
  day     date    not null,
  kind    text    not null,                               -- humanize | scan | write
  count   integer not null default 0,
  primary key (user_id, day, kind)
);

-- ---- AI Writer: providers, white-labelled models, request log ----

-- Daily AI Writer messages per plan. Added later, so existing plans get sensible defaults once.
do $$ begin
  if not exists (select 1 from information_schema.columns where table_name = 'plans' and column_name = 'writes_per_day') then
    alter table plans add column writes_per_day integer not null default 20;
    update plans set writes_per_day = case id when 'starter' then 100 when 'plus' then 300 when 'pro' then 1000 else 20 end;
  end if;
end $$;

-- API connections (OpenAI, Anthropic, Google, or any OpenAI-compatible endpoint). Edited in /admin/ai.
-- The API key lives in `secrets`, encrypted like gateway keys (src/lib/billing/secretbox.ts).
create table if not exists ai_providers (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,                      -- admin-only label, e.g. "OpenAI main"
  kind       text        not null,                      -- openai | anthropic | google | openai_compatible
  base_url   text        not null default '',           -- empty = the provider's standard URL
  secrets    text,
  enabled    boolean     not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid        references users(id) on delete set null
);

-- The models customers see. Each one maps a public name (e.g. "Jin 5.2") to a real model on a provider.
-- Only slug, display_name and description ever reach the browser.
create table if not exists ai_models (
  id                uuid        primary key default gen_random_uuid(),
  slug              text        not null unique,        -- public id, e.g. jin-5-2
  display_name      text        not null,               -- e.g. Jin 5.2
  description       text        not null default '',
  creator           text        not null default 'JinWriter', -- who the model says made it
  provider_id       uuid        not null references ai_providers(id) on delete restrict,
  upstream_model    text        not null,               -- e.g. gpt-5-nano (never shown to customers)
  instructions      text        not null default '',    -- extra system prompt (tone, rules)
  max_output_tokens integer     not null default 8192,
  temperature       real,                               -- null = provider default
  extra_params      jsonb       not null default '{}'::jsonb, -- merged into the provider request body
  plan_ids          jsonb       not null default '[]'::jsonb, -- empty = every plan
  enabled           boolean     not null default false,
  is_default        boolean     not null default false,
  sort              integer     not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  updated_by        uuid        references users(id) on delete set null
);

-- One row per AI Writer reply, for cost tracking in /admin/ai.
create table if not exists ai_requests (
  id            bigint      generated always as identity primary key,
  user_id       uuid        references users(id) on delete set null,
  model_id      uuid        references ai_models(id) on delete set null,
  model_name    text        not null,                   -- display name at the time
  status        text        not null,                   -- ok | error | aborted
  input_tokens  integer,
  output_tokens integer,
  duration_ms   integer,
  error         text,                                   -- provider error (admin-only)
  created_at    timestamptz not null default now()
);
create index if not exists ai_requests_created_idx on ai_requests (created_at desc);
create index if not exists ai_requests_model_idx   on ai_requests (model_id, created_at desc);

-- ---- Affiliate program ----
-- Program-wide terms live in site_settings under the key 'affiliate_program' (src/lib/affiliate/program.ts).

-- People allowed to promote JinWriter. Each is a normal user account with an affiliate profile.
create table if not exists affiliates (
  id               uuid        primary key default gen_random_uuid(),
  user_id          uuid        not null unique references users(id) on delete cascade,
  status           text        not null default 'active', -- pending | active | suspended | rejected
  -- Commission terms. custom_terms = false means the program defaults apply.
  custom_terms     boolean     not null default false,
  commission_type  text        not null default 'percent', -- percent | fixed
  commission_value integer     not null default 2000,      -- basis points (2000 = 20%) or cents
  recurring_mode   text        not null default 'once',    -- once | months | lifetime
  recurring_months integer     not null default 12,
  -- Where the affiliate wants to be paid (they edit this).
  payout_method    text        not null default '',
  payout_details   text        not null default '',
  application_note text        not null default '',        -- what they wrote when applying
  admin_note       text        not null default '',        -- private to admins
  approved_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists affiliates_status_idx on affiliates (status, created_at desc);

-- Tracking links. https://<site>/r/<code> records a click, remembers the affiliate in a cookie and redirects.
create table if not exists affiliate_links (
  id           uuid        primary key default gen_random_uuid(),
  affiliate_id uuid        not null references affiliates(id) on delete cascade,
  code         text        not null unique,                -- lowercase letters, numbers, dashes
  label        text        not null default '',
  destination  text        not null default '/',           -- path on this site
  active       boolean     not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists affiliate_links_affiliate_idx on affiliate_links (affiliate_id, created_at);

-- Unique visits (one per visitor per link per 24 h). The IP is stored only as a salted hash.
create table if not exists affiliate_clicks (
  id           bigint      generated always as identity primary key,
  link_id      uuid        not null references affiliate_links(id) on delete cascade,
  affiliate_id uuid        not null references affiliates(id) on delete cascade,
  visitor      text        not null,
  created_at   timestamptz not null default now()
);
create index if not exists affiliate_clicks_link_idx      on affiliate_clicks (link_id, created_at desc);
create index if not exists affiliate_clicks_affiliate_idx on affiliate_clicks (affiliate_id, created_at desc);

-- Who referred each customer (set at sign-up from the link cookie, or by an admin).
alter table users add column if not exists referred_by      uuid references affiliates(id) on delete set null;
alter table users add column if not exists referred_link_id uuid references affiliate_links(id) on delete set null;
alter table users add column if not exists referred_at      timestamptz;
create index if not exists users_referred_by_idx on users (referred_by, referred_at desc);

-- Money sent to affiliates.
create table if not exists affiliate_payouts (
  id           uuid        primary key default gen_random_uuid(),
  affiliate_id uuid        not null references affiliates(id) on delete cascade,
  amount_cents integer     not null,
  status       text        not null default 'requested', -- requested | paid | rejected
  method       text        not null default '',
  details      text        not null default '',          -- payout details at the time
  reference    text        not null default '',          -- transaction id from the admin
  admin_note   text        not null default '',
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  processed_by uuid        references users(id) on delete set null
);
create index if not exists affiliate_payouts_affiliate_idx on affiliate_payouts (affiliate_id, requested_at desc);
create index if not exists affiliate_payouts_status_idx    on affiliate_payouts (status, requested_at);

-- What each affiliate earned: one row per referred payment, plus manual adjustments.
create table if not exists affiliate_commissions (
  id               uuid        primary key default gen_random_uuid(),
  affiliate_id     uuid        not null references affiliates(id) on delete cascade,
  payment_id       uuid        unique references payments(id) on delete set null,
  referred_user_id uuid        references users(id) on delete set null,
  kind             text        not null default 'sale',      -- sale | adjustment
  amount_cents     integer     not null,                     -- negative for deductions
  sale_cents       integer,
  rate_label       text        not null default '',          -- e.g. "20%" or "$5.00"
  status           text        not null default 'pending',   -- pending | approved | paid | rejected
  available_at     timestamptz not null default now(),       -- end of the hold period
  note             text        not null default '',
  payout_id        uuid        references affiliate_payouts(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists affiliate_commissions_affiliate_idx on affiliate_commissions (affiliate_id, created_at desc);
create index if not exists affiliate_commissions_status_idx    on affiliate_commissions (status, available_at);
create index if not exists affiliate_commissions_payout_idx    on affiliate_commissions (payout_id);

-- ---- Affiliate tracking hardening (safe to re-run) ----

-- Refunds and chargebacks, so a refunded sale stops earning commission.
-- refunds = {"<refund id>": cents, ...} (one entry per provider refund/dispute or admin entry), refunded_cents = their total, capped at amount_cents.
alter table payments add column if not exists refunded_cents integer not null default 0;
alter table payments add column if not exists refunds        jsonb   not null default '{}'::jsonb;
alter table payments add column if not exists refunded_at    timestamptz;

-- When the commission decision was made for a paid payment. A paid payment with this still null
-- (because recording failed) is retried automatically, so no referred sale is ever silently lost.
-- Payments that were already paid when this column was added keep the decision made at the time.
do $$ begin
  if not exists (select 1 from information_schema.columns where table_name = 'payments' and column_name = 'affiliate_checked_at') then
    alter table payments add column affiliate_checked_at timestamptz;
    update payments set affiliate_checked_at = coalesce(paid_at, now()) where status = 'paid';
  end if;
end $$;
create index if not exists payments_affiliate_unchecked_idx on payments (paid_at) where status = 'paid' and affiliate_checked_at is null;

-- How much of a sale commission has been taken back because of refunds (in cents).
alter table affiliate_commissions add column if not exists reversed_cents integer not null default 0;

-- 50/50 revenue split: affiliates earn 50% of every payment their referred customers make.
-- Applied once to the program settings; admins can still change it later in /admin/affiliates/settings.
alter table affiliates alter column commission_value set default 5000;
alter table affiliates alter column recurring_mode   set default 'lifetime';
do $$ begin
  if not exists (select 1 from site_settings where key = 'affiliate_split_50_applied') then
    insert into site_settings (key, value) values ('affiliate_program', '{}'::jsonb) on conflict (key) do nothing;
    update site_settings
      set value = jsonb_set(value, '{terms}', '{"type":"percent","value":5000,"recurring":"lifetime","months":12}'::jsonb, true),
          updated_at = now()
      where key = 'affiliate_program';
    insert into site_settings (key, value) values ('affiliate_split_50_applied', 'true'::jsonb);
  end if;
end $$;

-- ---- Google sign-in ----
-- Accounts created with Google have no password until the owner (or an admin) sets one.
alter table users alter column password_hash drop not null;
-- Google's stable account id ("sub"). Links a Google account to exactly one JinWriter user.
alter table users add column if not exists google_sub text;
create unique index if not exists users_google_sub_idx on users (google_sub) where google_sub is not null;
