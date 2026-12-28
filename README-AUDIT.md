# Hasil Perbaikan Audit Mentor — Frontend Web CallCS

Dokumen ini merangkum hasil perbaikan enam poin audit mentor pada frontend web staf wondr Care, bagian dari proyek capstone bootcamp BNI. Perbaikan mencakup workspace Agent, Supervisor, dan Admin, serta struktur kode dan pengujian frontend.

**Status per 22 Desember 2026 — enam poin audit mentor selesai (6/6). Delapan tahap perbaikan Chapter 9 dalam cakupan frontend web selesai.**

## 1. Checklist audit

| No. | Poin audit mentor | Hasil implementasi | Status |
|---|---|---|---|
| 1 | Pagination pada halaman rekaman | Pagination 10 rekaman per halaman dan filter berdasarkan rentang tanggal. | ✅ Selesai |
| 2 | Kesesuaian panggilan di halaman Agent dan History | Beranda dan riwayat menggunakan sumber data dasar yang sama, termasuk pembaruan realtime serta pemuatan hasil filter sesuai kebutuhan. | ✅ Selesai |
| 3 | Indikator loading untuk pengguna | Indikator pengambilan data, proses tindakan, dan penanganan kegagalan request. | ✅ Selesai |
| 4 | Penggunaan `beforeEach()` dan `afterEach()` | Hook global berlaku untuk semua tes. Suite dengan fixture, mock, atau komponen memakai hook lokal sesuai kebutuhan. | ✅ Selesai |
| 5 | Penggunaan `req.params` pada beberapa API | 12 kombinasi method dan endpoint memakai parameter URL dengan validasi bersama di kedua HTTP helper frontend. | ✅ Selesai |
| 6 | Folder utilities global | Seluruh modul `lib` dan utilities dikonsolidasikan ke `src/utilities`; function duplikat dan transport REST disatukan. | ✅ Selesai |

## 2. Detail implementasi

### Poin 1 — Pagination halaman rekaman Supervisor

- Daftar rekaman memuat 10 rekaman per halaman melalui API.
- Filter tanggal menyediakan pilihan Hari ini, 7 hari, dan 30 hari. Pergantian filter mengembalikan pengguna ke halaman pertama.
- Navigasi Sebelumnya dan Berikutnya memperhatikan jumlah halaman serta kondisi loading. Pergantian halaman atau rentang memuat ulang daftar saja, dengan player, posisi audio, timeline dan diagnostik tetap pada rekaman yang dipilih. Filter dan pagination tersimpan di query URL.
- Setiap rekaman menampilkan nama Agent CS, Call UUID, kategori, durasi, status verifikasi, dan waktu rekaman.

Event timeline juga telah dilengkapi dengan label berbahasa Indonesia, warna sesuai jenis event, penanda awal rekaman, serta event aktif yang mengikuti posisi audio. Pengguna dapat mengklik event untuk menuju waktu rekaman tersebut. Timeline mengikuti rentang rekaman dan tetap menampilkan verifikasi berhasil yang terjadi sebelum awal rekaman apabila tersedia.

**Lokasi implementasi**

- [QaRecordingPage.tsx](src/pages/supervisor/QaRecordingPage.tsx)
- [RecordingListCard.tsx](src/components/organisms/qa/RecordingListCard.tsx)
- [RecordingPlayerCard.tsx](src/components/organisms/qa/RecordingPlayerCard.tsx)
- [RecordingTimelineCard.tsx](src/components/organisms/qa/RecordingTimelineCard.tsx)

**Pengujian** — [recordingPagination.test.tsx](src/test/recordingPagination.test.tsx) memeriksa pagination, filter tanggal, timeline, loading audio, dan perpindahan posisi pemutaran.

### Poin 2 — Kesesuaian data panggilan Agent dan History

- Beranda memuat data panggilan yang diperlukan untuk ringkasan hari ini. Halaman History menampilkan 15 panggilan terbaru secara default.
- Data dari API dan event realtime digabungkan berdasarkan UUID panggilan agar tidak terjadi duplikasi.
- Beranda Agent dan halaman History menggunakan `state.history` sebagai data dasar yang sama. History dapat menambahkan hasil pencarian atau filter dari API sesuai pilihan pengguna.
- Ringkasan panggilan hari ini dan rata-rata durasi menggunakan function global `summarizeTodayCalls()`.

**Lokasi implementasi**

- [useAgentConsole.ts](src/hooks/useAgentConsole.ts)
- [AgentConsolePage.tsx](src/pages/AgentConsolePage.tsx)
- [HistoryPage.tsx](src/pages/HistoryPage.tsx)
- [useHistorySearch.ts](src/hooks/useHistorySearch.ts)
- [agentHistory.ts](src/utilities/agentHistory.ts)

**Pengujian** — [agentHistory.test.tsx](src/test/agentHistory.test.tsx) memeriksa konsistensi beranda dan History, pengambilan data dari beberapa halaman, dan pembaruan realtime.

### Poin 3 — Indikator loading untuk pengguna

Indikator loading memberi informasi kepada pengguna ketika aplikasi mengambil data atau menjalankan tindakan yang membutuhkan waktu. Tombol atau input terkait dinonaktifkan selama tindakan yang sedang diproses untuk mencegah pengiriman berulang.

