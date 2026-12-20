export function MedievalAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Warm hearth glow from the corners */}
      <div
        className="ambient-glow absolute -top-40 right-1/5 h-96 w-96 rounded-full blur-3xl"
        style={{ background: 'color-mix(in srgb, var(--accent) 18%, transparent)' }}
      />
      <div
        className="ambient-glow-slow absolute -bottom-32 left-1/6 h-96 w-96 rounded-full blur-3xl"
        style={{ background: 'color-mix(in srgb, var(--primary) 14%, transparent)' }}
      />

      {/* Slow rising embers */}
      <span className="ambient-ember ember-1" />
      <span className="ambient-ember ember-2" />
      <span className="ambient-ember ember-3" />
      <span className="ambient-ember ember-4" />
      <span className="ambient-ember ember-5" />
      <span className="ambient-ember ember-6" />
      <span className="ambient-ember ember-7" />
    </div>
  );
}
