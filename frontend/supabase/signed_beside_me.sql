-- Who signed beside me: one row per visitor who signs with the guest pen and
-- leaves a name. Run once in Supabase > SQL Editor.
create table public.signed_beside_me (
  id         uuid primary key default gen_random_uuid(),
  signed_at  timestamptz not null default now(),
  name       text not null check (char_length(name) between 1 and 60),
  -- the signature; paste it into a browser tab to see it
  drawing    text not null check (char_length(drawing) < 40000)
);

-- Only the website's server (secret key) can add or read rows. With row level
-- security on and no policies, the public keys can do neither.
alter table public.signed_beside_me enable row level security;
revoke all on public.signed_beside_me from anon, authenticated;
grant select, insert on public.signed_beside_me to service_role;
