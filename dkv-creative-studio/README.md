# DKV Creative Studio

Aplikasi React + TypeScript untuk ruang belajar, praktik, produksi, penilaian, portofolio, dan kesiapan kerja siswa/guru SMK DKV. Fondasi **Phase 1** menyediakan Auth, profil/role, kelas, serta enrollment. **Phase 2 LMS** menyediakan alur belajar berbasis kelas. **Phase 3** menambahkan sepuluh Creative Competency Academies dan peta bukti kompetensi. **Phase 4** menambahkan sepuluh Virtual Labs DKV lokal. **Phase 5** menyediakan enam alur project management kreatif, storyboard, shot list, jadwal kru, bukti proses privat, review Guru, asesmen/refleksi/presentasi, portfolio digital, serta showcase publik dengan approval Guru. **Phase 6 Teaching Factory** menyediakan simulasi studio media profesional: client registry/brief, proposal, budget, quotation, kontrak pembelajaran, tim produksi, workflow bertahap, review/revisi, delivery privat, invoice simulasi, laporan biaya/kualitas/kontribusi, evaluasi, dan portfolio kelas. **Phase 7 Future Skills Hub** menambahkan AI Tutor server-side, career/freelance simulator, kompetisi foto/film, sertifikat digital, analytics kompetensi, laporan Guru, dashboard prestasi siswa, inventaris alat, studio booking, notifikasi, dan kontrol administrasi. Migration Phase 1–7 masih source-only di workspace ini; backend live belum dihubungkan atau diuji.

Aplikasi vanilla lama tetap di `legacy.html` dan `LEGACY_README.md`; entry React/Vite adalah `index.html`.

## Stack & cakupan

- React 19, Vite, TypeScript, Tailwind CSS, lucide-react.
- Supabase Auth, profil role `admin|guru|siswa`, kelas/enrollment, dan admin Edge Function.
- Phase 2 UI: CP/TP/ATP/modul ajar/asesmen/proyek dengan riwayat versi, mata pelajaran, modul/lesson, sumber belajar privat, video YouTube terverifikasi, quiz builder/percobaan, tugas/submission/feedback, serta progres self-reported.
- Phase 3: Photography, Product Photography, Photojournalism, Videography, Cinematography, Short Film Production, Live Streaming, Audio Production, Photo Editing, dan Video Editing. Tiap akademi memiliki tiga lesson lengkap, tiga competency outcomes, kuis, tugas, proyek, rubrik, referensi, materi praktik, dan safety notes.
- Class-scoped academy assignment creates draft modules and assessment resources; a teacher/Admin must publish. Competency progress separates self-reported lesson completion from reviewed quiz/task/project evidence.
- Phase 4 Virtual Labs: exposure triangle, depth of field, shutter/motion blur, white balance, lens/FOV, portrait lighting, product studio, shot/angle, video production, and live streaming; all scenes are procedural Canvas 2D models with input controls and documented limitations. Practice checks are session-local and are not graded or persisted.
- Phase 5 Creative Projects: six typed templates (individual photography, photojournalism, product photography, group short film, videography, group live streaming), team/responsibility management, stages/deadlines/evidence, storyboard, shot list, production calendar, teacher review/revisions, individual + team assessment, reflections, student presentations, consent-gated digital portfolio, and an approval-gated public showcase.
- Phase 6 Teaching Factory: class-scoped client CRM and service brief; professional student team/roles; proposal, internal budget, quotation, educational contract template, teacher-gated production, staged workflow/revisions, private final delivery, simulated invoice/payment, append-only worklogs/cost entries, project reports, team-quality + individual-contribution assessment, and supervisor-approved classroom portfolio.
- PostgreSQL/RLS migration source: `supabase-schema.sql` (Phase 1), `supabase/migrations/20261210_phase2_lms.sql` (Phase 2), `supabase/migrations/20261210120000_phase3_creative_academies.sql` (Phase 3), `supabase/migrations/20261210130000_phase5_creative_project_management.sql` (Phase 5), `supabase/migrations/20261210140000_phase6_teaching_factory.sql` (Phase 6), and `supabase/migrations/20261210150000_phase7_future_skills_hub.sql` (Phase 7).
- Supabase Edge Functions: `admin-manage-users`, `youtube-video-library`, and public sanitized `creative-showcase`.
- Dark Modern Creative Production Studio, responsive, validasi form, states loading/error/empty, dan akses berbasis kelas.

