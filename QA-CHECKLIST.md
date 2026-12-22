# Checklist QA frontend wondr CS

Jalankan `npm test` dari folder web app. Untuk pengecekan manual, gunakan browser dengan respons API simulasi dan data sintetis. Perspektif nasabah diperiksa melalui informasi dan pilihan nasabah yang ditampilkan di konsol web.

| ID | Perspektif | Skenario | Hasil yang diharapkan | Status |
| --- | --- | --- | --- | --- |
| N-01 | Nasabah | Tampilkan persetujuan rekaman sebelum dan sesudah nasabah memilih. | Konsol menampilkan Menunggu jawaban, Ditolak, atau Disetujui sesuai data panggilan. | Otomatis lulus |
| A-02 | Agent | Kirim verifikasi dengan formulir kosong. | Pesan validasi muncul dan aksi verifikasi tidak dijalankan. | Otomatis lulus |
| A-03 | Agent | Tampilkan panggilan dengan tiga percobaan verifikasi gagal. | Peringatan terkunci muncul, kolom jawaban dan tombol kirim dinonaktifkan. | Otomatis lulus |
| A-04 | Agent | Isi formulir verifikasi dengan tanggal lahir valid dan tanggal mustahil. | Formulir meneruskan jawaban valid dan menahan jawaban dengan tanggal mustahil. | Otomatis lulus |
| S-01 | Supervisor | Gunakan filter status dengan daftar agent campuran. | Hanya agent dengan status yang dipilih tampil. Pesan kosong muncul jika tidak ada kecocokan. | Otomatis lulus |
| S-02 | Supervisor | Pilih Paksa offline pada agent yang tersedia dan bandingkan dengan agent offline. | Aksi memakai ID agent yang dipilih. Tombol agent yang sudah offline dinonaktifkan. | Otomatis lulus |
| S-03 | Supervisor | Buka dialog Paksa offline, lalu klik Batal. | Dialog tertutup dan status yang ditampilkan tetap sama. | Otomatis lulus |
| AD-01 | Admin | Buka halaman manajemen staf tanpa sesi. | Formulir login tampil. | Otomatis lulus |
| S-04 | Supervisor | Dengan sesi supervisor, buka URL tiket agent. | UI mengarahkan pengguna ke workspace supervisor. | Otomatis lulus |
| AD-03 | Admin | Buka formulir tambah staf, isi kolom, lalu klik Batal. | Dialog tertutup dan daftar staf tidak bertambah. | Otomatis lulus |
| AD-04 | Admin | Simulasikan respons gagal ketika menyimpan staf. | Pesan kesalahan tampil dan UI tidak menampilkan penambahan sebagai berhasil. | Otomatis lulus |

Skenario S-03 diverifikasi pada `src/test/supervisor.test.tsx`. Skenario AD-03 dan AD-04 diverifikasi pada `src/test/formValidation.test.tsx`. Semua skenario tabel di atas menggunakan data sintetis dan mock API. Pengujian dengan backend aktif memerlukan lingkungan uji yang sesuai.
