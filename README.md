# CallCS — Web Workspace Staf wondr Care

Frontend web untuk staf Customer Service **wondr Care**: tempat Agent menerima panggilan VoIP dari aplikasi wondr, Supervisor memantau lantai CS, dan Admin mengelola akun staf.

Aplikasi ini bagian dari proyek capstone bootcamp BNI. Backend, SFU (mediasoup), dan aplikasi mobile nasabah ada di repositori terpisah. Daftar fitur lengkap seluruh sistem ada di [Features.md](Features.md).

**Deployment web:** [wondr-cs.azzban.my.id](https://wondr-cs.azzban.my.id/)

## Fitur

Satu aplikasi, tiga workspace. Workspace yang terbuka ditentukan oleh peran akun saat login.

### Agent Console (`/agent`)

- **Status ketersediaan:** Tersedia, Istirahat, Offline. Status Dalam panggilan dan Wrap-up (30 detik) diatur sistem.
- **Panggilan masuk:** screen-pop dengan hitung mundur 30 detik, prioritas darurat, mode penelepon (nasabah login atau tamu), dan lama menunggu, disertai nada dering, judul tab, dan notifikasi browser saat agent membuka tab lain.
- **Panggilan aktif:** audio WebRTC langsung di browser, bisukan, tahan (diputus di server dan tercatat di timeline), sambungkan ulang audio, dan meter level suara agent dan nasabah. Kontrolnya berupa pop-up mengambang yang bisa digeser, dikecilkan, dan dibesarkan.
- **Verifikasi tamu:** 3 kesempatan, dicocokkan ke Core Banking. Untuk blokir kartu dan laporan fraud, tamu juga harus lolos cek transaksi: agent mengirim nomor rekening atau 4 digit terakhir kartu (salah satu), API mengembalikan transaksi terakhir, lalu agent menandai cocok atau tidak. Nomor atau transaksi yang tidak cocok memakai kesempatan yang sama.
- **Aksi protektif:** blokir kartu debit instan dan laporkan fraud.
- **Catatan dan timeline panggilan:** catatan agent, riwayat kejadian panggilan, dan Mini-Ticket yang bisa dibuat saat panggilan maupun saat wrap-up.
- **Lokasi nasabah:** peta OpenStreetMap, perkiraan daerah, dan akurasi saat nasabah membagikan lokasi, juga di detail riwayat Agent yang menjawab. API tidak mengembalikan koordinat lewat REST, jadi titik untuk riwayat disimpan di browser Agent dan dihapus saat logout.
- **Riwayat panggilan:** 15 panggilan terbaru secara default, filter bulan, kategori dan hasil, pilihan jumlah tampilan, dan detail setiap panggilan. Beranda menampilkan enam riwayat panggilan hari ini dengan Call UUID dan status yang sejajar; menekan salah satunya membuka detail panggilan tanpa meninggalkan Beranda.
- **Halaman lain:** Tiket follow-up yang ditugaskan ke agent itu sendiri, dengan filter **Semua** untuk tiket dari semua agent (cari nomor, judul, atau nama nasabah; ubah status, catatan publik atau internal) dan Performa pribadi (bisa diekspor ke CSV).

### Supervisor Dashboard (`/supervisor`)

- **Wallboard:** antrean darurat dan standar, pelanggaran SLA, KPI lantai, dan grid status agent. Grid bisa difilter per status dan punya tombol paksa offline.
- **Performa tim:** tren, distribusi kategori, dan peringkat agent.
- **Fraud Watchlist:** riwayat laporan fraud dan kegagalan verifikasi ketiga, alert realtime melalui SSE, filter tanggal, jenis dan jumlah tampilan, serta tautan ke detail riwayat dan rekaman bila tersedia. Alert yang tersimpan tetap dapat dimuat ulang setelah refresh.
- **Riwayat panggilan:** seluruh panggilan Agent, 15 panggilan terbaru secara default, filter bulan dan Agent, jumlah tampilan, detail, penanda terlewat dan gagal tersambung, serta ringkasan tiket tindak lanjut hari ini dari fitur Recovery yang telah digabungkan.
- **Tiket & SLA:** papan eskalasi untuk menugaskan atau memindahkan tiket ke staf. Tiket bisa ditekan untuk melihat detailnya (orang terkait, keterangan, panggilan asal, dan seluruh riwayat), dan alamatnya bisa dibagikan.
- **QA & Rekaman:** 10 rekaman per halaman, filter tanggal, pemutar audio yang telah disetujui nasabah, event timeline interaktif, diagnostik WebRTC, dan tautan dua arah dengan detail riwayat berdasarkan Call UUID. Pergantian halaman daftar mempertahankan rekaman yang sedang diputar.

### Admin (`/admin/staf`)

- **Kelola staf:** buat, ubah, dan nonaktifkan akun Agent, Supervisor, dan Admin, serta paksa agent offline.
- **Cari staf:** pencarian nama, email, atau kode agent di seluruh data lewat API, dengan filter peran dan pagination.

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| UI | React 19 (dengan React Compiler), TypeScript |
| Build & dev server | Vite 8 |
| Styling | Tailwind CSS v4 (token desain di `src/index.css`, blok `@theme`), font Inter |
| Routing | React Router 8 |
| State management | Zustand 5 dan Immer, termasuk persist preferensi laporan |
| Visualisasi | Recharts |
| Realtime & suara | Socket.IO (signaling), SSE (alert Supervisor), mediasoup-client (WebRTC ke SFU) |
| Kualitas kode dan testing | ESLint, TypeScript, Vitest, React Testing Library dan coverage V8 |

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
| `npm test` | Menjalankan semua pengujian frontend |
| `npm run test:coverage` | Mengukur coverage skenario perilaku |
| `npm run audit` | Memeriksa struktur, dependensi dan fallback SPA |
| `npm run audit2` | Pemeriksaan keamanan statis |
| `npm run check:frontend` | Audit, pengujian, coverage, lint dan build |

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
│   ├── organisms/    Bagian per fitur: call/, tickets/, wallboard/, escalation/, qa/, …
│   └── templates/    Kerangka halaman (ConsoleTemplate, CallTemplate, PageTemplate, …)
├── data/           Data contoh untuk bagian yang belum punya endpoint backend
├── hooks/          State konsol dan data live (useAgentConsole, useSupervisorLive, …)
├── stores/         Zustand untuk autentikasi, workspace Agent, audio, dan preferensi laporan
├── test/           Pengujian frontend dengan Vitest dan React Testing Library
├── utilities/      23 modul logika dan helper global
│   ├── api/          Transport JSON, autentikasi request, adapter staf
│   ├── auth/         Pengelolaan sesi dan refresh token
│   ├── audio/        WebRTC, musik tunggu, waveform, ketersediaan rekaman
│   ├── performance/  Agregasi performa dan ekspor CSV
│   └── routing/      Routing per workspace
├── pages/          Halaman per workspace (agent, supervisor/, admin/)
├── App.tsx         Login, pemilihan workspace per peran, dan routing
├── index.css       Tailwind dan token desain
└── types.ts        Tipe domain frontend
```

## Ringkasan hasil perbaikan

- Enam poin audit mentor selesai, termasuk pagination rekaman, konsistensi Agent dan History, loading, hook pengujian, tujuh endpoint dengan `req.params`, serta konsolidasi helper ke folder `utilities`.
- Delapan tahap perbaikan Chapter 9 untuk frontend web selesai, mencakup Zustand dan Immer, autentikasi, routing, state asinkron, Recharts, validasi, responsivitas dan pengujian.
- Request REST disesuaikan dengan halaman dan filter aktif. Fraud Watchlist memeriksa riwayat per 15 panggilan, menggabungkan event tersimpan dengan SSE, dan merekonsiliasi batch terbaru setiap 30 detik selama halaman aktif. Metadata rekaman hanya diperiksa saat detail panggilan Supervisor dibuka.
- Pemanggilan API, sesi lintas tab dan refresh token tetap terhubung dengan kontrak backend yang sudah tersedia.

### Hasil verifikasi frontend terakhir

| Pemeriksaan | Hasil |
|---|---|
| Unit dan integration testing serta import modul/aset | 304/304 lulus, 20 file testing |
| Coverage skenario perilaku | 77/77 lulus, line coverage 65,47% |
| Production build, ESLint dan audit statis | Lulus |
| Pemeriksaan browser setelah konsolidasi utilities | 66/66 skenario pada tiga ukuran layar |
| Navigasi dua arah riwayat dan rekaman | 9/9 skenario browser lulus |
| Fraud Watchlist | Alert tersimpan tetap terlihat setelah refresh dalam pengujian langsung pada aplikasi pengguna |

Pengujian otomatis dan responsivitas menggunakan mock API dan data sintetis. Pengujian langsung Fraud Watchlist memverifikasi pemulihan alert dan navigasi ke detail; integrasi produksi keseluruhan dan presentasi ALP masih memerlukan verifikasi tersendiri. Sesi login staf menggunakan `localStorage` sesuai kebutuhan login lintas tab dan restart browser yang disepakati. Audit lengkap tersedia di [README-AUDIT.md](README-AUDIT.md) dan skenario pengujian di [QA-CHECKLIST.md](QA-CHECKLIST.md).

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
