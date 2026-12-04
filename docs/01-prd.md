# Product Requirements Document (PRD): KarawangDev

## 1. Problem Statement & Kebutuhan Inti

### Masalah
Komunitas developer di Karawang membutuhkan satu wajah digital utama yang terpusat, kredibel, dan mudah diakses oleh anggota, calon anggota, maupun khalayak umum. Saat ini informasi mengenai jumlah anggota aktif, agenda kegiatan (meetup/workshop), dan project open-source komunitas belum terangkum dalam satu portal resmi.

### Value Proposition
KarawangDev menyediakan portal komunitas yang ringan, transparan, dan interaktif dengan autentikasi **Login with GitHub**, menampilkan statistik anggota terdaftar secara real-time, agenda event mendatang, serta showcase project aktif komunitas.

---

## 2. Target Pengguna

1. **Anggota Komunitas**: Developer lokal Karawang yang ingin mendaftarkan diri secara resmi lewat akun GitHub, memantau event, dan melihat kontribusi project komunitas.
2. **Calon Anggota**: Mahasiswa IT, fresh graduate, atau pekerja teknologi di Karawang yang ingin mengenal komunitas dan bergabung.
3. **Khalayak Umum / Mitra**: Perusahaan, penyelenggara acara, atau publik yang ingin melihat aktivitas, kredibilitas, dan karya komunitas KarawangDev.

---

## 3. Goals & Success Metrics

- **Activation**: Calon anggota dapat mendaftar menjadi anggota terverifikasi via GitHub OAuth dalam waktu kurang dari 30 detik.
- **Performance**: Skor Lighthouse >= 95 untuk Performance, Accessibility, Best Practices, dan SEO.
- **Reliability**: Uptime >= 99.9% di jaringan edge Cloudflare dengan TTFB < 200ms.
- **Engagement**: Menampilkan jumlah anggota terdaftar, daftar event aktif, dan project komunitas secara akurat dari Cloudflare D1.

---

## 4. Scope of Work

### In-Scope (MVP)
1. **Landing Page & Profil Komunitas**: Hero section, deskripsi singkat komunitas, dan statistik jumlah anggota terdaftar dari D1.
2. **Autentikasi GitHub OAuth**: Tombol "Login with GitHub" untuk mendaftar/masuk sebagai anggota, menyimpan profil dasar (`github_id`, `username`, `avatar_url`, `name`) ke Cloudflare D1.
3. **Daftar Event Komunitas**: Menampilkan event mendatang (upcoming) dan arsip event sebelumnya.
4. **Showcase Project Aktif**: Menampilkan daftar project open-source komunitas (seperti `open-karawang`, `kos-karawang`, dll.) beserta deskripsi dan tautan repository.
5. **Kanal Resmi & CTA Bergabung**: Tautan ke grup diskusi resmi (Telegram/Discord/GitHub Organization).

### Out-of-Scope (Non-Goals MVP)
- Forum diskusi atau chat internal di dalam web.
- Job board / portal lowongan kerja.
- Sistem manajemen role admin yang kompleks (data event & project awal dapat dikelola via seed/CLI D1 atau config).

---

## 5. Functional Requirements

- **FR-1 (Public Landing & Stats)**: Halaman utama dapat diakses publik tanpa login dan menampilkan total jumlah anggota terdaftar dari tabel `members`.
- **FR-2 (GitHub OAuth Flow)**: Pengguna dapat menekan tombol login, diarahkan ke GitHub OAuth, lalu callback menyimpan/memperbarui data user di D1 dan membuat session cookie (HTTP-only, Secure).
- **FR-3 (Member Session & Logout)**: Pengguna yang sudah login melihat status profilnya (avatar & username GitHub) dan dapat melakukan logout.
- **FR-4 (Events Directory)**: Halaman/bagian event menampilkan daftar event dari tabel `events` yang diurutkan berdasarkan tanggal (`event_date`), memisahkan event mendatang dan yang sudah lewat.
- **FR-5 (Active Projects Showcase)**: Halaman/bagian project menampilkan daftar project dari tabel `projects` dengan status aktif, tech stack tag, dan link ke repository GitHub.

---

## 6. Non-Functional Requirements

- **Security**: Session token menggunakan HTTP-only, SameSite=Lax, Secure cookie; proteksi CSRF pada state parameter GitHub OAuth; semua secret (`GITHUB_CLIENT_SECRET`, `SESSION_SECRET`) disimpan di Cloudflare environment secrets.
- **Accessibility**: Memenuhi standar WCAG 2.1 Level AA (kontras warna, navigasi keyboard, semantic HTML).
- **Privacy**: Hanya meminta scope minimal GitHub OAuth (`read:user`) dan hanya menyimpan data publik GitHub yang diperlukan.
