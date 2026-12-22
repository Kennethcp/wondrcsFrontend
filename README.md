# CallCS — Web Workspace Staf wondr Care

Frontend web untuk staf Customer Service **wondr Care**: tempat Agent menerima panggilan VoIP dari aplikasi wondr, Supervisor memantau lantai CS, dan Admin mengelola akun staf.

Aplikasi ini bagian dari proyek capstone bootcamp BNI. Backend, SFU (mediasoup), dan aplikasi mobile nasabah ada di repositori terpisah. Daftar fitur lengkap seluruh sistem ada di [Features.md](Features.md).

# CallCS — Web Workspace Staf wondr Care
https://wondr-cs.azzban.my.id/


## Fitur

Satu aplikasi, tiga workspace. Workspace yang terbuka ditentukan oleh peran akun saat login.

### Agent Console (`/agent`)

- **Status ketersediaan:** Tersedia, Istirahat, Offline. Status Dalam panggilan dan Wrap-up (30 detik) diatur sistem.
- **Panggilan masuk:** screen-pop dengan hitung mundur 30 detik, prioritas darurat, mode penelepon (nasabah login atau tamu), dan lama menunggu.
- **Panggilan aktif:** audio WebRTC langsung di browser, bisukan, tahan (dengan musik tunggu), sambungkan ulang audio, dan meter level suara agent dan nasabah.
- **Verifikasi tamu:** 3 kesempatan, dicocokkan ke Core Banking.
- **Aksi protektif:** blokir kartu debit instan dan laporkan fraud.
- **Catatan dan timeline panggilan:** catatan agent, riwayat kejadian panggilan, dan Mini-Ticket yang bisa dibuat saat panggilan maupun saat wrap-up.
- **Halaman lain:** Riwayat panggilan, Tiket follow-up (ubah status, catatan publik atau internal), dan Performa pribadi (bisa diekspor ke CSV).

### Supervisor Dashboard (`/supervisor`)

- **Wallboard:** antrean darurat dan standar, pelanggaran SLA, KPI lantai, dan grid status agent. Grid bisa difilter per status dan punya tombol paksa offline.
- **Performa tim:** tren, distribusi kategori, dan peringkat agent.
- **Fraud Watchlist:** riwayat laporan fraud dan verifikasi gagal, alert realtime, filter tanggal dan jenis, serta tautan ke detail riwayat dan rekaman bila tersedia.
- **Riwayat panggilan:** seluruh panggilan Agent, filter bulan dan Agent, detail, penanda terlewat dan gagal tersambung, serta ringkasan tiket tindak lanjut hari ini saat filter status terkait dipilih.
- **Tiket & SLA:** papan eskalasi untuk menugaskan atau memindahkan tiket ke staf.
- **QA & Rekaman:** pemutar rekaman yang sudah mendapat persetujuan nasabah, diagnostik koneksi WebRTC, serta tautan dua arah dengan detail riwayat panggilan berdasarkan Call UUID.

### Admin (`/admin/staf`)

- **Kelola staf:** buat, ubah, dan nonaktifkan akun Agent, Supervisor, dan Admin, serta paksa agent offline.

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| UI | React 19 (dengan React Compiler), TypeScript |
| Build & dev server | Vite 8 |
| Styling | Tailwind CSS v4 (token desain di `src/index.css`, blok `@theme`), font Inter |
| Routing | React Router |
| Realtime & suara | Socket.IO (signaling), mediasoup-client (WebRTC ke SFU) |
| Kualitas kode | ESLint, `tsc` |

## Menjalankan secara lokal

**Prasyarat:** Node.js 20.19+ atau 22.12+ (syarat Vite 8) dan npm. Browser perlu izin mikrofon untuk menerima panggilan.

```bash
npm install
npm run dev
```

