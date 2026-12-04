# System Architecture: KarawangDev

## 1. Tech Stack

| Layer | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Frontend Framework** | Astro (SSR Mode) | Sangat ringan, zero-JS by default untuk konten statis, mendukung SSR di Cloudflare. |
| **Styling** | Tailwind CSS | Konsistensi design tokens, cepat dikembangkan, ukuran bundle kecil. |
| **Runtime & Hosting** | Cloudflare Pages + Workers | Eksekusi di edge dengan latensi rendah, gratis/efisien untuk skala komunitas. |
| **Database** | Cloudflare D1 (SQLite) | Terintegrasi langsung dengan Cloudflare Workers/Pages tanpa konfigurasi server terpisah. |
| **Authentication** | GitHub OAuth 2.0 | Relevan dengan audiens developer, tidak perlu mengelola password user. |

---

## 2. Architecture Diagram

```mermaid
flowchart TD
    User["Pengguna (Browser)"] --> CF["Cloudflare Pages (Astro SSR)"]
    CF --> Static["Static Assets & UI"]
    CF --> API["Pages Functions / Edge API"]
    API --> D1["Cloudflare D1 (SQLite)"]
    API --> GitHub["GitHub OAuth 2.0 API"]
```

---

## 3. Alur Autentikasi (GitHub OAuth)

1. Pengguna menekan tombol **Login with GitHub** (`/api/auth/login`).
2. Server membuat `state` acak, menyimpannya di cookie sementara, dan me-redirect pengguna ke `https://github.com/login/oauth/authorize` dengan scope `read:user`.
3. Setelah pengguna menyetujui, GitHub mengarahkan kembali ke `/api/auth/callback?code=...&state=...`.
4. Server memverifikasi `state`, menukar `code` dengan `access_token` ke `https://github.com/login/oauth/access_token`.
5. Server mengambil profil pengguna dari `https://api.github.com/user`.
6. Server melakukan `INSERT OR UPDATE` ke tabel `members` di Cloudflare D1.
7. Server membuat session token (signed JWT/HMAC) dan menyimpannya dalam HTTP-only cookie, lalu redirect ke `/`.

---

## 4. Security Protocols

- **Environment Secrets**: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, dan `SESSION_SECRET` disimpan melalui `wrangler secret` / Cloudflare Dashboard, tidak pernah di-commit ke Git.
- **Cookie Security**: Session cookie menggunakan flag `HttpOnly`, `Secure`, `SameSite=Lax`, dan `Path=/`.
- **CSRF Protection**: Validasi parameter `state` pada alur OAuth callback.
- **SQL Injection Prevention**: Semua query ke Cloudflare D1 wajib menggunakan prepared statements (`db.prepare(...).bind(...)`).
