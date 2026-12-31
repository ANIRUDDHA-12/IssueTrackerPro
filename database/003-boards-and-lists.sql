-- Step 5: several boards, your own lists, and a shared background for each board.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Run 001 and 002 first if you haven't already.
-- It adds two tables and one column. No card is removed: all of today's cards go
-- to a first board called "Issues", in the same four lists as now.
-- The older version of the app keeps working after you run this.
-- If your table refreshes "updated_at" by itself, all cards will show the time you ran this.
-- Running it a second time stops with "already exists" and changes nothing.

begin;

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  color text not null default 'petrol' check (
    color in ('petrol','blue','purple','plum','brown','green','slate','black')
  ),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  -- Lower numbers sit further left.
  position double precision not null,
  -- The status that cards get in this list. DONE marks a list of finished cards.
  status text not null default 'OPEN' check (
    status in ('OPEN','IN_PROGRESS','IN_REVIEW','DONE')
  ),
  created_at timestamptz not null default now()
);

create index lists_board_id_idx on public.lists (board_id);

-- Every new board starts with the four usual lists.
create function public.add_starting_lists() returns trigger
language plpgsql set search_path = '' as $$
begin
  insert into public.lists (board_id, name, position, status) values
    (new.id, 'To do', 1, 'OPEN'),
    (new.id, 'In progress', 2, 'IN_PROGRESS'),
    (new.id, 'In review', 3, 'IN_REVIEW'),
    (new.id, 'Done', 4, 'DONE');
  return new;
end $$;

create trigger add_starting_lists after insert on public.boards
  for each row execute function public.add_starting_lists();

-- Put today's cards on the first board. A card without a known status goes to "To do".
insert into public.boards (name) values ('Issues');

alter table public.issues add column list_id uuid;

update public.issues
set list_id = coalesce(
  (select id from public.lists where lists.status = issues.status::text),
  (select id from public.lists where lists.status = 'OPEN')
);

alter table public.issues
  alter column list_id set not null,
  -- "restrict" means a list or board that still has cards can't be deleted.
  add constraint issues_list_id_fkey foreign key (list_id)
    references public.lists (id) on delete restrict;

create index issues_list_id_idx on public.issues (list_id);

-- Keeps a card's list and status in step. The API and the older app only know the status.
create function public.sync_card_list() returns trigger
language plpgsql set search_path = '' as $$
declare
  target public.lists;
begin
  if new.list_id is null then
    -- A card added without a list goes to the oldest board.
    select lists.* into target
    from public.lists join public.boards on boards.id = lists.board_id
    order by boards.created_at, boards.id,
      (lists.status is not distinct from new.status::text) desc, lists.position, lists.id
    limit 1;
  elsif tg_op = 'UPDATE' and new.list_id = old.list_id
    and new.status is distinct from old.status then
    -- Only the status changed: find a list for it on the same board.
    select other.* into target
    from public.lists as other
    join public.lists as current on current.board_id = other.board_id
    where current.id = new.list_id and other.status = new.status::text
    order by (other.id = new.list_id) desc, other.position, other.id
    limit 1;
  end if;

  if target.id is null then
    select * into target from public.lists where id = new.list_id;
  end if;
  if target.id is null then
    raise foreign_key_violation using message = 'That list does not exist.';
  end if;

  new.list_id := target.id;
  new.status := target.status;
  return new;
end $$;

create trigger sync_card_list before insert or update of list_id, status on public.issues
  for each row execute function public.sync_card_list();

-- When a list is marked as finished, or no longer finished, its cards follow.
-- This runs with full rights so that no card in the list is left behind.
create function public.sync_list_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Setting the list again makes sync_card_list copy the new status.
  update public.issues set list_id = new.id where list_id = new.id;
  return null;
end $$;

create trigger sync_list_status after update of status on public.lists
  for each row when (old.status is distinct from new.status)
  execute function public.sync_list_status();

-- Access: everyone who is signed in shares all boards and lists.
-- "issues" keeps its own rules, which still decide who can see and change cards.
alter table public.boards enable row level security;
alter table public.lists enable row level security;

revoke all on public.boards, public.lists from anon;
grant select, insert, update, delete on public.boards, public.lists to authenticated, service_role;

create policy "Signed-in people share all boards" on public.boards
  for all to authenticated using (true) with check (true);
create policy "Signed-in people share all lists" on public.lists
  for all to authenticated using (true) with check (true);

-- Send board and list changes to everyone who has the board open.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime' and not puballtables) then
    alter publication supabase_realtime add table public.boards, public.lists;
  end if;
end $$;

commit;

-- Tell the Supabase API about the changes straight away.
notify pgrst, 'reload schema';

-- Check: this should show the board "Issues" with four lists and your card counts.
select boards.name as board, lists.name as list, count(issues.id) as cards
from public.boards
join public.lists on lists.board_id = boards.id
left join public.issues on issues.list_id = lists.id
group by boards.name, lists.name, lists.position
order by boards.name, lists.position;

-- To undo this step later (this deletes all boards and lists but keeps every card,
-- so only do it after going back to the older app code):
-- drop trigger sync_card_list on public.issues;
-- alter table public.issues drop column list_id;
-- drop table public.lists, public.boards;
-- drop function public.sync_card_list(), public.sync_list_status(), public.add_starting_lists();
