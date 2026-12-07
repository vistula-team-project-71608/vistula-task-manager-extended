-- =========================================================
-- Vistula Task Manager Extended - database schema
-- Run this in Supabase: SQL Editor -> New query -> Run
-- (use a NEW Supabase project, not the one from Assignment 1)
-- =========================================================

-- 1. Table: categories  (the "one" side of the relationship)
create table if not exists categories (
    id   bigint generated always as identity primary key,
    name text not null unique
);

-- 2. Table: tasks  (the "many" side of the relationship)
--    category_id is a FOREIGN KEY -> categories.id
--    one category can have many tasks, each task has exactly one category
create table if not exists tasks (
    id          bigint generated always as identity primary key,
    title       text    not null,
    description text,
    completed   boolean not null default false,
    category_id bigint  not null references categories (id)
);

-- index for fast filtering by category (?category_id=eq.1)
create index if not exists tasks_category_id_idx on tasks (category_id);

-- 3. Sample data
insert into categories (name) values
    ('University'),
    ('Work'),
    ('Personal')
on conflict (name) do nothing;

insert into tasks (title, description, completed, category_id) values
    ('Finish Team Project assignment', 'Task Manager with categories',  false, (select id from categories where name = 'University')),
    ('Prepare for the oral assessment', 'Primary keys, foreign keys, REST', false, (select id from categories where name = 'University')),
    ('Read lecture notes',              null,                               true,  (select id from categories where name = 'University')),
    ('Send weekly report',              'Email to the manager',             false, (select id from categories where name = 'Work')),
    ('Team meeting',                    'Monday 10:00',                     true,  (select id from categories where name = 'Work')),
    ('Buy groceries',                   'Milk, bread, eggs',                false, (select id from categories where name = 'Personal'));

-- 4. Permissions for the public (anon) key used by the web page
grant usage on schema public to anon;
grant select, insert on categories to anon;
grant select, insert, update, delete on tasks to anon;

-- 5. Row Level Security
--    RLS is ON, so only operations allowed by a policy are possible.
--    This is a demonstration database without login,
--    so the policies allow the anonymous (anon) role to use the app.
alter table categories enable row level security;
alter table tasks      enable row level security;

-- categories: read + create (no update / delete from the web page)
create policy "anon can read categories"
    on categories for select to anon using (true);

create policy "anon can create categories"
    on categories for insert to anon with check (length(trim(name)) > 0);

-- tasks: full CRUD
create policy "anon can read tasks"
    on tasks for select to anon using (true);

create policy "anon can create tasks"
    on tasks for insert to anon with check (length(trim(title)) > 0);

create policy "anon can update tasks"
    on tasks for update to anon using (true) with check (length(trim(title)) > 0);

create policy "anon can delete tasks"
    on tasks for delete to anon using (true);
