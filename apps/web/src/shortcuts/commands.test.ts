import { describe, expect, it } from 'vitest';
import {
  SHORTCUT_COMMANDS,
  findConflicts,
  formatComboLabel,
  formatComboParts,
  isEditableTarget,
  isMacPlatform,
  isReservedBrowserCombo,
  normalizeKeyboardEvent,
  resolveEffectiveBindings,
  sanitizeShortcutOverrides,
  scopesCanOverlap,
} from './commands';

describe('shortcut normalization & formatting', () => {
  it('normalizes Ctrl on Linux/Windows as Mod and Cmd on Mac as Mod', () => {
    const linuxComma = normalizeKeyboardEvent(
      {
        key: ',',
        code: 'Comma',
        ctrlKey: true,
        metaKey: false,
        altKey: false,
        shiftKey: false,
      },
      false,
    );
    expect(linuxComma).toBe('Mod+,');

    const macComma = normalizeKeyboardEvent(
      {
        key: ',',
        code: 'Comma',
        ctrlKey: false,
        metaKey: true,
        altKey: false,
        shiftKey: false,
      },
      true,
    );
    expect(macComma).toBe('Mod+,');
  });

  it('ignores lone modifier key presses', () => {
    expect(
      normalizeKeyboardEvent(
        {
          key: 'Control',
          code: 'ControlLeft',
          ctrlKey: true,
          metaKey: false,
          altKey: false,
          shiftKey: false,
        },
        false,
      ),
    ).toBeNull();
  });

  it('formats combos with platform-native labels', () => {
    expect(formatComboParts('Mod+,', false)).toEqual(['Ctrl', ',']);
    expect(formatComboLabel('Mod+,', false)).toBe('Ctrl + ,');
    expect(formatComboLabel('Mod+M', true)).toBe('⌘ + M');
    expect(formatComboLabel('Space', false)).toBe('Espacio');
  });

  it('detects reserved browser shortcuts', () => {
    expect(isReservedBrowserCombo('Mod+W')).toBe(true);
    expect(isReservedBrowserCombo('Mod+R')).toBe(true);
    expect(isReservedBrowserCombo('Mod+,')).toBe(false);
    expect(isReservedBrowserCombo('Space')).toBe(false);
  });
});

describe('scope overlap & conflict detection', () => {
  it('allows reusing keys across mutually exclusive views and parent/takeover layers', () => {
    expect(scopesCanOverlap('exercise', 'focus')).toBe(false);
    expect(scopesCanOverlap('exercise', 'stopwatch')).toBe(false);
    expect(scopesCanOverlap('workspace', 'graph')).toBe(false);
    expect(scopesCanOverlap('global', 'exercise')).toBe(true);
    expect(scopesCanOverlap('workspace', 'workspace')).toBe(true);
  });

  it('has zero conflicts in default command bindings', () => {
    const defaults = resolveEffectiveBindings({});
    for (const cmd of SHORTCUT_COMMANDS) {
      expect(findConflicts(cmd.id, defaults[cmd.id], defaults)).toEqual([]);
    }
  });

  it('flags conflicts within the same scope or against global', () => {
    const effective = resolveEffectiveBindings({
      'exercise.markDone': 'Space',
    });
    const conflicts = findConflicts('exercise.openStopwatch', 'Space', effective);
    expect(conflicts.map((c) => c.id)).toEqual(['exercise.markDone']);

    const globalConflicts = findConflicts('exercise.openPlan', 'Mod+,', effective);
    expect(globalConflicts.map((c) => c.id)).toEqual(['global.openSettings']);
  });
});

describe('overrides persistence & input guards', () => {
  it('sanitizes unknown keys and preserves explicit null unassignments', () => {
    const clean = sanitizeShortcutOverrides({
      'exercise.openStopwatch': null,
      'exercise.markDone': 'D',
      'unknown.command': 'X',
      'global.openSettings': '',
    });

    expect(clean).toEqual({
      'exercise.openStopwatch': null,
      'exercise.markDone': 'D',
    });

    const effective = resolveEffectiveBindings(clean);
    expect(effective['exercise.openStopwatch']).toBeNull();
    expect(effective['exercise.markDone']).toBe('D');
    expect(effective['global.openSettings']).toBe('Mod+,');
  });

  it('identifies editable DOM targets and platforms', () => {
    expect(isEditableTarget({ tagName: 'INPUT' })).toBe(true);
    expect(isEditableTarget({ tagName: 'textarea' })).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(isEditableTarget({ tagName: 'BUTTON' })).toBe(false);
    expect(isMacPlatform('Linux x86_64')).toBe(false);
    expect(isMacPlatform('MacIntel')).toBe(true);
  });
});
