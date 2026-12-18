export function Segmented<T extends string>({ value, options, onChange, light }:
  { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; light?: boolean }) {
  const i = Math.max(0, options.findIndex(o => o.v === value));
  return (
    <div className={`seg ${light ? 'light' : 'glass'}`} style={{ ['--n' as any]: options.length }}>
      <i className="thumb" style={{ transform: `translateX(${i * 100}%)` }} />
      {options.map(o => (
        <button key={o.v} className={o.v === value ? 'on' : ''} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}
