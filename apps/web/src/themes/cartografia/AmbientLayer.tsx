export function CartografiaAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Subtle rotating antique compass watermark */}
      <svg
        className="ambient-compass absolute -right-24 -bottom-24 h-96 w-96 opacity-[0.07]"
        viewBox="0 0 200 200"
        fill="none"
        stroke="var(--ink-sepia, #6b4e2e)"
      >
        <circle cx="100" cy="100" r="88" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="100" cy="100" r="66" strokeWidth="1" />
        <polygon points="100,14 112,88 186,100 112,112 100,186 88,112 14,100 88,88" strokeWidth="1.2" />
      </svg>

      {/* Soft drifting golden dust motes */}
      <span className="ambient-mote mote-1" />
      <span className="ambient-mote mote-2" />
      <span className="ambient-mote mote-3" />
      <span className="ambient-mote mote-4" />
      <span className="ambient-mote mote-5" />
    </div>
  );
}
