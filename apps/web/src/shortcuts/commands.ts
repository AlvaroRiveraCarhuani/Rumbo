export type ShortcutScope =
  | 'global'
  | 'graph'
  | 'workspace'
  | 'exercise'
  | 'stopwatch'
  | 'focus';

export type CommandId =
  | 'global.openSettings'
  | 'global.openWorlds'
  | 'global.backToMap'
  | 'graph.toggleView'
  | 'graph.newGoal'
  | 'workspace.tab.context'
  | 'workspace.tab.resources'
  | 'workspace.tab.routine'
  | 'workspace.tab.progress'
  | 'workspace.tab.links'
  | 'workspace.tab.diagnosis'
  | 'exercise.openStopwatch'
  | 'exercise.markDone'
  | 'exercise.openPlan'
  | 'exercise.openProgress'
  | 'exercise.openLinks'
  | 'stopwatch.toggle'
  | 'stopwatch.reset'
  | 'stopwatch.lap'
  | 'focus.toggleTimer'
  | 'focus.toggleSound'
  | 'focus.interruptInternal'
  | 'focus.interruptExternal'
  | 'focus.drawer.stats'
  | 'focus.drawer.appearance'
  | 'focus.drawer.settings'
  | 'focus.drawer.links';

export interface ShortcutCommand {
  readonly id: CommandId;
  readonly scope: ShortcutScope;
  readonly label: string;
  readonly description: string;
  readonly defaultCombo: string | null;
  readonly allowInInput?: boolean;
  readonly allowInModal?: boolean;
}

/**
 * Scope dispatch priority from highest (top overlay) to lowest (global).
 * Mutually exclusive views do not conflict with each other; takeover layers
 * such as `stopwatch` sit above their parent module (`exercise`).
 */
export const SCOPE_PRIORITY: readonly ShortcutScope[] = [
  'stopwatch',
  'focus',
  'exercise',
  'workspace',
  'graph',
  'global',
];

export const SCOPE_META: Readonly<
  Record<ShortcutScope, { readonly title: string; readonly subtitle: string }>
> = {
  global: {
    title: 'Global',
    subtitle: 'Disponibles en toda la aplicación',
  },
  graph: {
    title: 'Inicio y Mapa (Nivel 1)',
    subtitle: 'Solo cuando estás en la vista principal sin entrar a una meta',
  },
  workspace: {
    title: 'Workspace de Meta (Nivel 2)',
    subtitle: 'Pestañas del espacio de trabajo de una meta estándar',
  },
  exercise: {
    title: 'Módulo Ejercicio',
    subtitle: 'Pantalla principal de rutina y acciones rápidas',
  },
  stopwatch: {
    title: 'Cronómetro de Ejercicio',
    subtitle: 'Capa superior cuando el cronómetro está abierto (prioridad sobre Ejercicio)',
  },
  focus: {
    title: 'Módulo Foco',
    subtitle: 'Pomodoro / Flowtime e instrumentos de concentración',
  },
};

