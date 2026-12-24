import { forwardRef, type ComponentType } from 'react';

export type RailIconComponent = ComponentType<{ readonly className?: string }>;

export interface ModuleRailItem {
  readonly id: string;
  readonly icon: RailIconComponent;
  readonly title: string;
  readonly ariaLabel?: string;
  readonly active?: boolean;
  readonly muted?: boolean;
  readonly disabled?: boolean;
  readonly badge?: number;
  readonly dot?: boolean;
  readonly tone?: 'default' | 'primary' | 'danger';
  readonly fillIcon?: boolean;
  readonly onClick: () => void;
}

export interface ModuleRailGroup {
  readonly id: string;
  readonly items: readonly ModuleRailItem[];
}

interface ModuleToolRailProps {
  readonly groups: readonly ModuleRailGroup[];
  readonly ariaLabel: string;
  readonly className?: string;
}

/**
 * Shared vertical icon rail for goal modules (Focus, Exercise, and future modules).
 * Renders grouped 5px flat controls separated by subtle horizontal dividers.
 */
export const ModuleToolRail = forwardRef<HTMLElement, ModuleToolRailProps>(
  function ModuleToolRail({ groups, ariaLabel, className }, ref) {
    const visibleGroups = groups.filter((group) => group.items.length > 0);
    if (visibleGroups.length === 0) return null;

    return (
      <aside
        ref={ref}
        aria-label={ariaLabel}
        className={`ui-shell fixed top-1/2 left-4 z-20 hidden -translate-y-1/2 flex-col gap-1 p-1.5 sm:flex ${
          className ?? ''
        }`}
      >
        {visibleGroups.map((group, groupIndex) => (
          <div key={group.id} className="flex flex-col gap-1">
            {groupIndex > 0 && (
              <div
                className="mx-auto my-0.5 h-px w-5"
                style={{ backgroundColor: 'var(--ui-divider)' }}
              />
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isPrimary = item.tone === 'primary';
              const isDanger = item.tone === 'danger';

              const buttonClassName = isPrimary
                ? 'ui-btn-primary relative grid h-9 w-9 place-items-center'
                : isDanger
                  ? 'relative grid h-9 w-9 place-items-center rounded-[5px] transition-colors disabled:opacity-40'
                  : `ui-nav-item relative grid h-9 w-9 place-items-center disabled:opacity-40 ${
                      item.active ? 'is-active' : ''
                    }`;

              const buttonStyle = isDanger
                ? {
                    color: 'var(--status-conflict, #ef7a7a)',
                    backgroundColor: 'var(--status-conflict-bg, rgba(200, 51, 43, 0.14))',
                  }
                : item.muted && !item.active
                  ? { color: 'var(--text-muted)' }
                  : undefined;

              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.title}
                  aria-label={item.ariaLabel ?? item.title}
                  aria-pressed={item.active}
                  disabled={item.disabled}
                  onClick={item.onClick}
                  className={buttonClassName}
                  style={buttonStyle}
                >
                  <Icon
                    className={
                      isPrimary
                        ? `h-[16px] w-[16px]${item.fillIcon ? ' fill-current' : ''}`
                        : 'h-[17px] w-[17px]'
                    }
                  />
                  {item.dot && (
                    <span
                      className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--primary)' }}
                    />
                  )}
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className="absolute top-1 right-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-[3px] px-1 font-mono text-[9px] font-bold"
                      style={{
                        backgroundColor: 'var(--ui-control)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </aside>
    );
  },
);
