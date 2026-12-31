-- Step 3: remember the order of cards inside each list.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- It adds one column to "issues". No card is removed and no other column is set.
-- If your table refreshes "updated_at" by itself, all cards will show the time you ran this.
-- Running it a second time stops with "column already exists" and changes nothing.

begin;

-- Lower numbers sit higher in the list.
alter table public.issues add column position double precision;

-- Keep today's order: newest card first.
update public.issues
set position = -extract(epoch from coalesce(created_at, now()));

-- New cards, including ones added through the API, go to the top by default.
alter table public.issues
  alter column position set default -extract(epoch from clock_timestamp()),
  alter column position set not null;

commit;

-- Tell the Supabase API about the new column straight away.
notify pgrst, 'reload schema';

-- Check: every card should have a number here.
select title, status, position from public.issues order by status, position;

-- To undo this step later (only after going back to the older app code):
-- alter table public.issues drop column position;