## Prasyarat

- Node.js 20.19+ (disarankan LTS yang didukung Vite).
- Project Supabase sekolah/staging, akses SQL Editor, Supabase CLI, serta YouTube Data API key untuk pencarian tutorial.

## Local development

```sh
cp .env.example .env.local
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY menggunakan Project Settings → API
npm install
npm run typecheck
npm run build
npm run dev -- --host 0.0.0.0
```

`VITE_SUPABASE_ANON_KEY` boleh berupa publishable key atau legacy anon key; nilai `VITE_*` menjadi publik dalam bundle. Jangan pernah menaruh `service_role`, database password, JWT secret, atau YouTube API secret di frontend, `.env.local` ter-commit, atau `.env.example`.

Tanpa env, aplikasi menunjukkan SetupScreen. Pratinjau read-only tidak membuat akun, data, atau simulasi Auth. Virtual Labs dapat dibuka dari navigasi pratinjau; simulator berjalan lokal dan tidak mengakses kamera, mikrofon, LMS, atau database.

### Windows 10

1. Pasang Node.js LTS (project merekomendasikan Node.js 20.19+).
2. Klik dua kali `run-local.bat`. Script memasang dependensi jika belum ada, membuat `.env.local` dari template bila perlu, lalu menjalankan Vite.
3. Buka `http://localhost:5173`. Untuk memakai akun/database sungguhan, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di `.env.local`; tanpa itu yang tampil hanya Setup/preview.
4. Hentikan server dengan `Ctrl+C` pada jendela Command Prompt.

GitHub dan Vercel tidak diperlukan untuk menjalankan lokal. Keduanya diperlukan hanya jika ingin menyimpan kode di GitHub atau memublikasikan situs ke internet.

## Setup database dan backend

Ikuti [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md), checklist [`docs/PHASE2_QA.md`](docs/PHASE2_QA.md), [`docs/PHASE3_ACADEMIES.md`](docs/PHASE3_ACADEMIES.md), [`docs/PHASE5_PROJECTS_PORTFOLIO.md`](docs/PHASE5_PROJECTS_PORTFOLIO.md), dan [`docs/PHASE6_TEACHING_FACTORY.md`](docs/PHASE6_TEACHING_FACTORY.md), [`docs/PHASE7_FUTURE_SKILLS_HUB.md`](docs/PHASE7_FUTURE_SKILLS_HUB.md). Urutan: review schema Phase 1 → terapkan/uji Phase 2 → Phase 3 → Phase 5 → Phase 6 → Phase 7 di staging → deploy Edge Functions/secrets → uji RLS, Storage privat, approval, workflow, Auth, serta alur peran → backup/restore drill → baru rilis.

### Status koneksi saat ini

