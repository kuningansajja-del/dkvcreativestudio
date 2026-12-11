export type CreativeProjectType = 'photography' | 'photojournalism' | 'product-photography' | 'short-film' | 'videography' | 'live-streaming';
export type ProjectCollaboration = 'individual' | 'group';

export interface ProjectStageTemplate {
  code: string;
  title: string;
  instructions: string;
  dueRatio: number;
}

export interface ProjectTemplate {
  code: CreativeProjectType;
  title: string;
  shortTitle: string;
  collaboration: ProjectCollaboration;
  description: string;
  focus: string;
  roles: string[];
  rubricCriteria: string[];
  stages: ProjectStageTemplate[];
}

const commonStages = (stages: Array<[string, string, string]>): ProjectStageTemplate[] => stages.map(([code, title, instructions], index) => ({
  code,
  title,
  instructions,
  dueRatio: [0.18, 0.38, 0.62, 0.82, 1][index] ?? 1,
}));

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    code: 'photography', title: 'Proyek Fotografi Individual', shortTitle: 'Fotografi Individual', collaboration: 'individual',
    description: 'Rancang dan selesaikan satu seri foto individual dari brief hingga presentasi dan refleksi.',
    focus: 'Kamera, cahaya, komposisi, seleksi, caption, dan alur kerja file.', roles: ['Fotografer', 'Photo editor'],
    rubricCriteria: ['Brief dan perencanaan', 'Kendali kamera dan cahaya', 'Komposisi dan konsistensi seri', 'Seleksi, caption, dan presentasi'],
    stages: commonStages([
      ['brief', 'Riset & brief', 'Tetapkan tujuan, audiens, subjek, moodboard, izin lokasi/subjek, dan rencana keselamatan.'],
      ['plan', 'Shot plan & test', 'Susun daftar foto yang dibutuhkan, referensi cahaya, waktu, lokasi, serta uji exposure/fokus.'],
      ['capture', 'Pemotretan & bukti proses', 'Buat seri foto; simpan contact sheet atau catatan setup sebagai bukti proses, bukan hanya hasil akhir.'],
      ['edit', 'Seleksi, edit & QC', 'Pilih seri yang koheren; koreksi non-destruktif dan periksa warna, crop, caption, serta file ekspor.'],
      ['present', 'Presentasi & refleksi', 'Presentasikan keputusan visual, lampirkan karya final, refleksi individu, dan catatan tindak lanjut.'],
    ]),
  },
  {
    code: 'photojournalism', title: 'Proyek Fotojurnalistik', shortTitle: 'Fotojurnalistik', collaboration: 'individual',
    description: 'Laporkan sebuah isu/peristiwa dengan rangkaian gambar, verifikasi caption, konteks, dan perlindungan subjek.',
    focus: 'Akurasi, akses, konteks, caption, keselamatan, dan etika dokumenter.', roles: ['Jurnalis foto', 'Editor foto'],
    rubricCriteria: ['Riset dan verifikasi', 'Akses, keselamatan, dan etika', 'Kekuatan visual sequence', 'Caption, konteks, dan presentasi'],
    stages: commonStages([
      ['pitch', 'Pitch & riset', 'Rumuskan angle, pertanyaan, sumber, fakta yang perlu diverifikasi, risiko, dan batas liputan.'],
      ['access', 'Akses, izin & etika', 'Rencanakan akses/lokasi, identifikasi pihak rentan, consent, keselamatan, dan cara meminimalkan gangguan.'],
      ['report', 'Liputan & bukti proses', 'Dokumentasikan sequence kontekstual; simpan field notes, waktu, lokasi secara aman, dan catatan verifikasi.'],
      ['verify', 'Verifikasi & edit', 'Periksa fakta/caption, urutan cerita, metadata, privasi, dan integritas edit; jangan mengubah makna peristiwa.'],
      ['present', 'Presentasi & refleksi', 'Presentasikan sequence, caption, sumber verifikasi, keputusan etika, refleksi, dan batas informasi yang belum pasti.'],
    ]),
  },
  {
    code: 'product-photography', title: 'Proyek Fotografi Produk', shortTitle: 'Fotografi Produk', collaboration: 'individual',
    description: 'Bangun seri foto produk yang terbaca dan konsisten melalui styling, kontrol pantulan, warna, dan QC.',
    focus: 'Brief komersial, styling, material, highlight, konsistensi warna, dan delivery.', roles: ['Fotografer produk', 'Stylist / retoucher'],
    rubricCriteria: ['Brief, styling, dan akurasi klaim', 'Kontrol cahaya/material', 'Konsistensi seri dan warna', 'QC, ekspor, dan presentasi'],
    stages: commonStages([
      ['brief', 'Brief & style guide', 'Tetapkan audiens, pesan, kebutuhan platform, klaim yang boleh dibuat, variasi produk, dan style guide.'],
      ['lighting', 'Set lighting & test', 'Rancang background, softbox/reflector/flag; uji highlight, bayangan, label, refleksi, dan kartu netral.'],
      ['capture', 'Capture & bukti proses', 'Foto variasi produk dengan setup yang dicatat; sertakan test frame/contact sheet dan catatan perubahan set.'],
      ['qc', 'Seleksi, warna & QC', 'Samakan exposure/warna antarvariasi, retouch proporsional, cek label/tepi, resolusi, nama file, dan ekspor.'],
      ['present', 'Presentasi & refleksi', 'Tampilkan hero/detail/variasi, jelaskan keputusan lighting, refleksi, akurasi produk, dan langkah perbaikan.'],
    ]),
  },
  {
    code: 'short-film', title: 'Proyek Film Pendek Kelompok', shortTitle: 'Film Pendek Kelompok', collaboration: 'group',
    description: 'Kerjakan film pendek secara kolaboratif dari premis dan pra-produksi hingga rough cut, revisi, dan screening.',
    focus: 'Naskah, crew, storyboard, shot list, jadwal, continuity, edit, dan hak cipta.', roles: ['Produser', 'Sutradara', 'Sinematografer', 'Kamera', 'Sound', 'Editor', 'Art / continuity'],
    rubricCriteria: ['Cerita dan kesiapan produksi', 'Kolaborasi, peran, dan keselamatan', 'Gambar, suara, dan continuity', 'Penyelesaian, revisi, dan screening'],
    stages: commonStages([
      ['development', 'Development & naskah', 'Sepakati premis, sinopsis, naskah/beat, audiens, hak materi, dan pembagian tanggung jawab kru.'],
      ['preproduction', 'Pra-produksi', 'Lengkapi storyboard, shot list, lokasi/izin, jadwal, call sheet, kebutuhan alat, talent consent, dan safety plan.'],
      ['production', 'Produksi & bukti set', 'Rekam coverage dan audio; simpan slate/log, setup, continuity, call-sheet aktual, serta catatan backup media.'],
      ['postproduction', 'Edit, review & revisi', 'Susun rough cut, minta review, revisi picture/sound, periksa kredit/hak, continuity, dan QC ekspor.'],
      ['screening', 'Screening & refleksi', 'Presentasikan film, kredit kru, peran individu, catatan screening, refleksi kelompok dan individu.'],
    ]),
  },
  {
    code: 'videography', title: 'Proyek Videografi', shortTitle: 'Videografi', collaboration: 'individual',
    description: 'Produksi video individual dengan coverage yang dapat diedit, suara layak, kontinuitas, dan handoff rapi.',
    focus: 'Frame rate, exposure, framing, movement, location audio, continuity, backup, dan export.', roles: ['Videografer', 'Camera operator / editor'],
    rubricCriteria: ['Rencana dan coverage', 'Teknik gambar dan gerak', 'Audio dan continuity', 'Edit, QC, dan handoff'],
    stages: commonStages([
      ['concept', 'Konsep, brief & storyboard', 'Tentukan tujuan, durasi, audiens, struktur cerita, storyboard sederhana, lokasi, izin, dan kebutuhan audio.'],
      ['plan', 'Shot list & jadwal', 'Rencanakan coverage, frame rate/shutter, pergerakan, mic, jadwal, battery/media, backup, dan safety.'],
      ['capture', 'Produksi & bukti take', 'Rekam variasi shot, room tone, wild tracks, dan bukti proses; catat take, white balance, fokus, dan continuity.'],
      ['edit', 'Edit, audio & QC', 'Susun rough cut, cek suara/continuity, caption, hak musik, color match, backup project, dan ekspor target.'],
      ['present', 'Presentasi & refleksi', 'Tayangkan video, serahkan shot list/aset pendukung, jelaskan keputusan coverage, refleksi, dan handoff.'],
    ]),
  },
  {
    code: 'live-streaming', title: 'Proyek Live Streaming Kelompok', shortTitle: 'Live Streaming Kelompok', collaboration: 'group',
    description: 'Rancang siaran kelompok dengan rundown, signal flow, rehearsal, moderasi, privasi, serta fallback yang diuji.',
    focus: 'Rundown, crew roles, scene/source, audio, bandwidth, rehearsal, moderation, safety, fallback.', roles: ['Produser', 'Technical director', 'Switcher', 'Audio operator', 'Host', 'Graphics', 'Moderator'],
    rubricCriteria: ['Rundown dan pembagian kru', 'Signal flow dan audio', 'Rehearsal, privasi, dan fallback', 'Operasi, presentasi, dan debrief'],
    stages: commonStages([
      ['rundown', 'Rundown & peran kru', 'Tetapkan tujuan siaran, rundown bertiming, host, produser, operator, moderator, guest consent, dan aksesibilitas.'],
      ['system', 'System plan & assets', 'Buat signal flow, scene/layout, graphics, audio routing, bandwidth check, recording plan, backup, dan moderation rules.'],
      ['rehearsal', 'Rehearsal & bukti test', 'Uji audio/video, lower thirds, cues, latency, koneksi, record backup, privacy sweep, serta skenario gangguan.'],
      ['operation', 'Simulasi operasi & revisi', 'Jalankan rehearsal penuh atau rekaman simulasi; catat rundown aktual, handoff kru, insiden, dan perbaikan.'],
      ['debrief', 'Presentasi & debrief', 'Presentasikan hasil simulasi, bukti test, evaluasi peran, risiko/fallback, refleksi individu dan kelompok.'],
    ]),
  },
];

export function projectTemplate(code: CreativeProjectType) {
  return PROJECT_TEMPLATES.find((template) => template.code === code) ?? PROJECT_TEMPLATES[0]!;
}
