-- Sign-in by phone code, Google sign-in, and two-step verification (TOTP) for staff.

-- One-time codes can be sent to an email address or a phone number.
alter table private.sign_in_codes alter column email drop not null;
alter table private.sign_in_codes add column if not exists phone text;
alter table private.sign_in_codes drop constraint if exists sign_in_codes_target;
alter table private.sign_in_codes add constraint sign_in_codes_target check ((email is null) <> (phone is null));
create index if not exists sign_in_codes_phone_idx on private.sign_in_codes (phone, created_at desc) where phone is not null;

-- External identities (Google). The subject is Google's stable user id.
create table if not exists private.identities (
  provider text not null check (provider in ('google')),
  subject text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  email citext,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  primary key (provider, subject)
);

-- Authenticator-app factor. The secret is encrypted by the app (AES-256-GCM).
create table if not exists private.mfa_factors (
  user_id uuid primary key references auth.users (id) on delete cascade,
  secret_enc text not null,
  confirmed_at timestamptz,
  last_step bigint not null default 0, -- blocks replay of a code within its window
  created_at timestamptz not null default now()
);
create table if not exists private.mfa_recovery_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  code_hash text not null,
  used_at timestamptz
);
create index if not exists mfa_recovery_user on private.mfa_recovery_codes (user_id) where used_at is null;

insert into public.notification_templates (key, channel, subject, body)
values ('sign_in_code.sms', 'sms', '', 'Aisle & Arena code: {{code}}. Expires in 10 minutes. Never share it.')
on conflict (key) do nothing;