Buka alamat yang dicetak Vite (biasanya http://localhost:5173).

Saat `npm run dev` berjalan, form login menampilkan akun demo (Agent 1, Agent 2, Supervisor, Admin) yang bisa diklik untuk mengisi otomatis. Akun-akun ini harus sudah ada di backend yang dipakai. Password demo diambil dari `VITE_DEMO_PASSWORD`. Kalau variabel itu tidak diisi, dipakai nilai default di `src/components/organisms/auth/LoginForm.tsx`.

### Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server dengan hot reload dan proxy ke backend |
| `npm run build` | Cek tipe (`tsc -b`), lalu build produksi ke `dist/` |
| `npm run preview` | Menjalankan hasil build secara lokal (proxy tetap aktif) |
| `npm run lint` | ESLint untuk seluruh proyek |

## Konfigurasi

Salin `.env.example` menjadi `.env.local`, lalu sesuaikan isinya. File `.env.local` tidak ikut di-commit.

| Variabel | Kegunaan |
|---|---|
| `BACKEND_URL` | Backend tujuan proxy dev server untuk `/api`, `/ws/signaling`, dan `/health`. Kalau kosong, dipakai default di `vite.config.ts`. Untuk backend di komputer sendiri: `http://localhost:3000`. |
| `VITE_API_BASE_URL` | Biarkan kosong saat development (memakai proxy). Isi kalau hasil build dijalankan dari domain yang berbeda dengan backend. Backend harus mengizinkan CORS dari domain itu. |
| `VITE_DEMO_PASSWORD` | Opsional. Password untuk tombol akun demo di halaman login (hanya muncul di mode dev). |

Dokumentasi API backend: https://wondr-api.azzban.my.id/docs/

## Deploy

1. Isi `VITE_API_BASE_URL` dengan alamat backend, lalu jalankan `npm run build`.
2. Sajikan isi `dist/` sebagai situs statis.
3. Atur server supaya semua path yang tidak dikenal dikembalikan ke `index.html` (SPA fallback). Tanpa ini, membuka langsung `/supervisor/recovery` atau me-refresh halaman akan menghasilkan 404.
4. Situs harus diakses lewat HTTPS. Browser hanya mengizinkan akses mikrofon di HTTPS atau `localhost`.

## Struktur folder

```
src/
├── api/            Klien HTTP, endpoint, tipe respons backend, dan mapper ke tipe frontend
├── components/     Komponen UI dengan pola atomic design
│   ├── atoms/        Button, Pill, Card, Avatar, ikon, …
│   ├── molecules/    Modal, Field, ChipGroup, Timeline, AudioLevelMeter, …
│   ├── organisms/    Bagian per fitur: call/, tickets/, wallboard/, fraud/, qa/, …
│   └── templates/    Kerangka halaman (ConsoleTemplate, CallTemplate, PageTemplate, …)
├── data/           Data contoh untuk bagian yang belum punya endpoint backend
├── hooks/          State konsol dan data live (useAgentConsole, useSupervisorLive, …)
├── utilities/      Logika dan helper global: API, sesi, audio, performa, routing, format, aturan supervisor
├── pages/          Halaman per workspace (agent, supervisor/, admin/)
├── App.tsx         Login, pemilihan workspace per peran, dan routing
├── index.css       Tailwind dan token desain
└── types.ts        Tipe domain frontend
```

## Catatan pengembangan

- **Kode backend vs. teks tampilan:** kode enum dari backend (`BLOCK_CARD`, `WRAP_UP`, `CALL_ANSWERED`, …) hanya dipakai untuk logika dan request. Teks yang dilihat pengguna diambil dari `src/utilities/labels.ts`. Kalau backend menambah kode baru, tambahkan labelnya di file itu.
- **Tipe data:** komponen hanya memakai tipe frontend (`src/types.ts`). Tipe respons backend diubah dulu di `src/api/mappers.ts`.
- **Desain:** sumber desain ada di `Dashboard - Copy.figcraft`. Modal dan kartu baru sebaiknya mengikuti komponen yang sudah ada, misalnya `BlockCardModal` dan `AssignTicketModal`.
- **Fitur tanpa endpoint:** fitur yang belum punya endpoint backend disembunyikan atau memakai data contoh dari `src/data/`.

## Arsitektur rendering (Chapter 9, Sesi 44)

CallCS menggunakan **Client-Side Rendering (CSR)** sebagai Single Page Application React 19 dan Vite 8. Halaman awal dikirim sebagai `index.html` dengan elemen `<div id="root"></div>`. Browser memuat JavaScript lalu `src/main.tsx` merender aplikasi dengan `createRoot()` dan `BrowserRouter`. Konten privat dimuat setelah sesi staf diperiksa dan sesuai dengan role masing-masing.

| Aspek | CSR (CallCS) | SSR (Server-Side Rendering) |
|---|---|---|
| HTML respons pertama | Kerangka HTML dengan elemen root | HTML yang sudah berisi konten hasil render server |
| Proses render | React merender konten di browser | Server merender HTML, lalu React melakukan hydration di browser |
| Navigasi | Client-side routing menggunakan React Router | Bergantung pada framework, dapat melanjutkan navigasi di browser setelah hydration |
| Kebutuhan server | Aset statis dari CDN/Nginx/Vercel serta backend API | Runtime atau layanan rendering server |
| Kesesuaian | Workspace internal yang membutuhkan login, WebRTC, data realtime dan interaksi intensif | Halaman publik yang membutuhkan konten HTML awal dan pengindeksan mesin pencari |

Hydration adalah proses React memasangkan state dan event handler pada HTML yang sebelumnya dirender oleh server. Pada CallCS, `createRoot()` dipakai untuk membuat root dari awal. Shared state dikelola dengan Zustand dan Immer, sedangkan data API menggunakan resource yang dapat dibatalkan. Setiap workspace dan halaman performa dimuat sesuai kebutuhan melalui lazy loading. `vercel.json` serta `nginx.conf` menyediakan fallback ke `index.html` supaya alamat detail tetap bisa dibuka atau dimuat ulang.

**Verifikasi konsep CSR secara lokal**

1. Jalankan `npm run build` dan `npm run preview`.
2. Buka aplikasi melalui URL preview. Gunakan View Page Source atau tab Network untuk melihat respons HTML dokumen utama.
3. Pada hasil `dist/index.html`, perhatikan elemen root yang masih kosong dan script JavaScript build yang dimuat browser.
4. Buka DevTools Elements setelah aplikasi tampil. Konten workspace sudah berada di bawah root sebagai hasil rendering di browser.
5. Pada aplikasi SSR, respons HTML awal sudah berisi konten halaman sebelum script hydration selesai berjalan. Perbedaan ini menjadi dasar pemilihan CSR atau SSR sesuai karakteristik halaman publik dan workspace internal.

## Verifikasi responsivitas (Chapter 9, Sesi 42)

Pengujian Chromium lokal pada build frontend menggunakan data sintetis, mock REST API dan simulasi WebSocket mencakup layar 375 × 812, 768 × 900, serta 1280 × 900 piksel. Sebanyak 66 skenario tampilan lulus (22 skenario per ukuran layar), meliputi login, workspace ketiga role, detail riwayat, panggilan masuk, panggilan aktif, verifikasi, wrap-up, dan modal manajemen staf.

Pada skenario tersebut, lebar dokumen tetap sesuai viewport, tab navigasi aktif terlihat, dialog tidak mengalami overflow horizontal, dan tidak ada uncaught JavaScript error. Tabel dengan banyak kolom tetap dapat digeser di dalam area tabelnya sendiri. Pengujian ini memverifikasi layout frontend dengan data sintetis; integrasi end-to-end dengan backend aktif perlu diverifikasi di lingkungan yang menggunakan backend tersebut.
