export type VirtualLabId =
  | 'exposure-triangle'
  | 'depth-of-field'
  | 'shutter-motion'
  | 'white-balance'
  | 'camera-lens'
  | 'lighting-setup'
  | 'product-studio'
  | 'shot-angle'
  | 'video-production'
  | 'live-streaming';

export type LabValue = number | string;
export type LabValues = Record<string, LabValue>;

export interface RangeLabControl {
  key: string;
  label: string;
  type: 'range';
  min: number;
  max: number;
  step: number;
  unit?: string;
  format?: (value: number, values: LabValues) => string;
  hint?: string;
}

export interface SelectLabControl {
  key: string;
  label: string;
  type: 'select';
  options: Array<{ value: string; label: string }>;
  hint?: string;
}

export type LabControl = RangeLabControl | SelectLabControl;
export interface LabMetric { label: string; value: string; detail?: string }

export interface VirtualLabDefinition {
  id: VirtualLabId;
  number: number;
  title: string;
  shortTitle: string;
  discipline: string;
  icon: 'aperture' | 'focus' | 'motion' | 'temperature' | 'lens' | 'lighting' | 'product' | 'framing' | 'video' | 'stream';
  description: string;
  objective: string;
  controls: LabControl[];
  initialValues: LabValues;
  metrics: (values: LabValues) => LabMetric[];
  technical: (values: LabValues) => string[];
  limitation: string;
  practice: string[];
}

const num = (values: LabValues, key: string) => Number(values[key] ?? 0);
const text = (values: LabValues, key: string) => String(values[key] ?? '');
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (value: number, digits = 1) => Number(value.toFixed(digits));

export function shutterFromStops(stops: number) {
  return 2 ** stops / 125;
}

export function formatShutter(stops: number) {
  const seconds = shutterFromStops(stops);
  return seconds >= 1 ? `${round(seconds, 2)} s` : `1/${Math.round(1 / seconds)} s`;
}

function exposureMetrics(values: LabValues): LabMetric[] {
  const aperture = num(values, 'aperture');
  const iso = num(values, 'iso');
  const seconds = shutterFromStops(num(values, 'shutterStops'));
  const ev100 = Math.log2((aperture * aperture) / seconds) - Math.log2(iso / 100);
  const relative = 2 ** (13 - ev100);
  const label = relative > 1.6 ? 'Risiko highlight clipping' : relative < 0.52 ? 'Risiko underexposure' : 'Dekat paparan acuan';
  return [
    { label: 'EV100 model', value: `${round(ev100, 2)} EV`, detail: 'scene acuan sekitar EV 13' },
    { label: 'Shutter', value: formatShutter(num(values, 'shutterStops')), detail: 'dibanding acuan 1/125 s' },
    { label: 'Hasil relatif', value: `${round(relative, 2)}×`, detail: label },
  ];
}

function dofMetrics(values: LabValues): LabMetric[] {
  const aperture = num(values, 'aperture');
  const focal = num(values, 'focalLength');
  const distance = num(values, 'distance');
  const blur = clamp(((focal / 50) ** 2) * (1.8 / aperture) * (2.4 / distance) * 5.2, 0, 22);
  return [
    { label: 'Focal length', value: `${Math.round(focal)} mm`, detail: 'format ekuivalen full-frame' },
    { label: 'Jarak fokus', value: `${round(distance, 1)} m` },
    { label: 'Blur latar model', value: `${round(blur, 1)} px`, detail: 'indikator relatif, bukan DOF meter' },
  ];
}

function motionMetrics(values: LabValues): LabMetric[] {
  const seconds = shutterFromStops(num(values, 'shutterStops'));
  const speed = num(values, 'subjectSpeed');
  const pan = num(values, 'pan');
  const blur = clamp(speed * seconds * 32 * (1 - pan / 100), 0, 260);
  return [
    { label: 'Shutter', value: formatShutter(num(values, 'shutterStops')) },
    { label: 'Waktu paparan', value: `${round(seconds, 4)} s` },
    { label: 'Jejak gerak model', value: `${round(blur, 0)} px`, detail: `${Math.round(pan)}% kompensasi panning` },
  ];
}

