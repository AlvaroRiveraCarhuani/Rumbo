import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Flame, Link2, Plus, Search, X } from 'lucide-react';
import type { FiniteResource, Goal, Relation } from '@rumbo/core';
import type { CreateGoalPayload, CreateRelationPayload } from '../../api/rumbo-client';
import { useDismiss } from '../../hooks/use-dismiss';
import { formatResource, StatusBadge } from '../GoalBadges';

type LinkMode =
  | 'requires_incoming'
  | 'supports_incoming'
  | 'requires_outgoing'
  | 'competes_with';

interface GlobalDependenciesBarProps {
  readonly goal: Goal;
  readonly goals: readonly Goal[];
  readonly relations: readonly Relation[];
  readonly busy: boolean;
  readonly onNavigateGoal: (goalId: string) => void;
  readonly onCreateGoal: (payload: CreateGoalPayload) => Promise<{ readonly goal: Goal }>;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
  readonly onDeleteRelation: (relationId: string) => Promise<unknown>;
}

export function GlobalDependenciesBar({
  goal,
  goals,
  relations,
  busy,
  onNavigateGoal,
  onCreateGoal,
  onCreateRelation,
  onDeleteRelation,
}: GlobalDependenciesBarProps) {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [linkMode, setLinkMode] = useState<LinkMode>('requires_incoming');
  const [sharedResource, setSharedResource] = useState<FiniteResource>('time');
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  useDismiss(dropdownOpen, () => setDropdownOpen(false), [searchWrapRef], { escape: false });

  const goalById = useMemo(
    () => new Map(goals.map((item) => [item.id, item])),
    [goals],
  );

  const relatedEdges = useMemo(
    () => relations.filter((r) => r.fromId === goal.id || r.toId === goal.id),
    [relations, goal.id],
  );

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();

  const matchingGoals = useMemo(() => {
    const others = goals.filter((item) => item.id !== goal.id);
    if (!normalizedQuery) return others.slice(0, 6);
    return others
      .filter((item) => item.title.toLowerCase().includes(normalizedQuery))
      .slice(0, 8);
  }, [goals, goal.id, normalizedQuery]);

  const hasExactMatch = useMemo(
    () =>
      normalizedQuery.length > 0 &&
      goals.some(
        (item) =>
          item.id !== goal.id && item.title.trim().toLowerCase() === normalizedQuery,
      ),
    [goals, goal.id, normalizedQuery],
  );

  const buildRelationPayload = (targetGoalId: string): CreateRelationPayload => {
    if (linkMode === 'requires_incoming') {
      return { fromId: targetGoalId, toId: goal.id, kind: 'requires' };
    }
    if (linkMode === 'supports_incoming') {
      return { fromId: targetGoalId, toId: goal.id, kind: 'supports' };
    }
    if (linkMode === 'requires_outgoing') {
      return { fromId: goal.id, toId: targetGoalId, kind: 'requires' };
    }
    return {
      fromId: goal.id,
      toId: targetGoalId,
      kind: 'competes_with',
      sharedResource,
    };
  };

  const isAlreadyLinked = (targetGoalId: string): boolean => {
    const candidate = buildRelationPayload(targetGoalId);
    return relations.some(
      (r) =>
        r.kind === candidate.kind &&
        ((r.fromId === candidate.fromId && r.toId === candidate.toId) ||
          (candidate.kind === 'competes_with' &&
            r.fromId === candidate.toId &&
            r.toId === candidate.fromId)),
    );
  };

  const handleLinkExisting = async (targetGoalId: string) => {
    if (busy || isAlreadyLinked(targetGoalId)) return;
    await onCreateRelation(buildRelationPayload(targetGoalId));
    setQuery('');
    setDropdownOpen(false);
  };

  const handleCreateAndLink = async () => {
    if (busy || !trimmedQuery) return;
    const created = await onCreateGoal({
      kind: 'recurring',
      title: trimmedQuery,
      cadence: 'weekly',
      status: 'active',
    });
    if (created?.goal?.id) {
      await onCreateRelation(buildRelationPayload(created.goal.id));
    }
    setQuery('');
    setDropdownOpen(false);
  };

  const describeRelation = (rel: Relation) => {
    const isOut = rel.fromId === goal.id;
    const otherId = isOut ? rel.toId : rel.fromId;
    const other = goalById.get(otherId);
    const otherTitle = other?.title ?? 'Meta';

    if (rel.kind === 'requires') {
      return {
        otherId,
        other,
        prefix: isOut ? 'Desbloquea →' : 'Requiere ←',
        label: otherTitle,
        tone: 'primary' as const,
      };
    }
    if (rel.kind === 'supports') {
      return {
        otherId,
        other,
        prefix: isOut ? 'Aporta a →' : 'Impulsada por ←',
        label: otherTitle,
        tone: 'accent' as const,
      };
    }
    return {
      otherId,
      other,
      prefix: `Compite (${formatResource(rel.sharedResource)}) ↔`,
      label: otherTitle,
      tone: 'conflict' as const,
    };
  };

  return (
    <section
      className="rumbo-panel relative z-20 space-y-3 p-4"
      aria-label="Conexiones en la Red Global"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4" style={{ color: 'var(--primary)' }} />
          <h2 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Conexiones en la Red Global
          </h2>
        </div>
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
          Enlaza metas existentes sin duplicarlas (ej. Dormir, Presupuesto)
        </span>
      </div>

      {/* Existing relation chips */}
      {relatedEdges.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {relatedEdges.map((rel) => {
            const info = describeRelation(rel);
            const chipColors =
              info.tone === 'conflict'
                ? {
                    bg: 'var(--status-conflict-bg)',
                    color: 'var(--status-conflict)',
                    border: 'color-mix(in srgb, var(--status-conflict) 35%, transparent)',
                  }
                : info.tone === 'accent'
                  ? {
                      bg: 'var(--accent-soft)',
                      color: 'var(--accent)',
                      border: 'color-mix(in srgb, var(--accent) 35%, transparent)',
                    }
                  : {
                      bg: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      border: 'color-mix(in srgb, var(--primary) 35%, transparent)',
                    };

            return (
              <div
                key={rel.id}
                className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: chipColors.bg,
                  borderColor: chipColors.border,
                  color: chipColors.color,
                }}
              >
                <button
                  type="button"
                  onClick={() => onNavigateGoal(info.otherId)}
                  className="inline-flex items-center gap-1.5 hover:underline"
                  title={`Abrir espacio de "${info.label}"`}
                >
                  <span className="opacity-75">{info.prefix}</span>
                  <span>{info.label}</span>
                  <ArrowRight className="h-3 w-3 opacity-60" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onDeleteRelation(rel.id)}
                  aria-label={`Quitar conexión con ${info.label}`}
                  className="ml-0.5 rounded p-0.5 opacity-70 hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Anti-duplication global search + create */}
      <div className="relative flex flex-wrap items-center gap-2">
        <select
          value={linkMode}
          onChange={(e) => setLinkMode(e.target.value as LinkMode)}
          aria-label="Tipo de conexión global"
          className="rounded-xl border px-2.5 py-2 text-xs font-bold"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-default)',
            color: 'var(--text-primary)',
          }}
        >
          <option value="requires_incoming">Requiere ← (base previa)</option>
          <option value="supports_incoming">Aporta ← (le ayuda)</option>
          <option value="requires_outgoing">Desbloquea → (siguiente meta)</option>
          <option value="competes_with">Compite ↔ (recurso finito)</option>
        </select>

        {linkMode === 'competes_with' && (
          <select
            value={sharedResource}
            onChange={(e) => setSharedResource(e.target.value as FiniteResource)}
            aria-label="Recurso compartido"
            className="rounded-xl border px-2.5 py-2 text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="time">Tiempo</option>
            <option value="energy">Energía</option>
            <option value="money">Dinero</option>
          </select>
        )}

        <div ref={searchWrapRef} className="relative min-w-[240px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onBlur={() => {
              setTimeout(() => setDropdownOpen(false), 160);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setDropdownOpen(false);
              }
            }}
            placeholder="Buscar meta global para enlazar o crear (ej. Dormir bien)..."
            className="rumbo-input py-2 pr-8 pl-8 text-xs"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {dropdownOpen && (matchingGoals.length > 0 || trimmedQuery.length > 0) && (
            <div
              className="rumbo-panel absolute top-full right-0 left-0 z-50 mt-1.5 max-h-64 overflow-y-auto p-1.5"
              role="listbox"
            >
              {matchingGoals.map((candidate) => {
                const already = isAlreadyLinked(candidate.id);
                return (
                  <button
                    key={candidate.id}
                    type="button"
                    disabled={busy || already}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      void handleLinkExisting(candidate.id);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:opacity-90 disabled:opacity-50"
                    style={{ backgroundColor: 'transparent' }}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-bold" style={{ color: 'var(--text-primary)' }}>
                        {candidate.title}
                      </span>
                      <StatusBadge status={candidate.status} />
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: already ? 'var(--bg-subtle)' : 'var(--primary-soft)',
                        color: already ? 'var(--text-muted)' : 'var(--primary)',
                      }}
                    >
                      {already ? 'Ya conectada' : 'Ya existe en Red Global · Enlazar'}
                    </span>
                  </button>
                );
              })}

              {trimmedQuery.length > 0 && !hasExactMatch && (
                <button
                  type="button"
                  disabled={busy}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void handleCreateAndLink();
                  }}
                  className="mt-1 flex w-full items-center gap-2 rounded-xl border-t px-3 py-2.5 text-left text-xs font-extrabold transition-colors hover:opacity-90"
                  style={{
                    borderColor: 'var(--border-default)',
                    color: 'var(--primary)',
                  }}
                >
                  {linkMode === 'competes_with' ? (
                    <Flame className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    Crear "{trimmedQuery}" en Red Global y enlazar
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
