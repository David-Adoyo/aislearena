-- 0006 Payments, double-entry ledger, fees, tax, refunds, payouts, reconciliation, invoices.

create table public.payment_intents (
  id uuid primary key default gen_random_uuid(),
  booking_group_id uuid references public.booking_groups (id),
  booking_id uuid references public.bookings (id),
  ticket_order_id uuid references public.ticket_orders (id),
  subscription_invoice_id uuid,
  promotion_order_id uuid,
  schedule_item_id uuid references public.payment_schedule_items (id),
  payer_id uuid references auth.users (id),
  amount bigint not null check (amount > 0),
  currency char(3) not null,
  method text not null check (method in ('mpesa', 'card', 'bank_transfer')),
  provider text not null,
  status text not null default 'created' check (status in ('created', 'pending', 'succeeded', 'failed', 'cancelled', 'timed_out', 'reversed')),
  provider_reference text,
  idempotency_key text not null unique,
  phone text,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(booking_group_id, ticket_order_id, subscription_invoice_id, promotion_order_id) = 1)
);
create index payment_intents_provider_ref_idx on public.payment_intents (provider, provider_reference);
create trigger payment_intents_touch before update on public.payment_intents for each row execute function private.touch_updated_at();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  intent_id uuid not null references public.payment_intents (id),
  provider text not null,
  provider_reference text not null,
  receipt_number text,
  amount bigint not null check (amount > 0),
  currency char(3) not null,
  status text not null check (status in ('succeeded', 'reversed', 'refunded', 'partially_refunded')),
  psp_fee bigint not null default 0 check (psp_fee >= 0),
  confirmed_via text not null,
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (provider, provider_reference)
);

create table public.payment_webhook_events (
  id bigint generated always as identity primary key,
  provider text not null,
  received_at timestamptz not null default now(),
  headers jsonb not null default '{}'::jsonb,
  body text not null,
  signature_valid boolean,
  processed_at timestamptz,
  outcome text,
  error text
);

-- Fee rules (precedence: promotion → organisation → category → global).
create table public.fee_rules (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('service_commission', 'ticket_fee')),
  scope text not null check (scope in ('global', 'category', 'organisation', 'promotion')),
  scope_value text,
  pct_bps integer not null default 0 check (pct_bps between 0 and 10000),
  fixed_amount bigint not null default 0 check (fixed_amount >= 0),
  currency char(3),
  cap bigint,
  floor bigint,
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  created_by uuid,
  approved_by uuid,
  created_at timestamptz not null default now(),
  check (scope = 'global' or scope_value is not null)
);
insert into public.fee_rules (kind, scope, pct_bps) values ('service_commission', 'global', 1200), ('ticket_fee', 'global', 600);

create table public.tax_rules (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null,
  kind text not null check (kind in ('vat', 'wht')),
  applies_to text not null,
  rate_bps integer not null check (rate_bps between 0 and 10000),
  active boolean not null default false,
  effective_from date not null,
  effective_to date,
  note text not null default ''
);
-- Inactive until confirmed by a tax adviser ({{VAT_REGISTERED}}, {{WHT_RATE}}).
insert into public.tax_rules (country_code, kind, applies_to, rate_bps, active, effective_from, note) values
  ('KE', 'vat', 'platform_fees', 1600, false, '2026-01-01', '{{VAT_REGISTERED}} — 16% on platform fees once VAT-registered'),
  ('KE', 'wht', 'payouts', 500, false, '2026-01-01', '{{WHT_RATE}} — digital marketplace resident WHT; confirm base and applicability');

