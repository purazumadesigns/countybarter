create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  password_hash text,
  display_name text not null,
  bio text not null default '',
  photo_id uuid,
  county_fips text not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users(id),
  mime text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  kind text not null check (kind in ('have', 'want')),
  title text not null,
  description text not null,
  category text not null,
  photo_id uuid references photos(id),
  wants_in_return text not null default 'Open to offers',
  county_fips text not null,
  status text not null default 'active' check (status in ('active', 'traded', 'deleted')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id),
  user_a uuid not null references users(id),
  user_b uuid not null references users(id),
  created_at timestamptz not null default now(),
  unique (listing_id, user_a, user_b),
  check (user_a < user_b)
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id),
  sender_id uuid not null references users(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists conversation_reads (
  conversation_id uuid not null references conversations(id),
  user_id uuid not null references users(id),
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists vouches (
  from_user uuid not null references users(id),
  to_user uuid not null references users(id),
  created_at timestamptz not null default now(),
  primary key (from_user, to_user),
  check (from_user <> to_user)
);

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references users(id),
  target_type text not null check (target_type in ('listing', 'user')),
  target_id uuid not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists app_meta (
  key text primary key,
  value text not null
);

create index if not exists listings_browse_idx on listings (status, county_fips, created_at desc);
create index if not exists listings_user_idx on listings (user_id, status);
create index if not exists messages_conversation_idx on messages (conversation_id, created_at);
create index if not exists sessions_user_idx on sessions (user_id);
create index if not exists conversations_user_a_idx on conversations (user_a);
create index if not exists conversations_user_b_idx on conversations (user_b);
