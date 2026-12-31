alter table users add column if not exists contact_phone text;
alter table users add column if not exists verified_at timestamptz;
alter table users add column if not exists verified_by uuid references users(id);

create index if not exists users_verified_idx on users (verified_at);