| Workspace | Cakupan |
|---|---|
| Agent | Riwayat, tiket, perubahan status, jawaban panggilan, verifikasi, aksi kartu, fraud, penyimpanan catatan, dan wrap-up. |
| Supervisor | Wallboard, performa tim, ringkasan tindak lanjut di riwayat, daftar tiket, penugasan tiket, paksa offline, rekaman, detail, timeline, dan pemutaran audio. |
| Admin | Daftar staf dan proses perubahan data staf. |
| Autentikasi | Proses login. |

Komponen `DataNotice` menampilkan skeleton loading yang aksesibel atau pesan kegagalan dengan tombol Coba lagi. Pemuatan ulang data yang sudah tersedia memakai indikator ringkas. Hook `useResource()` menyediakan status pengambilan data dan mempertahankan data yang sudah tersedia ketika pengguna memuat ulang resource yang sama.

**Lokasi implementasi**

- [useResource.ts](src/hooks/useResource.ts)
- [DataNotice.tsx](src/components/molecules/DataNotice.tsx)
- [ResourceNotice.tsx](src/components/molecules/ResourceNotice.tsx)
- [useAgentConsole.ts](src/hooks/useAgentConsole.ts)

**Pengujian** — [loadingIndicators.test.tsx](src/test/loadingIndicators.test.tsx), [agentTickets.test.tsx](src/test/agentTickets.test.tsx), dan [recordingPagination.test.tsx](src/test/recordingPagination.test.tsx).

### Poin 4 — Penggunaan beforeEach dan afterEach

Semua tes memakai `beforeEach()` dan `afterEach()` global dari `src/test/setup.ts`. Suite yang perlu menyiapkan fixture atau membersihkan komponen juga memakai hook lokal.

- `beforeEach()` mempersiapkan fixture, container, mock, storage, atau timer sesuai kebutuhan pengujian.
- `afterEach()` melepas komponen dengan `unmount()`, menghapus container, dan mengembalikan kondisi mock, storage, serta timer sesuai kebutuhan.
- Pengujian React menggunakan entry point `@testing-library/react/pure` agar pembersihan komponen ditangani secara eksplisit melalui hook. Tidak ada pemanggilan `cleanup()` pada source code testing frontend. Hook global `afterEach()` menjalankan `vi.restoreAllMocks()`, `vi.unstubAllGlobals()`, dan `vi.useRealTimers()` untuk menjaga isolasi antar-test.

Contoh penerapan pada [agent.test.tsx](src/test/agent.test.tsx).

```tsx
beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  onVerify = vi.fn()
  user = userEvent.setup()
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  onVerify.mockReset()
})
```

Konfigurasi bersama tersedia pada [setup.ts](src/test/setup.ts) dan [vite.config.ts](vite.config.ts).

### Poin 5 — Implementasi req.params pada API frontend

HTTP helper [api()](src/api/http.ts) dan [request()](src/utilities/api/staffApi.ts) membaca `req.params` untuk membentuk URL request lewat `resolveApiPath()`. Agent Console memakai `request()` untuk detail, pembaruan status, dan catatan tiket.

Ada lima lokasi yang membaca `req.params` langsung. Dua ada di HTTP helper tersebut. Tiga lainnya ada di [useAgentConsole.ts](src/hooks/useAgentConsole.ts) untuk memuat detail panggilan, menjalankan aksi panggilan, dan menangani hold atau resume. Ketiganya memakai `resolveApiPath()` untuk membentuk URL dasar dari UUID panggilan.

**Endpoint yang menggunakan parameter URL berdasarkan method**

| Method | Endpoint | Function | Parameter |
|---|---|---|---|
| GET | `/api/calls/:uuid` | `getCall()` | `uuid` |
| GET | `/api/calls/:uuid/events` | `getCallEvents()` | `uuid` |
| GET | `/api/tickets/:ticketNo` | `getTicket()` | `ticketNo` |
| GET | `/api/calls/:uuid/recording` | `getRecording()` | `uuid` |
| GET | `/api/calls/:uuid/recording-url` | `getPlaybackUrl()` | `uuid` |
| GET | `/api/staff/:id` | `getStaff()` | `id` |
| PATCH | `/api/staff/:id` | `updateStaff()` | `id` |
| PATCH | `/api/tickets/:ticketNo` | `updateTicket()` | `ticketNo` |
| POST | `/api/tickets/:ticketNo/notes` | `addTicketNote()` | `ticketNo` |
| DELETE | `/api/staff/:id` | `deactivateStaff()` | `id` |
| POST | `/api/staff/:id/force-offline` | `forceAgentOffline()` | `id` |
| POST | `/api/calls/:uuid/cancel-queued` | `cancelQueued()` di Wallboard | `uuid` |

Contoh dari [endpoints.ts](src/api/endpoints.ts) dan [http.ts](src/api/http.ts).

```ts
export const getCall = (uuid: string, signal?: AbortSignal) =>
  api<ApiStaffCall>('/api/calls/:uuid', { params: { uuid }, signal })

// Di dalam HTTP helper api()
const url = urlFor(path, req.params, query)
```

Parameter divalidasi sebelum request dikirim. String kosong dan segmen `.` serta `..` ditolak, ID numerik harus berupa bilangan bulat positif yang aman, dan nilai parameter yang valid diproses menggunakan `encodeURIComponent()`. Query parameter dan path parameter diproses secara terpisah.

