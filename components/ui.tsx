import { useId } from "react";
import type { ReactNode } from "react";
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>,
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-9h6v9"/></>,
    sliders: <><path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 10h6m2 2h6m2 4h6"/></>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    shield: <><path d="m12 3 8 4v6c0 5-8 9-8 9s-8-4-8-9V7Z"/><path d="m8 12 3 3 5-5"/></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8V5a2 2 0 0 1 2-2h12v2m4 6h-6v5h6m-4-2.5h.01"/></>,
    chart: <path d="M3 3v18h18M7 16l5-6 4 3 5-8"/>,
    print: <><path d="M6 9V3h12v6M6 18H3V9h18v9h-3"/><path d="M6 14h12v7H6z"/></>,
    reset: <path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>,
    plus: <path d="M12 5v14M5 12h14"/>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.01"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.info}</svg>;
}
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>;
}
export function NumberInput({ value, onChange, min = 0, max = 10000000000, step = 1, prefix, suffix, label, disabled = false }: { value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; prefix?: string; suffix?: string; label?: string; disabled?: boolean }) {
  const displayValue = value === 0 ? "" : String(value);
  return <div className="number-wrap">{prefix && <span>{prefix}</span>}<input aria-label={label} type="number" inputMode="decimal" min={min} max={max} step={step} value={displayValue} placeholder="0" disabled={disabled} onChange={e => {
    const next = e.target.value;
    const parsed = next.trim() === "" ? 0 : Number(next);
    if (Number.isFinite(parsed)) onChange(Math.min(max, Math.max(min, parsed)));
  }}/>{suffix && <span>{suffix}</span>}</div>;
}
export function RangeControl({ label, value, min, max, step = 1, unit, onChange, disabled = false }: { label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (value: number) => void; disabled?: boolean }) {
  const id = useId();
  return <div className="range-control"><div className="range-label"><label htmlFor={id}>{label}</label><NumberInput value={value} onChange={onChange} min={min} max={max} step={step} suffix={unit} label={label} disabled={disabled}/></div><input id={id} aria-label={label + " slider"} className="range" type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={e => onChange(Number(e.target.value))} style={{ background: "linear-gradient(to right, var(--teal) " + ((value - min) / Math.max(1, max - min)) * 100 + "%, #e7edf0 0%)" }}/><div className="range-extents"><span>{min}{unit}</span><span>{max}{unit}</span></div></div>;
}
export function SectionHeading({ number, title, description, action }: { number: string; title: string; description: string; action?: ReactNode }) {
  return <div className="section-heading"><span className="section-number">{number}</span><div><h2>{title}</h2><p>{description}</p></div>{action && <div className="section-action">{action}</div>}</div>;
}
