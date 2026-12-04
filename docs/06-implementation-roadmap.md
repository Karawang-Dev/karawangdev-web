# Implementation Roadmap: KarawangDev

## Phase 1: Foundation & Environment Setup
- [ ] Inisialisasi project Astro + Tailwind CSS di root/folder web.
- [ ] Konfigurasi adapter Cloudflare (`@astrojs/cloudflare`) dan `wrangler.toml`.
- [ ] Setup database Cloudflare D1 dan jalankan migrasi tabel (`members`, `events`, `projects`).
- [ ] Daftarkan GitHub OAuth App dan simpan `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, dan `SESSION_SECRET` di environment.

## Phase 2: Core Business Logic & MVP Modules
- [ ] Implementasi endpoint `/api/auth/login`, `/api/auth/callback`, dan `/api/auth/logout`.
- [ ] Implementasi helper session cookie (HTTP-only, Secure, HMAC/JWT verification).
- [ ] Buat query D1 untuk mengambil total jumlah anggota (`COUNT(*) FROM members`), daftar event, dan daftar project aktif.
- [ ] Seed data awal untuk `events` dan `projects` (termasuk `open-karawang` dan `kos-karawang`).

## Phase 3: UI/UX & Integration
- [ ] Implementasi layout utama, header navigasi, dan tombol Login/Profil GitHub sesuai `05-design-guidelines.md`.
- [ ] Implementasi Hero Section dengan statistik jumlah anggota real-time.
- [ ] Implementasi Section Event Komunitas dan Section Project Aktif.
- [ ] Audit aksesibilitas (keyboard navigation, kontras warna, semantic HTML) dan pastikan zero emoji.

## Phase 4: Production Readiness & Deployment
- [ ] Uji coba alur GitHub OAuth secara end-to-end di local (`wrangler pages dev`).
- [ ] Verifikasi keamanan (CSRF state, prepared statements, HTTP-only cookie).
- [ ] Deploy ke Cloudflare Pages dan hubungkan custom domain `karawangdev`.
