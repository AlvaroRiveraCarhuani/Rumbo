import type { FiniteResource, GoalStatus } from '@rumbo/core';

const STATUS_META: Record<
  GoalStatus,
  { readonly label: string; readonly color: string; readonly bg: string }
> = {
  active: { label: 'Activa', color: 'var(--status-active)', bg: 'var(--status-active-bg)' },
  at_risk: { label: 'En riesgo', color: 'var(--status-risk)', bg: 'var(--status-risk-bg)' },
  blocked: { label: 'Bloqueada', color: 'var(--status-blocked)', bg: 'var(--status-blocked-bg)' },
  paused: { label: 'Pausada', color: 'var(--status-paused)', bg: 'var(--status-paused-bg)' },
  completed: { label: 'Completada', color: 'var(--status-done)', bg: 'var(--status-done-bg)' },
};

const RESOURCE_LABEL: Record<FiniteResource, string> = {
  time: 'tiempo',
  energy: 'energía',
  money: 'dinero',
};

export function formatResource(resource: FiniteResource): string {
  return RESOURCE_LABEL[resource];
}

export function StatusBadge({ status }: { readonly status: GoalStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"
      style={{ backgroundColor: meta.bg, color: meta.color }}
    >
      {meta.label}
    </span>
  );
}

export function SignalBadge({
  tone,
  children,
}: {
  readonly tone: 'risk' | 'conflict' | 'accent' | 'primary';
  readonly children: React.ReactNode;
}) {
  const styles = {
    risk: { bg: 'var(--status-risk-bg)', color: 'var(--status-risk)' },
    conflict: { bg: 'var(--status-conflict-bg)', color: 'var(--status-conflict)' },
    accent: { bg: 'var(--accent-soft)', color: 'var(--accent)' },
    primary: { bg: 'var(--primary-soft)', color: 'var(--primary)' },
  }[tone];

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ backgroundColor: styles.bg, color: styles.color }}
    >
      {children}
    </span>
  );
}