**Pengujian** — [apiParams.test.ts](src/test/apiParams.test.ts) memverifikasi enam endpoint awal, encoding, validasi, query parameter, dan penggunaan URL yang sama ketika request diulang setelah refresh token. Endpoint tambahan `getStaff()` menggunakan HTTP helper dan validasi parameter yang sama untuk mengambil nama Agent berdasarkan ID pada riwayat Supervisor.

### Poin 6 — Utilities global dan penggabungan function duplikat

Folder [src/utilities](src/utilities/) mengelompokkan function reusable berdasarkan tanggung jawab.

```text
src/utilities/
├── api/          apiFetch, jsonTransport, staffApi
├── audio/        backend, holdMusic, recordings, waveform
├── auth/         workspaceSession
├── performance/  agentPerformance, performance
├── routing/      workspaceRoutes
├── agentHistory.ts
├── date.ts
├── download.ts
├── format.ts
├── fraudAlerts.ts
├── labels.ts
├── people.ts
├── supervisor.ts
├── tickets.ts
├── time.ts
├── tones.ts
└── validation.ts
```

| Modul | Kegunaan |
|---|---|
| `agentHistory.ts` | Ringkasan data panggilan harian, label durasi, serta kriteria dan pencocokan filter riwayat. |
| `date.ts` | Format, perbandingan, dan konversi tanggal. |
| `download.ts` | Konversi data dan unduhan CSV. |
| `format.ts` | Format angka, persentase, dan perhitungan grafik. |
| `labels.ts` | Label berbahasa Indonesia untuk kategori, status verifikasi dan event. |
| `people.ts` | Inisial, warna avatar, masking nomor telepon dan CIF. |
| `tickets.ts` | Kategori default, aturan tiket terbuka, dan pemetaan filter status ke parameter API. |
| `time.ts` | Format waktu dan perhitungan durasi. |
| `validation.ts` | Format input serta validasi tanggal lahir. |
| `audio/waveform.ts` | Pengolahan tingkat suara untuk waveform rekaman. |

**Function yang disatukan**

| Function | Lokasi global | Perilaku yang dipertahankan |
|---|---|---|
| `secondsSince()` | [time.ts](src/utilities/time.ts) | Menghitung selisih waktu dalam detik dengan batas minimum nol. |
| `initialsOf()` | [people.ts](src/utilities/people.ts) | Mendukung inisial dari dua kata pertama atau kata pertama dan terakhir sesuai pemakaian sebelumnya. |
| `isOpenTicket()` | [tickets.ts](src/utilities/tickets.ts) | Tiket berstatus selesai dan dibatalkan dikecualikan dari tiket terbuka. |
| `myReportCsv()`, `buildMyReport()`, `trendLabel()` | [agentPerformance.ts](src/utilities/performance/agentPerformance.ts) | Menggunakan implementasi data API yang telah dipakai oleh workspace; modul performa pribadi simulasi yang tidak dipanggil dihapus. |
| `fetchJsonResponse()` | [jsonTransport.ts](src/utilities/api/jsonTransport.ts) | Transport JSON, header autentikasi, pembatalan, dan retry 401 dipakai oleh kedua klien. Validasi `req.params` serta format respons tiap klien tetap dipertahankan. |
| `ticketFields()` | [tickets.ts](src/utilities/tickets.ts) | Pemetaan field umum tiket dipakai oleh adapter Agent dan dashboard, termasuk catatan dan SLA khusus pada adapter masing-masing. |

Import pada halaman, komponen, hook, dan modul terkait telah diarahkan ke satu struktur utilities. `recoveryOrder()` yang tidak lagi dipanggil juga telah dihapus setelah penggabungan Recovery ke Riwayat.

**Pengujian** — [utilities.test.ts](src/test/utilities.test.ts) memeriksa kedua format inisial, aturan tiket terbuka, perhitungan durasi, format tanggal, dan validasi kalender.

## 3. Penyempurnaan riwayat panggilan Agent dan Supervisor

Kedua workspace menggunakan komponen riwayat yang sama agar desain dan perilakunya konsisten.

| Fitur | Agent | Supervisor |
|---|---|---|
| Rute | `/agent/riwayat` | `/supervisor/riwayat` |
| Cakupan data | Panggilan milik Agent yang login | Panggilan seluruh Agent, termasuk riwayat yang belum ditugaskan |
| Tampilan awal | 15 panggilan terbaru | 15 panggilan terbaru |
| Jumlah tampilan | 15, 30, 50, 100, atau Semua panggilan | 15, 30, 50, 100, atau Semua panggilan |
| Filter bulan | Dropdown bulan dan tahun | Dropdown bulan dan tahun |
| Filter hasil dan kategori | Tersedia | Tersedia |
| Filter Agent | — | Semua Agent, Agent tertentu, atau Belum ditugaskan |
| Pencarian | Call UUID, penelepon, nomor, kategori, atau hasil | Termasuk nama Agent |
| Detail panggilan | Tersedia pada setiap baris | Tersedia pada setiap baris, dengan informasi Agent CS |

