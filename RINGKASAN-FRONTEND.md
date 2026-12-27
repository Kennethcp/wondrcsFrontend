# Ringkasan Frontend CallCS (wondr Care)

Dokumen ini menjelaskan apa saja yang sudah dibangun di frontend web staf **CallCS / wondr Care**: halaman, fitur, cara frontend terhubung ke backend, dan keputusan teknis penting. Cara menjalankan proyek ada di [README.md](README.md). Daftar fitur seluruh sistem (termasuk aplikasi mobile dan backend) ada di [Features.md](Features.md).

## Gambaran umum

CallCS adalah workspace web untuk staf Customer Service wondr. Nasabah menelepon dari aplikasi wondr lewat VoIP (tanpa pulsa), dan staf menerimanya langsung di browser.

Aplikasi ini terdiri dari satu halaman login dan tiga workspace. Workspace yang terbuka ditentukan oleh peran akun:

| Peran | Workspace | Alamat | Kegunaan |
|---|---|---|---|
| Agent | Agent Console | `/agent` | Menerima dan menangani panggilan nasabah |
| Supervisor | Supervisor Dashboard | `/supervisor` | Memantau lantai CS, fraud, tiket, dan kualitas |
| Admin | Admin Portal | `/admin/staf` | Mengelola akun staf |

Kalau pengguna membuka alamat milik peran lain (misalnya supervisor membuka `/agent/tiket`), aplikasi mengarahkannya ke workspace miliknya sendiri.

## 1. Halaman login

- Login memakai email dan password staf (`POST /api/auth/staff/login`).
- Sesi disimpan di browser dan otomatis keluar saat token kedaluwarsa atau saat backend membalas 401.
- Alamat yang dibuka sebelum login tetap dipertahankan, jadi setelah login pengguna langsung sampai di halaman tujuan.
- Saat mode development, tersedia tombol akun demo (Agent 1, Agent 2, Supervisor, Admin) untuk mengisi form otomatis.
- Tampilan muat dalam satu layar tanpa scroll di desktop dan tablet:
  - layar lebar: dua kolom (brand di kiri, form di kanan);
  - tablet portrait dan HP: satu kolom.

## 2. Agent Console

Navigasi: **Halaman Utama**, **Riwayat**, **Ticket**, **Performa**. Di bagian atas ada bar status ketersediaan agent.

### 2.1 Status ketersediaan

- Agent memilih sendiri **Tersedia**, **Istirahat**, atau **Offline**.
- Status **Dalam panggilan** dan **Wrap-up** diatur oleh sistem.
- Perubahan status dikirim ke backend (`PUT /api/staff/me/availability`). Status terbaru diterima lewat Socket.IO (`agent_state`).

### 2.2 Halaman Utama

| Kartu | Isi |
|---|---|
| Siap menerima panggilan | Status agent dan ajakan untuk mulai menerima panggilan |
| Hari ini | Ringkasan panggilan selesai, rata-rata durasi, dan tiket baru milik agent hari ini |
| Kesiapan audio | Mikrofon dan speaker yang dipakai browser, izin mikrofon, kondisi jaringan, tes mikrofon dengan meter level, tes speaker, dan izin notifikasi panggilan |
| Panggilan terakhir | Enam panggilan terbaru hari ini milik agent; menekan salah satunya membuka detail panggilan |
| Tiket follow-up | Tiket milik agent yang masih perlu ditindaklanjuti; menekan salah satunya membuka tiket itu di halaman Ticket |

### 2.3 Panggilan masuk (screen-pop)

Saat ada panggilan, muncul popup berisi:

- hitung mundur 30 detik;
- label **Darurat** untuk blokir kartu dan laporan fraud;
- mode penelepon: nasabah login atau tamu;
- lama nasabah menunggu di antrean;
- **alasan menelepon** yang dipilih nasabah di aplikasi, beserta konteks transaksi atau kartu kalau ada.