export const SHORTCUT_COMMANDS: readonly ShortcutCommand[] = [
  // Global
  {
    id: 'global.openSettings',
    scope: 'global',
    label: 'Abrir o cerrar Configuración',
    description: 'Alterna la ventana de preferencias y atajos.',
    defaultCombo: 'Mod+,',
    allowInInput: true,
    allowInModal: true,
  },
  {
    id: 'global.openWorlds',
    scope: 'global',
    label: 'Abrir Mundos',
    description: 'Muestra la galería de temas visuales.',
    defaultCombo: 'Mod+M',
  },
  {
    id: 'global.backToMap',
    scope: 'global',
    label: 'Volver a Inicio / Mapa',
    description: 'Sale de la meta actual y regresa a la vista principal.',
    defaultCombo: null,
  },

  // Level 1 (Inicio / Mapa)
  {
    id: 'graph.toggleView',
    scope: 'graph',
    label: 'Alternar Inicio / Mapa',
    description: 'Cambia entre la pantalla de Inicio y el Mapa estratégico.',
    defaultCombo: null,
  },
  {
    id: 'graph.newGoal',
    scope: 'graph',
    label: 'Nueva meta',
    description: 'Abre la creación rápida de una meta.',
    defaultCombo: null,
  },

  // Level 2 Standard Workspace
  {
    id: 'workspace.tab.context',
    scope: 'workspace',
    label: 'Ir a Contexto',
    description: 'Abre el panel en la pestaña Contexto.',
    defaultCombo: '1',
  },
  {
    id: 'workspace.tab.resources',
    scope: 'workspace',
    label: 'Ir a Recursos',
    description: 'Abre el panel en la pestaña Recursos.',
    defaultCombo: '2',
  },
  {
    id: 'workspace.tab.routine',
    scope: 'workspace',
    label: 'Ir a Rutina',
    description: 'Abre el panel en la pestaña Rutina.',
    defaultCombo: '3',
  },
  {
    id: 'workspace.tab.progress',
    scope: 'workspace',
    label: 'Ir a Progreso',
    description: 'Abre la vista de Progreso de la meta.',
    defaultCombo: '4',
  },
  {
    id: 'workspace.tab.links',
    scope: 'workspace',
    label: 'Ir a Conexiones',
    description: 'Abre el panel en la pestaña Conexiones.',
    defaultCombo: '5',
  },
  {
    id: 'workspace.tab.diagnosis',
    scope: 'workspace',
    label: 'Ir a Diagnóstico',
    description: 'Abre el panel en la pestaña Diagnóstico.',
    defaultCombo: '6',
  },

  // Exercise Module
  {
    id: 'exercise.openStopwatch',
    scope: 'exercise',
    label: 'Abrir Cronómetro',
    description: 'Abre el cronómetro de descanso en pantalla completa.',
    defaultCombo: 'Space',
  },
  {
    id: 'exercise.markDone',
    scope: 'exercise',
    label: 'Marcar sesión como Hecho',
    description: 'Registra la sesión de hoy como completada.',
    defaultCombo: null,
  },
  {
    id: 'exercise.openPlan',
    scope: 'exercise',
    label: 'Abrir Plan semanal',
    description: 'Abre o cierra el panel de Plan.',
    defaultCombo: null,
  },
  {
    id: 'exercise.openProgress',
    scope: 'exercise',
    label: 'Abrir Progreso',
    description: 'Abre o cierra el panel de Progreso.',
    defaultCombo: null,
  },
  {
    id: 'exercise.openLinks',
    scope: 'exercise',
    label: 'Abrir Conexiones',
    description: 'Abre o cierra el panel de Conexiones.',
    defaultCombo: null,
  },

  // Exercise Stopwatch Takeover
  {
    id: 'stopwatch.toggle',
    scope: 'stopwatch',
    label: 'Iniciar / Pausar reloj',
    description: 'Arranca o pausa el cronómetro activo.',
    defaultCombo: 'Space',
  },
  {
    id: 'stopwatch.reset',
    scope: 'stopwatch',
    label: 'Reiniciar reloj',
    description: 'Vuelve el cronómetro a su valor inicial.',
    defaultCombo: 'R',
  },
  {
    id: 'stopwatch.lap',
    scope: 'stopwatch',
    label: 'Marcar vuelta',
    description: 'Registra una vuelta mientras corre en modo cronómetro.',
    defaultCombo: 'L',
  },

  // Focus Module
  {
    id: 'focus.toggleTimer',
    scope: 'focus',
    label: 'Iniciar / Terminar bloque',
    description: 'Inicia el reloj, termina en Flowtime o abre anulación en Pomodoro.',
    defaultCombo: 'Space',
  },
  {
    id: 'focus.toggleSound',
    scope: 'focus',
    label: 'Silenciar / Activar instrumento',
    description: 'Alterna el sonido mecánico del instrumento.',
    defaultCombo: 'M',
  },
  {
    id: 'focus.interruptInternal',
    scope: 'focus',
    label: 'Registrar interrupción Interna',
    description: 'Estaciona un pendiente propio sin frenar el reloj.',
    defaultCombo: null,
  },
  {
    id: 'focus.interruptExternal',
    scope: 'focus',
    label: 'Registrar interrupción Externa',
    description: 'Registra una interrupción externa sin frenar el reloj.',
    defaultCombo: null,
  },
  {
    id: 'focus.drawer.stats',
    scope: 'focus',
    label: 'Abrir Diagnóstico de foco',
    description: 'Muestra u oculta las estadísticas de sesiones.',
    defaultCombo: null,
  },
  {
    id: 'focus.drawer.appearance',
    scope: 'focus',
    label: 'Abrir Instrumento y acabado',
    description: 'Muestra u oculta el selector de reloj y material.',
    defaultCombo: null,
  },
  {
    id: 'focus.drawer.settings',
    scope: 'focus',
    label: 'Abrir Ritmo (Pomodoro / Flowtime)',
    description: 'Muestra u oculta los ajustes de duración y modo.',
    defaultCombo: null,
  },
  {
    id: 'focus.drawer.links',
    scope: 'focus',
    label: 'Abrir Conexiones de la meta',
    description: 'Muestra u oculta las conexiones de la meta.',
    defaultCombo: null,
  },
];