Pilihan bulan tambahan dimuat ketika dropdown bulan digunakan melalui satu request metadata untuk menemukan tanggal data terlama. Daftar Agent Supervisor juga dapat dimuat per halaman melalui tombol **Muat Agent lainnya**. Ringkasan Supervisor diberi penanda sementara ketika riwayat yang tersedia masih terbatas.

Klik baris atau tombol **Lihat detail** untuk membuka dialog yang menampilkan Call UUID, informasi penelepon, tanggal dan waktu, durasi, hasil panggilan, kategori, status verifikasi, catatan Agent, serta timeline panggilan. Informasi detail dan event diminta sesuai UUID panggilan yang dipilih.

**Lokasi implementasi**

- [HistoryPage.tsx](src/pages/HistoryPage.tsx)
- [SupervisorHistoryPage.tsx](src/pages/supervisor/SupervisorHistoryPage.tsx)
- [CallHistoryFilters.tsx](src/components/organisms/history/CallHistoryFilters.tsx)
- [CallHistoryTable.tsx](src/components/organisms/history/CallHistoryTable.tsx)
- [CallHistoryDetail.tsx](src/components/organisms/history/CallHistoryDetail.tsx)
- [workspaceRoutes.ts](src/utilities/routing/workspaceRoutes.ts)

**Pengujian** — [agentHistory.test.tsx](src/test/agentHistory.test.tsx) dan [supervisorHistory.test.tsx](src/test/supervisorHistory.test.tsx).

## 4. Optimasi penggunaan network

### 4.1 Pemuatan data dan filter riwayat

Sebelumnya, riwayat Supervisor memuat seluruh halaman panggilan dan daftar Agent secara langsung. Pemuatan data Performa juga berjalan beberapa detik setelah login walaupun halaman Performa belum dibuka. Sekarang data diambil sesuai kebutuhan halaman dan tindakan pengguna.

- Riwayat Supervisor meminta halaman awal dengan `pageSize=15`. Jika terdapat panggilan aktif di antara hasil, pencarian awal dibatasi hingga empat halaman untuk memperoleh panggilan dengan hasil akhir.
- Agent mengambil data yang diperlukan untuk statistik harian dan panggilan terbaru. Pencarian riwayat tambahan dilakukan saat jumlah hasil yang sudah dimuat belum memenuhi pilihan pengguna.
- Filter riwayat menggunakan jumlah tampilan sebagai `pageSize` (15, 30, 50, atau 100). Pilihan Semua menggunakan halaman 100 dengan kelanjutan bertahap.
- Filter hasil memanfaatkan parameter `status` pada API. Pencarian UUID lengkap menggunakan parameter `q`. Pencarian teks menunggu 350 ms sebelum mengirim request.
- Filter Agent, bulan, dan kategori panggilan yang belum didukung langsung oleh API diproses pada halaman yang diperlukan. Untuk bulan lama, pencarian biner berdasarkan waktu antrean membantu melewati halaman terbaru.
- Pemindaian hasil filter dibatasi maksimal delapan halaman per tindakan, di luar request penentuan posisi bulan. Pengambilan berhenti ketika jumlah hasil mencukupi atau rentang data berakhir. Tombol **Muat hasil berikutnya** melanjutkan dari halaman terakhir jika hasil belum mencukupi.
- Hasil filter yang sudah tersedia dapat digunakan kembali. Perubahan kriteria membatalkan request lama melalui `AbortController`.
- Daftar Agent Supervisor dimuat per halaman, sedangkan nama Agent yang belum diketahui dapat diambil langsung menggunakan `getStaff(id)` untuk baris yang ditampilkan.

**Lokasi implementasi** — [useHistorySearch.ts](src/hooks/useHistorySearch.ts), [endpoints.ts](src/api/endpoints.ts), [SupervisorHistoryPage.tsx](src/pages/supervisor/SupervisorHistoryPage.tsx), dan [useResource.ts](src/hooks/useResource.ts).

### 4.2 Polling berdasarkan halaman aktif

| Role | Halaman | Pola pengambilan data |
|---|---|---|
| Agent | Beranda | Statistik harian dan satu halaman tiket ketika diperlukan. |
| Agent | Riwayat | Pemuatan awal dan pencarian bertahap sesuai filter, tanpa polling REST berkala. |
| Agent | Tiket | Pagination 15 tiket per halaman dengan parameter status sesuai filter. |
| Agent | Performa | Satu request laporan ketika halaman dibuka atau periode diganti. |
| Supervisor | Wallboard | Snapshot setiap 5 detik. |
| Supervisor | Tiket & SLA | Snapshot serta daftar tiket terbuka dan selesai setiap 30 detik, selama halaman tersebut aktif. |
| Supervisor | Performa | Satu request laporan ketika halaman dibuka atau periode diganti. |
| Supervisor | Riwayat | Daftar panggilan dan Agent sesuai kebutuhan, tanpa polling REST berkala. Saat filter Terlewat, Gagal tersambung, atau Terlewat / gagal dipilih, dua request callback dengan `pageSize=1` mengambil jumlah panggilan hari ini dengan dan tanpa tiket. |
| Supervisor | Fraud Watchlist | Riwayat diperiksa per 15 panggilan, event kandidat dibaca paralel maksimal empat. SSE untuk realtime dan rekonsiliasi batch terbaru setiap 30 detik hanya saat halaman aktif. |
| Supervisor | QA & Rekaman | 10 rekaman per halaman; detail dan event sesuai pilihan rekaman. |
| Admin | Manajemen Staf | 20 staf per halaman; request ketika halaman dibuka, halaman atau filter peran berganti, pencarian berhenti diketik selama 300 ms, atau perubahan data perlu dimuat ulang. |

