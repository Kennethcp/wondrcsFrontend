# Hasil Perbaikan Audit Mentor — Frontend Web CallCS

Dokumen ini merangkum hasil perbaikan enam poin audit mentor pada frontend web staf wondr Care, bagian dari proyek capstone bootcamp BNI. Perbaikan mencakup workspace Agent, Supervisor, dan Admin, serta struktur kode dan pengujian frontend.

**Status per 19 Desember 2026 — 6 dari 6 poin selesai (100%).**

## 1. Checklist audit

| No. | Poin audit mentor | Hasil implementasi | Status |
|---|---|---|---|
| 1 | Pagination pada halaman rekaman | Pagination 10 rekaman per halaman dan filter berdasarkan rentang tanggal. | ✅ Selesai |
| 2 | Kesesuaian panggilan di halaman Agent dan History | Beranda dan riwayat menggunakan sumber data dasar yang sama, termasuk pembaruan realtime serta pemuatan hasil filter sesuai kebutuhan. | ✅ Selesai |
| 3 | Indikator loading untuk pengguna | Indikator pengambilan data, proses tindakan, dan penanganan kegagalan request. | ✅ Selesai |
| 4 | Penggunaan `beforeEach()` dan `afterEach()` | Kedua hook diterapkan pada seluruh 16 file testing. | ✅ Selesai |
| 5 | Penggunaan `req.params` pada beberapa API | Tujuh endpoint memakai parameter URL melalui HTTP helper frontend dengan validasi. | ✅ Selesai |
| 6 | Folder utilities global | Sepuluh modul utilities global tersedia dan tiga kelompok function duplikat telah disatukan. | ✅ Selesai |

## 2. Detail implementasi

### Poin 1 — Pagination halaman rekaman Supervisor

- Daftar rekaman memuat 10 rekaman per halaman melalui API.
- Filter tanggal menyediakan pilihan Hari ini, 7 hari, dan 30 hari. Pergantian filter mengembalikan pengguna ke halaman pertama.
- Navigasi Sebelumnya dan Berikutnya memperhatikan jumlah halaman serta kondisi loading.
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
| Supervisor | Wallboard, performa tim, recovery, daftar tiket, penugasan tiket, paksa offline, rekaman, detail, timeline, dan pemutaran audio. |
| Admin | Daftar staf dan proses perubahan data staf. |
| Autentikasi | Proses login. |

Komponen `DataNotice` menampilkan spinner, pesan loading, atau pesan kegagalan dengan tombol Coba lagi. Hook `useResource()` menyediakan status pengambilan data dan mempertahankan data yang sudah tersedia ketika pengguna memuat ulang resource yang sama.

**Lokasi implementasi**

- [useResource.ts](src/hooks/useResource.ts)
- [DataNotice.tsx](src/components/molecules/DataNotice.tsx)
- [ResourceNotice.tsx](src/components/molecules/ResourceNotice.tsx)
- [useAgentConsole.ts](src/hooks/useAgentConsole.ts)

**Pengujian** — [loadingIndicators.test.tsx](src/test/loadingIndicators.test.tsx), [agentTickets.test.tsx](src/test/agentTickets.test.tsx), dan [recordingPagination.test.tsx](src/test/recordingPagination.test.tsx).

### Poin 4 — Penggunaan beforeEach dan afterEach

Seluruh 16 file testing menggunakan `beforeEach()` dan `afterEach()`.

- `beforeEach()` mempersiapkan fixture, container, mock, storage, atau timer sesuai kebutuhan pengujian.
- `afterEach()` melepas komponen dengan `unmount()`, menghapus container, dan mengembalikan kondisi mock, storage, serta timer sesuai kebutuhan.
- Pengujian React menggunakan entry point `@testing-library/react/pure` agar pembersihan komponen ditangani secara eksplisit melalui hook. Tidak ada pemanggilan `cleanup()` pada source code testing frontend.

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

Pada frontend, `req` adalah objek `RequestOptions` yang diterima oleh HTTP helper `api()`. Parameter URL diakses secara langsung melalui `req.params` untuk membentuk URL request.

**Tujuh endpoint yang menggunakan parameter URL**

