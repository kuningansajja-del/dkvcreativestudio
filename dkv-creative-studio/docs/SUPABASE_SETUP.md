# Setup Supabase & security checklist

Panduan ini membedakan **source code** dari backend yang benar-benar live. Workspace ini tidak memiliki `.env.local` atau koneksi project sekolah; migration, RLS, Storage, dan Edge Functions belum diterapkan/diuji di staging.

## 1. Siapkan project staging

1. Buat project Supabase khusus staging yang terpisah dari production. Jangan memakai data/PII siswa asli untuk QA awal.
2. Pada **Authentication → URL Configuration**, atur Site URL resmi serta redirect URLs untuk staging dan development (`http://localhost:5173`).
3. Atur email confirmation/SMTP, domain pendaftaran, CAPTCHA/rate limit, dan proses verifikasi sekolah. Pendaftaran mandiri, bila dibuka, menetapkan role awal `siswa`.
4. Siapkan akun uji berbeda untuk Super Admin, Guru kelas, Siswa enrolled, dan Siswa non-enrolled.
5. Ambil project URL serta publishable/anon key untuk browser. `service_role`, database password, JWT secret, dan API key YouTube adalah secret server-side—jangan masukkan ke variabel `VITE_*`.

## 2. Review dan terapkan schema/migration

1. Audit seluruh `supabase-schema.sql` sebagai baseline Phase 1. Bila project sudah memiliki schema/tabel lama, **jangan jalankan baseline secara membabi buta**; buat backup terverifikasi dan selaraskan nama/constraint/policy secara manual.
2. Terapkan baseline Phase 1 di project staging yang disposable.
3. Review lalu terapkan `supabase/migrations/20261210_phase2_lms.sql` hanya setelah baseline sesuai. Migration menambah tabel kurikulum, modul/lesson, resource, video, kuis/answer key/attempt, progress, memperluas assignment/submission, RLS/trigger, dan bucket privat `dkv-lms`.
4. Parse SQL bukan pengganti eksekusi. Jalankan migration dalam transaksi/deployment pipeline pada staging, cek objek/policy di Dashboard, lalu uji semua alur di `PHASE2_QA.md`.
5. Migration Phase 2 mengatur bucket privat `dkv-lms`, batas ukuran 50 MiB, serta allowlist declared MIME type. Cek bucket di **Storage → Buckets** setelah migration. Jangan membuatnya public. Batas MIME Storage memeriksa metadata tipe, bukan isi/bytes file; validasi MIME dan file kosong di browser dapat dilewati melalui API langsung. Untuk upload siswa tak tepercaya, tambahkan scanner/quarantine server-side sebelum production atau tetapkan kontrol risiko yang disetujui sekolah.
6. Setelah Phase 2 berhasil diuji di staging, review dan terapkan `supabase/migrations/20261210120000_phase3_creative_academies.sql`. Migration ini menambah katalog 10 akademi/30 outcome, pemetaan lesson-kompetensi, assignment paket akademi per kelas, reviewed evidence, serta RPC penugasan/publikasi/penilaian. Ikuti [`PHASE3_ACADEMIES.md`](PHASE3_ACADEMIES.md) dan uji RLS sebagai Guru dan Siswa.
7. Setelah Phase 3 lulus QA, review dan terapkan `supabase/migrations/20261210130000_phase5_creative_project_management.sql` di disposable staging. Migration memperluas `portfolio_items`, menambah project lifecycle/crew/stages/reviews, bukti privat, storyboard, shot list, jadwal, asesmen/refleksi/presentasi, consent, dan bucket privat `dkv-projects`. Ikuti [`PHASE5_PROJECTS_PORTFOLIO.md`](PHASE5_PROJECTS_PORTFOLIO.md) untuk audit SQL dan tes role/RLS/Storage/approval sebelum production.
8. Setelah Phase 5 lulus QA, review dan terapkan `supabase/migrations/20261210140000_phase6_teaching_factory.sql` di staging. Migration membuat Teaching Factory CRM/job orders, document approvals, milestone workflow, private `dkv-factory` Storage, simulated invoices, cost/worklog, evaluation, dan class-only portfolio. Ikuti [`PHASE6_TEACHING_FACTORY.md`](PHASE6_TEACHING_FACTORY.md); contract/invoice di fase ini hanya simulasi pendidikan.
9. Setelah Phase 6 lulus QA, review dan terapkan `supabase/migrations/20261210150000_phase7_future_skills_hub.sql`. Migration menambah AI Tutor history privat, career/freelance runs, kompetisi/entries/judging, sertifikat, inventaris/peminjaman, studio/booking, notifikasi, feature settings/audit, dan protected RPCs. Tidak membuat bucket Storage baru. Ikuti [`PHASE7_FUTURE_SKILLS_HUB.md`](PHASE7_FUTURE_SKILLS_HUB.md), lalu deploy Edge Function AI dan uji role/RLS/feature flags sebelum mengaktifkan provider.

