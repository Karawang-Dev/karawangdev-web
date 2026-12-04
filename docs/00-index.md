# KarawangDev - Project Blueprint & Documentation Index

- **Project Name**: KarawangDev
- **Status**: Blueprint & Discovery Completed
- **Initialized**: 2026-12-04
- **Target Platform**: Web (Cloudflare Pages + Workers + D1)

---

## Ringkasan Eksekutif

**KarawangDev** adalah portal web utama dan wajah resmi komunitas developer di Karawang. Platform ini berfungsi sebagai titik temu digital bagi anggota komunitas, calon anggota, dan khalayak umum untuk melihat profil komunitas, jumlah anggota terdaftar secara real-time, daftar event/meetup mendatang, serta showcase project open-source aktif komunitas.

## Daftar Dokumen

| No | Dokumen | Deskripsi |
| :--- | :--- | :--- |
| 01 | [01-prd.md](file:///Users/mac/Developer/KarawangDev/docs/01-prd.md) | Product Requirements Document (Masalah, target pengguna, scope MVP, dan functional requirements). |
| 02 | [02-user-personas.md](file:///Users/mac/Developer/KarawangDev/docs/02-user-personas.md) | Profil persona pengguna utama dan User Journey Map. |
| 03 | [03-system-architecture.md](file:///Users/mac/Developer/KarawangDev/docs/03-system-architecture.md) | Tech stack, diagram arsitektur sistem, alur GitHub OAuth, dan protokol keamanan. |
| 04 | [04-database-schema.md](file:///Users/mac/Developer/KarawangDev/docs/04-database-schema.md) | Entity Relationship Diagram (ERD), kamus data, dan skema DDL SQLite (Cloudflare D1). |
| 05 | [05-design-guidelines.md](file:///Users/mac/Developer/KarawangDev/docs/05-design-guidelines.md) | Spesifikasi desain UI/UX, color tokens, tipografi, layout, dan aturan aksesibilitas. |
| 06 | [06-implementation-roadmap.md](file:///Users/mac/Developer/KarawangDev/docs/06-implementation-roadmap.md) | Rencana eksekusi bertahap dari setup hingga deployment ke Cloudflare. |

## Quick Summary: Tech Stack

- **Frontend / SSR**: Astro (atau Next.js on Cloudflare Pages) + Tailwind CSS
- **Backend / Edge API**: Cloudflare Workers / Pages Functions
- **Database**: Cloudflare D1 (SQLite)
- **Authentication**: GitHub OAuth 2.0
- **Hosting & Edge**: Cloudflare Pages
