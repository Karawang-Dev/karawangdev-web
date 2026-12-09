<p align="center">
  <img src="./public/og-cover.png" alt="KarawangDev Web Banner" width="100%" />
</p>

<p align="center">
  <a href="https://karawangdev.com"><img src="https://img.shields.io/badge/Live-karawangdev.com-10b981?style=flat-square" alt="Live Site" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Astro-5-ff5d01?style=flat-square&logo=astro&logoColor=white" alt="Astro 5" />
  <img src="https://img.shields.io/badge/Cloudflare-Pages%20%2B%20D1-f38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare" />
</p>

# KarawangDev Web (`karawangdev.com`)

Portal resmi komunitas developer dan open-source di Karawang — tempat kolaborasi, showcase proyek open-source lokal, leaderboard developer, dan agenda meetup teknologi.

🌐 **Live:** [https://karawangdev.com](https://karawangdev.com)
🏛️ **GitHub Organization:** [github.com/karawangdev](https://github.com/karawangdev)

---

## Fitur Utama

- **Interactive Topographic Canvas & Parallax Hero** — Visual kontur elevasi berbasis WebGL GLSL + partikel telemetri interaktif.
- **Peta Ekosistem Karawang** — Eksplorasi zona tech, kampus, kawasan industri, dan titik kumpul developer di Karawang.
- **Showcase & Realtime Upvotes (`/showcase`)** — Direktori proyek resmi KarawangDev dan karya member GitHub lengkap dengan sistem upvote realtime.
- **Developer Pass & Profil (`/u/[username]`)** — Kartu identitas developer berbasis D1 (`KRW-DEV-#xxx`), kurasi featured repo, dan SVG README badges (`/api/badge/...`).
- **Leaderboard & Milestones (`/leaderboard`, `/milestones`)** — Papan peringkat aktivitas builder dan metrik capaian komunitas secara transparan.
- **Agenda & Community Partners (`/events`)** — Jadwal meetup, filter event partner, pengajuan kolaborasi partner, dan penanda jelas untuk data contoh/demo.
- **GitHub OAuth & Admin Console (`/admin`)** — Autentikasi GitHub OAuth dengan proteksi role `is_admin` untuk moderasi pengajuan partner, event, showcase, dan member.

---

## Tech Stack

- **Framework:** [Astro 5](https://astro.build) (SSR via `@astrojs/cloudflare`) + [React 19](https://react.dev)
- **Styling:** Tailwind CSS
- **Database & Hosting:** Cloudflare Pages + Cloudflare D1 (SQLite edge)
- **Mapping & Visuals:** MapLibre GL / Leaflet, Lucide Icons, Motion

---

## Menjalankan Secara Lokal

### 1. Install Dependencies

```bash
npm install
```

### 2. Siapkan Environment Variables

Salin `.dev.vars.example` menjadi `.dev.vars` dan isi kredensial GitHub OAuth App kamu:

```bash
cp .dev.vars.example .dev.vars
```

```env
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
SESSION_SECRET=replace_with_a_long_random_string_at_least_32_chars
```

### 3. Terapkan Migrasi Database D1 Lokal

```bash
npm run db:migrate:local
```

> Catatan: `migrations/0002_seed.sql` ikut mengisi data contoh event & project awal (event contoh ditandai `is_demo = 1` melalui `migrations/0008_event_demo_flag.sql`).

### 4. Jalankan Development Server

```bash
npm run dev
```

Atau cek typecheck & build produksi:

```bash
npm run build
npm run preview
```

---

## Berkontribusi

Kontribusi dari siapa saja di Karawang maupun luar daerah sangat terbuka! Sebelum membuat Pull Request atau membuka Issue:

1. Baca dan patuhi [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).
2. Fork repository ini, buat branch baru untuk fitur atau perbaikanmu, dan pastikan `npm run build` (`astro check && astro build`) lolos tanpa error.
3. Ajukan Pull Request dengan penjelasan perubahan yang jelas.

---

## Lisensi

Proyek ini dirilis dengan lisensi terbuka **[MIT License](./LICENSE)**.