-- Ledger ------------------------------------------------------------------
create table public.ledger_accounts (
  code text primary key,
  name text not null,
  kind text not null check (kind in ('asset', 'liability', 'revenue', 'expense')),
  organisation_id uuid references public.organisations (id)
);
insert into public.ledger_accounts (code, name, kind) values
  ('cash_clearing:mpesa', 'Cash clearing — M-Pesa', 'asset'),
  ('cash_clearing:card', 'Cash clearing — card PSP', 'asset'),
  ('cash_clearing:sandbox', 'Cash clearing — sandbox', 'asset'),
  ('provider_settlement_receivable:mpesa', 'Settlement receivable — M-Pesa', 'asset'),
  ('provider_settlement_receivable:card', 'Settlement receivable — card PSP', 'asset'),
  ('customer_funds_held', 'Customer funds held', 'liability'),
  ('platform_revenue:commission', 'Revenue — service commission', 'revenue'),
  ('platform_revenue:ticket_fees', 'Revenue — ticket fees', 'revenue'),
  ('platform_revenue:subscriptions', 'Revenue — subscriptions', 'revenue'),
  ('platform_revenue:promotions', 'Revenue — promotions', 'revenue'),
  ('vat_payable', 'VAT payable', 'liability'),
  ('wht_payable', 'Withholding tax payable', 'liability'),
  ('refunds_payable', 'Refunds payable', 'liability'),
  ('psp_fees_expense', 'PSP fees', 'expense'),
  ('chargebacks_receivable', 'Chargebacks receivable', 'asset'),
  ('rounding', 'Rounding', 'expense');

create table public.ledger_journals (
  id uuid primary key default gen_random_uuid(),
  source_type text not null,
  source_id text not null,
  posting_kind text not null,
  memo text not null default '',
  reverses uuid references public.ledger_journals (id),
  posted_at timestamptz not null default now(),
  posted_by uuid,
  unique (source_type, source_id, posting_kind)
);

create table public.ledger_entries (
  id bigint generated always as identity primary key,
  journal_id uuid not null references public.ledger_journals (id),
  account text not null,
  organisation_id uuid references public.organisations (id),
  debit bigint not null default 0 check (debit >= 0),
  credit bigint not null default 0 check (credit >= 0),
  currency char(3) not null,
  check ((debit = 0) <> (credit = 0))
);
create index ledger_entries_account_idx on public.ledger_entries (account, currency);
create index ledger_entries_journal_idx on public.ledger_entries (journal_id);

create trigger ledger_journals_append_only before update or delete on public.ledger_journals for each row execute function private.forbid_mutation();
create trigger ledger_entries_append_only before update or delete on public.ledger_entries for each row execute function private.forbid_mutation();

-- Deferred balance check: Σ debits = Σ credits per journal per currency, at commit.
create or replace function private.check_journal_balanced() returns trigger language plpgsql as $$
declare bad record;
begin
  select currency, sum(debit) d, sum(credit) c into bad from public.ledger_entries where journal_id = new.journal_id
    group by currency having sum(debit) <> sum(credit) limit 1;
  if found then raise exception 'journal % is unbalanced in % (debits %, credits %)', new.journal_id, bad.currency, bad.d, bad.c using errcode = 'check_violation'; end if;
  return null;
end $$;
create constraint trigger ledger_entries_balanced after insert on public.ledger_entries deferrable initially deferred
  for each row execute function private.check_journal_balanced();

