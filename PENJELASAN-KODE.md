# Penjelasan Kode Frontend CallCS

Dokumen ini menjelaskan isi folder `src/`, library yang dipakai, dan keputusan teknis penting. Gambaran fitur ada di [RINGKASAN-FRONTEND.md](RINGKASAN-FRONTEND.md), dan cara menjalankan proyek ada di [README.md](README.md).

## Daftar isi

1. [Alur data secara singkat](#1-alur-data-secara-singkat)
2. [`components/`](#2-components)
3. [`hooks/`](#3-hooks)
4. [`lib/`](#4-lib)
5. [`data/`](#5-data)
6. [Library yang dipakai](#6-library-yang-dipakai)
7. [Protected route](#7-protected-route)
8. [Penyimpanan sesi](#8-penyimpanan-sesi)
9. [Catatan kerapian](#9-catatan-kerapian)

## 1. Alur data secara singkat

```
Backend (REST, Socket.IO, SSE)
        │
   api/ · lib/staffApi · lib/backend      ← mengambil data, mengubah ke tipe frontend
        │
   hooks/                                 ← menyimpan state dan memuat data
        │
   pages/                                 ← menggabungkan data dan memilih halaman
        │
   components/ (templates → organisms → molecules → atoms)   ← hanya menampilkan UI
```

Komponen tidak memanggil backend. Mereka menerima data lewat props dari `pages/`, yang mendapatkannya dari `hooks/`.

## 2. `components/`

Memakai pola **atomic design**: dari elemen terkecil ke kerangka halaman.

### Atoms: elemen terkecil, tanpa logika bisnis

| File | Fungsi |
|---|---|
| Avatar | Lingkaran inisial dengan warna per orang |
| Button | Tombol dengan varian (`primary`, `outline`, `danger`, dll.) dan ukuran |
| Card | Permukaan putih membulat dengan bayangan |
| CardArt | Gambar mini kartu debit BNI |
| CheckMark | Ikon centang, silang, atau lingkaran kosong untuk checklist |
| Divider, Dot | Garis pemisah dan titik status |
| Heading | Judul bagian |
| Logo | Logo wondr, berwarna atau putih |
| Pill | Label kecil berwarna untuk status dan kategori |
| ProgressBar, SplitBar | Bar progres dan bar dua warna (selesai vs tiket) |
| Sparkline | Grafik garis mini |
| Select, TextInput, TextArea, fieldStyles | Kolom isian dan gaya bersamanya |
| icons | Semua ikon SVG, mengikuti warna teks |

### Molecules: gabungan atom yang dipakai ulang

| File | Fungsi |
|---|---|
| Modal, Drawer | Dialog di tengah dan panel samping kanan |
| Toast | Notifikasi singkat |
| Field | Label, kontrol, dan pesan error |
| ChipGroup, SegmentedControl, NavTabs | Pilihan satu dari banyak dan tab navigasi |
| AgentStatusCard | Kartu satu agent di grid wallboard |
| AudioLevelMeter, Waveform, RttChart | Meter suara, gelombang rekaman, grafik RTT |
| CountdownRing | Hitung mundur melingkar |
| DataItem, StatCard, StatItem, KpiTile, TrendKpiCard | Pasangan label-nilai dan kartu angka KPI |
| DataNotice, ResourceNotice | Pesan memuat, error, dan tombol coba lagi |
| ChartCard, LegendItem | Kartu grafik dan legendanya |
| CallRow, DebitCardRow | Satu baris panggilan dan satu kartu debit dengan tombol blokir |
| QueueTile, SlaAlertItem | Kartu antrean dan item pelanggaran SLA |
| EscalationTicketCard, TicketItem, TicketListItem, TicketNoteItem, TicketProgress | Berbagai tampilan tiket, catatan, dan tracker 3 langkah |
| ChecklistItem, Timeline | Item checklist dan daftar kejadian panggilan |
| RatingCard, StarRating | Rating bintang dan kartu inbox rating rendah |

### Organisms: bagian halaman per fitur

| Folder | Isi |
|---|---|
| `auth/` | LoginBrand (kolom brand dan teks legal), LoginForm (form login dan akun demo) |
| `call/` | ActiveCallCard (kontrol panggilan), IncomingCallModal (screen-pop), GuestVerificationCard dan GuestScopeCard (verifikasi tamu dan cakupan aksinya), Customer360Card, DebitCardsCard dengan BlockCardModal dan BlockResultModal, ReportFraudModal, ConsentCard, CallTimelineCard, NotesCard, OpenTicketsCard, MiniTicketForm |
| `console/` | Header, AvailabilityBar (status agent), CallBanner (pengingat panggilan berjalan) |
| `home/` | Kartu Halaman Utama agent: hero siap terima, ringkasan hari ini, riwayat terbaru, tiket follow-up, kesiapan audio |
| `wrapup/` | Ringkasan panggilan, checklist penutupan, catatan akhir, panel Mini-Ticket, timer 30 detik |
| `history/` | Filter, tabel yang dikelompokkan per hari, dan KPI riwayat |
| `tickets/` | Daftar tiket, detail, form catatan, dan dialog ubah status |
| `performance/` | KPI, volume per hari, hasil panggilan, tren FCR, kategori, dan peringkat agent |
| `wallboard/` | Grid status agent, KPI lantai, dialog paksa offline, ringkasan antrean, kartu pelanggaran SLA |
| `fraud/`, `recovery/`, `escalation/`, `qa/` | Halaman supervisor: alert fraud, antrean telepon balik, papan tiket SLA dengan dialog penugasan, daftar rekaman, pemutar, diagnostik VoIP, dan inbox rating rendah |
| `shell/`, `supervisor/` | WorkspaceHeader (header bersama semua workspace), SupervisorHeader, LivePill |

### Templates: kerangka tata letak, tanpa isi

| File | Fungsi |
|---|---|
| AuthTemplate | Layout login dua kolom |
| ConsoleTemplate | Header, status bar, konten, dan overlay |
| PageTemplate | Judul, deskripsi, aksi, dan konten halaman sekunder |
| HomeTemplate, CallTemplate, WrapUpTemplate | Grid Beranda, tiga kolom panggilan aktif, dan layout wrap-up |
| WallboardTemplate, SplitTemplate, ListDetailTemplate | Layout wallboard, utama-samping, dan daftar-detail |

## 3. `hooks/`

State dan pemuatan data.

| File | Fungsi |
|---|---|
| useAgentConsole | Pusat state Agent Console: socket, status, panggilan masuk dan aktif, audio, verifikasi, blokir, fraud, catatan, dan tiket |
| useResource | Memuat data per key, membatalkan request lama, mendukung polling. Berisi juga `usePrefetchedResource` untuk memuat di latar belakang |
| useSupervisorLive | Snapshot wallboard (polling 5 detik), tiket terbuka, dan callback |
| useDashboardAlerts | Menerima alert fraud real-time lewat SSE dan menyambung ulang otomatis |
| useTeamCallHistory | Menghitung riwayat panggilan tim per hari atau minggu |
| useAudioDevices | Membaca mic dan speaker, izin mikrofon, jaringan, tes mic, dan tes speaker |
| useAudioLevels | Level suara panggilan (0–100) di luar state React agar hanya meter yang ter-render ulang |
| usePlayback | Jam pemutaran rekaman tiruan. **Tidak dipakai saat ini** |
| useSupervisorDashboard | Reducer lama untuk supervisor dari data contoh. **Tidak dipakai saat ini** |

### `stores/` (Zustand)

State global yang dipakai bersama banyak bagian aplikasi. Semua store memakai middleware `immer`, jadi update ditulis seperti mutasi biasa (`state.message = …`) tetapi hasilnya tetap immutable.

| File | Fungsi |
|---|---|
| authStore | Sesi login (`session`, `staff`, `login`, `signOut`). Disimpan ke `localStorage` lewat middleware `persist`, diperbarui dengan refresh token, dan diselaraskan antar tab. Lihat [bagian 8](#8-penyimpanan-sesi) |
| toastStore | Pesan Toast. Halaman memanggil `notify("…")` langsung, tanpa prop `notify`; `<ToastOutlet />` di tiap workspace yang menampilkannya |
| clockStore | Satu jam untuk seluruh aplikasi. `useNow(resolusi)` hanya membuat komponen render ulang saat waktu pada resolusi itu berubah: `useNow(60_000)` sekali per menit, `<Ticker>` tiap detik |

Pola yang dipakai:
- **Pilih bagian kecil dari store.** Komponen memilih `staff`, bukan `session`, karena `staff` tetap objek yang sama saat token diperbarui. Halaman dan panggilan aktif tidak render ulang setiap 15 menit.
- **Timer per detik dibungkus `<Ticker>`.** Halaman Agent dan Supervisor memakai `useNow(60_000)` untuk statistik hari ini, salam, riwayat dan performa. Hanya bagian yang menampilkan detik (status bar, durasi panggilan, hitung mundur dering, wrap-up, wallboard, SLA) yang render ulang tiap detik.
- **Logika di luar React tetap bisa membaca store** lewat `useAuthStore.getState()`, misalnya penanganan 401 di `api/http.ts`.

## 4. `lib/`

Logika tanpa UI.

| File | Fungsi |
|---|---|
| apiFetch | Klien REST ringan untuk halaman login, supaya tidak menarik mediasoup |
| backend | `VoiceEngine`: koneksi Socket.IO, mediasoup (WebRTC), meter level, dan statistik jaringan |
| staffApi | Tipe respons backend untuk staf dan fungsi `request`, serta pengubah event dan tiket ke tipe UI |
| workspaceRoutes | Daftar path per peran, `workspacePaths`, dan hook `useWorkspacePage` |
| labels | Nama tampilan bahasa Indonesia untuk semua kode enum backend |
| tones | Pemetaan kategori, mode, dan status tiket ke warna Pill |
| tickets | Kategori tiket default untuk tiap alasan telepon |
| supervisor | Aturan wallboard: SLA antrean (60 detik darurat, 5 menit standar), status lantai, dan deteksi pelanggaran |
| agentPerformance | Laporan performa dihitung di browser dari panggilan agent atau tim, plus ekspor CSV |
| myPerformance, performance | Tipe dan helper laporan performa (delta, kategori, peringkat) dan ringkasan periode |
| format, time | Format angka dan persen, serta format jam, tanggal, dan rentang waktu |
| people | Inisial, warna avatar, dan penyamaran nomor HP dan CIF |
| birthDate | Masker dan validasi tanggal lahir DD/MM/YYYY |
| holdMusic | Melodi musik tunggu, dipakai saat tahan dan tes speaker |
| waveform | Profil kerasnya rekaman untuk pemutar QA |
| download | Menyimpan CSV dengan BOM agar terbaca di Excel |

## 5. `data/`

Data contoh.

| File | Isi | Status |
|---|---|---|
| `sample.ts` | Agent, antrean, pengumuman, panggilan, dan tiket contoh dari desain awal | Tidak dipakai lagi |
| `supervisorSample.ts` | Tim, lantai, alert, recovery, tiket SLA, dan rekaman contoh | Masih dipakai untuk konstanta (nama tim, SLA tiket, batas telepon balik). Datanya sudah diganti API |
| `agentPerformanceSample.ts` | Definisi periode untuk halaman Performa | Dipakai untuk label dan pengaturan periode |

## 6. Library yang dipakai

### Masuk ke aplikasi

| Library | Fungsi |
|---|---|
| react | Inti UI. Hook yang paling sering dipakai: `useState` (35×), `useId` (20×), `useEffect` (12×), `useRef` (7×). Juga `lazy` dan `Suspense` untuk memuat workspace per peran |
| react-dom | `createRoot` di [main.tsx](src/main.tsx) memasang aplikasi ke elemen `#root`. Dipakai satu kali, tetapi wajib ada |
| react-router | Navigasi tanpa reload: `BrowserRouter`, `Routes`, `Route`, `Navigate`, `useLocation`, `useNavigate` |
| socket.io-client | WebSocket dua arah untuk panggilan masuk, perubahan status, persetujuan rekaman, dan signaling WebRTC |
| mediasoup-client | Sisi klien WebRTC ke SFU untuk audio dua arah. Dimuat dengan `import()` dinamis, baru diunduh saat panggilan pertama |
| zustand | State global di `src/stores/`: sesi login (dengan middleware `persist`), Toast, dan jam bersama |
| immer | Middleware `zustand/middleware/immer`: update store ditulis seperti mutasi, hasilnya tetap immutable |
| @fontsource-variable/inter | Font Inter disertakan sendiri, tanpa Google Fonts |
| tailwindcss | Gaya lewat kelas utilitas, dengan token desain di blok `@theme` |

### Build dan pengembangan

| Library | Fungsi |
|---|---|
| vite, @vitejs/plugin-react, @tailwindcss/vite | Dev server, proxy ke backend, build produksi, JSX, dan Tailwind |
| @rolldown/plugin-babel, babel-plugin-react-compiler | Menjalankan React Compiler yang memoize komponen otomatis |
| typescript | Pengecekan tipe lewat `tsc -b` |

### Pengujian dan kualitas kode

| Library | Fungsi |
|---|---|
| vitest, jsdom | Test runner dan browser tiruan |
| @testing-library/react, user-event, jest-dom | Merender komponen, mensimulasikan ketikan dan klik, serta matcher tambahan |
| eslint, typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh | Memeriksa kode, aturan hooks, dan kompatibilitas hot reload |

### Yang sengaja tidak dipakai

- **Tidak ada library UI atau grafik.** Grafik, modal, dan ikon ditulis sendiri dengan SVG dan Tailwind. Ini menjaga bundle kecil (login sekitar 297 kB).
- **Tidak ada axios, Redux, atau React Query.** API dipanggil dengan `fetch` bawaan, dan state ditangani hook buatan sendiri.
- `mediasoup-client` (±228 kB) dan `socket.io-client` hanya dimuat setelah login sebagai agent.

## 7. Protected route

Rute dilindungi dengan pola **layout route** milik react-router. Penjaganya ada di [ProtectedRoute.tsx](src/routes/ProtectedRoute.tsx), dan susunan rutenya ada di [App.tsx](src/App.tsx).

| Penjaga | Tugas |
|---|---|
| `RequireAuth` | Tanpa sesi, semua alamat dialihkan ke `/login`. Alamat tujuan disimpan, jadi setelah login pengguna kembali ke halaman itu. |
| `RequireRole` | Staf dengan peran lain dialihkan ke workspace-nya sendiri, misalnya supervisor yang membuka `/agent/tiket` dikirim ke `/supervisor`. Alamat yang tidak dikenal di dalam workspace menampilkan halaman 404. |

Aturan lain:
- `/login` mengalihkan staf yang sudah login ke workspace-nya.
- `/` membuka halaman pertama workspace sesuai peran.
- Alamat yang tidak ada menampilkan [NotFoundPage](src/pages/NotFoundPage.tsx).
- Sesi berakhir otomatis lewat timer dari `expiresAt`, dan respons 401 dari backend juga memicu logout. Keduanya membuat `RequireAuth` mengarahkan ke `/login`.
- Fungsi bantu `homePath` dan `afterLoginPath` ada di [workspaceRoutes.ts](src/lib/workspaceRoutes.ts).

Setiap peran tetap memakai **satu rute bersama** (`/agent/*`, `/supervisor/*`, `/admin/*`). Pindah tab hanya mengganti URL tanpa membuat ulang konsol, sehingga koneksi suara dan panggilan aktif tidak terputus.

Semua perilaku ini diuji di [workspace.test.tsx](src/test/workspace.test.tsx).

**Batasan:** ini pengaman tampilan. Keamanan sesungguhnya ada di backend, yang menolak token dengan peran yang salah.

## 8. Penyimpanan sesi

Sesi login disimpan di `localStorage` lewat middleware `persist` dari Zustand dan diperbarui otomatis dengan **refresh token** dari backend. Logikanya ada di [authStore.ts](src/stores/authStore.ts). Sesi dari versi sebelum Zustand (tanpa pembungkus `{ state, version }`) tetap dibaca, jadi pengguna tidak perlu login ulang setelah update.

| Token | Umur | Kegunaan |
|---|---|---|
| Access token (`token`) | 15 menit | Dikirim di setiap permintaan, Socket.IO dan SSE |
| Refresh token (`refreshToken`) | 7 hari, diganti setiap kali dipakai | Ditukar ke `POST /api/auth/staff/refresh` untuk pasangan token baru |

Cara kerjanya:
- **Diperbarui sebelum habis.** Sekitar satu menit sebelum access token kedaluwarsa, sesi diperbarui di latar belakang.
- **401 diperbarui lalu diulang.** Kalau permintaan tetap mendapat 401, token diperbarui sekali, lalu permintaan diulang. Logout hanya terjadi kalau refresh token ditolak.
- **Satu tab memperbarui pada satu waktu.** Backend menganggap refresh token lama yang dipakai ulang sebagai pencurian dan mencabut semua sesi. Karena itu hanya satu tab yang memperbarui sekaligus (Web Locks), dan tab lain mengikuti lewat event `storage`.
- **Token terbaru dibaca saat dipakai.** Token dibaca lewat `currentAuthToken()`, jadi pembaruan token tidak membuat ulang Agent Console dan panggilan aktif tidak terputus.
- **Keluar mencabut refresh token.** Tombol keluar memanggil `POST /api/auth/staff/logout`. Tab lain ikut keluar.

| | Dulu (`sessionStorage`) | Sekarang (`localStorage` + refresh token) |
|---|---|---|
| Bertahan saat refresh halaman | Ya | Ya |
| Tab baru otomatis login | Tidak | Ya |
| Bertahan setelah browser ditutup | Tidak | Ya, sampai 7 hari |
| Login ulang setiap token habis | Ya | Tidak |

**Batasan:**
- Rentan terhadap XSS: skrip berbahaya bisa membaca refresh token, yang berlaku 7 hari. Hindari skrip pihak ketiga dan pasang header Content-Security-Policy saat deploy.
- Di komputer bersama, staf harus menekan tombol keluar. Menutup browser saja tidak mengakhiri sesi.
- Pengaman yang lebih kuat adalah refresh token di cookie `HttpOnly`, tetapi itu perlu perubahan di backend.

## 9. Catatan kerapian

File yang sepertinya tidak terpakai lagi, berdasarkan pencarian impor (belum dikonfirmasi lewat build):

- `data/sample.ts`
- `hooks/usePlayback.ts`
- `hooks/useSupervisorDashboard.ts`
- sebagian `lib/myPerformance.ts`, yang tumpang tindih dengan `lib/agentPerformance.ts`