- `.env.local` tidak tersedia dan Supabase runtime/staging belum terhubung.
- Migration Phase 2, 3, 5, 6, dan 7 belum diterapkan; RLS/Storage, akun uji, showcase, Teaching Factory, integrasi AI, notifikasi, dan workflow Phase 7 belum diverifikasi live.
- Katalog Phase 3 berada di source (`10 academies · 30 lessons · 30 competencies · 48 HTTPS references`); deployment, penilaian, dan progress belum memiliki data live.
- Phase 4: sepuluh Virtual Labs tersedia sebagai simulasi frontend lokal; latihan hanya tersimpan dalam state halaman saat itu, tidak dinilai, dan tidak memerlukan backend.
- Phase 5: six project templates, private workspace/evidence, teacher stage/portfolio review, consent workflow, and public showcase function are source-complete but not staging/live validated.
- Phase 6: client/job UI, teacher-gated documents and production, private delivery, cost reports, simulated invoice, team/individual evaluation, and classroom portfolio are source-complete but not staging/live validated.
- Phase 7: 12 feature areas are wired to account/class/project/portfolio records, with protected Supabase RPCs and server-side AI Edge Function. Requires migration/RLS acceptance, deployed `creative-ai-tutor`, provider secrets, role tests, and privacy review before use; none has been live-validated.
- UI/data service LMS and pencarian YouTube tersedia di source; pencarian memerlukan Edge Function + secret `YOUTUBE_API_KEY`.
- Jangan menganggap data, Auth, Storage, API video, assignment akademi, peta kompetensi, atau feedback yang ditampilkan sebagai integrasi live sebelum uji staging berhasil.

## Catatan keselamatan dan batas fitur

- Guru mengelola struktur kurikulum fleksibel; setiap suntingan CP/TP/ATP/dokumen ajar menambah versi. Kunci quiz disimpan di tabel terpisah; nilai akhir quiz/tugas ditetapkan Guru, bukan algoritma.
- Video hanya dicari dan diverifikasi melalui YouTube Data API server-side; browser tidak menerima API key.
- File berada di bucket privat, dibatasi declared MIME/ukuran, path kelas/akun, policy Storage, dan signed URL berumur singkat setelah migration diterapkan. Supabase Storage tidak memeriksa bytes/isi file; scanner/quarantine server-side perlu diputuskan sebelum menerima upload siswa tak tepercaya.
- Progress lesson tetap penanda mandiri, bukan bukti asesmen. Peta kompetensi hanya menampilkan hasil yang Guru tautkan ke kuis/tugas/proyek yang sudah ditinjau.
- Materi tutorial/demonstrasi Phase 3 adalah teks dan aktivitas praktik dengan tautan referensi; katalog tidak menyertakan video latihan yang di-host sendiri.
- Legacy Teaching Factory/estimator/simulator di `legacy.html` bersifat lokal dan bukan workspace authenticated.
- Batas, rumus/proxy, panduan penggunaan, serta cakupan sepuluh Virtual Labs Phase 4 dijelaskan di [`docs/PHASE4_VIRTUAL_LABS.md`](docs/PHASE4_VIRTUAL_LABS.md). Labs tidak terhubung ke kamera, microphone, atau platform live streaming.
- Phase 5 features are implemented in source but require the migration, `creative-showcase` Edge Function, RLS/Storage tests, and school approval before live use; public covers use short-lived signed URLs and can remain accessible until expiry after revocation. See [`docs/PHASE5_PROJECTS_PORTFOLIO.md`](docs/PHASE5_PROJECTS_PORTFOLIO.md).
- Phase 6 Teaching Factory contracts/invoices and Phase 7 career/freelance pricing are educational simulations only—not legal, tax, payment, or financial services. Use fictional client/contact data; keep files private.
- Phase 7 AI Tutor sends each question to the school's configured HTTPS AI-compatible endpoint. Selected project title/brief are sent only with explicit opt-in; do not enter sensitive student/client data. Deploy provider credentials only as Edge Function secrets, never in `VITE_*` values. Review retention, consent, age-appropriate use, and provider terms before enabling.
- Backup harus disiapkan operator project: export database terenkripsi, backup Storage, retensi, dan restore drill berkala; langkah operasional ada di dokumen setup.

## Perintah

```sh
npm run dev       # Vite development server
npm run typecheck # tsc --noEmit
npm run validate:academies # validate all ten authored module packages
npm run validate:phase5   # static Phase 5 project/portfolio source checks
npm run validate:phase6   # static Teaching Factory workflow source checks
npm run validate:phase7   # static Future Skills, security, and feature wiring checks
npm run build     # validate catalogs, typecheck, and production bundle
npm run preview   # preview production build
```