Polling melewati jadwal berikutnya apabila request sebelumnya masih berjalan. Koneksi WebSocket Agent dan SSE alert Supervisor tetap aktif untuk fungsi realtime. Percobaan koneksi ulang SSE menggunakan jeda yang meningkat bertahap dari 5 detik hingga maksimal 60 detik apabila layanan terus gagal.

**Lokasi implementasi** — [useSupervisorLive.ts](src/hooks/useSupervisorLive.ts), [useDashboardAlerts.ts](src/hooks/useDashboardAlerts.ts), [useAgentConsole.ts](src/hooks/useAgentConsole.ts), [useResource.ts](src/hooks/useResource.ts), dan [StaffManagementPage.tsx](src/pages/admin/StaffManagementPage.tsx).

### 4.3 Performa Agent dan Supervisor sesuai periode

Backend menghitung laporan Performa, sehingga frontend cukup mengirim satu request per periode: `GET /api/staff/me/performance` untuk Agent dan `GET /api/dashboard/performance` untuk Supervisor, dengan `period=today|week|month`.

- Laporan berisi periode aktif, rentang waktu yang sama pada periode sebelumnya, dan tren empat periode terakhir. Batas periode mengikuti WIB.
- Hanya panggilan `ENDED` yang dihitung, berdasarkan waktu dijawab. Panggilan yang semua tiketnya dibatalkan termasuk "Selesai langsung".
- Frontend menghitung persentase dan selisih KPI, membuat label grafik, dan menyusun CSV dari laporan tersebut.
- Tren FCR pada peringkat Agent Supervisor mengikuti satuan periode yang dipilih agar tetap sesuai dengan jendela laporan.

**Lokasi implementasi** — [usePerformanceData.ts](src/hooks/usePerformanceData.ts), [agentPerformance.ts](src/utilities/performance/agentPerformance.ts), [MyPerformancePage.tsx](src/pages/MyPerformancePage.tsx), [PerformancePage.tsx](src/pages/supervisor/PerformancePage.tsx), dan [endpoints.ts](src/api/endpoints.ts).

### 4.4 Batasan API dan hasil optimasi

Perubahan dilakukan pada frontend web dengan endpoint backend yang tersedia. API panggilan mendukung penyaringan status dan pencarian, sedangkan filter langsung berdasarkan tanggal dan Agent belum tersedia. API tiket juga mendukung pencarian melalui satu `callUuid`, sementara filter rentang tanggal dan daftar UUID sekaligus belum tersedia.

Akibatnya, pencarian dengan kriteria yang jarang cocok dapat membutuhkan beberapa request halaman. Pengambilan dibatasi per tindakan pengguna agar pemindaian tidak berjalan tanpa batas.

**Pengujian** — [networkOptimization.test.tsx](src/test/networkOptimization.test.tsx) memeriksa polling berdasarkan halaman, pembatalan request, batas pagination, filter status dan UUID, pencarian bulan lama, debounce, satu request laporan Performa per periode untuk kedua role, serta pagination tiket Agent. [recordingPagination.test.tsx](src/test/recordingPagination.test.tsx) memverifikasi batas 10 rekaman per halaman.

## 5. Penyempurnaan tambahan pada Supervisor

- Pencarian tiket berdasarkan nomor tiket, judul, kategori, atau Agent.
- Scroll vertikal pada masing-masing kolom papan tiket ketika isi kolom melebihi ruang yang tersedia.

Lokasi implementasi terdapat pada [TicketSlaPage.tsx](src/pages/supervisor/TicketSlaPage.tsx) dan [TicketBoard.tsx](src/components/organisms/escalation/TicketBoard.tsx). Pengujian terkait tersedia pada [ticketBoard.test.tsx](src/test/ticketBoard.test.tsx).

## 6. Hasil verifikasi

| Pemeriksaan | Perintah atau metode | Hasil terakhir |
|---|---|---|
| Pengujian otomatis | `npm test -- --maxWorkers=1 --pool=threads` | ✅ 304 dari 304 test case lulus |
| File testing | Pemeriksaan hasil Vitest | ✅ 20 dari 20 file lulus |
| Hook testing | Pemeriksaan source code | ✅ 20 file memiliki kedua hook |
| Build produksi dan pemeriksaan tipe | `npm run build` | ✅ Berhasil |
| Preview produksi lokal dan fallback SPA | Vite preview, empat URL termasuk detail riwayat Agent/Supervisor | ✅ 4/4 HTTP 200, HTML sesuai build |
| ESLint source code dan konfigurasi Vite | `npx eslint src vite.config.ts scripts/audit.mjs` | ✅ Tidak ada error atau warning |
| Validasi diff | `git diff --check` | ✅ Berhasil |
| Audit statis | `npm run audit` | ✅ 6/6 pemeriksaan lulus |
| Smoke gate statis | `npm run audit2` | ✅ Lulus |
| Coverage | `npm run test:coverage -- --maxWorkers=1 --pool=threads` | ✅ 77/77 test perilaku lulus, line coverage 65,47% |
| Responsivitas browser | Chromium dengan mock API dan WebSocket | ✅ 66/66 skenario lulus |

