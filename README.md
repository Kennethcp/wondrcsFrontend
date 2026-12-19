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
- **Fraud Watchlist:** alert verifikasi gagal dan laporan fraud secara real-time.
- **Recovery:** daftar panggilan tidak terjawab dan gagal tersambung untuk ditelepon balik.
- **Tiket & SLA:** papan eskalasi untuk menugaskan atau memindahkan tiket ke staf.
- **QA & Rekaman:** pemutar rekaman yang sudah mendapat persetujuan nasabah, rating rendah, dan diagnostik koneksi WebRTC.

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
├── lib/            Logika tanpa UI: VoiceEngine (WebRTC), label, format waktu, aturan supervisor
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
