export function DemoBadge({ label = 'DEMO' }: { label?: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wider"
      style={{
        backgroundColor: 'var(--rs-demo-bg)',
        borderColor: 'var(--rs-demo-bd)',
        color: 'var(--rs-demo-fg)',
      }}
    >
      {label}
    </span>
  );
}