-- Post a journal exactly once. p_entries: [{account, org?, debit?, credit?, currency}].
-- Returns the journal id (existing one if already posted — idempotent).
create or replace function public.post_journal(p_source_type text, p_source_id text, p_kind text, p_memo text, p_entries jsonb, p_reverses uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; e jsonb;
begin
  insert into ledger_journals (source_type, source_id, posting_kind, memo, reverses, posted_by)
    values (p_source_type, p_source_id, p_kind, coalesce(p_memo, ''), p_reverses, auth.uid())
    on conflict (source_type, source_id, posting_kind) do nothing returning id into v_id;
  if v_id is null then
    select id into v_id from ledger_journals where source_type = p_source_type and source_id = p_source_id and posting_kind = p_kind;
    return v_id;
  end if;
  for e in select * from jsonb_array_elements(p_entries) loop
    if coalesce((e ->> 'debit')::bigint, 0) = 0 and coalesce((e ->> 'credit')::bigint, 0) = 0 then continue; end if;
    insert into ledger_entries (journal_id, account, organisation_id, debit, credit, currency)
      values (v_id, e ->> 'account', nullif(e ->> 'org', '')::uuid, coalesce((e ->> 'debit')::bigint, 0), coalesce((e ->> 'credit')::bigint, 0), e ->> 'currency');
  end loop;
  return v_id;
end $$;
revoke execute on function public.post_journal(text, text, text, text, jsonb, uuid) from public, anon, authenticated;

-- Reverse a journal (correction by reversing entry, never an edit).
create or replace function public.reverse_journal(p_journal uuid, p_memo text) returns uuid language plpgsql security definer set search_path = public as $$
declare j record; v_entries jsonb;
begin
  select * into j from ledger_journals where id = p_journal;
  select jsonb_agg(jsonb_build_object('account', account, 'org', organisation_id, 'debit', credit, 'credit', debit, 'currency', currency)) into v_entries
    from ledger_entries where journal_id = p_journal;
  return post_journal(j.source_type, j.source_id, j.posting_kind || ':reversal', p_memo, v_entries, p_journal);
end $$;
revoke execute on function public.reverse_journal(uuid, text) from public, anon, authenticated;

create or replace view public.ledger_trial_balance as
select account, currency, sum(debit) as debits, sum(credit) as credits, sum(debit) - sum(credit) as balance
from public.ledger_entries group by account, currency;

create or replace view public.org_payable_balances as
select organisation_id, currency,
  sum(credit) filter (where account like 'vendor_payable%' or account like 'organiser_payable%')
  - sum(debit) filter (where account like 'vendor_payable%' or account like 'organiser_payable%') as payable
from public.ledger_entries where organisation_id is not null group by organisation_id, currency;

-- Refunds -----------------------------------------------------------------
create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id),
  ticket_order_id uuid references public.ticket_orders (id),
  booking_id uuid references public.bookings (id),
  amount bigint not null check (amount > 0),
  fee_refunded bigint not null default 0 check (fee_refunded >= 0),
  currency char(3) not null,
  reason text not null,
  status text not null default 'requested' check (status in ('requested', 'awaiting_approval', 'approved', 'processing', 'succeeded', 'failed', 'rejected')),
  requested_by uuid,
  approved_by uuid,
  provider_reference text,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (approved_by is null or approved_by is distinct from requested_by)
);
create trigger refunds_touch before update on public.refunds for each row execute function private.touch_updated_at();

create table public.chargebacks (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id),
  amount bigint not null check (amount > 0),
  currency char(3) not null,
  status text not null default 'open' check (status in ('open', 'evidence_submitted', 'won', 'lost')),
  reason text not null default '',
  created_at timestamptz not null default now()
);

-- Payouts -----------------------------------------------------------------
create table public.payout_accounts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  method text not null check (method in ('mpesa', 'bank')),
  account_name text not null,
  account_number text not null,
  bank_code text,
  verified_at timestamptz,
  usable_from timestamptz not null,
  active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now()
);
create unique index payout_accounts_one_active on public.payout_accounts (organisation_id) where active;

create table public.payout_batches (
  id uuid primary key default gen_random_uuid(),
  created_by uuid,
  created_at timestamptz not null default now(),
  status text not null default 'draft' check (status in ('draft', 'submitted', 'completed'))
);

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  payout_account_id uuid not null references public.payout_accounts (id),
  batch_id uuid references public.payout_batches (id),
  currency char(3) not null,
  gross bigint not null check (gross >= 0),
  fees bigint not null default 0 check (fees >= 0),
  tax_withheld bigint not null default 0 check (tax_withheld >= 0),
  refunds bigint not null default 0 check (refunds >= 0),
  net bigint not null check (net > 0),
  sources jsonb not null default '[]'::jsonb,
  status text not null default 'pending_approval' check (status in ('pending_approval', 'approved', 'processing', 'paid', 'failed', 'cancelled')),
  requires_dual_approval boolean not null default false,
  created_by uuid,
  approved_by uuid,
  second_approved_by uuid,
  provider_reference text,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (net = gross - fees - tax_withheld - refunds),
  check (approved_by is null or approved_by is distinct from created_by),
  check (second_approved_by is null or (second_approved_by is distinct from approved_by and second_approved_by is distinct from created_by))
);
create trigger payouts_touch before update on public.payouts for each row execute function private.touch_updated_at();

