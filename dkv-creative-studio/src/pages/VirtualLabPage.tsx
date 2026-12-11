import { useMemo, useState } from 'react';
import { Activity, Aperture, ArrowLeftRight, ArrowRight, ArrowUpRight, BookOpenCheck, Camera, CheckCircle2, CircleDot, Clapperboard, Crosshair, Focus, MoveHorizontal, Package, Radio, RotateCcw, ScanEye, ShieldCheck, SlidersHorizontal, Sun, Thermometer, type LucideIcon } from 'lucide-react';
import { Button, Card, PageHeading } from '../components/Ui';
import { SimulationCanvas } from '../components/virtual-lab/SimulationCanvas';
import { VirtualLabControls } from '../components/virtual-lab/VirtualLabControls';
import { cloneInitialValues, VIRTUAL_LABS, type LabValues, type VirtualLabDefinition, type VirtualLabId } from '../lib/virtualLabs';

const LAB_ICONS: Record<VirtualLabDefinition['icon'], LucideIcon> = {
  aperture: Aperture,
  focus: Focus,
  motion: MoveHorizontal,
  temperature: Thermometer,
  lens: ScanEye,
  lighting: Sun,
  product: Package,
  framing: Crosshair,
  video: Clapperboard,
  stream: Radio,
};

function initialValues() {
  return Object.fromEntries(VIRTUAL_LABS.map((lab) => [lab.id, cloneInitialValues(lab)])) as Record<VirtualLabId, LabValues>;
}

