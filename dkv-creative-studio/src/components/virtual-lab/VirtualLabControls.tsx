import type { LabControl, LabValues, RangeLabControl, VirtualLabDefinition } from '../../lib/virtualLabs';
import { displayControlValue } from '../../lib/virtualLabs';

export function VirtualLabControls({ lab, values, onChange }: { lab: VirtualLabDefinition; values: LabValues; onChange: (key: string, value: string | number) => void }) {
  return <div className="space-y-4">
    {lab.controls.map((control) => <Control key={control.key} control={control} values={values} onChange={onChange} />)}
  </div>;
}

function Control({ control, values, onChange }: { control: LabControl; values: LabValues; onChange: (key: string, value: string | number) => void }) {
  const id = `virtual-lab-${control.key}`;
  if (control.type === 'select') return <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-3"><label className="label mb-0 text-[9px]" htmlFor={id}>{control.label}</label></div>
    <select id={id} className="field py-2.5 text-[10px]" value={String(values[control.key] ?? '')} onChange={(event) => onChange(control.key, event.target.value)}>
      {control.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
    {control.hint ? <p className="text-[8px] leading-4 text-muted">{control.hint}</p> : null}
  </div>;
  const rangeControl = control as RangeLabControl;
  const current = Number(values[control.key] ?? rangeControl.min);
  return <div className="space-y-1.5">
    <div className="flex items-end justify-between gap-3"><label className="label mb-0 text-[9px]" htmlFor={id}>{control.label}</label><output htmlFor={id} className="font-mono text-[10px] font-bold text-accent-soft">{displayControlValue(rangeControl, values)}</output></div>
    <input id={id} className="w-full accent-[#ff8b63]" type="range" min={rangeControl.min} max={rangeControl.max} step={rangeControl.step} value={current} onChange={(event) => onChange(rangeControl.key, Number(event.target.value))} aria-valuetext={displayControlValue(rangeControl, values)} />
    <div className="flex justify-between font-mono text-[7px] text-[#69717c]"><span>{rangeControl.format ? rangeControl.format(rangeControl.min, values) : `${rangeControl.min}${rangeControl.unit ? ` ${rangeControl.unit}` : ''}`}</span><span>{rangeControl.format ? rangeControl.format(rangeControl.max, values) : `${rangeControl.max}${rangeControl.unit ? ` ${rangeControl.unit}` : ''}`}</span></div>
    {control.hint ? <p className="text-[8px] leading-4 text-muted">{control.hint}</p> : null}
  </div>;
}
