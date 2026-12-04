# Database Schema: KarawangDev (Cloudflare D1)

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    MEMBERS {
        integer id PK
        integer github_id UK
        text username UK
        text name
        text avatar_url
        text bio
        text created_at
        text updated_at
    }
    EVENTS {
        integer id PK
        text title
        text slug UK
        text description
        text event_date
        text location
        text registration_url
        text status
        text created_at
    }
    PROJECTS {
        integer id PK
        text name
        text slug UK
        text description
        text repo_url
        text tech_stack
        integer is_active
        text created_at
    }
```

---

## 2. Data Dictionary

### Tabel `members`
Menyimpan data anggota yang mendaftar/login melalui GitHub OAuth.
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `github_id`: INTEGER UNIQUE NOT NULL (ID unik dari GitHub API)
- `username`: TEXT UNIQUE NOT NULL (GitHub login/handle)
- `name`: TEXT (Nama tampilan)
- `avatar_url`: TEXT (URL avatar GitHub)
- `bio`: TEXT (Bio singkat dari GitHub)
- `created_at`: TEXT NOT NULL (ISO-8601 timestamp)
- `updated_at`: TEXT NOT NULL (ISO-8601 timestamp)

### Tabel `events`
Menyimpan daftar agenda meetup, workshop, dan sharing session komunitas.
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `title`: TEXT NOT NULL
- `slug`: TEXT UNIQUE NOT NULL
- `description`: TEXT NOT NULL
- `event_date`: TEXT NOT NULL (ISO-8601 datetime)
- `location`: TEXT NOT NULL (Lokasi fisik atau Online/URL)
- `registration_url`: TEXT (Link pendaftaran eksternal jika ada)
- `status`: TEXT NOT NULL DEFAULT 'upcoming' (`upcoming`, `completed`, `cancelled`)
- `created_at`: TEXT NOT NULL

### Tabel `projects`
Menyimpan daftar project open-source aktif milik komunitas KarawangDev.
- `id`: INTEGER PRIMARY KEY AUTOINCREMENT
- `name`: TEXT NOT NULL
- `slug`: TEXT UNIQUE NOT NULL
- `description`: TEXT NOT NULL
- `repo_url`: TEXT NOT NULL
- `tech_stack`: TEXT (Comma-separated tags atau JSON string)
- `is_active`: INTEGER NOT NULL DEFAULT 1 (`1` = aktif, `0` = arsip)
- `created_at`: TEXT NOT NULL

---

## 3. Initial DDL (SQLite / Cloudflare D1)

```sql
CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    github_id INTEGER UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    name TEXT,
    avatar_url TEXT,
    bio TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL,
    event_date TEXT NOT NULL,
    location TEXT NOT NULL,
    registration_url TEXT,
    status TEXT NOT NULL DEFAULT 'upcoming',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL,
    repo_url TEXT NOT NULL,
    tech_stack TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_events_status_date ON events(status, event_date);
CREATE INDEX IF NOT EXISTS idx_projects_active ON projects(is_active);
```
