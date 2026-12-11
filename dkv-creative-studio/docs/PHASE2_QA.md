# Phase 2 LMS · checklist staging

**Tujuan:** buktikan integrasi dengan Supabase staging nyata sebelum Phase 2 dipakai siswa. Jangan mengisi checklist dengan asumsi dari source code atau tes UI lokal. Rekam tanggal, project/ref staging, build/commit, role akun uji (tanpa password/PII), langkah, hasil aktual, dan bukti yang aman.

## A. Preflight & database

- [ ] Project adalah staging terpisah; Auth email/redirect dikonfigurasi; empat akun uji tersedia: Super Admin, Guru kelas A, Siswa A enrolled, Siswa B non-enrolled.
- [ ] Baseline `supabase-schema.sql` ditinjau/dijalankan sesuai history project; tabel dan fungsi Phase 1 cocok.
- [ ] Backup database sebelum migration dibuat, dienkripsi, diuji checksum, dan ada jalur restore.
- [ ] Review dan terapkan `supabase/migrations/20261210_phase2_lms.sql` melalui Supabase CLI/SQL Editor sesuai proses tim.
- [ ] Pastikan seluruh tabel Phase 2, constraint, trigger, index, function/RPC, policy RLS, grant, serta bucket `dkv-lms` terbentuk.
- [ ] Pastikan bucket bersifat private, limit 50 MiB, allowlist MIME sesuai kebutuhan sekolah.
- [ ] Periksa function RPC `dkv_save_lms_quiz` dan `dkv_save_curriculum_document`; eksekusi anon/public ditolak.
- [ ] Periksa tidak ada policy `anon` yang membuka profil, materi, kunci jawaban, file, percobaan, submission, atau nilai siswa.

## B. Auth, kelas, dan RLS negatif

Uji melalui aplikasi dan REST/API sebagai akun nyata; status jaringan saja bukan bukti.

- [ ] Tanpa sesi/anon, baca/ubah data LMS ditolak.
- [ ] Guru kelas A dapat membaca/mengelola hanya kelas yang ditugaskan; Guru kelas lain ditolak untuk SELECT dan seluruh mutasi.
- [ ] Super Admin dapat mengelola semua kelas sesuai policy.
- [ ] Siswa A hanya membaca kelas yang di-enroll dan konten yang published; draft lesson, video, sumber, quiz, tugas, serta versi dokumen lama/tidak terbit tidak terlihat.
- [ ] Siswa B non-enrolled tidak dapat membaca konten kelas A, roster/record progress, quiz/attempt, assignment/submission, atau Storage path kelas A.
- [ ] Siswa tidak dapat membuat/edit/hapus mata pelajaran, dokumen kurikulum, modul, lesson, resource, video, quiz, tugas, kunci jawaban, review, atau nilai.
- [ ] Manipulasi `created_by`, `student_id`, `class_id`, `assignment_id`, `quiz_id`, dan UUID objek lain ditolak oleh RLS/constraint/trigger.
- [ ] User biasa tidak dapat mengubah role melalui profil/API. Hapus enrollment menghentikan akses ke konten kelas sesuai policy.

## C. Kurikulum, lesson, video, resource

1. Sebagai Guru kelas A, buat mata pelajaran, CP, TP, ATP, Modul Ajar, Asesmen, dan Proyek.
2. Edit satu dokumen. Verifikasi versi sebelumnya masih ada di riwayat dan versi baru menjadi current. Publish satu versi saja.
3. Buat modul, lesson, teks/summary/durasi; verifikasi lesson yang dipublish di dalam modul draft tidak terbuka bagi siswa.
4. Siswa A dapat membaca versi kurikulum dan materi yang published; siswa B tidak. Direct INSERT/UPDATE/DELETE riwayat `curriculum_documents` ditolak; verifikasi save/delete melalui RPC berizin dan delete membersihkan seluruh histori dokumen yang dituju. Edit subject/module/lesson sebagai Guru berbeda yang ditugaskan, jika skenario sekolah mengizinkan.
5. Path file lesson resource tidak dapat diganti in-place. Hapus resource lewat alur Guru: object privat dihapus terlebih dahulu, lalu record dapat dihapus. Penghapusan kelas yang masih memiliki file lesson/submission ditolak agar tidak meninggalkan orphan di Storage.
6. Tambah sumber HTTPS dan file; file harus sudah diupload ke bucket/path milik class-lesson-teacher sebelum row dibuat; path/object yang hilang ditolak. Draft tidak tampil ke siswa; setelah dipublish dapat dibuka oleh Siswa A.
7. Uji `javascript:`, `data:`, `http:`, URL invalid, declared MIME di luar allowlist, file lebih dari 50 MiB, path traversal/UUID lintas kelas; semuanya harus gagal. Pastikan UI menolak file 0 byte. Uji pula MIME/isi file spoof lewat API langsung dan catat hasilnya: bucket hanya membatasi declared MIME/ukuran, bukan menginspeksi isi; persetujuan kontrol scanner/quarantine server-side diperlukan untuk upload siswa tak tepercaya.
8. Signed URL hanya dibuat setelah otorisasi, bertenggat singkat, gagal pada akun non-member, dan tidak menjadi URL public permanen.
9. Cari tutorial video dengan YouTube Data API; verifikasi judul/channel/ID/duration/thumbnail berasal dari API. Tambah video, pastikan Edge Function memverifikasi ID lagi lalu metadata immutable. Guru publish/unpublish/relink lesson; Siswa hanya melihat yang published.
10. Uji query kosong/terlalu panjang, ID video tidak valid, video private/dihapus, function tanpa JWT, role non-Guru, class ID bukan hak pengguna, origin tak diizinkan, YouTube key hilang/invalid, quota/external API error. Tidak boleh muncul hasil video karangan.
11. Pastikan pencarian beroperasi di server; nilai secret `YOUTUBE_API_KEY` tidak ditemukan pada bundle browser, source map, request frontend, atau log yang terbuka (nama konfigurasi boleh muncul pada pesan bantuan UI).