export function VirtualLabPage() {
  const [activeId, setActiveId] = useState<VirtualLabId>('exposure-triangle');
  const [valuesById, setValuesById] = useState<Record<VirtualLabId, LabValues>>(initialValues);
  const [practiceChecks, setPracticeChecks] = useState<Record<string, boolean>>({});
  const lab = useMemo(() => VIRTUAL_LABS.find((item) => item.id === activeId) ?? VIRTUAL_LABS[0]!, [activeId]);
  const values = valuesById[lab.id];
  const metrics = lab.metrics(values);
  const completedSteps = lab.practice.filter((_, index) => practiceChecks[`${lab.id}:${index}`]).length;
  const activeIndex = VIRTUAL_LABS.findIndex((item) => item.id === lab.id);

  function updateValue(key: string, nextValue: string | number) {
    setValuesById((current) => ({ ...current, [lab.id]: { ...current[lab.id], [key]: nextValue } }));
  }

  function resetLab() {
    setValuesById((current) => ({ ...current, [lab.id]: cloneInitialValues(lab) }));
    setPracticeChecks((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith(`${lab.id}:`))));
  }

  function togglePractice(index: number) {
    const key = `${lab.id}:${index}`;
    setPracticeChecks((current) => ({ ...current, [key]: !current[key] }));
  }

  const previous = VIRTUAL_LABS[(activeIndex - 1 + VIRTUAL_LABS.length) % VIRTUAL_LABS.length]!;
  const next = VIRTUAL_LABS[(activeIndex + 1) % VIRTUAL_LABS.length]!;
  const ActiveIcon = LAB_ICONS[lab.icon];

  return <div className="animate-enter space-y-5">
    <PageHeading eyebrow="PHASE 4 · INTERACTIVE VIRTUAL LABS" title="Virtual Lab DKV" description="Sepuluh simulasi berbasis kontrol untuk belajar kamera, cahaya, framing, produksi video, dan live streaming. Semua visual digambar secara prosedural di canvas—bukan gambar stok." action={<div className="flex items-center gap-2 rounded-xl border border-mint/15 bg-mint/[.05] px-3 py-2 text-[9px] font-semibold text-[#b4e2d2]"><ShieldCheck size={14} />Local · no account required</div>} />

    <Card className="flex flex-col gap-3 border-accent/15 bg-gradient-to-r from-accent/[.06] via-transparent to-transparent p-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/[.08] text-accent"><Aperture size={17} /></span><div><p className="text-xs font-bold text-white">Learning mode · interaktif, transparan, dan aman</p><p className="mt-1 max-w-3xl text-[9px] leading-5 text-muted">Geser kontrol dan amati perubahan pada render. Angka dan visual adalah model belajar yang disederhanakan; penjelasan tiap lab menyatakan rumus, asumsi, serta batasnya. Latihan dicentang lokal dan tidak menjadi nilai LMS.</p></div></div><span className="inline-flex items-center gap-1.5 self-start rounded-full border border-line px-2.5 py-1 text-[8px] font-bold text-[#abb2bc]"><CircleDot size={10} className="text-mint" />10 SIMULATOR</span></Card>

    <section aria-label="Pilih simulator" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{VIRTUAL_LABS.map((item) => {
      const Icon = LAB_ICONS[item.icon];
      const selected = item.id === lab.id;
      return <button key={item.id} type="button" onClick={() => setActiveId(item.id)} aria-pressed={selected} className={`group min-h-[90px] rounded-xl border p-3 text-left transition ${selected ? 'border-accent/40 bg-accent/[.09] shadow-[0_0_0_1px_rgba(255,139,99,.08)]' : 'border-line bg-[#121519] hover:border-[#4a4e55] hover:bg-[#171a1f]'}`}><div className="flex items-center justify-between gap-2"><span className={`flex h-7 w-7 items-center justify-center rounded-lg border ${selected ? 'border-accent/20 bg-accent/[.1] text-accent' : 'border-line bg-[#0c0e11] text-[#9aa1aa]'}`}><Icon size={14} /></span><span className="font-mono text-[8px] text-[#767e89]">{String(item.number).padStart(2, '0')}</span></div><p className={`mt-2 line-clamp-1 text-[9px] font-bold ${selected ? 'text-white' : 'text-[#c2c6cc]'}`}>{item.shortTitle}</p><p className="mt-1 line-clamp-1 text-[7px] text-muted">{item.discipline}</p></button>;
    })}</section>

    <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.45fr)_minmax(330px,.78fr)]">
      <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5"><div className="flex min-w-0 items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/[.08] text-accent"><ActiveIcon size={17} /></span><div className="min-w-0"><p className="truncate text-xs font-bold text-white">{lab.title}</p><p className="mt-1 line-clamp-2 text-[8px] leading-4 text-[#a0a6af]">{lab.description}</p><p className="mt-1 truncate text-[7px] text-muted">{lab.discipline} · Scene generatif #{String(lab.number).padStart(2, '0')}</p></div></div><div className="flex items-center gap-1.5"><Button variant="secondary" className="px-2.5 py-2 text-[9px]" onClick={() => setActiveId(previous.id)} aria-label={`Simulator sebelumnya: ${previous.title}`} icon={<ArrowLeftRight size={12} />}>Prev</Button><Button variant="secondary" className="px-2.5 py-2 text-[9px]" onClick={() => setActiveId(next.id)} aria-label={`Simulator berikutnya: ${next.title}`}>Next <ArrowRight size={12} /></Button></div></div>
        <div className="p-3 sm:p-4"><SimulationCanvas id={lab.id} values={values} title={lab.title} /></div>
        <div className="grid gap-2 border-t border-line bg-black/[.06] p-3 sm:grid-cols-3 sm:p-4">{metrics.map((metric) => <div key={metric.label} className="rounded-xl border border-line bg-[#101317] px-3 py-2.5"><p className="text-[7px] font-bold uppercase tracking-[.13em] text-[#7f8791]">{metric.label}</p><p className="mt-1 text-[11px] font-bold text-white">{metric.value}</p>{metric.detail ? <p className="mt-1 text-[7px] leading-4 text-muted">{metric.detail}</p> : null}</div>)}</div>
      </Card>

      <div className="space-y-4">
        <Card className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-2.5"><span className="mt-0.5 text-accent"><SlidersHorizontal size={15} /></span><div><h2 className="text-xs font-bold text-white">Simulator controls</h2><p className="mt-1 text-[8px] leading-4 text-muted">Ubah satu variabel dahulu, lalu bandingkan efeknya.</p></div></div><Button variant="secondary" className="shrink-0 px-2.5 py-2 text-[8px]" onClick={resetLab} aria-label={`Reset ${lab.title}`} icon={<RotateCcw size={11} />}>Reset</Button></div><div className="mt-5"><VirtualLabControls lab={lab} values={values} onChange={updateValue} /></div></Card>
        <Card className="p-4 sm:p-5"><div className="flex items-start gap-2.5"><span className="mt-0.5 text-blue-300"><BookOpenCheck size={15} /></span><div><h2 className="text-xs font-bold text-white">Apa yang sedang dimodelkan?</h2><p className="mt-1 text-[9px] leading-5 text-muted">{lab.objective}</p></div></div><div className="mt-3 space-y-2">{lab.technical(values).map((item, index) => <div key={item} className="flex gap-2 rounded-lg border border-line bg-black/[.07] px-2.5 py-2"><span className="mt-0.5 font-mono text-[8px] text-accent-soft">0{index + 1}</span><p className="text-[8px] leading-4 text-[#c4c9d0]">{item}</p></div>)}</div><div className="mt-3 rounded-lg border border-amber-300/15 bg-amber-300/[.025] p-2.5"><p className="text-[7px] font-bold uppercase tracking-[.14em] text-amber-200">Batas model</p><p className="mt-1 text-[8px] leading-4 text-[#c2bba9]">{lab.limitation}</p></div></Card>
      </div>
    </div>

    <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5"><div className="flex items-center gap-2.5"><span className="text-mint"><TargetIcon /></span><div><h2 className="text-xs font-bold text-white">Practice challenge</h2><p className="mt-1 text-[8px] text-muted">{lab.practice.length} langkah · tandai setelah dicoba · tidak tersimpan sebagai nilai</p></div></div><span className={`rounded-full px-2.5 py-1 text-[8px] font-bold ${completedSteps === lab.practice.length ? 'bg-mint/[.08] text-[#a8e0ce]' : 'border border-line text-muted'}`}>{completedSteps}/{lab.practice.length} selesai</span></div><div className="grid gap-2 p-3 sm:grid-cols-3 sm:p-4">{lab.practice.map((step, index) => { const key = `${lab.id}:${index}`; const checked = Boolean(practiceChecks[key]); return <button key={`${lab.id}-${index}`} type="button" aria-pressed={checked} onClick={() => togglePractice(index)} className={`flex min-h-[74px] items-start gap-2.5 rounded-xl border p-3 text-left transition ${checked ? 'border-mint/25 bg-mint/[.045]' : 'border-line bg-[#101317] hover:border-[#464b53]'}`}><span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${checked ? 'border-mint/30 bg-mint/[.1] text-mint' : 'border-[#454a52] text-[#626a74]'}`}>{checked ? <CheckCircle2 size={13} /> : <span className="font-mono text-[8px]">{index + 1}</span>}</span><span className={`text-[8px] leading-4 ${checked ? 'text-[#d9e9e1]' : 'text-[#c2c6cd]'}`}>{step}</span></button>;})}</div></Card>

    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-[#101317] px-4 py-3"><p className="text-[8px] leading-4 text-muted"><Camera size={12} className="mr-1 inline-block align-[-2px] text-accent" />Tampilan dibuat dari vektor, gradien, bentuk, dan indikator yang digambar di canvas. Tidak ada foto statis yang menyamar sebagai simulasi.</p><a className="inline-flex items-center gap-1 text-[8px] font-semibold text-accent-soft underline decoration-accent/30 underline-offset-2 hover:text-white" href="/docs/PHASE4_VIRTUAL_LABS.md" target="_blank" rel="noreferrer">Baca catatan model <ArrowUpRight size={11} /></a></div>
  </div>;
}

function TargetIcon() { return <Activity size={15} />; }
