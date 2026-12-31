create table if not exists password_reset_mail (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  ok boolean not null,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists password_reset_mail_created_idx on password_reset_mail (created_at desc);