| Method | Endpoint | Function | Parameter |
|---|---|---|---|
| GET | `/api/calls/:uuid` | `getCall()` | `uuid` |
| GET | `/api/calls/:uuid/events` | `getCallEvents()` | `uuid` |
| GET | `/api/tickets/:ticketNo` | `getTicket()` | `ticketNo` |
| GET | `/api/calls/:uuid/recording` | `getRecording()` | `uuid` |
| GET | `/api/calls/:uuid/recording-url` | `getPlaybackUrl()` | `uuid` |
| GET | `/api/staff/:id` | `getStaff()` | `id` |
| PATCH | `/api/staff/:id` | `updateStaff()` | `id` |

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
├── agentHistory.ts
├── date.ts
├── download.ts
├── format.ts
├── labels.ts
├── people.ts
├── tickets.ts
├── time.ts
├── validation.ts
└── waveform.ts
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
| `waveform.ts` | Pengolahan tingkat suara untuk waveform rekaman. |

**Function yang disatukan**

| Function | Lokasi global | Perilaku yang dipertahankan |
|---|---|---|
| `secondsSince()` | [time.ts](src/utilities/time.ts) | Menghitung selisih waktu dalam detik dengan batas minimum nol. |
| `initialsOf()` | [people.ts](src/utilities/people.ts) | Mendukung inisial dari dua kata pertama atau kata pertama dan terakhir sesuai pemakaian sebelumnya. |
| `isOpenTicket()` | [tickets.ts](src/utilities/tickets.ts) | Tiket berstatus selesai dan dibatalkan dikecualikan dari tiket terbuka. |

Import pada halaman, komponen, hook, dan modul terkait telah diarahkan ke struktur utilities baru.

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
- [workspaceRoutes.ts](src/lib/workspaceRoutes.ts)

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
| Agent | Performa | Dimuat ketika halaman dibuka atau periode yang belum tersedia dipilih. |
| Supervisor | Wallboard | Snapshot setiap 5 detik. |
| Supervisor | Recovery | Snapshot dan callback setiap 30 detik, selama halaman tersebut aktif. |
| Supervisor | Tiket & SLA | Snapshot serta daftar tiket terbuka dan selesai setiap 30 detik, selama halaman tersebut aktif. |
| Supervisor | Performa | Daftar panggilan sesuai periode laporan; snapshot roster dimuat tanpa polling. |
| Supervisor | Riwayat | Daftar panggilan dan Agent sesuai kebutuhan, tanpa polling REST berkala. |
| Supervisor | QA & Rekaman | 10 rekaman per halaman; detail dan event sesuai pilihan rekaman. |
| Admin | Manajemen Staf | 20 staf per halaman; request ketika halaman dibuka, halaman berganti, atau perubahan data perlu dimuat ulang. |

Polling melewati jadwal berikutnya apabila request sebelumnya masih berjalan. Koneksi WebSocket Agent dan SSE alert Supervisor tetap aktif untuk fungsi realtime. Percobaan koneksi ulang SSE menggunakan jeda yang meningkat bertahap dari 5 detik hingga maksimal 60 detik apabila layanan terus gagal.

**Lokasi implementasi** — [useSupervisorLive.ts](src/hooks/useSupervisorLive.ts), [useDashboardAlerts.ts](src/hooks/useDashboardAlerts.ts), [useAgentConsole.ts](src/hooks/useAgentConsole.ts), [useResource.ts](src/hooks/useResource.ts), dan [StaffManagementPage.tsx](src/pages/admin/StaffManagementPage.tsx).

### 4.3 Performa Agent dan Supervisor sesuai periode

Sebelumnya, Performa memuat riwayat untuk rentang empat bulan pada semua pilihan periode. Sekarang filter periode mengendalikan pemuatan data laporan. Rentang data mencakup periode aktif, periode pembanding, dan tren yang diperlukan oleh grafik.

| Periode | Rentang pembanding dan tren |
|---|---|
| Hari ini | Empat hari terakhir |
| Minggu ini | Empat minggu terakhir |
| Bulan ini | Empat bulan terakhir |

- API panggilan menggunakan `status=ENDED` dan berhenti mengambil halaman saat mencapai batas waktu laporan yang dipilih. Karena API mengurutkan berdasarkan waktu antrean, frontend menyertakan sedikit overlap waktu untuk panggilan yang dijawab melewati batas hari, kemudian menyaring berdasarkan waktu dijawab.
- Data laporan lengkap yang sudah tersedia dalam periode lebih luas dapat digunakan untuk periode yang lebih sempit selama halaman Performa aktif, tanpa request tambahan.
- Untuk laporan kecil, tiket terkait dicari menggunakan `callUuid` dan `pageSize=1`. Laporan yang lebih besar menggunakan pendekatan bertahap yang membandingkan jumlah lookup per panggilan dengan jumlah halaman tiket, menyimpan UUID yang relevan, dan membatasi pemindaian daftar tiket. Jika batas pengambilan tercapai sebelum data lengkap, laporan menampilkan pemberitahuan data parsial.
- Tren FCR pada peringkat Agent Supervisor mengikuti satuan periode yang dipilih agar tetap sesuai dengan jendela laporan.
- Export CSV dan perhitungan KPI tetap menggunakan data laporan periode aktif.