const COMMAND_MAP: ReadonlyMap<CommandId, ShortcutCommand> = new Map(
  SHORTCUT_COMMANDS.map((cmd) => [cmd.id, cmd]),
);

const MODIFIER_ONLY_KEYS = new Set([
  'Control',
  'Shift',
  'Alt',
  'Meta',
  'CapsLock',
  'NumLock',
  'ScrollLock',
  'OS',
  'ContextMenu',
  'Dead',
  'Process',
  'Unidentified',
]);

const RESERVED_BROWSER_COMBOS = new Set([
  'Mod+W',
  'Mod+T',
  'Mod+N',
  'Mod+R',
  'Mod+Q',
  'Mod+L',
  'Mod+Shift+W',
  'Mod+Shift+T',
  'Mod+Shift+N',
  'Mod+Shift+R',
  'Mod+Shift+I',
  'Mod+Shift+J',
  'Mod+Tab',
]);

const SPECIAL_CODE_TOKENS: Readonly<Record<string, string>> = {
  Space: 'Space',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Semicolon: ';',
  Quote: "'",
  Backquote: '`',
};

const NAMED_KEY_ALIASES: Readonly<Record<string, string>> = {
  ' ': 'Space',
  Spacebar: 'Space',
  Esc: 'Escape',
  Escape: 'Escape',
  Enter: 'Enter',
  Tab: 'Tab',
  Backspace: 'Backspace',
  Delete: 'Delete',
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  Home: 'Home',
  End: 'End',
  PageUp: 'PageUp',
  PageDown: 'PageDown',
};

const DISPLAY_TOKEN_MAP: Readonly<Record<string, string>> = {
  Space: 'Espacio',
  Escape: 'Esc',
  Backspace: 'Retroceso',
  Delete: 'Supr',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
};

export interface KeyboardEventLike {
  readonly key: string;
  readonly code: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
}

export function isMacPlatform(platform?: string): boolean {
  const source =
    platform ?? (typeof navigator !== 'undefined' ? navigator.platform : '');
  return /mac|iphone|ipad|ipod/i.test(source);
}

export function getCommandById(id: CommandId): ShortcutCommand | undefined {
  return COMMAND_MAP.get(id);
}

export function isCommandId(value: string): value is CommandId {
  return COMMAND_MAP.has(value as CommandId);
}

function extractKeyToken(event: KeyboardEventLike): string | null {
  if (MODIFIER_ONLY_KEYS.has(event.key)) return null;

  const letterMatch = /^Key([A-Z])$/.exec(event.code);
  if (letterMatch?.[1]) return letterMatch[1];

  const digitMatch = /^Digit([0-9])$/.exec(event.code);
  if (digitMatch?.[1]) return digitMatch[1];

  const numpadMatch = /^Numpad([0-9])$/.exec(event.code);
  if (numpadMatch?.[1]) return numpadMatch[1];

  const specialCode = SPECIAL_CODE_TOKENS[event.code];
  if (specialCode) return specialCode;

  const namedAlias = NAMED_KEY_ALIASES[event.key];
  if (namedAlias) return namedAlias;

  if (/^F([1-9]|1[0-2])$/.test(event.key)) return event.key;

  if (event.key.length === 1) {
    return event.key.toUpperCase();
  }

  return event.key;
}