## D. Quiz dan penilaian

1. Guru buat quiz pilihan ganda dan jawaban singkat, isi kunci/ref, simpan draft lalu publish.
2. Sebagai Siswa A, baca quiz dan pertanyaan/opsi. Query `lms_quiz_answer_keys` harus mengembalikan denied/0 row; tidak ada kunci pada payload/jaringan klien.
3. Jawab dan submit quiz. Jawaban kosong, payload cacat, user/class/quiz yang tidak sesuai, dan attempt kedua harus ditolak. Payload harus memiliki tepat satu entry per question UUID pada quiz; missing/extra/foreign question, wrong answer type, decimal/option index out-of-range ditolak.
4. Siswa tidak dapat update/delete attempt, mengganti jawaban, menulis skor, feedback, `reviewed_by`, atau status; Guru hanya dapat mengubah field hasil review yang diizinkan. Authenticated direct INSERT/UPDATE/DELETE question dan answer-key ditolak; teacher save lewat RPC, immutable setelah ada attempt.
5. Cek reviewer ID/timestamp diisi oleh trigger dari sesi Guru yang benar, bukan nilai manipulasi dari request.
6. Guru kelas A dapat melihat jawaban lengkap serta menetapkan nilai 0–100/feedback; Guru kelas lain dan Siswa B tidak dapat membaca/mengubahnya.
7. Nilai final tidak muncul otomatis sebelum tindakan Guru. Setelah review, Siswa A hanya melihat skor/feedback miliknya.
8. Quiz yang telah memiliki attempt tidak dapat diedit melalui RPC maupun direct table API, pertanyaan/kunci tidak dapat dimutasi, attempt tidak dapat dihapus, dan quiz tidak dapat dihapus; publication status boleh diubah tanpa menghapus rekam.

## E. Tugas, submission, Storage

1. Guru buat tugas dengan instruksi, rubrik, tenggat, kaitan lesson opsional, lalu publish.
2. Siswa A mengunggah file sesuai allowlist; Storage path berisi class/assignment/student yang tepat; DB record hanya dapat dibuat setelah object privat benar-benar ada dan terhubung ke user/assignment yang sama.
3. Siswa B tidak dapat unggah ke assignment atau path kelas A; Siswa A tidak dapat mengirim sebagai user lain.
4. Uji declared MIME di luar allowlist, path spoof, file oversized, duplicate submission, submission ke tugas unpublished, assignment kelas lain, path tanpa object yang sudah diupload, dan field score/feedback/status/review pada INSERT. Semua pelanggaran server/Storage harus ditolak; `submitted_at` harus diisi server. UI menolak file kosong, tetapi bucket tidak memeriksa byte-content/MIME spoof yang mengaku sebagai tipe yang diizinkan; catat kontrol scanner/quarantine terpisah sebelum production.
5. Uji ganti `storage_path`, note, student, assignment, atau waktu setelah submit; update oleh siswa harus ditolak. Student hanya dapat menghapus upload miliknya yang belum tertaut ke row submission (misalnya akibat submit gagal); setelah ditautkan, file tidak dapat di-update/dihapus siswa. Guru hanya dapat menghapus materi ajar lewat alur berizin.
6. Guru hanya melihat submission di kelasnya; signed download file bekerja untuk owner dan Guru terkait, tidak untuk siswa lain/non-member.
7. Guru menilai dan memberi feedback. Siswa A dapat membacanya, tetapi tidak mengubah score/feedback/reviewer/status. Teacher B ditolak.
8. Tugas dan submission dengan file tidak dihapus melalui API; proses aplikasi menolak penghapusan tugas dan Guru dapat menarik publikasi. Pastikan file tidak menjadi public.

## F. Progres dan pengalaman UI

- [ ] Tandai lesson complete sebagai siswa; baris hanya milik akun/kelas itu, percent 100, waktu tercatat.
- [ ] Uji siswa mencoba menetapkan progress untuk akun/kelas/lesson unpublished lain—harus ditolak.
- [ ] Dashboard progres Guru menunjukkan roster kelas yang diizinkan dan menyatakan progres bersifat self-reported. Siswa lain tidak muncul ke siswa.
- [ ] Tugas/quiz feedback serta status selesai konsisten setelah reload dan login ulang.
- [ ] Uji layout desktop/tablet/ponsel, fokus keyboard, label form, error/loading/empty state, dan tidak ada tombol aksi tanpa handler.
- [ ] Uji logout, akun kedaluwarsa, RLS denial, Edge Function unavailable, no network, serta session recovery. Tidak boleh terjadi fallback ke data demo.

## G. Backup, restore, rilis

- [ ] Database dan objek Storage punya backup terpisah, terenkripsi, retensi/pemilik yang ditetapkan.
- [ ] Restore database dan objek dilakukan ke project terisolasi; record file, class scope, RLS, quiz key separation, review, dan signed access diuji ulang.
- [ ] Pastikan secret service-role, database, JWT, SMTP, dan YouTube tidak berada pada client bundle/repository.
- [ ] Catat hasil negatif dan tindakan korektif. Tutup temuan kritis sebelum production.

**Status workspace:** semua bagian backend/live di atas belum diuji karena belum ada koneksi project Supabase staging. Parser SQL/typecheck/UI smoke tidak membuktikan Auth, RLS, Storage, YouTube API, atau backup live.