### Phase 7 AI Tutor server configuration

Deploy hanya setelah migration Phase 7 dan RLS berhasil diuji di staging. Function memakai JWT pemanggil, anon key server-side yang tersedia di runtime Supabase, dan RPC permission check; tidak membutuhkan `service_role`. Endpoint AI harus HTTPS dan Chat Completions-compatible. Simpan endpoint, token, dan model melalui Supabase Secrets/Dashboard; jangan menaruh token di browser, README, `VITE_*`, command history, atau repo.

```sh
supabase functions deploy creative-ai-tutor
# Set secrets via secure deployment environment / Supabase Dashboard:
# AI_TUTOR_API_URL, AI_TUTOR_API_KEY, AI_TUTOR_MODEL
```

`supabase/config.toml` mengaktifkan `verify_jwt = true`. Edge Function memeriksa user session, class/project access, feature flag, serta reservasi kuota 40 request bergulir/24 jam yang diserialisasi di tabel server-only (menghapus riwayat chat tidak mereset kuota). Provider failure setelah reservasi tetap memakai satu kuota. Pertanyaan dikirim ke provider; judul/brief proyek hanya ikut bila siswa mencentang consent eksplisit. Periksa kontrak provider, retensi prompt, lokasi data, kebijakan usia siswa, dan persetujuan sekolah sebelum fitur diaktifkan.

Baseline membuat profil dari Auth dengan role awal `siswa`. Promosikan admin pertama hanya dari project-owner context setelah signup dan verifikasi UUID akun nyata:

```sql
update public.profiles set role = 'admin' where id = 'UUID_AKUN_ADMIN_YANG_NYATA';
```

Jangan jalankan contoh dengan UUID placeholder. Perubahan role pengguna berikutnya dilakukan oleh Edge Function tepercaya. Katalog role bukan mekanisme pemberian role.

## 3. Konfigurasi browser

```sh
cp .env.example .env.local
```

Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari **Project Settings → API**, lalu restart Vite. Nilai tersebut bersifat publik di bundle; RLS adalah batas akses. Jangan memasukkan secret server ke file frontend.

## 4. Deploy Edge Functions

Gunakan Supabase CLI yang sudah login dan folder yang sudah di-link ke **project yang benar**. Simpan secret pada Supabase, bukan di repository:

```sh
supabase login
supabase link --project-ref REF_PROJECT_STAGING
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=SECRET_SERVICE_ROLE_SERVER
supabase secrets set SUPABASE_ANON_KEY=PUBLISHABLE_ATAU_ANON_KEY_SERVER
supabase secrets set ALLOWED_ORIGINS=https://origin-staging-yang-tepat
supabase secrets set YOUTUBE_API_KEY=API_KEY_YOUTUBE_SERVER
supabase functions deploy admin-manage-users
supabase functions deploy youtube-video-library
supabase functions deploy creative-showcase
# Optional: only after the school approves the provider/privacy configuration.
# Set AI_TUTOR_API_URL, AI_TUTOR_API_KEY, and AI_TUTOR_MODEL as protected server secrets.
supabase functions deploy creative-ai-tutor
```

`SUPABASE_URL` tersedia sebagai environment Supabase Function pada project. Jika environment function tidak menyediakannya, atur secret URL project yang benar. `admin-manage-users` memerlukan `SUPABASE_SERVICE_ROLE_KEY`; `youtube-video-library` memerlukan URL, anon key, service role key, `YOUTUBE_API_KEY`, dan `ALLOWED_ORIGINS`. Keduanya memverifikasi JWT bawaan (`supabase/config.toml`) serta memeriksa role/akses kelas. `creative-showcase` memiliki `verify_jwt = false` untuk membaca karya publik; fungsi tetap menggunakan service role hanya di server, memeriksa ulang approval/consent/readiness, dan mengeluarkan metadata allowlist + signed cover URL singkat. `creative-ai-tutor` memakai `verify_jwt = true`, anon key runtime, dan JWT user; ia tidak menggunakan service-role key. Provider endpoint/API key/model disimpan sebagai server secrets terpisah, wajib HTTPS, dan tidak boleh disetel melalui `VITE_*`. CORS function membatasi browser ke origin persis yang tercantum di `ALLOWED_ORIGINS`; daftar beberapa origin dipisahkan koma, tanpa wildcard. Jangan menambahkan private columns atau mengubah bucket cover menjadi public.

