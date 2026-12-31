create table if not exists password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by text not null check (created_by in ('email', 'organizer')),
  created_by_user_id uuid references users(id),
  created_at timestamptz not null default now()
);

create table if not exists password_reset_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  ip text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists organizer_reset_log (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references users(id),
  target_user_id uuid not null references users(id),
  reset_id uuid references password_resets(id),
  created_at timestamptz not null default now()
);

create index if not exists password_resets_user_idx on password_resets (user_id, created_at desc);
create index if not exists password_reset_requests_email_idx on password_reset_requests (email, created_at desc);
create index if not exists password_reset_requests_ip_idx on password_reset_requests (ip, created_at desc);
create index if not exists organizer_reset_log_created_idx on organizer_reset_log (created_at desc);