Selama berdering, ada **nada dering**, judul tab berubah menjadi "Panggilan masuk", dan **notifikasi browser** muncul kalau agent sedang membuka tab atau aplikasi lain. Izin notifikasi diaktifkan dari kartu Kesiapan audio. Notifikasi hanya memuat alasan dan mode penelepon, tanpa nama nasabah.

Agent bisa **Terima** atau **Tolak**. Kalau tidak dijawab, panggilan kembali ke antrean.

### 2.4 Panggilan aktif

**Audio**
- Kontrol panggilan berupa **pop-up mengambang** yang bisa digeser, dikecilkan, dan dibesarkan, untuk nasabah login maupun tamu.
- Suara berjalan lewat WebRTC langsung di browser, terhubung ke SFU mediasoup. Signaling memakai Socket.IO.
- Kontrol yang tersedia:
  - **Bisukan**;
  - **Tahan / Lanjutkan** dengan ikon pause/play (`POST /api/calls/{uuid}/hold` dan `/resume`); suara kedua pihak berhenti, kejadiannya tercatat di timeline, dan status tahan tetap ada setelah halaman dimuat ulang;
  - **Sambung ulang** untuk memperbarui sesi audio kalau suara putus (`POST /api/calls/{uuid}/session`).
- Meter level suara agent dan nasabah tampil secara real-time.

**Persetujuan rekaman**
- Kartu yang menunjukkan pilihan nasabah: Menunggu jawaban, Disetujui, atau Ditolak.

**Data nasabah**
- *Nasabah login:* profil nasabah (Customer 360), kartu debit, dan tiket yang masih terbuka.
- *Tamu:*
  - Form **verifikasi identitas** berisi nomor HP, tanggal lahir dengan format DD/MM/YYYY, dan nama ibu kandung.
  - Ada 3 kesempatan. Setelah 3 kali gagal, form terkunci.
  - Setelah terverifikasi, nama dan nomor HP nasabah diambil dari data customer.
  - Kartu **Cakupan aksi tamu** menjelaskan aksi yang boleh dan tidak boleh dilakukan untuk tamu. Setelah terverifikasi, aksi yang diizinkan dijalankan dari kartu ini.
  - **Blokir kartu dan laporan fraud untuk tamu** butuh **verifikasi tambahan** dari API:
    1. Agent mengirim nomor rekening *atau* 4 digit terakhir kartu (`POST /api/calls/{uuid}/transaction-check`).
    2. Jika cocok, muncul maksimal 10 transaksi terakhir (90 hari). Agent mencentang yang disebutkan nasabah, minimal 2 (batas ini aturan di frontend), lalu memilih cocok atau tidak cocok (`…/transaction-check/decision`).
    3. Jika cocok, daftar kartu dan laporan fraud terbuka sampai panggilan selesai.
  - Nomor atau transaksi yang tidak cocok memakai 3 kesempatan yang sama dengan verifikasi identitas. Daftar transaksi tidak pernah disimpan di browser.

**Aksi protektif**
- **Blokir kartu debit** dengan alasan Hilang, Dicuri, Fraud, atau Lainnya. Hasilnya berupa nomor referensi blokir.
- **Laporkan fraud** dengan ringkasan laporan.

**Catatan dan timeline**
- Catatan agent disimpan ke panggilan.
- Timeline mencatat setiap kejadian panggilan: diterima, ditahan, verifikasi, blokir, dan seterusnya.

**Tiket follow-up**
- Mini-Ticket bisa dibuat saat panggilan berlangsung.

### 2.5 Wrap-up (30 detik setelah panggilan)

- Ringkasan panggilan dan hitung mundur wrap-up.
- Checklist penutupan dan catatan akhir.
- Panel untuk membuat Mini-Ticket kalau masalah belum selesai.

### 2.6 Riwayat

- Daftar panggilan agent dengan filter dan ringkasan angka (KPI).

### 2.7 Ticket