Untuk `YOUTUBE_API_KEY`, aktifkan hanya **YouTube Data API v3** di Google Cloud, batasi key dan quota sesuai praktik project, dan pantau pemakaian. Jangan kirim key ke browser. Search memakai endpoint resmi YouTube; fungsi memverifikasi kembali video melalui `videos.list` sebelum menyimpan metadata. Jika function/secret belum ada, UI menampilkan error konfigurasi dan **tidak membuat hasil dummy**.

`ALLOWED_ORIGINS` harus berupa origin aplikasi staging/production yang tepat—tanpa wildcard. Untuk development Edge Function lokal, `ALLOW_LOCAL_ORIGINS=true` hanya boleh sementara; jangan aktifkan di production. CORS adalah pertahanan tambahan, bukan pengganti JWT/RLS.

## 5. Model akses Phase 2–7

- `admin` dan Guru yang ditugaskan ke kelas dapat mengelola konten kelas tersebut; siswa melihat konten/kuis/tugas yang dipublikasikan dan hanya mengirim jawaban/file miliknya.
- CP, TP, ATP, modul ajar, asesmen, dan proyek tersimpan sebagai dokumen kurikulum berversi. Setiap edit membuat versi baru; hak tulis langsung ke histori dicabut. Guru hanya dapat menghapus dokumen beserta seluruh versinya melalui RPC `dkv_delete_curriculum_document` yang memeriksa izin.
- Pertanyaan/kunci kuis dapat dibaca sesuai RLS; hak tulis langsung dari client dicabut dan perubahan Guru memakai RPC penyimpanan yang memeriksa izin. Attempt divalidasi terhadap ID dan tipe jawaban pertanyaan yang berlaku; perubahan soal diserialisasi dengan submit, dan isi kuis tidak dapat diedit setelah attempt pertama (status publish masih dapat diubah). Siswa tidak dapat mengganti jawaban; pengguna terautentikasi tidak dapat menghapus attempt. Nilai serta metadata reviewer ditetapkan melalui alur review.
- Upload privat tidak memiliki policy update client. Trigger memastikan resource lesson/submission hanya ditautkan ke object `dkv-lms` yang sudah diupload dan path milik kelas/lesson/assignment/pengunggah yang sesuai. Path submission yang sudah tertaut bersifat immutable; siswa maupun Guru tidak dapat menghapus record/file submission melalui client. Siswa hanya dapat membersihkan object upload miliknya yang belum tertaut ke submission (misalnya akibat submit gagal). Path file resource lesson tidak dapat diganti in-place; alur penghapusan menghapus object Storage sebelum record, dan trigger menolak penghapusan record langsung selama object masih ada. Penghapusan kelas ditolak selama masih ada file LMS privat tertaut agar object Storage tidak terlantar.
- Kunci jawaban quiz berada di tabel teacher-only. Submission quiz tidak diberi nilai otomatis; Guru menetapkan nilai/feedback setelah review.
- Tugas menyimpan rubrik/tenggat; satu submission per siswa per tugas pada UI awal. Record yang memiliki submission/attempt dipertahankan; tarik publikasi alih-alih menghapus rekam penilaian.
- Progress lesson adalah self-reported, bukan bukti asesmen.
- Phase 3 menghubungkan setiap academy pada module, lesson, quiz, task/project, class, dan lesson-competency map. Guru/Admin yang ditugaskan membuat paket sebagai draft; RPC hanya menerbitkan seluruh paket setelah persetujuan Guru.
- Katalog kompetensi dapat dibaca oleh pengguna terautentikasi; penugasan academy dibatasi pada kelas yang dapat diakses, siswa hanya melihat paket published. Direct write ke katalog/map/review dicabut; RPC memeriksa class/role/competency/evidence.
- `lms_competency_assessments` hanya menerima review Guru untuk kuis atau submission yang sudah direview. Siswa hanya membaca review miliknya. Level 1–4/skor terkait evidence tidak berasal dari penanda progress lesson; revision pada source yang sama memperbarui record review, bukan audit trail immutable.
- Phase 5 project/crew/stage/review/plan/evidence/reflection/presentation/assessment rows memakai RLS berbasis anggota proyek atau Guru/Admin kelas. Pembuatan proyek, tahapan, review final, crew management, assessment, consent, dan portfolio state changes memakai RPC yang memvalidasi aktor serta status. Tiap stage submit memerlukan bukti privat dan catatan; Guru membuka tahap berikutnya dengan approval atau mengembalikan revisi.
- Phase 6 Teaching Factory clients, jobs, team, documents, milestones, evidence, worklogs, cost entries, dan evaluations dibatasi ke supervisor kelas atau anggota aktif job. Guru/Admin membuat client/job dan assignment tim; siswa mengerjakan proposal, budget, quotation, kontrak pembelajaran, worklog/biaya, delivery, dan portfolio melalui RPC/Storage privat. Proposal, budget, quotation, kontrak, produksi, milestone, delivery, invoice, dan evaluasi memiliki approval gate supervisor; invoice hanya menyalin total quotation yang diterima dan ditandai simulasi. Portfolio Phase 6 hanya dapat dilihat tim+supervisor, tidak dipublikasikan ke showcase umum. Client roster RPC hanya menampilkan siswa kelas untuk Guru/Admin; anggota job hanya melihat kru job tersebut.
- Contoh kontrak/invoice Phase 6 bukan nasihat hukum, pajak, dokumen pembayaran, atau kontrak yang dapat dipakai untuk transaksi nyata. Gunakan client fiktif secara default; data kontak opsional dapat dibaca anggota tim job terkait. Jangan mengunggah konten orang/brand tanpa izin; lakukan review kebijakan sekolah dan legal/privacy sebelum produksi eksternal.
- Phase 7 career/freelance runs hanya terlihat pemilik akun; penilaian simulator bukan nilai resmi. Kompetisi dibuat Guru per kelas; siswa hanya dapat submit portfolio approved/published yang dimilikinya, dan review/award disimpan dengan juri serta feedback.
- Sertifikat Phase 7 hanya terbaca siswa penerima dan Guru/Admin kelas. RPC issue mensyaratkan sumber bukti real: portfolio approved, project selesai dengan keanggotaan aktif, kompetisi award, atau reviewed competency evidence. Revocation tersimpan dengan alasan. Kode credential belum memiliki verifikasi publik; jangan menerbitkan data personal yang tidak perlu.
- Competency Analytics menggabungkan reviewed evidence Phase 3, asesmen project, dan evaluasi Teaching Factory; team output dibedakan dari evidence individu. Lesson progress self-reported tetap dikecualikan. Teacher Reports hanya Guru/Admin kelas dan mengagregasi activity; file CSV berisi nama/sinyal belajar harus disimpan sesuai kebijakan sekolah, tidak sebagai ranking otomatis.
- Equipment inventory dan studio spaces class-scoped. Peminjaman/booking dibuat lewat RPC yang mengunci aset/ruang dan mengecek overlap; keputusan approve/reject/check-out/return hanya lewat workflow. Slot availability memberi time block/status tanpa nama pemohon. Notifikasi hanya bisa dibaca penerima; hasil sertifikat, kompetisi, peminjaman, dan booking memicu in-app notification.
- System settings/audit hanya Admin. Feature toggles memblokir penggunaan baru pada RPC/Edge Function terkait; peminjaman/booking yang sudah berjalan tetap dapat ditolak, dibatalkan, dikembalikan, atau ditutup melalui alur aman. Toggles global, perubahan dicatat dalam audit trail. Ini bukan monitoring/integrasi backup otomatis.
- AI Tutor menyimpan chat pada riwayat privat pemilik akun saja; Guru/Admin tidak dapat membaca isi percakapan melalui tabel. Edge Function JWT-protected, memeriksa access class/project dan membatasi 40 prompt/24 jam. Input dan jawaban tetap dikirim ke provider AI; konteks brief proyek bersifat opt-in. Jangan gunakan untuk data rahasia atau penilaian otomatis.
- Proyek menyimpan asesmen individu tiap anggota dan asesmen team/project; pada template solo, scope team/project menilai karya keseluruhan. Portfolio request memeriksa stage approval, cover, hak, penilaian/refleksi anggota + tim, presentasi, dan consent eksplisit tiap anggota. Guru harus memberi approval lalu melakukan aksi publish terpisah. Pencabutan consent atau unenrollment dari kelas memicu withdraw publikasi; keanggotaan aktif kelas tetap diperlukan untuk membaca project data dan mengubah consent. Guru juga dapat unpublish.
- Bucket `dkv-projects` dan `dkv-factory` privat, maks 50 MiB/file, allowlist MIME deklarasi; signed URLs berumur pendek. Tipe MIME/ukuran tidak memeriksa bytes/virus/macro, sehingga perlu quarantine/scanning server-side dan moderasi sebelum menerima file siswa tak tepercaya.
- `creative-showcase` adalah endpoint publik dengan JWT verification nonaktif, tetapi output dibatasi ke metadata karya published yang sudah disetujui/consent-checked serta signed cover URL 120 detik. Endpoint tidak mengembalikan student_id, class_id, private text, storage path, evidence, assessment, atau reflection. Jangan menambah response fields tanpa review privacy/security.
- File Phase 2, 5, dan 6 memakai bucket privat dan signed URL berdurasi singkat. Phase 7 tidak menambah Storage bucket. Uji akses negatif antar-kelas/job serta batas MIME/ukuran sebelum go-live.
- Metadata video dibuat oleh Edge Function setelah validasi resmi; browser tidak dapat menambah metadata video sendiri setelah policy diterapkan.