Verifikasi terakhir dilakukan pada 22 Desember 2026. Hasil tersebut mencakup pengujian otomatis dengan mock API dan pemeriksaan build frontend. Pengujian end-to-end bersama backend aktif belum dilakukan.

### Menjalankan verifikasi ulang

Jalankan perintah dari root proyek frontend web.

```bash
npm install
npm test -- --maxWorkers=1 --pool=threads
npm run build
npx eslint src vite.config.ts scripts/audit.mjs
npm run audit
npm run audit2
npm run test:coverage -- --maxWorkers=1 --pool=threads
```

Untuk menjalankan aplikasi secara lokal, gunakan `npm run dev`. Lihat [README utama](README.md) untuk konfigurasi lingkungan dan petunjuk menjalankan aplikasi.

## 7. Kesimpulan

Berdasarkan pemeriksaan kode dan pengujian otomatis, keenam poin audit mentor telah diimplementasikan pada frontend web CallCS. Perbaikan mencakup navigasi data rekaman, konsistensi dan detail riwayat Agent serta Supervisor, pengalaman loading, pengujian, parameter API, dan pengorganisasian utilities global. Optimasi network telah diterapkan pada semua workspace sesuai kebutuhan halaman, termasuk pemuatan data dan laporan berdasarkan pilihan pengguna.

**Progress audit — 100% (6 selesai, 0 belum selesai).**

## 8. Audit akhir Chapter 9 — Sesi 37–48

Audit menggunakan materi PDF Chapter 9 yang diberikan (sesi 37–48) dan disesuaikan dengan domain CallCS sebagai workspace internal Agent, Supervisor, dan Admin. Status sesuai berarti kriteria yang relevan dengan implementasi frontend telah diperiksa pada kode dan pengujian lokal. Pembuktian integrasi produksi serta penilaian presentasi ALP memerlukan lingkungan dan aktivitas terpisah.

| Sesi | Materi dan kriteria yang diperiksa | Bukti implementasi | Status |
|---|---|---|---|
| 37 | ES6, transformasi data, immutability, format lokal dan masking | `src/utilities/`, `src/api/mappers.ts`, `src/utilities/performance/agentPerformance.ts` | ✅ Sesuai |
| 38 | ES Modules, pemisahan service dan utility, async/await, validasi respons dan error, operasi paralel | `src/api/http.ts`, `src/api/endpoints.ts`, `src/utilities/api/apiFetch.ts`, `src/hooks/useResource.ts` | ✅ Sesuai |
| 39 | React 19, Vite, JSX, komponen modular, conditional rendering dan list key | `package.json`, `src/main.tsx`, `src/components/` | ✅ Sesuai |
| 40 | Props searah, default parameter, kontrak TypeScript/JSDoc dan Atomic Design | Atoms, molecules, organisms, templates dan pages; 17 berkas Atom memiliki JSDoc `@param` | ✅ Sesuai |
| 41 | Hooks, controlled input, derived validation, lifecycle dan cleanup resource | `src/hooks/useAgentConsole.ts`, `src/utilities/validation.ts`, form login, verifikasi, tiket, fraud dan staf | ✅ Sesuai |
| 42 | Data fetching, AbortController, loading/error/empty/success, retry, Tailwind CSS v4, responsivitas | `src/hooks/useResource.ts`, `LoadingSkeleton.tsx`, `DataNotice.tsx`, `src/index.css`, 66 skenario browser pada 3 ukuran layar | ✅ Sesuai |
| 43 | SPA, route guard/Outlet, navigasi aktif, dynamic route, URL filter, halaman 404 dan fallback | `src/utilities/routing/workspaceRoutes.ts`, `src/hooks/useHistoryRoute.ts`, `useWorkspaceSearch.ts`, `NavTabs.tsx`, `src/routes/ProtectedRoute.tsx`. React Router v8 digunakan, dengan API yang dibahas pada materi v7. | ✅ Sesuai secara fungsional |
| 44 | Zustand v5, Immer, atomic selector, persist preferensi non-sensitif, pemilihan state lokal dan konsep SSR | `src/stores/`, `src/hooks/useAgentConsole.ts`, dokumentasi CSR/SSR di `README.md` | ✅ Sesuai |
| 45 | Auth Store, consent, protected routes, role-based UI, Bearer token, refresh/logout, dashboard KPI/Recharts dan CSV | `src/stores/authStore.ts`, `src/utilities/auth/workspaceSession.ts`, `LoginForm.tsx`, `src/components/organisms/performance/` | 🟡 Sesuai fungsional, dengan pengecualian penyimpanan sesi produksi |
| 46 | Vitest, React Testing Library, mock API, isolasi hook testing, build, preview, SPA fallback dan deployment | `src/test/setup.ts`, `src/test/`, `scripts/audit.mjs`, `vite.config.ts`, `vercel.json`, `nginx.conf` | ✅ Sesuai untuk implementasi dan verifikasi lokal; deployment terbaru masih perlu rilis |
| 47 | React Native, komponen native, Expo dan mobile layout | Proyek mobile terpisah | ⚪ Di luar cakupan frontend web |
| 48 | Kesiapan Web MVP, kualitas arsitektur, integrasi API, pengujian, build, dan rubrik demo ALP | Audit ini, hasil test, hasil responsive smoke test, build produksi, manifest demo | 🟡 Audit teknis lokal selesai; integrasi live dan presentasi belum dinilai |

