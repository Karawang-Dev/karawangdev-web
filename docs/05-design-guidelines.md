# Design Guidelines: KarawangDev

## 1. Brand Tone & Concept

- **Karakter Visual**: Modern, bersih, teknis, namun tetap ramah untuk khalayak umum.
- **Anti-Slop Directives**:
  - **Strictly No Emoji** pada seluruh elemen UI, badge status, tombol, dan copywriting.
  - Hindari gradasi warna berlebihan atau animasi yang mengganggu keterbacaan.
  - Gunakan tipografi yang tegas, spasi yang lega (whitespace), dan hierarki informasi yang jelas.

---

## 2. Color Palette & Tokens (Dark Mode Primary)

| Token Semantik | Hex | Tailwind Class | Peruntukan |
| :--- | :--- | :--- | :--- |
| **Background** | `#09090B` | `bg-zinc-950` | Latar belakang utama halaman |
| **Surface** | `#18181B` | `bg-zinc-900` | Kartu (Card), header, panel |
| **Border** | `#27272A` | `border-zinc-800` | Garis tepi kartu, divider |
| **Text Primary** | `#FAFAFA` | `text-zinc-50` | Judul utama dan teks penting |
| **Text Muted** | `#A1A1AA` | `text-zinc-400` | Deskripsi, metadata, label |
| **Accent** | `#10B981` | `bg-emerald-500` / `text-emerald-400` | CTA utama, indikator aktif, highlight |
| **Danger** | `#EF4444` | `text-red-500` | Status error atau batal |
| **Warning** | `#F59E0B` | `text-amber-500` | Peringatan atau status pending |

---

## 3. Typography Scale

- **Primary Font**: `Inter` (atau system-ui sans-serif) untuk keterbacaan tinggi di layar.
- **Monospace Font**: `JetBrains Mono` (atau `ui-monospace`) untuk angka statistik, tag tech stack, dan snippet kode.
- **Scale**:
  - Hero Title (`h1`): `text-4xl md:text-6xl font-bold tracking-tight`
  - Section Title (`h2`): `text-2xl md:text-3xl font-semibold tracking-tight`
  - Card Title (`h3`): `text-lg font-semibold`
  - Body Text: `text-base leading-relaxed`
  - Caption / Metadata: `text-sm text-zinc-400`

---

## 4. Key UI Component Hierarchy

```text
+------------------------------------------------------------------+
| [Logo: KarawangDev]      Events   Projects   [Login with GitHub] |
+------------------------------------------------------------------+
|                                                                  |
|  Komunitas Developer Karawang                                    |
|  Wadah kolaborasi, belajar, dan berkarya bersama.                |
|  [Gabung via GitHub]   [Lihat Project]                           |
|                                                                  |
|  [ 128 Anggota Terdaftar ]  [ 4 Project Aktif ]  [ 2 Event ]     |
+------------------------------------------------------------------+
|  Event Mendatang                                                 |
|  +----------------------------+  +----------------------------+  |
|  | Meetup #12: Edge Computing |  | Workshop: Git & Open Source|  |
|  | Tanggal | Lokasi | Daftar  |  | Tanggal | Lokasi | Daftar  |  |
|  +----------------------------+  +----------------------------+  |
+------------------------------------------------------------------+
|  Project Aktif Komunitas                                         |
|  +----------------------------+  +----------------------------+  |
|  | open-karawang              |  | kos-karawang               |  |
|  | Deskripsi | Tech | GitHub  |  | Deskripsi | Tech | GitHub  |  |
|  +----------------------------+  +----------------------------+  |
+------------------------------------------------------------------+
```

---

## 5. Responsive & Accessibility (a11y)

- **Mobile-First Grid**: Menggunakan container `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`.
- **Tap Targets**: Semua tombol dan tautan interaktif memiliki tinggi minimal `44px` (`min-h-[44px]`).
- **Contrast**: Memastikan rasio kontras teks terhadap latar minimal 4.5:1 (WCAG AA).
- **Focus States**: Wajib menggunakan `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500` untuk navigasi keyboard.