function whiteBalanceMetrics(values: LabValues): LabMetric[] {
  const sourceMap: Record<string, number> = { tungsten: 3200, daylight: 5600, shade: 7500 };
  const sourceTemp = sourceMap[text(values, 'sceneLight')] ?? 5600;
  const chosen = num(values, 'temperature');
  const tint = num(values, 'tint');
  const remaining = Math.abs(Math.log2(chosen / sourceTemp));
  return [
    { label: 'Sumber scene', value: `${sourceTemp} K`, detail: text(values, 'sceneLight') },
    { label: 'WB kamera', value: `${Math.round(chosen)} K`, detail: chosen < sourceTemp ? 'menggeser lebih biru' : 'menggeser lebih hangat' },
    { label: 'Tint', value: `${tint > 0 ? '+' : ''}${Math.round(tint)}`, detail: remaining < 0.16 ? 'dekat kompensasi suhu' : `selisih sekitar ${round(remaining, 2)} stop` },
  ];
}

function lensMetrics(values: LabValues): LabMetric[] {
  const focal = num(values, 'focalLength');
  const crop = num(values, 'cropFactor');
  const baseDistance = num(values, 'cameraDistance');
  const matched = text(values, 'framing') === 'matched';
  const effectiveDistance = matched ? baseDistance * (focal / 50) : baseDistance;
  const fov = 2 * Math.atan(36 / (2 * focal * crop)) * (180 / Math.PI);
  const backgroundRatio = effectiveDistance / (effectiveDistance + 8);
  return [
    { label: 'Horizontal FOV', value: `${round(fov, 1)}°`, detail: `${Math.round(focal * crop)} mm equivalent` },
    { label: 'Jarak kamera', value: `${round(effectiveDistance, 1)} m`, detail: matched ? 'berubah agar ukuran subjek setara' : 'kamera tetap di posisi awal' },
    { label: 'Rasio latar/subjek', value: `${round(backgroundRatio, 2)}`, detail: matched ? 'latar tampak lebih rapat saat kamera mundur' : 'perspektif tetap; frame hanya ter-crop' },
  ];
}

function lightingMetrics(values: LabValues): LabMetric[] {
  const angle = num(values, 'keyAngle');
  const fill = num(values, 'fill');
  const source = num(values, 'sourceSize');
  const rim = num(values, 'rim');
  const contrast = round(1 + (100 - fill) / 28, 1);
  return [
    { label: 'Arah key', value: `${Math.round(angle)}°`, detail: angle < -20 ? 'kiri kamera' : angle > 20 ? 'kanan kamera' : 'dekat sumbu kamera' },
    { label: 'Key-to-fill proxy', value: `${contrast}:1`, detail: 'rasio ilustratif dari fill slider' },
    { label: 'Softness / rim', value: `${Math.round(source * 100)}% / ${Math.round(rim)}%`, detail: 'ukuran sumber dan rim terpisah' },
  ];
}

function productMetrics(values: LabValues): LabMetric[] {
  const gloss = num(values, 'gloss');
  const fill = num(values, 'fill');
  const angle = num(values, 'keyAngle');
  return [
    { label: 'Produk', value: text(values, 'product') === 'bottle' ? 'Botol' : text(values, 'product') === 'box' ? 'Kotak' : 'Bola' },
    { label: 'Highlight / gloss', value: `${Math.round(gloss)}%`, detail: gloss > 70 ? 'pantulan lebih tajam' : 'pantulan lebih lembut' },
    { label: 'Fill / key angle', value: `${Math.round(fill)}% / ${Math.round(angle)}°` },
  ];
}

function shotMetrics(values: LabValues): LabMetric[] {
  const size = text(values, 'shotSize');
  const labels: Record<string, string> = { wide: 'Wide / long shot', medium: 'Medium shot', close: 'Close-up' };
  return [
    { label: 'Ukuran shot', value: labels[size] ?? 'Medium shot' },
    { label: 'Elevasi kamera', value: `${num(values, 'cameraAngle') > 0 ? 'high' : num(values, 'cameraAngle') < 0 ? 'low' : 'eye-level'} · ${Math.abs(Math.round(num(values, 'cameraAngle')))}°` },
    { label: 'Lensa & jarak', value: `${Math.round(num(values, 'focalLength'))} mm · ${round(num(values, 'distance'), 1)} m` },
  ];
}

function videoMetrics(values: LabValues): LabMetric[] {
  const fps = num(values, 'fps');
  const angle = num(values, 'shutterAngle');
  const seconds = angle / 360 / fps;
  const motion = num(values, 'cameraMove');
  return [
    { label: 'Frame rate', value: `${Math.round(fps)} fps` },
    { label: 'Shutter time', value: `1/${Math.round(1 / seconds)} s`, detail: `${Math.round(angle)}° shutter` },
    { label: 'Camera move', value: `${Math.round(motion)}%`, detail: motion > 70 ? 'gerak kuat; stabilisasi membantu' : 'gerak ringan–sedang' },
  ];
}

