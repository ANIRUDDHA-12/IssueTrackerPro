-- Step 4: due dates, label colours and checklists.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Run 001-card-position.sql first if you haven't already.
-- It adds two columns to "issues" and one new table. Nothing is removed.
-- Running it a second time stops with "already exists" and changes nothing.

begin;

alter table public.issues
  add column due_date date,
  add column label_colors text[] not null default '{}'
    constraint issues_label_colors_known check (
      label_colors <@ array['red','orange','yellow','green','teal','blue','purple','pink']
    );

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  -- Deleting a card also deletes its checklist.
  issue_id uuid not null references public.issues (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 500),
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

create index checklist_items_issue_id_idx on public.checklist_items (issue_id);

-- Access: a signed-in person can use the checklist of any card they can see.
-- "issues" keeps its own rules, and they also decide which cards count here.
alter table public.checklist_items enable row level security;

revoke all on public.checklist_items from anon;
grant select, insert, update, delete on public.checklist_items to authenticated;

create policy "Use checklists of visible cards" on public.checklist_items
  for all to authenticated
  using (exists (select 1 from public.issues where issues.id = checklist_items.issue_id))
  with check (exists (select 1 from public.issues where issues.id = checklist_items.issue_id));

commit;

-- Tell the Supabase API about the changes straight away.
notify pgrst, 'reload schema';

-- Check: this should return one row that says 2 and true.
select
  (select count(*) from information_schema.columns
   where table_schema = 'public' and table_name = 'issues'
     and column_name in ('due_date', 'label_colors')) as new_columns,
  to_regclass('public.checklist_items') is not null as checklist_table_exists;

-- To undo this step later (this deletes all due dates, labels and checklists,
-- so only do it after going back to the older app code):
-- drop table public.checklist_items;
-- alter table public.issues drop column due_date, drop column label_colors;
