# DKV Creative Studio — Belajar & Produksi Kreatif

Aplikasi pembelajaran web Bahasa Indonesia untuk siswa dan guru SMK DKV. Tanpa framework; dapat dijalankan sebagai demo lokal satu browser/perangkat.

## Menjalankan

- Buka `legacy.html` pada browser modern, atau jalankan server statis dari folder ini:
  ```bash
  python3 -m http.server 8000 --bind 0.0.0.0
  ```
- Buka `http://localhost:8000/legacy.html` (jangan gunakan `/`, karena root sekarang adalah entry Vite React).
- Tidak membutuhkan build step atau package manager.

## Modul utama

- Dashboard dan empat jalur belajar: Fotografi, Videografi, Cinematography, dan Live Streaming. Jalur Fotografi terintegrasi dengan 11 lesson Product Photography.
- Materi bertahap, latihan, SVG, dan tautan pencarian YouTube berbahasa Indonesia. Karena YouTube Data API tidak disediakan, demo tidak mengarang judul, channel, thumbnail, atau durasi video.
- Virtual Camera Lab; ensiklopedia delapan model kamera; studio produksi virtual; kuis dan riwayat; asisten belajar lokal; proyek kelompok; inventaris; peer review; Creative Challenge; studio karier; sertifikat HTML lokal; glosarium; kalkulator; template produksi; editor CP/TP/ATP; serta profil demo dan ekspor JSON.
- **Product Photography & E-commerce Creative Studio**: 16 tab, 17 genre, equipment, lighting, styling, worksheet e-commerce, tutorial kategori, editing, Virtual Product Studio konseptual, brief proyek, rubrik, workflow klien/revisi dan Showcase lokal.
- **Professional Creative Production Ecosystem**: 12 tab untuk overview, preproduction/storyboard, Audio Lab simulasi, post-production timeline/QC, virtual studio, Teaching Factory, estimator bisnis, kompetisi, portfolio/showreel, rights & safety, asesmen/refleksi, dan profil.

### Batasan simulator

Virtual Product Studio dan virtual production adalah preview/simulasi konseptual, bukan prediksi optik atau kontrol kamera nyata. Audio Lab adalah simulasi numerik, bukan rekaman/pengukuran audio nyata. Timeline menyimpan keputusan/caption/QC namun tidak merender video. Estimator, quotation, rights checklist, kompetisi, asesmen, portfolio dan profil adalah latihan lokal, bukan layanan profesional, sertifikasi atau publikasi eksternal. Nilai ukuran/placement platform yang ditampilkan adalah contoh; cek dokumentasi resmi terkini sebelum publish. Editing produk harus tetap truthful dan tidak menyesatkan.

## Teaching Factory: alur uji manual

1. Buka **Creative Production Ecosystem → Teaching Factory**. Sebagai siswa demo, buat order latihan; teruskan lewat analisis, konsep, proposal, dan permintaan approval.
2. Ubah mode demo menjadi Guru dan tinjau proposal. Setelah approval, lengkapi tim/tugas, preproduction, bukti produksi, post, penyerahan untuk review klien, revisi bila ada, final delivery, lalu supervisor review.
3. Buat portofolio/showreel hanya dengan scope izin, atribusi dan persetujuan yang sesuai; gunakan data dummy. Hak publikasi memerlukan tinjauan Guru.
4. Coba estimasi biaya/markup, ekspor quotation, snapshot JSON, storyboard, simulator Audio Lab, timeline QC, kompetisi, asesmen, dan checklist keselamatan.

Proses demo tersimpan di browser lokal; ganti role hanya untuk menguji tampilan. Ini **bukan autentikasi, approval sekolah sungguhan, atau kontrol akses server**. Jangan masukkan data siswa nyata, nomor identitas, kontak, dokumen consent, aset klien, atau informasi sensitif.

## Data, privasi, dan backend

Data aplikasi saat ini bersifat **local-first**: profil, progress dan sebagian state disimpan di `localStorage`; file disimpan di `IndexedDB` browser yang sama. Tidak ada backend bersama, autentikasi sekolah, sinkronisasi antarperangkat, atau upload file. Role Siswa/Guru/Admin adalah mode demo UI dan bukan batas keamanan. Pemisahan profil lokal bukan isolasi akun yang dapat dipercaya. Snapshot/ekspor dapat berisi data proyek lokal—simpan secara aman.

`supabase-schema.sql` di root sekarang merupakan baseline khusus React Phase 1. Aplikasi legacy ini tidak terhubung ke schema tersebut; state dan role demo tetap lokal. `creative-ecosystem-schema.sql` adalah **DRAFT lama**, belum dijalankan dan belum diverifikasi kompatibel dengan baseline Phase 1 maupun diaudit untuk production. Perlakukan skema extension sebagai arsip rancangan sampai ada migration dan policy terpisah yang direview. Integrasi JavaScript legacy, fungsi server-side/RPC, storage policy, RLS testing, tinjauan privasi/retensi, backup, pemindaian file dan persetujuan sekolah belum tersedia. Jangan menaruh `service_role` key di browser atau menerbitkan bucket tugas siswa sebagai public.

Sebelum penggunaan sekolah sungguhan: gunakan project dan Auth milik sekolah; akun dan role guru dikelola administrator tepercaya; uji RLS menggunakan akun siswa berbeda, Guru, dan Admin; verifikasi signed URL privat, batas MIME/ukuran, antivirus, retensi/penghapusan, backup/restore, persetujuan wali bila diperlukan dan kebijakan sekolah. Jangan promosikan role dari metadata pengguna atau client-side state.

## Struktur

- `legacy.html` — kerangka aplikasi legacy, sidebar, dan script modul (entry Vite React adalah `index.html`).
- `styles.css` — UI responsif.
- `app.js` — konten belajar, routing, simulasi, kuis, penyimpanan lokal.
- `product-studio.js` — Product Photography/E-commerce Studio dan Showcase.
- `creative-ecosystem.js` — ecosystem kreatif, Teaching Factory, business estimator, kompetisi, rights, assessment, profil dan ekspor lokal.
- `supabase-schema.sql` — rancangan awal Supabase untuk pembelajaran (belum terhubung).
- `creative-ecosystem-schema.sql` — draft ekstensi Supabase ecosystem (belum terhubung; tinjau dan audit sebelum deployment).
- `product-skincare.jpg`, `product-food.jpg`, `product-fashion.jpg`, `studio-hero.jpg` — visual demo.

## Pemeriksaan cepat

```bash
node --check app.js
node --check product-studio.js
node --check creative-ecosystem.js
python3 -m http.server 8000 --bind 0.0.0.0
```

Perluas pengujian workflow dan audit kebijakan sebelum memasukkan data nyata. Gunakan nama, klien, aset, dan proyek dummy selama evaluasi.