function streamMetrics(values: LabValues): LabMetric[] {
  const bitrate = num(values, 'bitrate');
  const resolution = text(values, 'resolution');
  const minimum = resolution === '1080p' ? 6 : 3;
  const audio = num(values, 'audioLevel');
  const state = bitrate < minimum ? 'bitrate rendah untuk preset' : bitrate > minimum * 1.7 ? 'cadangan bitrate cukup' : 'cukup untuk simulasi';
  return [
    { label: 'Preset', value: resolution, detail: `target praktis sekitar ${minimum} Mbps` },
    { label: 'Bitrate', value: `${round(bitrate, 1)} Mbps`, detail: state },
    { label: 'Audio / latency', value: `${Math.round(audio)}% / ${Math.round(num(values, 'latency'))} s`, detail: audio > 90 ? 'risiko clipping' : 'pantau meter saat rehearsal' },
  ];
}

export const VIRTUAL_LABS: VirtualLabDefinition[] = [
  {
    id: 'exposure-triangle', number: 1, title: 'Exposure Triangle Simulator', shortTitle: 'Exposure Triangle', discipline: 'Fotografi · exposure', icon: 'aperture',
    description: 'Atur aperture, shutter, dan ISO; amati perubahan terang pada adegan sintetis sekaligus trade-off depth-of-field, motion, dan noise.',
    objective: 'Memprediksi perubahan exposure saat satu variabel berubah, lalu menyeimbangkan dua variabel lain untuk mempertahankan paparan.',
    initialValues: { aperture: 8, shutterStops: 0, iso: 100 },
    controls: [
      { key: 'aperture', label: 'Aperture', type: 'range', min: 1.4, max: 22, step: 0.1, format: (value) => `f/${value.toFixed(1)}`, hint: 'Angka f lebih kecil = bukaan lebih besar.' },
      { key: 'shutterStops', label: 'Shutter speed', type: 'range', min: -8, max: 8, step: 1, format: (value) => formatShutter(value), hint: 'Slider relatif terhadap 1/125 s; ke kanan lebih lama.' },
      { key: 'iso', label: 'ISO', type: 'range', min: 50, max: 6400, step: 50, unit: '', format: (value) => `ISO ${Math.round(value)}`, hint: 'ISO lebih tinggi membuat sensor lebih sensitif, dengan trade-off noise.' },
    ],
    metrics: exposureMetrics,
    technical: (values) => {
      const ev100 = exposureMetrics(values)[0]?.value ?? '—';
      return [`EV100 ≈ log₂(N² ÷ t) − log₂(ISO ÷ 100); hasil model saat ini ${ev100}.`, 'Aperture satu stop, shutter satu stop, atau ISO satu stop dapat saling menyeimbangkan exposure; dampak estetiknya berbeda.', 'Scene acuan memakai EV sekitar 13. Gunakan histogram dan detail highlight/shadow sebagai pemeriksaan, bukan slider saja.'];
    },
    limitation: 'Render memetakan EV ke brightness display secara ilustratif. Ini bukan kalibrasi meter kamera, profil sensor, histogram RAW, atau karakter noise per kamera.',
    practice: ['Mulai dari f/8, 1/125 s, ISO 100; catat tampilan acuan.', 'Naikkan shutter menjadi 1/500 s lalu naikkan ISO atau buka aperture untuk menyeimbangkan exposure.', 'Bandingkan dua kombinasi yang terang sama tetapi motion blur atau kedalaman fokusnya berbeda.'],
  },
  {
    id: 'depth-of-field', number: 2, title: 'Depth of Field Simulator', shortTitle: 'Depth of Field', discipline: 'Fotografi · fokus', icon: 'focus',
    description: 'Lihat subjek tetap tajam sementara lapisan latar berubah blur saat aperture, focal length, dan jarak fokus digeser.',
    objective: 'Menjelaskan bagaimana bukaan, focal length, jarak kamera–subjek, dan jarak latar membentuk kesan kedalaman fokus.',
    initialValues: { aperture: 2.8, focalLength: 85, distance: 2.4 },
    controls: [
      { key: 'aperture', label: 'Aperture', type: 'range', min: 1.4, max: 16, step: 0.1, format: (value) => `f/${value.toFixed(1)}` },
      { key: 'focalLength', label: 'Focal length', type: 'range', min: 24, max: 200, step: 1, unit: 'mm' },
      { key: 'distance', label: 'Jarak subjek', type: 'range', min: 0.5, max: 10, step: 0.1, unit: 'm', format: (value) => `${value.toFixed(1)} m` },
    ],
    metrics: dofMetrics,
    technical: (values) => {
      const blur = dofMetrics(values)[2]?.value ?? '—';
      return [`Blur latar pada render adalah proxy relatif yang mengikuti f² ÷ (N × jarak); saat ini ${blur}.`, 'Aperture lebar (angka f kecil), focal length panjang, dan jarak fokus dekat biasanya memperbesar blur latar.', 'Kedalaman fokus nyata juga bergantung pada ukuran sensor, circle of confusion, ukuran output, jarak latar, dan pembesaran.'];
    },
    limitation: 'Browser memakai blur piksel untuk lapisan latar, bukan simulasi optik ray-tracing atau bokeh dari bentuk diafragma lensa.',
    practice: ['Gunakan 85 mm, f/2.8, jarak 2,4 m; perhatikan subjek dan titik bokeh di latar.', 'Tutup aperture ke f/8; pertahankan jarak dan focal length.', 'Dekatkan subjek, lalu bandingkan dengan memperpanjang focal length. Catat bahwa framing juga berubah.'],
  },
  {
    id: 'shutter-motion', number: 3, title: 'Shutter Speed & Motion Blur Simulator', shortTitle: 'Shutter & Motion', discipline: 'Fotografi · gerak', icon: 'motion',
    description: 'Kontrol waktu exposure, kecepatan subjek, dan panning untuk melihat jejak gerak yang tertangkap kamera.',
    objective: 'Memilih shutter sesuai tujuan: membekukan aksi, mempertahankan blur alami, atau sengaja menekankan arah gerak.',
    initialValues: { shutterStops: -2, subjectSpeed: 7, pan: 0 },
    controls: [
      { key: 'shutterStops', label: 'Shutter speed', type: 'range', min: -8, max: 8, step: 1, format: (value) => formatShutter(value) },
      { key: 'subjectSpeed', label: 'Kecepatan subjek', type: 'range', min: 0, max: 20, step: 0.5, unit: 'm/s', format: (value) => `${value.toFixed(1)} m/s` },
      { key: 'pan', label: 'Panning mengikuti subjek', type: 'range', min: 0, max: 100, step: 1, unit: '%', format: (value) => `${Math.round(value)}%` },
    ],
    metrics: motionMetrics,
    technical: (values) => [`Jejak blur proxy ≈ kecepatan × waktu exposure × skala; panning mengurangi gerak relatif kamera terhadap subjek.`, `Saat ini shutter ${formatShutter(num(values, 'shutterStops'))}, kecepatan ${round(num(values, 'subjectSpeed'), 1)} m/s, panning ${Math.round(num(values, 'pan'))}%.`, 'Shutter lambat mengumpulkan gerak lebih lama. Panning yang stabil dapat menjaga subjek relatif tajam sambil mengaburkan latar.'],
    limitation: 'Model 2D ini hanya menggambar jejak translasi horizontal. Ia tidak mensimulasikan rolling shutter, arah gerak 3D, stabilisasi, atau bentuk blur optik.',
    practice: ['Bekukan subjek dengan shutter cepat dan panning 0%.', 'Ubah shutter menjadi 1/30 s dan amati panjang jejak.', 'Coba panning 70–90%; bandingkan blur relatif pada subjek dan latar.'],
  },
  {
    id: 'white-balance', number: 4, title: 'White Balance Simulator', shortTitle: 'White Balance', discipline: 'Fotografi/video · warna', icon: 'temperature',
    description: 'Pilih sumber cahaya, temperatur kamera, dan tint. Lihat bagaimana netral dan warna kulit bergeser pada render sintetis.',
    objective: 'Membedakan temperatur sumber cahaya dari setelan white balance, lalu memilih kompensasi yang menjaga warna netral.',
    initialValues: { sceneLight: 'tungsten', temperature: 5600, tint: 0 },
    controls: [
      { key: 'sceneLight', label: 'Sumber cahaya scene', type: 'select', options: [{ value: 'tungsten', label: 'Tungsten · sekitar 3200 K' }, { value: 'daylight', label: 'Daylight · sekitar 5600 K' }, { value: 'shade', label: 'Shade · sekitar 7500 K' }] },
      { key: 'temperature', label: 'White balance kamera', type: 'range', min: 2500, max: 10000, step: 100, unit: 'K', format: (value) => `${Math.round(value)} K`, hint: 'Nilai WB lebih rendah biasanya menetralkan sumber hangat.' },
      { key: 'tint', label: 'Tint green ↔ magenta', type: 'range', min: -50, max: 50, step: 1, format: (value) => `${value > 0 ? '+' : ''}${Math.round(value)}`, hint: 'Kompensasi warna hijau/magenta; bukan temperatur Kelvin.' },
    ],
    metrics: whiteBalanceMetrics,
    technical: (values) => [`Render memberi cast relatif dari sumber ${whiteBalanceMetrics(values)[0]?.value ?? '—'} dan setelan kamera ${Math.round(num(values, 'temperature'))} K.`, 'WB adalah kompensasi warna agar area netral tampak netral di bawah pencahayaan tertentu; tint menggeser sumbu green–magenta.', 'Untuk konsistensi, kunci WB pada satu scene dan gunakan gray card/reference bila akurasi warna penting.'],
    limitation: 'Overlay warna RGB hanya pendekatan visual. Kamera nyata memakai spektrum lampu, matriks warna, sensor, profil log/RAW, dan adaptasi penglihatan yang lebih kompleks.',
    practice: ['Pilih sumber Tungsten dan set WB ke 5600 K; perhatikan cast hangat.', 'Turunkan WB menuju 3200 K, lalu cek kartu netral dan warna kulit.', 'Pindah ke Shade dan sesuaikan WB; coba tint ±20 untuk membedakan sumbu kedua.'],
  },
  {
    id: 'camera-lens', number: 5, title: 'Camera Lens Simulator', shortTitle: 'Lens & FOV', discipline: 'Kamera · lensa', icon: 'lens',
    description: 'Bandingkan field of view, framing, crop factor, dan perspektif dengan kamera terkunci atau saat mundur untuk menyamakan ukuran subjek.',
    objective: 'Membedakan perubahan field of view karena focal length dari perubahan perspektif karena posisi kamera.',
    initialValues: { focalLength: 50, cropFactor: '1', cameraDistance: 5, framing: 'locked' },
    controls: [
      { key: 'focalLength', label: 'Focal length', type: 'range', min: 14, max: 200, step: 1, unit: 'mm' },
      { key: 'cropFactor', label: 'Crop factor', type: 'select', options: [{ value: '1', label: '1.0× · full-frame' }, { value: '1.5', label: '1.5× · APS-C' }, { value: '2', label: '2.0× · Micro Four Thirds' }] },
      { key: 'cameraDistance', label: 'Jarak awal subjek', type: 'range', min: 1, max: 20, step: 0.5, unit: 'm', format: (value) => `${value.toFixed(1)} m` },
      { key: 'framing', label: 'Perbandingan', type: 'select', options: [{ value: 'locked', label: 'Kamera dikunci · framing berubah' }, { value: 'matched', label: 'Samakan ukuran subjek · kamera mundur' }] },
    ],
    metrics: lensMetrics,
    technical: (values) => [`Horizontal FOV ≈ 2 × atan(36 ÷ (2 × focal × crop)); hasil saat ini ${lensMetrics(values)[0]?.value ?? '—'}.`, 'Kamera dikunci: focal length mengubah sudut pandang/crop, tetapi perspektif tidak berubah.', 'Samakan ukuran subjek: kamera dimodelkan mundur saat focal length naik; rasio latar/subjek berubah sehingga kompresi perspektif tampak meningkat.'],
    limitation: 'Scene 2D menunjukkan framing dan rasio kedalaman sederhana. FOV dihitung dari lebar sensor 36 mm; ukuran sensor lain memakai crop factor, dan distorsi lensa tidak dirender.',
    practice: ['Di mode kamera dikunci, ubah 24 mm ke 135 mm dan amati bagian scene yang masuk frame.', 'Jangan pindahkan kamera: jelaskan mengapa perspektif subjek/latar tetap.', 'Pilih mode samakan ukuran subjek; bandingkan rasio latar setelah kamera virtual mundur.'],
  },
  {
    id: 'lighting-setup', number: 6, title: 'Lighting Setup Simulator', shortTitle: 'Lighting Setup', discipline: 'Lighting · portrait', icon: 'lighting',
    description: 'Bangun key, fill, dan rim light pada portrait vektor. Ubah arah, ukuran sumber, fill, dan rim untuk membentuk shadow serta separation.',
    objective: 'Menghubungkan posisi dan ukuran sumber cahaya dengan arah bayangan, softness, contrast, dan pemisahan subjek dari latar.',
    initialValues: { keyAngle: -35, sourceSize: 0.65, fill: 28, rim: 24 },
    controls: [
      { key: 'keyAngle', label: 'Arah key light', type: 'range', min: -90, max: 90, step: 1, unit: '°', format: (value) => `${Math.round(value)}°` },
      { key: 'sourceSize', label: 'Ukuran sumber relatif', type: 'range', min: 0.15, max: 1, step: 0.05, format: (value) => `${Math.round(value * 100)}%` },
      { key: 'fill', label: 'Fill light', type: 'range', min: 0, max: 100, step: 1, unit: '%', format: (value) => `${Math.round(value)}%` },
      { key: 'rim', label: 'Rim / backlight', type: 'range', min: 0, max: 100, step: 1, unit: '%', format: (value) => `${Math.round(value)}%` },
    ],
    metrics: lightingMetrics,
    technical: (values) => [`Key berada ${Math.abs(Math.round(num(values, 'keyAngle')))}° dari sumbu; fill ${Math.round(num(values, 'fill'))}% membuat sisi bayangan lebih terbuka.`, 'Sumber relatif lebih besar membuat tepi shadow tampak lebih lembut; jarak dan intensitas nyata tetap berpengaruh.', 'Rim light memisahkan kontur dari latar. Pada set nyata, cek spill, rasio, pantulan, dan exposure kulit.'],
    limitation: 'Portrait memakai gradien 2D yang dipengaruhi slider, bukan simulasi radiosity, inverse-square falloff, refleksi ruangan, atau lampu dengan output terkalibrasi.',
    practice: ['Matikan fill dan rim; tempatkan key di samping subjek.', 'Perbesar sumber dan amati tepi bayangan; naikkan fill untuk menurunkan kontras.', 'Tambahkan rim secukupnya agar kontur terbaca tanpa terlihat seperti halo.'],
  },
  {
    id: 'product-studio', number: 7, title: 'Product Photography Virtual Studio', shortTitle: 'Product Studio', discipline: 'Fotografi produk', icon: 'product',
    description: 'Atur softbox virtual, fill, gloss, sudut produk, dan pilihan bentuk untuk melihat highlight, shadow, dan keterbacaan siluet.',
    objective: 'Membuat keputusan set yang menonjolkan bentuk/material tanpa mengubah warna atau klaim produk.',
    initialValues: { product: 'bottle', keyAngle: 315, sourceSize: 0.7, fill: 35, gloss: 58, rotation: 0 },
    controls: [
      { key: 'product', label: 'Bentuk produk', type: 'select', options: [{ value: 'bottle', label: 'Botol' }, { value: 'box', label: 'Kotak kemasan' }, { value: 'sphere', label: 'Bola / objek glossy' }] },
      { key: 'keyAngle', label: 'Sudut key light', type: 'range', min: 0, max: 360, step: 1, unit: '°', format: (value) => `${Math.round(value)}°` },
      { key: 'sourceSize', label: 'Ukuran softbox', type: 'range', min: 0.15, max: 1, step: 0.05, format: (value) => `${Math.round(value * 100)}%` },
      { key: 'fill', label: 'Reflector / fill', type: 'range', min: 0, max: 100, step: 1, unit: '%', format: (value) => `${Math.round(value)}%` },
      { key: 'gloss', label: 'Gloss material', type: 'range', min: 0, max: 100, step: 1, unit: '%', format: (value) => `${Math.round(value)}%` },
      { key: 'rotation', label: 'Rotasi produk', type: 'range', min: -45, max: 45, step: 1, unit: '°', format: (value) => `${Math.round(value)}°` },
    ],
    metrics: productMetrics,
    technical: (values) => [`Gloss ${Math.round(num(values, 'gloss'))}% mempersempit highlight sintetis; ukuran sumber ${Math.round(num(values, 'sourceSize') * 100)}% mengubah softness.`, 'Permukaan reflektif menampilkan bentuk dan ukuran sumber. Flag hitam/putih dapat membentuk garis refleksi pada produk glossy.', 'Warna produk di render sengaja dijaga sebagai pilihan desain; pada produksi, white balance dan profil warna perlu dikalibrasi.'],
    limitation: 'Objek, material, pantulan, dan bayangan digambar dengan gradien/path 2D. Ini tidak memodelkan BRDF, transparansi cairan, caustics, tekstur label, atau kalibrasi warna produk.',
    practice: ['Pilih botol; uji key light dari depan lalu samping.', 'Turunkan gloss dan naikkan ukuran softbox; bandingkan highlight.', 'Putar produk dan tambah fill secukupnya agar label/bentuk tetap terbaca.'],
  },
  {
    id: 'shot-angle', number: 8, title: 'Camera Shot & Angle Simulator', shortTitle: 'Shot & Angle', discipline: 'Bahasa visual · framing', icon: 'framing',
    description: 'Ubah shot size, posisi high/low angle, focal length, dan jarak untuk melihat ukuran subjek serta garis perspektif dalam frame.',
    objective: 'Memilih ukuran shot dan sudut kamera berdasarkan informasi, hubungan karakter, dan pesan visual yang ingin dibangun.',
    initialValues: { shotSize: 'medium', cameraAngle: 0, focalLength: 50, distance: 5 },
    controls: [
      { key: 'shotSize', label: 'Shot size', type: 'select', options: [{ value: 'wide', label: 'Wide / long shot' }, { value: 'medium', label: 'Medium shot' }, { value: 'close', label: 'Close-up' }] },
      { key: 'cameraAngle', label: 'High ↕ low angle', type: 'range', min: -30, max: 60, step: 1, unit: '°', format: (value) => `${value > 0 ? 'High' : value < 0 ? 'Low' : 'Eye-level'} · ${Math.abs(Math.round(value))}°` },
      { key: 'focalLength', label: 'Focal length', type: 'range', min: 24, max: 135, step: 1, unit: 'mm' },
      { key: 'distance', label: 'Jarak kamera', type: 'range', min: 2, max: 12, step: 0.5, unit: 'm', format: (value) => `${value.toFixed(1)} m` },
    ],
    metrics: shotMetrics,
    technical: (values) => [`Shot ${shotMetrics(values)[0]?.value ?? '—'}, kamera ${shotMetrics(values)[1]?.value ?? '—'}.`, 'High angle dapat memberi konteks atas atau membuat subjek terasa rentan; low angle dapat memberi bobot, tetapi makna bergantung pada blocking dan konteks.', 'Focal length memengaruhi framing; posisi kamera mengubah perspektif. Perhatikan eyeline, headroom, lead room, dan axis saat coverage.'],
    limitation: 'Proyeksi 2D ini menyederhanakan kamera dan tubuh ke siluet. Bahasa visual tidak memiliki satu arti universal; interpretasi harus diuji lewat adegan dan audiens.',
    practice: ['Mulai dari medium eye-level; cek headroom dan ruang pandang.', 'Ubah ke high angle dan low angle tanpa mengganti isi adegan; catat kesan yang berubah.', 'Pilih wide, medium, dan close-up untuk satu aksi agar coverage dapat diedit.'],
  },
  {
    id: 'video-production', number: 9, title: 'Virtual Video Production Studio', shortTitle: 'Video Production', discipline: 'Videografi · produksi', icon: 'video',
    description: 'Setel frame rate, shutter angle, gerak kamera, dan aperture pada monitor produksi virtual; lihat motion trail serta overlay status kamera.',
    objective: 'Mengunci frame rate/shutter untuk karakter gerak tertentu, lalu menyiapkan exposure, monitor, dan catatan produksi.',
    initialValues: { fps: '24', shutterAngle: 180, cameraMove: 25, aperture: 4 },
    controls: [
      { key: 'fps', label: 'Frame rate', type: 'select', options: [{ value: '24', label: '24 fps · cinematic cadence' }, { value: '30', label: '30 fps · web / broadcast' }, { value: '60', label: '60 fps · motion lebih halus' }] },
      { key: 'shutterAngle', label: 'Shutter angle', type: 'range', min: 90, max: 360, step: 1, unit: '°', format: (value) => `${Math.round(value)}°` },
      { key: 'cameraMove', label: 'Intensitas gerak kamera', type: 'range', min: 0, max: 100, step: 1, unit: '%', format: (value) => `${Math.round(value)}%` },
      { key: 'aperture', label: 'Aperture', type: 'range', min: 1.4, max: 16, step: 0.1, format: (value) => `f/${value.toFixed(1)}` },
    ],
    metrics: videoMetrics,
    technical: (values) => [`Shutter time ≈ shutter angle ÷ 360 ÷ fps; kombinasi saat ini memberi ${videoMetrics(values)[1]?.value ?? '—'}.`, '180° pada 24 fps menghasilkan sekitar 1/48 s. Shutter lebih besar mempertahankan motion blur lebih lama; fps lebih tinggi mengubah cadence dan kebutuhan cahaya.', 'Gerak kamera yang disengaja perlu motivasi, headroom, stabilitas rig, fokus, dan coverage untuk editor.'],
    limitation: 'Monitor menampilkan frame sintetis dan jejak gerak proxy. Tidak ada sensor video, encoding codec, color pipeline, focus breathing, rolling shutter, atau audio capture nyata.',
    practice: ['Pilih 24 fps dan 180°; catat shutter time.', 'Pertahankan fps, ubah sudut ke 90° lalu 360° dan bandingkan motion trail.', 'Set intensitas gerak rendah, lalu tinggi; rancang alasan gerak dan satu shot cadangan statis.'],
  },
  {
    id: 'live-streaming', number: 10, title: 'Live Streaming Studio Simulator', shortTitle: 'Live Streaming', discipline: 'Live production · streaming', icon: 'stream',
    description: 'Rancang preview siaran dengan layout, resolusi, bitrate, audio level, dan latency. Periksa kualitas ilustratif, clipping, dan kesiapan teknis.',
    objective: 'Menyeimbangkan kebutuhan bitrate dengan preset, menjaga audio tidak clipping, dan menyiapkan layout serta latency yang sesuai format acara.',
    initialValues: { layout: 'single', resolution: '1080p', bitrate: 6, audioLevel: 68, latency: 8 },
    controls: [
      { key: 'layout', label: 'Layout program', type: 'select', options: [{ value: 'single', label: 'Single host' }, { value: 'interview', label: 'Two-up interview' }, { value: 'presentation', label: 'Host + slide' }] },
      { key: 'resolution', label: 'Target resolusi', type: 'select', options: [{ value: '720p', label: '720p · HD' }, { value: '1080p', label: '1080p · Full HD' }] },
      { key: 'bitrate', label: 'Video bitrate', type: 'range', min: 1, max: 12, step: 0.1, unit: 'Mbps', format: (value) => `${value.toFixed(1)} Mbps` },
      { key: 'audioLevel', label: 'Audio input level', type: 'range', min: 0, max: 120, step: 1, unit: '%', format: (value) => `${Math.round(value)}%` },
      { key: 'latency', label: 'Latency target', type: 'range', min: 2, max: 30, step: 1, unit: 's', format: (value) => `${Math.round(value)} s` },
    ],
    metrics: streamMetrics,
    technical: (values) => [`Model memakai target sekitar ${text(values, 'resolution') === '1080p' ? '6' : '3'} Mbps sebagai acuan praktis sederhana; bitrate perlu headroom di atas kebutuhan upload.`, `Audio input ${Math.round(num(values, 'audioLevel'))}%${num(values, 'audioLevel') > 90 ? ' berisiko clipping' : ' berada di rentang latihan'}; pantau meter dan dengarkan headphone sebelum live.`, `Latency ${Math.round(num(values, 'latency'))} s menukar kecepatan interaksi dengan buffer/ketahanan koneksi; kebijakan platform berbeda.`],
    limitation: 'Kualitas dan bitrate bergantung codec, frame rate, gerak, platform, jaringan, audio, dan konfigurasi encoder. Angka di sini adalah latihan, bukan rekomendasi platform yang dijamin.',
    practice: ['Pilih layout, cek judul/lower-third, lalu pindah antara 720p dan 1080p.', 'Turunkan bitrate di bawah acuan dan amati indikator kualitas; siapkan fallback ke resolusi lebih rendah.', 'Naikkan audio sampai mendekati clipping lalu koreksi; pilih latency sesuai format Q&A atau siaran satu arah.'],
  },
];

export function virtualLabById(id: VirtualLabId) {
  return VIRTUAL_LABS.find((lab) => lab.id === id) ?? VIRTUAL_LABS[0]!;
}

export function cloneInitialValues(lab: VirtualLabDefinition): LabValues {
  return { ...lab.initialValues };
}

export function displayControlValue(control: RangeLabControl, values: LabValues) {
  const value = num(values, control.key);
  if (control.format) return control.format(value, values);
  return `${Number.isInteger(value) ? value : round(value, 1)}${control.unit ? ` ${control.unit}` : ''}`;
}