## 6. Uji keamanan dan go-live

Ikuti langkah per langkah dan rekam hasil aktual di [`PHASE2_QA.md`](PHASE2_QA.md), [`PHASE3_ACADEMIES.md`](PHASE3_ACADEMIES.md), [`PHASE5_PROJECTS_PORTFOLIO.md`](PHASE5_PROJECTS_PORTFOLIO.md), dan [`PHASE6_TEACHING_FACTORY.md`](PHASE6_TEACHING_FACTORY.md), serta [`PHASE7_FUTURE_SKILLS_HUB.md`](PHASE7_FUTURE_SKILLS_HUB.md). Minimal uji role Admin/Guru/Siswa, kelas enrolled/non-enrolled, RLS select/insert/update/delete, private Storage, Edge Function JWT/CORS, approval-before-publication, project consent withdrawal, Teaching Factory approval gates/job-team isolation, Phase 7 feature flags, source-bound certificates, competition review, equipment/studio overlap, notification privacy, AI Tutor JWT/rate limit/context consent, all phase migrations, Auth, dan pemulihan backup. Jalankan peninjauan keamanan independen untuk data siswa.

### Backup dan pemulihan (harus dioperasikan, belum dikonfigurasi otomatis)

1. **Sebelum setiap migration:** buat backup database terenkripsi (managed backup/PITR bila tersedia pada paket project, plus logical export) dan catat versi/schema/commit. Verifikasi ukuran dan checksum; jangan simpan secret/data di Git.
2. **Database:** jadwalkan ekspor logis terenkripsi ke storage terpisah dari project produksi. Rekomendasi awal: simpan 7 backup harian, 4 mingguan, dan 12 bulanan; sesuaikan kebijakan sekolah/retensi data.
3. **Storage:** objek file bucket `dkv-lms`, `dkv-projects`, dan `dkv-factory` tidak tercakup oleh dump PostgreSQL sebagai binary. Ekspor/backup objek bucket privat secara terpisah melalui Storage API/alat tepercaya, sambil mempertahankan key path, metadata, dan checksum.
4. **Restore drill:** minimal bulanan, pulihkan dump dan objek ke project isolasi, periksa foreign keys/RLS serta buka beberapa file dengan role yang sesuai. Hapus project drill setelah bukti uji disimpan aman.
5. Tentukan pemilik backup, akses minimal, enkripsi saat transit/tersimpan, retensi/penghapusan, jalur pemulihan, kontak insiden, dan rotasi secret. Jangan mengklaim backup berjalan sebelum scheduler, arsip, dan restore drill diverifikasi.

## Status verifikasi

TypeScript dan validasi katalog lokal hanya memeriksa source; parser lokal bukan pengganti eksekusi SQL Supabase. Di workspace ini Supabase belum terhubung: migration Phase 2/3/5/6/7, RLS, Auth, Storage, YouTube Data API, `creative-showcase`, `creative-ai-tutor`, AI provider secrets, email, dan backup belum diuji terhadap project live. Jangan gunakan untuk siswa sampai checklist staging berhasil dan operator mengaktifkan backup/monitoring.
