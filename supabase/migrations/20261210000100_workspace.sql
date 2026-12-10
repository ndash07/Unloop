-- Run once in a fresh Supabase project with Auth and Storage enabled.
begin;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  merchant text not null check (char_length(merchant) between 1 and 150 and btrim(merchant) <> ''),
  plan_name text not null default '' check (char_length(plan_name) <= 150),
  amount numeric(12,2) check (amount >= 0 and amount < 10000000000),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  billing_interval text not null check (billing_interval in ('weekly', 'monthly', 'yearly', 'other')),
  commitment text not null default '' check (char_length(commitment) <= 500),
  next_payment date,
  cancellation_deadline date,
  notes text not null default '' check (char_length(notes) <= 4000),
  status text not null default 'active' check (status in ('active', 'cancelled')),
  evidence_type text not null default 'user_entered' check (evidence_type in ('user_entered', 'observed')),
  created_at timestamptz not null default now()
);

create table public.saved_inspections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  inspection jsonb not null check (
    jsonb_typeof(inspection) = 'object' and octet_length(inspection::text) <= 131072 and
    inspection ?& array['merchant','title','mode','summary','sources','steps','notices'] and
    jsonb_typeof(inspection->'sources') = 'array' and
    jsonb_typeof(inspection->'steps') = 'array' and jsonb_typeof(inspection->'notices') = 'array' and
    inspection->>'mode' in ('live', 'reference')
  ),
  created_at timestamptz not null default now()
);

create table public.evidence_files (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 255 and btrim(name) <> '' and name !~ '[[:cntrl:]/]' and position(chr(92) in name) = 0),
  mime_type text not null check (mime_type in ('application/pdf','image/png','image/jpeg','image/webp','text/plain','video/mp4','video/webm','audio/mpeg')),
  size_bytes integer not null check (size_bytes between 1 and 20971520),
  storage_path text unique not null check (storage_path = owner_id::text || '/' || id::text || '.' ||
    case mime_type when 'application/pdf' then 'pdf' when 'image/png' then 'png'
      when 'image/jpeg' then 'jpg' when 'image/webp' then 'webp' when 'text/plain' then 'txt'
      when 'video/mp4' then 'mp4' when 'video/webm' then 'webm' when 'audio/mpeg' then 'mp3' end),
  created_at timestamptz not null default now()
);

create index subscriptions_owner_created on public.subscriptions(owner_id, created_at desc);
create index saved_inspections_owner_created on public.saved_inspections(owner_id, created_at desc);
create index evidence_files_owner_created on public.evidence_files(owner_id, created_at desc);

alter table public.subscriptions enable row level security;
alter table public.saved_inspections enable row level security;
alter table public.evidence_files enable row level security;

revoke all on public.subscriptions, public.saved_inspections, public.evidence_files from public, anon, authenticated;
grant select, delete on public.subscriptions, public.saved_inspections, public.evidence_files to authenticated;
grant insert (owner_id, merchant, plan_name, amount, currency, billing_interval, commitment,
  next_payment, cancellation_deadline, notes, status, evidence_type) on public.subscriptions to authenticated;
grant update (merchant, plan_name, amount, currency, billing_interval, commitment,
  next_payment, cancellation_deadline, notes, status, evidence_type) on public.subscriptions to authenticated;
grant insert (owner_id, inspection) on public.saved_inspections to authenticated;
grant insert (id, owner_id, name, mime_type, size_bytes, storage_path) on public.evidence_files to authenticated;

create policy "Manage own subscriptions" on public.subscriptions for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Read own inspections" on public.saved_inspections for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "Save own inspections" on public.saved_inspections for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Delete own inspections" on public.saved_inspections for delete to authenticated
  using (owner_id = (select auth.uid()));
create policy "Read own evidence metadata" on public.evidence_files for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "Reserve own evidence upload" on public.evidence_files for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Delete own metadata after object removal" on public.evidence_files for delete to authenticated
  using (owner_id = (select auth.uid()) and not exists (
    select 1 from storage.objects o where o.bucket_id = 'unloop-evidence' and o.name = evidence_files.storage_path
  ));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('unloop-evidence', 'unloop-evidence', false, 20971520,
  array['application/pdf','image/png','image/jpeg','image/webp','text/plain','video/mp4','video/webm','audio/mpeg']);

create policy "Upload own reserved Unloop objects" on storage.objects for insert to authenticated
  with check (bucket_id = 'unloop-evidence' and (storage.foldername(name))[1] = (select auth.uid()::text)
    and exists (select 1 from public.evidence_files f where f.owner_id = (select auth.uid()) and f.storage_path = objects.name));
create policy "Read own Unloop objects" on storage.objects for select to authenticated
  using (bucket_id = 'unloop-evidence' and owner_id = (select auth.uid()::text)
    and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "Remove own Unloop objects" on storage.objects for delete to authenticated
  using (bucket_id = 'unloop-evidence' and owner_id = (select auth.uid()::text)
    and (storage.foldername(name))[1] = (select auth.uid()::text));

-- Both tables retain their caller's RLS. Only completed uploads appear in the Files UI.
create view public.uploaded_evidence_files with (security_invoker = true) as
  select f.* from public.evidence_files f where exists (
    select 1 from storage.objects o where o.bucket_id = 'unloop-evidence'
      and o.name = f.storage_path and o.owner_id = f.owner_id::text
  );
revoke all on public.uploaded_evidence_files from public, anon, authenticated;
grant select on public.uploaded_evidence_files to authenticated;

commit;
