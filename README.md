# Vistula Task Manager Extended

Task Manager web application with **task categories**, built with HTML, CSS, JavaScript,
**Supabase (PostgreSQL + REST API)** and hosted on **GitHub Pages**.

- **Student ID:** 71608
- **Live application:** https://vistula-team-project-71608.github.io/vistula-task-manager-extended/
- **Statistics page:** https://vistula-team-project-71608.github.io/vistula-task-manager-extended/statistics.html
- **Application info:** https://vistula-team-project-71608.github.io/vistula-task-manager-extended/info.json

## Features

- display, create, edit and delete tasks
- mark tasks as completed / incomplete
- display and create categories
- assign a category to a task and change it later
- category name shown next to every task
- filter tasks by category and by completion status (filters can be combined,
  e.g. only incomplete tasks from *University*)
- statistics page (`statistics.html`) with a **Refresh Statistics** button

All data is stored in Supabase and stays after refreshing the page.
No separate backend server – the browser calls the Supabase REST API with `fetch()`.

## Files

| File | Purpose |
|---|---|
| `index.html` | main page (UI) |
| `style.css` | styles |
| `app.js` | application logic, all REST API calls |
| `statistics.html` | statistics page (added by partner via Pull Request) |
| `config.json` | public Supabase configuration (project URL + publishable key) |
| `info.json` | application information (`studentId`, `applicationName`, `version`) |
| `database.sql` | SQL to create the tables, relationship, sample data and RLS policies |

## Database structure

A separate demonstration Supabase project is used (the database from Assignment 1 is not changed).

**`categories`**

| Column | Type | Rules |
|---|---|---|
| `id` | BIGINT | primary key, generated automatically (`generated always as identity`) |
| `name` | TEXT | required (`not null`), unique |

**`tasks`**

| Column | Type | Rules |
|---|---|---|
| `id` | BIGINT | primary key, generated automatically |
| `title` | TEXT | required |
| `description` | TEXT | optional |
| `completed` | BOOLEAN | default `false` |
| `category_id` | BIGINT | **foreign key** → `categories.id`, required |

### Relationship between tasks and categories

It is a **one-to-many** relationship:

- one category (e.g. *University*) can have **many** tasks,
- each task belongs to **exactly one** category.

It is implemented with the foreign key `tasks.category_id REFERENCES categories(id)`.
The database does not allow a task with a `category_id` that does not exist in `categories`.
Thanks to this foreign key, Supabase can return a task together with its category name
in one request: `select=*,categories(name)`.

### Security (Row Level Security)

RLS is enabled on both tables. Policies allow the public `anon` role to:
read and create categories, and read / create / update / delete tasks
(empty titles and names are rejected). Only the public **publishable key**
is stored in `config.json`. Secret keys, the service role key and database passwords are **not** published.

## Run / deploy

1. Create a Supabase project, open **SQL Editor** and run `database.sql`.
2. Put the project URL and the publishable key into `config.json`.
3. Push the repository to GitHub and enable **Settings → Pages → Deploy from branch → main / (root)**.

Locally the page must be served over HTTP (because of `fetch("config.json")`), e.g.
`python -m http.server` and open http://localhost:8000.

## Example REST API requests

Base URL: `https://<project>.supabase.co/rest/v1`
Every request sends the header `apikey: <publishable key>`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/categories?select=*` | all categories |
| POST | `/categories` | create a category, body `{"name": "Hobby"}` |
| GET | `/tasks?select=*,categories(name)` | tasks with category names |
| GET | `/tasks?category_id=eq.1` | tasks from category 1 (University) |
| GET | `/tasks?completed=eq.false` | incomplete tasks |
| GET | `/tasks?category_id=eq.1&completed=eq.false` | incomplete University tasks |
| POST | `/tasks` | create a task, body `{"title": "...", "category_id": 1}` |
| PATCH | `/tasks?id=eq.1` | update a task, e.g. `{"completed": true, "category_id": 2}` |
| DELETE | `/tasks?id=eq.1` | delete a task |

Example with curl:

```bash
URL=https://<project>.supabase.co/rest/v1
KEY=<publishable key>

curl "$URL/categories?select=*" -H "apikey: $KEY"

curl -X POST "$URL/categories" -H "apikey: $KEY" \
  -H "Content-Type: application/json" -d '{"name":"Hobby"}'

curl "$URL/tasks?select=*,categories(name)" -H "apikey: $KEY"

curl "$URL/tasks?category_id=eq.1" -H "apikey: $KEY"

curl "$URL/tasks?completed=eq.false" -H "apikey: $KEY"

curl -X PATCH "$URL/tasks?id=eq.1" -H "apikey: $KEY" \
  -H "Content-Type: application/json" -d '{"category_id":2,"completed":true}'
```

## Team collaboration – Pull Requests

- Partner's PR to my repository (`statistics.html`, student 72709): https://github.com/vistula-team-project-71608/vistula-task-manager-extended/pull/1
- My PR to partner's repository (`statistics.html`, student 71608): https://github.com/vistula-team-project-72709/vistula-task-manager-extended/pull/1
