export function AtelierAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        className="ambient-glow absolute -top-32 left-1/4 h-96 w-96 rounded-full blur-3xl"
        style={{ background: 'color-mix(in srgb, var(--primary) 16%, transparent)' }}
      />
      <div
        className="ambient-glow-slow absolute right-1/4 -bottom-24 h-80 w-80 rounded-full blur-3xl"
        style={{ background: 'color-mix(in srgb, var(--accent) 14%, transparent)' }}
      />
      <span className="ambient-mote mote-1" />
      <span className="ambient-mote mote-3" />
      <span className="ambient-mote mote-5" />
    </div>
  );
}