-- Changing payout details imposes a cool-off (account-takeover defence).
create or replace function public.set_payout_account(p_org uuid, p_method text, p_name text, p_number text, p_bank text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_had boolean;
begin
  if not is_org_member(p_org, array['owner']::member_role[]) then raise exception 'only owners can change payout details' using errcode = 'insufficient_privilege'; end if;
  select exists (select 1 from payout_accounts where organisation_id = p_org) into v_had;
  update payout_accounts set active = false where organisation_id = p_org and active;
  insert into payout_accounts (organisation_id, method, account_name, account_number, bank_code, usable_from, created_by)
    values (p_org, p_method, p_name, p_number, p_bank,
            case when v_had then now() + make_interval(hours => setting_int('payout_details_cooloff_hours')) else now() end, auth.uid())
    returning id into v_id;
  perform audit('payout_account.changed', 'payout_account', v_id::text, jsonb_build_object('method', p_method, 'cooloff', v_had), p_org);
  return v_id;
end $$;

-- Reconciliation ----------------------------------------------------------
create table public.reconciliation_imports (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  statement_date date not null,
  file_name text not null,
  row_count integer not null default 0,
  imported_by uuid,
  created_at timestamptz not null default now()
);
create table public.reconciliation_matches (
  id uuid primary key default gen_random_uuid(),
  import_id uuid not null references public.reconciliation_imports (id) on delete cascade,
  statement_reference text not null,
  payment_id uuid references public.payments (id),
  payout_id uuid references public.payouts (id),
  amount bigint not null,
  matched_at timestamptz not null default now(),
  unique (import_id, statement_reference)
);
create table public.reconciliation_exceptions (
  id uuid primary key default gen_random_uuid(),
  import_id uuid not null references public.reconciliation_imports (id) on delete cascade,
  statement_reference text not null,
  amount bigint,
  reason text not null check (reason in ('missing_in_platform', 'missing_in_statement', 'amount_mismatch', 'duplicate', 'unknown_reference')),
  detail jsonb not null default '{}'::jsonb,
  resolved_at timestamptz,
  resolved_by uuid,
  resolution text
);

-- Invoices (platform fee invoices; eTIMS sandbox) -------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  organisation_id uuid references public.organisations (id),
  customer_id uuid references auth.users (id),
  kind text not null check (kind in ('platform_fee', 'receipt', 'payout_statement')),
  source_type text not null,
  source_id text not null,
  currency char(3) not null,
  subtotal bigint not null,
  tax_total bigint not null default 0,
  total bigint not null,
  etims_status text not null default 'not_submitted' check (etims_status in ('not_submitted', 'sandbox_submitted', 'submitted', 'failed')),
  etims_reference text,
  created_at timestamptz not null default now(),
  unique (kind, source_type, source_id)
);
create table public.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  description text not null,
  amount bigint not null,
  tax_amount bigint not null default 0
);
create sequence public.invoice_number_seq;