### 8.1 Pemenuhan delapan tahap perbaikan

| Tahap | Hasil | Status |
|---|---|---|
| 1 | Zustand dan Immer untuk state panggilan, audio dan preferensi workspace; selector terpisah per field | ✅ Selesai |
| 2 | Zustand Auth Store dan persetujuan privasi; rotasi serta sinkronisasi sesi lintas tab dipertahankan | ✅ Selesai dalam batas frontend |
| 3 | `NavLink`, `useParams()` pada detail riwayat, `useSearchParams()` pada filter terstruktur dan pagination; pencarian bebas yang dapat memuat PII disimpan di memori | ✅ Selesai |
| 4 | Skeleton loading, error, retry, empty/success state pada halaman data utama | ✅ Selesai |
| 5 | Grafik utama performa Agent/Supervisor memakai Recharts dengan warna dan metrik semula; library dimuat saat halaman performa dibuka | ✅ Selesai |
| 6 | Validasi real-time sesuai batas API, disabled submit apabila tidak valid, serta JSDoc pada komponen Atom | ✅ Selesai |
| 7 | Layout responsif, tab aktif terlihat, scrolling tabel lokal, dialog dalam viewport; dokumentasi CSR/SSR | ✅ Selesai |
| 8 | Isolasi mock pada hook global, 3 pengujian regresi QA tambahan, audit statis portabel, test coverage, build, pemeriksaan deployment publik, dan checklist akhir | ✅ Selesai |

### 8.2 Hasil pengujian dan batas verifikasi

- Suite lengkap Vitest — 304 test case, 20 berkas, seluruhnya lulus. Suite mencakup pengujian import source/aset dan skenario perilaku. Pengujian QA memeriksa pembatalan paksa offline Supervisor, pembatalan tambah staf, kegagalan simpan staf, pengalihan Recovery ke Riwayat, dan isolasi request login tanpa token pada transport bersama.
- Suite coverage tanpa tes import `sourceFiles.test.ts` — 77 test perilaku, 19 berkas, seluruhnya lulus. Statements 61,23%, branches 54,25%, functions 56,31%, lines 65,47%. Cakupan ini masih menyisakan jalur kode yang belum diuji secara otomatis.
- `beforeEach()` dan `afterEach()` terdapat pada 20 berkas pengujian. `src/test/setup.ts` mengembalikan seluruh spy, global stub, dan timer setelah tiap test. Unmount serta pelepasan resource spesifik tetap ditangani masing-masing test.
- Pemeriksaan statis `npm run audit` dan `npm run audit2` telah dipindahkan ke `scripts/audit.mjs` yang menjadi bagian repo frontend. Pemeriksaan mencakup fallback SPA, struktur, dependency, manifest demo, dan indikasi penggunaan HTML mentah maupun log data sensitif. Hasil statis tidak membuktikan keamanan keseluruhan sistem atau isi data server.
- Chromium lokal memakai data sintetis dan mock REST API/WebSocket. Sebanyak 66 dari 66 skenario pada 375, 768 dan 1280 piksel lulus; tidak ada overflow horizontal halaman, tab aktif berada dalam area navigasi, dan dialog yang diperiksa tidak mengalami overflow horizontal.
- Vite preview lokal mengembalikan HTTP 200 dan `dist/index.html` yang identik untuk `/`, dua dynamic route detail riwayat Agent/Supervisor, dan `/admin/staf` (4/4 URL).
- Deployment publik tercantum di README dapat diakses dengan HTTP 200 untuk halaman utama, riwayat Agent/Supervisor dan manajemen staf. Nama aset JavaScript/CSS yang disajikan berbeda dari build lokal terbaru. Perubahan Chapter 9 belum diverifikasi pada deployment live dan tidak dipublikasikan dalam pekerjaan ini.

### 8.3 Kriteria rubrik ALP

| Kriteria (Sesi 48) | Bobot | Hasil audit teknis |
|---|---:|---|
| Fungsionalitas dan routing SPA | 25% | Alur, dynamic route, filter, role guard dan regresi diuji dengan mock |
| Arsitektur UI dan state management | 20% | Atomic Design, TypeScript/JSDoc, Zustand & Immer, preferensi dan layout responsif diterapkan |
| API, autentikasi dan keamanan | 25% | Async UI, validasi, API service, JWT, consent UI, masking dan laporan diterapkan; penyimpanan sesi dan integrasi produksi memiliki batasan |
| Pengujian, build dan deployment | 15% | Test, coverage, ESLint, audit statis dan build lulus secara lokal; deployment build terbaru belum diverifikasi |
| Presentasi dan kolaborasi | 15% | Belum dinilai karena memerlukan squad dan panelis |

Skor resmi ALP ditetapkan oleh penguji melalui demo dan rubrik. Pemeriksaan kode ini tidak memberikan nilai resmi.

### 8.4 Pengecualian yang disepakati

