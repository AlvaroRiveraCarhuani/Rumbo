import { AlertTriangle, Check, Flame, Lock, Pause, Repeat, Sparkles } from 'lucide-react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { DerivedGoalSignals, Goal } from '@rumbo/core';
import type { ThemePack } from '../themes/types';
import { formatCadence } from './GoalBadges';

export interface TechTileData extends Record<string, unknown> {
  readonly goal: Goal;
  readonly signals?: DerivedGoalSignals;
  readonly dimmed: boolean;
  readonly selectedTile: boolean;
  readonly pack: ThemePack;
}

export interface TierHeaderData extends Record<string, unknown> {
  readonly roman: string;
  readonly label: string;
  readonly width: number;
  readonly badgeClassName: string;
}

export function TechTileNode({ data }: NodeProps<Node<TechTileData>>) {
  const { goal, signals, dimmed, selectedTile, pack } = data;
  const Icon = pack.icons.resolveGoalIcon(goal);

  const hasInheritedRisk = (signals?.inheritedRiskFrom.length ?? 0) > 0;
  const hasConflict = (signals?.activeConflicts.length ?? 0) > 0;
  const isBlocked = goal.status === 'blocked';
  const isPaused = goal.status === 'paused';
  const isCompleted = goal.status === 'completed';
  const isRisk = goal.status === 'at_risk';

  const frameStyle = isCompleted
    ? {
        borderColor: 'var(--status-done)',
        iconBg: 'var(--status-done-bg)',
        iconColor: 'var(--status-done)',
      }
    : isRisk
      ? {
          borderColor: 'var(--status-risk)',
          iconBg: 'var(--status-risk-bg)',
          iconColor: 'var(--status-risk)',
        }
      : isBlocked
        ? {
            borderColor: 'var(--border-strong)',
            iconBg: 'var(--status-blocked-bg)',
            iconColor: 'var(--status-blocked)',
          }
        : isPaused
          ? {
              borderColor: 'var(--border-default)',
              iconBg: 'var(--status-paused-bg)',
              iconColor: 'var(--status-paused)',
            }
          : {
              borderColor: hasInheritedRisk ? 'var(--status-risk)' : 'var(--primary)',
              iconBg: 'var(--primary-soft)',
              iconColor: 'var(--primary)',
            };

  const opacityClass = dimmed ? 'opacity-25' : isBlocked || isPaused ? 'opacity-65' : 'opacity-100';

  return (
    <div
      className={`tech-tile group ${pack.tileClassName} relative flex w-44 cursor-pointer flex-col items-center rounded-2xl border-2 px-3.5 py-3 text-center select-none ${opacityClass}`}
      style={{
        borderColor: selectedTile ? 'var(--accent)' : frameStyle.borderColor,
        borderStyle: hasInheritedRisk && !isRisk ? 'dashed' : 'solid',
        boxShadow: selectedTile
          ? '0 0 0 3px color-mix(in srgb, var(--accent) 35%, transparent), var(--shadow-hud)'
          : 'var(--shadow-tile)',
      }}
    >
      {/* Top/Bottom handles for vertical dependency edges */}
      <Handle
        id="top"
        type="target"
        position={Position.Top}
        className="!h-3 !w-3 !border-2 transition-transform hover:!scale-125"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--primary)' }}
      />
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !border-2 transition-transform hover:!scale-125"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent)' }}
      />

      {/* Side handles for clean lateral synergy/conflict edges */}
      <Handle
        id="left-target"
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !opacity-0 group-hover:!opacity-100"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent)' }}
      />
      <Handle
        id="right-source"
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !opacity-0 group-hover:!opacity-100"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent)' }}
      />
      <Handle
        id="left-source"
        type="source"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !opacity-0 group-hover:!opacity-100"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent)' }}
      />
      <Handle
        id="right-target"
        type="target"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !opacity-0 group-hover:!opacity-100"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent)' }}
      />

      {/* Corner state emblems */}
      {isCompleted && (
        <span
          className="absolute -top-2.5 -right-2.5 grid h-6 w-6 place-items-center rounded-full shadow-sm"
          style={{ backgroundColor: 'var(--status-done)', color: '#fffaf0' }}
          title="Completada"
        >
          <Check className="h-3.5 w-3.5 stroke-[3]" />
        </span>
      )}

      {isBlocked && (
        <span
          className="absolute -top-2.5 -right-2.5 grid h-6 w-6 place-items-center rounded-full border shadow-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--status-blocked)',
          }}
          title="Bloqueada"
        >
          <Lock className="h-3 w-3" />
        </span>
      )}

      {isPaused && (
        <span
          className="absolute -top-2.5 -right-2.5 grid h-6 w-6 place-items-center rounded-full border shadow-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-default)',
            color: 'var(--status-paused)',
          }}
          title="Pausada"
        >
          <Pause className="h-3 w-3" />
        </span>
      )}

      {(isRisk || hasInheritedRisk) && (
        <span
          className={`absolute -top-2.5 -left-2.5 grid h-6 w-6 place-items-center rounded-full shadow-sm ${isRisk ? 'risk-pulse' : ''}`}
          style={{ backgroundColor: 'var(--status-risk)', color: '#fffaf0' }}
          title={isRisk ? 'En riesgo' : 'Cimiento en riesgo'}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
        </span>
      )}

      {hasConflict && (
        <span
          className="absolute -right-2.5 -bottom-2.5 grid h-6 w-6 place-items-center rounded-full shadow-sm"
          style={{ backgroundColor: 'var(--status-conflict)', color: '#ffffff' }}
          title="Conflicto de recurso activo"
        >
          <Flame className="h-3.5 w-3.5" />
        </span>
      )}

      {/* Icon */}
      <div
        className="mb-2 grid h-10 w-10 place-items-center rounded-xl border"
        style={{
          backgroundColor: frameStyle.iconBg,
          borderColor: 'color-mix(in srgb, currentColor 18%, transparent)',
          color: frameStyle.iconColor,
        }}
      >
        <Icon className="h-5 w-5" />
      </div>

      {/* Full readable title */}
      <div
        className="text-[13px] font-bold leading-snug"
        style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
      >
        {goal.title}
      </div>

      {/* Micro metadata row (single clean line, no wrapping clutter) */}
      <div
        className="mt-1.5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[10px] font-bold uppercase tracking-wider"
        style={{ color: 'var(--text-muted)' }}
      >
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          {goal.kind === 'recurring' ? (
            <>
              <Repeat className="h-2.5 w-2.5 shrink-0" />
              {formatCadence(goal.cadence)}
            </>
          ) : (
            <>
              <Sparkles className="h-2.5 w-2.5 shrink-0" />
              Única
            </>
          )}
        </span>
        {goal.module === 'exercise' && (
          <span className="whitespace-nowrap opacity-80">· Ejercicio</span>
        )}
        {goal.module === 'focus' && (
          <span className="whitespace-nowrap opacity-80">· Foco</span>
        )}
        {goal.subGoals.length > 0 && (
          <span className="whitespace-nowrap opacity-80">
            · {goal.subGoals.filter((s) => s.done).length}/{goal.subGoals.length}
          </span>
        )}
      </div>
    </div>
  );
}

export function TierHeaderNode({ data }: NodeProps<Node<TierHeaderData>>) {
  return (
    <div
      className="pointer-events-none flex items-center gap-3 select-none"
      style={{ width: `${data.width}px` }}
    >
      <div
        className={`${data.badgeClassName} flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5`}
        style={{
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-tile)',
        }}
      >
        <span
          className="grid h-6 w-6 place-items-center rounded-lg text-xs font-extrabold"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--primary-fg)',
            fontFamily: 'var(--font-display)',
          }}
        >
          {data.roman}
        </span>
        <span
          className="text-xs font-extrabold uppercase tracking-wider"
          style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
        >
          {data.label}
        </span>
      </div>
      <div
        className="h-px flex-1"
        style={{ backgroundColor: 'color-mix(in srgb, var(--border-strong) 55%, transparent)' }}
      />
    </div>
  );
}