- Daftar tiket follow-up yang **ditugaskan ke agent itu sendiri** dan detailnya. Filter **Semua** menampilkan tiket dari semua agent beserta penanggung jawabnya. Daftar dibagi 6 tiket per halaman, dengan tombol pindah halaman di atas dan di bawah daftar.
- Pencarian berdasarkan nomor tiket, judul, atau nama nasabah. Pencarian dilakukan di server, jadi mencakup semua halaman.
- Status tiket bisa diubah: Dibuat → Diproses ⇄ Menunggu nasabah → Selesai / Dibatalkan.
- Saat menyelesaikan tiket atau meminta konfirmasi nasabah, muncul dialog untuk mengisi catatan.
- Catatan tiket bisa **publik** (terlihat nasabah) atau **internal** (hanya staf).

### 2.8 Performa

- Performa pribadi agent per periode. Angkanya dihitung backend (`GET /api/staff/me/performance`) dengan batas hari, minggu, dan bulan WIB. Tiket yang dibatalkan tidak dihitung.
- Isi halaman:
  - KPI;
  - volume panggilan;
  - hasil panggilan;
  - tren penyelesaian di panggilan pertama (FCR);
  - distribusi per kategori.
- Data bisa diekspor ke CSV dengan format yang bisa langsung dibuka di Excel.
- Data dimuat saat halaman dibuka, satu request per periode.

## 3. Supervisor Dashboard

Navigasi: **Wallboard**, **Performa**, **Fraud Watchlist**, **Recovery**, **Tiket & SLA**, **QA & Rekaman**.

| Halaman | Isi | Sumber data |
|---|---|---|
| Wallboard | Antrean darurat dan standar, pelanggaran SLA, KPI lantai CS, grid status agent. Grid bisa difilter per status, dan ada tombol **Paksa offline** dengan dialog konfirmasi. | Snapshot dashboard, diperbarui tiap 5 detik |
| Performa | Tren tim, distribusi kategori, dan peringkat agent | `/api/dashboard/performance` |
| Fraud Watchlist | Alert verifikasi gagal 3 kali dan laporan fraud | Stream real-time (SSE) `/api/dashboard/stream` |
| Recovery | Panggilan tidak terjawab dan gagal tersambung untuk ditelepon balik | `/api/dashboard/callbacks` |
| Tiket & SLA | Papan tiket terbuka dan tiket yang melewati SLA, serta dialog untuk menugaskan tiket ke staf. Menekan tiket membuka detailnya: orang terkait, keterangan, panggilan asal, dan seluruh riwayat | `/api/tickets` dan `/api/tickets/{ticketNo}`, diperbarui tiap 30 detik |
| QA & Rekaman | Daftar rekaman yang disetujui nasabah, pemutar dengan waveform, dan diagnostik koneksi WebRTC (RTT, jitter, packet loss, direct/relay) | `/api/recordings` |

## 4. Admin Portal

**Manajemen Staf** (`/admin/staf`) menyediakan:

- daftar staf dengan halaman (paging);
- tambah dan ubah akun Agent, Supervisor, dan Admin;
- nonaktifkan akun;
- paksa agent offline.

## 5. Komunikasi dengan backend

| Jalur | Dipakai untuk |
|---|---|
| REST (`/api/...`) | Login, panggilan, tiket, staf, customer, dashboard, rekaman |
| Socket.IO (`/ws/signaling`) | Panggilan masuk, perubahan status panggilan dan agent, persetujuan rekaman, signaling WebRTC |
| WebRTC (mediasoup-client) | Audio dua arah antara agent dan nasabah lewat SFU, dengan TURN sebagai cadangan |
| Server-Sent Events | Alert fraud real-time untuk supervisor |

Catatan:

- Saat development, Vite meneruskan `/api`, `/ws/signaling`, dan `/health` ke backend. Alamat backend diatur lewat `BACKEND_URL`.
- Respons backend diubah ke tipe frontend di `src/api/mappers.ts`, jadi komponen tidak bergantung langsung pada bentuk data backend.
- Kode enum backend (`BLOCK_CARD`, `WRAP_UP`, `CALL_ANSWERED`, dst.) hanya dipakai untuk logika. Teks yang dilihat pengguna diambil dari `src/utilities/labels.ts`.
- Fitur yang belum punya endpoint di backend disembunyikan, supaya tidak menampilkan data palsu.

## 6. Arsitektur kode

### Teknologi

React 19 dengan React Compiler, TypeScript, Vite 8, Tailwind CSS v4, React Router, Socket.IO, mediasoup-client, serta Vitest dan Testing Library untuk pengujian.

### Struktur komponen (atomic design)

| Lapisan | Contoh |
|---|---|
| Atoms | Button, Pill, Card, Avatar, ikon, CheckMark |
| Molecules | Modal, Field, AudioLevelMeter, CountdownRing, Timeline, KpiTile |
| Organisms (per fitur) | `call/`, `home/`, `wrapup/`, `tickets/`, `history/`, `performance/`, `wallboard/`, `fraud/`, `recovery/`, `escalation/`, `qa/`, `auth/` |
| Templates | AuthTemplate, ConsoleTemplate, CallTemplate, WrapUpTemplate, WallboardTemplate, ListDetailTemplate |
| Pages | Satu file per halaman di `src/pages/` |

### Hooks dan logika utama

| File | Peran |
|---|---|
| `hooks/useAgentConsole.ts` | State Agent Console: status, panggilan aktif, verifikasi, blokir, fraud, catatan, tiket |
| `hooks/useSupervisorLive.ts` | Data live supervisor: snapshot wallboard, tiket terbuka, callback |
| `hooks/useDashboardAlerts.ts` | Koneksi SSE untuk alert fraud, dengan sambung ulang otomatis |
| `hooks/useAudioDevices.ts` | Deteksi perangkat audio, tes mikrofon, dan tes speaker |
| `hooks/useAudioLevels.ts` | Level suara live tanpa me-render ulang seluruh console |
| `hooks/useResource.ts` | Memuat data dengan pembatalan request, polling, dan prefetch |
| `utilities/audio/backend.ts` | Voice engine WebRTC (mediasoup), meter level, dan statistik koneksi |
| `utilities/performance/agentPerformance.ts`, `utilities/performance/performance.ts` | Persentase, perbandingan, label, dan CSV dari laporan performa backend |
| `utilities/labels.ts` | Label bahasa Indonesia untuk kode enum backend |

## 7. Performa aplikasi

- **Code splitting per peran:** kode Agent, Supervisor, dan Admin dipisah. Agent tidak mengunduh kode Supervisor, dan sebaliknya.
- **mediasoup-client dimuat saat dibutuhkan:** library WebRTC (±228 kB) baru diunduh saat panggilan pertama dimulai. Halaman login hanya memuat ±297 kB.
- **Warmup dev server:** halaman diproses sejak `npm run dev` berjalan, jadi pembukaan pertama lebih cepat.
- **Performa dihitung di backend:** halaman Performa memuat satu laporan ringkas per periode, bukan riwayat panggilan.

## 8. Pengujian

Pengujian otomatis dijalankan dengan `npm test` (Vitest dan Testing Library). Yang diuji:

| Area | Skenario |
|---|---|
| Agent | Verifikasi tidak terkirim kalau jawaban kosong; verifikasi terkunci setelah 3 kali gagal |
| Agent | Tes speaker menampilkan level suara dan mengosongkannya setelah berhenti |
| Agent | Kartu persetujuan rekaman berubah sesuai keputusan nasabah |
| Supervisor | Filter status agent dan tombol Paksa offline memilih agent yang benar |
| Akses | Halaman staf meminta login kalau belum ada sesi; supervisor diarahkan keluar dari halaman agent |

Checklist QA lengkap, termasuk skenario manual, ada di [QA-CHECKLIST.md](QA-CHECKLIST.md).