1. Sesi staf tetap memakai `localStorage` melalui `workspaceSession.ts` agar login bertahan setelah restart browser dan sinkron lintas tab, sesuai pilihan pengguna. Preferensi Zustand yang dipersist hanya periode laporan. Migrasi token produksi ke HttpOnly/Secure/SameSite Cookie membutuhkan dukungan backend; penyimpanan token saat ini tetap memiliki paparan terhadap JavaScript browser. Token akses khusus pemutaran rekaman mengikuti kontrak API tersendiri dan berumur pendek.
2. Aplikasi memakai CSR dan React Router. Sesi 44 membahas konsep SSR/hydration; perbandingan dan alasan pilihan CSR untuk workspace internal tersedia di README utama.
3. Materi React Native (sesi 47) dikecualikan sesuai cakupan frontend web. Pengujian memakai data sintetis/mock; isi data backend aktif dan proses demo ALP belum diverifikasi.

**Status akhir — 8/8 tahap implementasi frontend web selesai. Enam poin audit mentor tetap 6/6 selesai. Verifikasi produksi dan penilaian ALP dicatat sebagai pekerjaan eksternal yang belum terverifikasi.**


### Penggabungan Recovery ke Riwayat Supervisor

Menu Recovery terpisah digabung ke Riwayat. Panggilan terlewat menggunakan warna oranye dan gagal tersambung menggunakan merah. Filter gabungan `Terlewat / gagal` mempertahankan filter bulan, Agent, kategori, jumlah tampilan dan detail panggilan. URL Recovery lama diarahkan ke Riwayat dengan filter terkait. Ringkasan tindak lanjut memakai jumlah tiket dari API callback hari ini, dimuat saat filter status terkait dipilih dan tanpa polling. API riwayat hanya menerima satu status per request, sehingga filter gabungan mengikuti pencarian bertahap yang sudah ada.

### Verifikasi konsolidasi utilities

Saat konsolidasi, struktur berisi 21 modul di `src/utilities/` dan folder `src/lib/` telah dihapus setelah semua import dipindahkan. Verifikasi 296/296 test, 72/72 pengujian perilaku dalam suite coverage, 66/66 skenario Chromium pada tiga ukuran layar, build produksi, ESLint, serta audit statis lulus. Enam poin audit mentor dan delapan tahap Chapter 9 tetap terpenuhi dalam cakupan frontend. Pengujian memakai mock API dan belum melibatkan backend produksi.

### Navigasi Rekaman dan Riwayat Supervisor

Tautan **Lihat riwayat panggilan** pada player membuka detail `Riwayat/:uuid`. Detail riwayat Supervisor memeriksa satu rekaman dengan `getRecording(callId)` dan menyediakan tautan **Lihat rekaman** apabila rekaman masih tersedia. Parameter URL `callUuid` membuka rekaman secara langsung, termasuk ketika rekaman berada di luar halaman atau rentang daftar yang sedang aktif. Filter halaman asal dipertahankan melalui state navigasi. Pemeriksaan hanya berjalan pada detail Supervisor yang dibuka; daftar riwayat dan role Agent tidak memuat metadata rekaman tambahan. Audio tetap baru diambil ketika pengguna menekan Putar. Rekaman yang telah kedaluwarsa, dihapus, atau tidak ditemukan ditampilkan sebagai tidak tersedia. Pengujian saat penghubungan rekaman 299/299 test, build produksi, ESLint, dan audit statis lulus dengan mock API. Pengelompokan utilities memiliki 22 modul setelah penambahan pemeriksaan ketersediaan rekaman.

### Riwayat dan alert realtime Fraud Watchlist

Fraud Watchlist memuat event `FRAUD_REPORTED` serta event terakhir `VERIFICATION_FAILED` ketika verifikasi terkunci. Data berasal dari `/api/calls` dan `/api/calls/:uuid/events` yang sudah tersedia. Riwayat dibaca per 15 panggilan, hanya memeriksa event kandidat yang memenuhi status verifikasi, dengan maksimal empat request event paralel. Alert tersimpan dan alert SSE disatukan serta dideduplikasi; event dari server menjadi sumber waktu utama. Filter tanggal, jenis alert dan jumlah tampilan berlaku pada data yang telah ditemukan; tombol Muat panggilan sebelumnya melanjutkan riwayat tanpa mengambil semua data secara otomatis. Batch terbaru direkonsiliasi setiap 30 detik hanya saat Fraud Watchlist aktif, dengan cache event panggilan final yang berhasil dimuat. Tombol Muat ulang memungkinkan pemeriksaan ulang secara manual. Setiap alert berisi tautan detail riwayat berdasarkan UUID, dengan akses rekaman melalui detail panggilan jika rekaman tersedia.

Verifikasi lokal 304/304 test dari 20 berkas dan 77/77 test perilaku dengan line coverage 65,47% lulus, termasuk pengambilan ulang alert tersimpan setelah refresh, deduplikasi SSE, fallback rekonsiliasi tanpa polling saat halaman ditutup, dan navigasi UUID. Build produksi, ESLint dan audit statis lulus. Laporan fraud yang sebelumnya tidak muncul telah ditemukan kembali melalui pengujian langsung di aplikasi pengguna dan tetap terlihat setelah refresh.