**Lokasi implementasi** — [usePerformanceData.ts](src/hooks/usePerformanceData.ts), [agentPerformance.ts](src/lib/agentPerformance.ts), [MyPerformancePage.tsx](src/pages/MyPerformancePage.tsx), [PerformancePage.tsx](src/pages/supervisor/PerformancePage.tsx), dan [endpoints.ts](src/api/endpoints.ts).

### 4.4 Batasan API dan hasil optimasi

Perubahan dilakukan pada frontend web dengan endpoint backend yang tersedia. API panggilan mendukung penyaringan status dan pencarian, sedangkan filter langsung berdasarkan tanggal dan Agent belum tersedia. API tiket juga mendukung pencarian melalui satu `callUuid`, sementara filter rentang tanggal dan daftar UUID sekaligus belum tersedia.

Akibatnya, pencarian dengan kriteria yang jarang cocok dapat membutuhkan beberapa request halaman. Pengambilan dibatasi per tindakan pengguna agar pemindaian tidak berjalan tanpa batas. Statistik Performa memerlukan seluruh panggilan dalam rentang pembanding yang dipilih sehingga jumlah request bergantung pada volume panggilan periode tersebut.

**Pengujian** — [networkOptimization.test.tsx](src/test/networkOptimization.test.tsx) memeriksa polling berdasarkan halaman, pembatalan request, batas pagination, filter status dan UUID, pencarian bulan lama, debounce, pemuatan periode Performa kedua role, cache periode, lookup tiket terkait, serta pagination tiket Agent. [recordingPagination.test.tsx](src/test/recordingPagination.test.tsx) memverifikasi batas 10 rekaman per halaman.

## 5. Penyempurnaan tambahan pada Supervisor

- Pencarian tiket berdasarkan nomor tiket, judul, kategori, atau Agent.
- Scroll vertikal pada masing-masing kolom papan tiket ketika isi kolom melebihi ruang yang tersedia.

Lokasi implementasi terdapat pada [TicketSlaPage.tsx](src/pages/supervisor/TicketSlaPage.tsx) dan [TicketBoard.tsx](src/components/organisms/escalation/TicketBoard.tsx). Pengujian terkait tersedia pada [ticketBoard.test.tsx](src/test/ticketBoard.test.tsx).

## 6. Hasil verifikasi

| Pemeriksaan | Perintah atau metode | Hasil terakhir |
|---|---|---|
| Pengujian otomatis | `npm test -- --maxWorkers=1 --pool=threads` | ✅ 277 dari 277 test case lulus |
| File testing | Pemeriksaan hasil Vitest | ✅ 16 dari 16 file lulus |
| Hook testing | Pemeriksaan source code | ✅ 16 file memiliki kedua hook |
| Build produksi dan pemeriksaan tipe | `npm run build` | ✅ Berhasil |
| ESLint source code dan konfigurasi Vite | `npx eslint src vite.config.ts` | ✅ Tidak ada error atau warning |
| Validasi diff | `git diff --check` | ✅ Berhasil |

Verifikasi terakhir dilakukan pada 19 Desember 2026. Hasil tersebut mencakup pengujian otomatis dengan mock API dan pemeriksaan build frontend. Pengujian end-to-end bersama backend aktif belum dilakukan.

### Menjalankan verifikasi ulang

Jalankan perintah dari root proyek frontend web.

```bash
npm install
npm test -- --maxWorkers=1 --pool=threads
npm run build
npx eslint src vite.config.ts
```

Untuk menjalankan aplikasi secara lokal, gunakan `npm run dev`. Lihat [README utama](README.md) untuk konfigurasi lingkungan dan petunjuk menjalankan aplikasi.

## 7. Kesimpulan

Berdasarkan pemeriksaan kode dan pengujian otomatis, keenam poin audit mentor telah diimplementasikan pada frontend web CallCS. Perbaikan mencakup navigasi data rekaman, konsistensi dan detail riwayat Agent serta Supervisor, pengalaman loading, pengujian, parameter API, dan pengorganisasian utilities global. Optimasi network telah diterapkan pada semua workspace sesuai kebutuhan halaman, termasuk pemuatan data dan laporan berdasarkan pilihan pengguna.

**Progress audit — 100% (6 selesai, 0 belum selesai).**
