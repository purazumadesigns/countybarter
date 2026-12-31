alter table users add column if not exists is_trusted boolean not null default false;

alter table listings add column if not exists review_status text not null default 'approved';
alter table listings add column if not exists review_reason text;
alter table listings add column if not exists review_note text;
alter table listings add column if not exists reviewed_at timestamptz;

alter table listings drop constraint if exists listings_review_status_check;
alter table listings add constraint listings_review_status_check
  check (review_status in ('approved', 'pending', 'rejected'));

create index if not exists listings_review_idx on listings (review_status, created_at desc);