-- RLS ----------------------------------------------------------------------
alter table public.payment_intents enable row level security;
alter table public.payments enable row level security;
alter table public.payment_webhook_events enable row level security;
alter table public.fee_rules enable row level security;
alter table public.tax_rules enable row level security;
alter table public.ledger_accounts enable row level security;
alter table public.ledger_journals enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.refunds enable row level security;
alter table public.chargebacks enable row level security;
alter table public.payout_accounts enable row level security;
alter table public.payout_batches enable row level security;
alter table public.payouts enable row level security;
alter table public.reconciliation_imports enable row level security;
alter table public.reconciliation_matches enable row level security;
alter table public.reconciliation_exceptions enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_lines enable row level security;

create policy intents_payer on public.payment_intents for select to authenticated using (payer_id = auth.uid() or public.is_platform_staff(array['finance']::public.staff_role[]));
create policy payments_payer on public.payments for select to authenticated
  using (exists (select 1 from public.payment_intents i where i.id = intent_id and i.payer_id = auth.uid()) or public.is_platform_staff(array['finance']::public.staff_role[]));
create policy webhooks_finance on public.payment_webhook_events for select to authenticated using (public.is_platform_staff(array['finance']::public.staff_role[]));
create policy fee_rules_read on public.fee_rules for select to anon, authenticated using (true);
create policy tax_rules_read on public.tax_rules for select to anon, authenticated using (true);
create policy accounts_read on public.ledger_accounts for select to authenticated using (public.is_platform_staff(array['finance']::public.staff_role[]));
create policy journals_finance on public.ledger_journals for select to authenticated using (public.is_platform_staff(array['finance']::public.staff_role[]));
create policy entries_finance_or_org on public.ledger_entries for select to authenticated
  using (public.is_platform_staff(array['finance']::public.staff_role[]) or (organisation_id is not null and public.is_org_member(organisation_id, array['owner', 'admin', 'finance']::public.member_role[])));
create policy refunds_read on public.refunds for select to authenticated
  using (public.is_platform_staff(array['finance', 'support']::public.staff_role[])
    or exists (select 1 from public.ticket_orders o where o.id = ticket_order_id and o.buyer_id = auth.uid())
    or exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = auth.uid()));
create policy chargebacks_finance on public.chargebacks for select to authenticated using (public.is_platform_staff(array['finance']::public.staff_role[]));
create policy payout_accounts_org on public.payout_accounts for select to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin', 'finance']::public.member_role[]) or public.is_platform_staff(array['finance']::public.staff_role[]));
create policy payout_batches_finance on public.payout_batches for select to authenticated using (public.is_platform_staff(array['finance']::public.staff_role[]));
create policy payouts_org on public.payouts for select to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin', 'finance']::public.member_role[]) or public.is_platform_staff(array['finance']::public.staff_role[]));
create policy recon_imports_finance on public.reconciliation_imports for select to authenticated using (public.is_platform_staff(array['finance']::public.staff_role[]));
create policy recon_matches_finance on public.reconciliation_matches for select to authenticated using (public.is_platform_staff(array['finance']::public.staff_role[]));
create policy recon_exc_finance on public.reconciliation_exceptions for select to authenticated using (public.is_platform_staff(array['finance']::public.staff_role[]));
create policy invoices_read on public.invoices for select to authenticated
  using (customer_id = auth.uid() or (organisation_id is not null and public.is_org_member(organisation_id, array['owner', 'admin', 'finance']::public.member_role[])) or public.is_platform_staff(array['finance']::public.staff_role[]));
create policy invoice_lines_read on public.invoice_lines for select to authenticated using (exists (select 1 from public.invoices i where i.id = invoice_id));

grant select on public.fee_rules, public.tax_rules to anon;
grant select on public.payment_intents, public.payments, public.payment_webhook_events, public.fee_rules, public.tax_rules, public.ledger_accounts,
  public.ledger_journals, public.ledger_entries, public.refunds, public.chargebacks, public.payout_accounts, public.payout_batches, public.payouts,
  public.reconciliation_imports, public.reconciliation_matches, public.reconciliation_exceptions, public.invoices, public.invoice_lines to authenticated;
revoke all on public.ledger_trial_balance, public.org_payable_balances from anon, authenticated;