/**
 * Converts a keyboard event into a canonical platform-independent combo string
 * (e.g. `Mod+,`, `Space`, `Shift+R`). Returns `null` for lone modifier presses.
 */
export function normalizeKeyboardEvent(
  event: KeyboardEventLike,
  isMac = isMacPlatform(),
): string | null {
  const keyToken = extractKeyToken(event);
  if (!keyToken) return null;

  const parts: string[] = [];
  const hasMod = isMac ? event.metaKey : event.ctrlKey;
  const hasRawCtrl = isMac ? event.ctrlKey : false;

  if (hasMod) parts.push('Mod');
  if (hasRawCtrl) parts.push('Ctrl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');

  parts.push(keyToken);
  return parts.join('+');
}

export function isReservedBrowserCombo(combo: string): boolean {
  return RESERVED_BROWSER_COMBOS.has(combo);
}

export function formatComboParts(
  combo: string,
  isMac = isMacPlatform(),
): readonly string[] {
  return combo.split('+').map((part) => {
    if (part === 'Mod') return isMac ? '⌘' : 'Ctrl';
    if (part === 'Ctrl') return 'Ctrl';
    if (part === 'Alt') return isMac ? '⌥' : 'Alt';
    if (part === 'Shift') return isMac ? '⇧' : 'Shift';
    return DISPLAY_TOKEN_MAP[part] ?? part;
  });
}

export function formatComboLabel(
  combo: string | null,
  isMac = isMacPlatform(),
): string | null {
  if (!combo) return null;
  return formatComboParts(combo, isMac).join(' + ');
}

export function resolveEffectiveBindings(
  overrides: Readonly<Record<string, string | null>>,
): Readonly<Record<CommandId, string | null>> {
  const resolved = {} as Record<CommandId, string | null>;
  for (const cmd of SHORTCUT_COMMANDS) {
    if (Object.prototype.hasOwnProperty.call(overrides, cmd.id)) {
      resolved[cmd.id] = overrides[cmd.id] ?? null;
    } else {
      resolved[cmd.id] = cmd.defaultCombo;
    }
  }
  return resolved;
}

/**
 * Two scopes conflict only if both can be active at the same time in the
 * dispatcher stack (`global` overlaps with everything; mutually exclusive views
 * and parent/takeover layers like `exercise` vs `stopwatch` can reuse keys).
 */
export function scopesCanOverlap(a: ShortcutScope, b: ShortcutScope): boolean {
  return a === b || a === 'global' || b === 'global';
}

export function findConflicts(
  commandId: CommandId,
  combo: string | null,
  effectiveBindings: Readonly<Record<CommandId, string | null>>,
): readonly ShortcutCommand[] {
  if (!combo) return [];
  const target = getCommandById(commandId);
  if (!target) return [];

  return SHORTCUT_COMMANDS.filter((other) => {
    if (other.id === commandId) return false;
    if (effectiveBindings[other.id] !== combo) return false;
    return scopesCanOverlap(target.scope, other.scope);
  });
}

export function sanitizeShortcutOverrides(
  raw: unknown,
): Readonly<Record<string, string | null>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string | null> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isCommandId(key)) continue;
    if (value === null) {
      result[key] = null;
    } else if (typeof value === 'string' && value.trim().length > 0) {
      result[key] = value.trim();
    }
  }
  return result;
}

export type EditableTargetLike =
  | EventTarget
  | { readonly tagName?: string; readonly isContentEditable?: boolean }
  | null;

export function isEditableTarget(target: EditableTargetLike): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as { tagName?: string; isContentEditable?: boolean };
  if (el.isContentEditable) return true;
  const tag = el.tagName?.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}
