import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { GoalResource } from '@rumbo/core';

interface RoutineNoteViewProps {
  readonly dayLabel: string;
  readonly noteResource: GoalResource | undefined;
  readonly saving: boolean;
  readonly onSaveNote: (content: string) => Promise<void>;
}

export function RoutineNoteView({
  dayLabel,
  noteResource,
  saving,
  onSaveNote,
}: RoutineNoteViewProps) {
  const [draft, setDraft] = useState(noteResource?.content ?? '');
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setDraft(noteResource?.content ?? '');
  }, [noteResource?.id, noteResource?.content, dayLabel]);

  const isDirty = draft !== (noteResource?.content ?? '');

  const handleSave = async () => {
    await onSaveNote(draft);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-[820px] flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Cuaderno libre para <strong>{dayLabel}</strong> — guardado en Rumbo
        </p>
        <button
          type="button"
          disabled={saving || !isDirty}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-opacity disabled:opacity-45"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--primary-fg)',
          }}
        >
          {savedFlag ? (
            <>
              <Check className="h-3.5 w-3.5" /> Guardado
            </>
          ) : saving ? (
            'Guardando...'
          ) : (
            'Guardar nota'
          )}
        </button>
      </div>

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (isDirty && !saving) void handleSave();
        }}
        placeholder={`Escribí tu rutina libre para ${dayLabel} (ej. ejercicios, series, descansos, notas técnicas)...`}
        className="min-h-0 flex-1 resize-none rounded-2xl border p-6 text-sm leading-7 outline-none"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-default)',
          color: 'var(--text-primary)',
          boxShadow: 'var(--shadow-tile)',
        }}
      />
    </div>
  );
}
