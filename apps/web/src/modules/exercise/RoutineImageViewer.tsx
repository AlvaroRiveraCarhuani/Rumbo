import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import type { GoalResource } from '@rumbo/core';
import { resolveApiUrl } from '../../api/rumbo-client';

interface RoutineImageViewerProps {
  readonly dayLabel: string;
  readonly images: readonly GoalResource[];
  readonly uploading: boolean;
  readonly onUploadFiles: (files: readonly File[]) => Promise<void>;
  readonly onRemoveImage: (resourceId: string) => Promise<void>;
}

export function RoutineImageViewer({
  dayLabel,
  images,
  uploading,
  onUploadFiles,
  onRemoveImage,
}: RoutineImageViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const [dragOver, setDragOver] = useState(false);

  const safeIndex = images.length > 0 ? Math.min(activeIndex, images.length - 1) : 0;
  const activeImage = images[safeIndex];

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [activeImage?.id]);

  // Arrow keys to cycle through multiple images for the same day
  useEffect(() => {
    if (images.length < 2) return;
    const handleKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
      ) {
        return;
      }
      if (event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % images.length);
      } else if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [images.length]);

  // Ctrl+V paste anywhere on the viewer
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (
        document.activeElement instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      const items = [...(event.clipboardData?.items ?? [])];
      const files = items
        .filter((item) => item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter((f): f is File => f !== null);
      if (files.length > 0) {
        event.preventDefault();
        void onUploadFiles(files).then(() => {
          setActiveIndex(images.length);
        });
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [images.length, onUploadFiles]);

  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = [...fileList].filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    void onUploadFiles(files).then(() => {
      setActiveIndex(images.length);
    });
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-[1180px] flex-col gap-3">
      {/* Subtle Top Toolbar (shown only when there is at least one image) */}
      {activeImage && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text-secondary)' }}>{dayLabel}</strong> ·{' '}
            <kbd className="ui-kbd text-[10.5px]">Ctrl+V</kbd> pega otra · Rueda para zoom
            {images.length > 1 && ' · ← / → cambia de foto'}
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const next = Math.max(0.6, +(zoom - 0.2).toFixed(2));
                setZoom(next);
                if (next <= 1) setPan({ x: 0, y: 0 });
              }}
              aria-label="Alejar"
              className="ui-btn-ghost p-1.5"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetZoom}
              className="ui-btn-ghost px-2 py-1 font-mono text-[11px] font-semibold tabular-nums"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.8, +(z + 0.2).toFixed(2)))}
              aria-label="Acercar"
              className="ui-btn-ghost p-1.5"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => void onRemoveImage(activeImage.id)}
              title="Eliminar esta imagen"
              aria-label="Eliminar esta imagen"
              className="ui-btn-ghost p-1.5 disabled:opacity-50"
              style={{ color: 'var(--status-conflict)' }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>

            <label className="ui-btn-secondary ml-1 inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs">
              <ImagePlus className="h-3.5 w-3.5" />
              {uploading ? 'Subiendo...' : 'Agregar'}
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                disabled={uploading}
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      )}

      {/* Main Image Stage */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-[8px] select-none transition-all"
        style={{
          backgroundColor: activeImage
            ? 'var(--ui-shell)'
            : 'color-mix(in srgb, var(--ui-shell) 62%, transparent)',
          border: activeImage
            ? 'none'
            : `1px dashed ${dragOver ? 'var(--primary)' : 'color-mix(in srgb, var(--text-muted) 26%, transparent)'}`,
          boxShadow: dragOver && activeImage ? 'inset 0 0 0 1.5px var(--primary)' : 'none',
          cursor: zoom > 1 ? (dragging ? 'grabbing' : 'grab') : 'default',
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFilesSelected(e.dataTransfer.files);
        }}
        onWheel={(e) => {
          if (!activeImage) return;
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.14 : -0.14;
          const next = Math.min(2.8, Math.max(0.6, +(zoom + delta).toFixed(2)));
          setZoom(next);
          if (next <= 1) setPan({ x: 0, y: 0 });
        }}
        onMouseDown={(e) => {
          if (zoom <= 1) return;
          setDragging(true);
          setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        }}
        onMouseMove={(e) => {
          if (!dragging) return;
          setPan({ x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y });
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
      >
        {activeImage && activeImage.url ? (
          <>
            <img
              src={resolveApiUrl(activeImage.url)}
              alt={activeImage.title}
              draggable={false}
              className="pointer-events-none max-h-[94%] max-w-[96%] rounded-[6px]"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transition: dragging ? 'none' : 'transform 90ms ease-out',
              }}
            />

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Imagen anterior"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + images.length) % images.length)}
                  className="ui-btn-secondary absolute left-3 flex h-9 w-9 items-center justify-center"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Imagen siguiente"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % images.length)}
                  className="ui-btn-secondary absolute right-3 flex h-9 w-9 items-center justify-center"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </>
        ) : (
          <div className="flex max-w-sm flex-col items-center gap-3.5 px-6 text-center">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-[6px]"
              style={{
                backgroundColor: 'var(--ui-row)',
                color: 'var(--text-secondary)',
              }}
            >
              <ImagePlus className="h-5 w-5" />
            </div>
            <div>
              <h3
                className="text-[15px] font-semibold tracking-tight"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                Sin rutina para {dayLabel}
              </h3>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Pegá una captura con <kbd className="ui-kbd text-[10px]">Ctrl+V</kbd>, arrastrá tus fotos acá o subilas desde tu equipo.
              </p>
            </div>
            <label className="ui-btn-secondary inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs">
              <ImagePlus className="h-3.5 w-3.5" />
              {uploading ? 'Subiendo...' : 'Elegir imágenes'}
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                disabled={uploading}
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        )}
      </div>

      {/* Multi-Image Thumbnail Strip */}
      {images.length > 1 && (
        <div className="flex items-center justify-center gap-2 overflow-x-auto py-0.5">
          {images.map((img, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="h-11 w-16 shrink-0 overflow-hidden rounded-[5px] transition-opacity"
                style={{
                  boxShadow: isCurrent ? '0 0 0 2px var(--primary)' : 'none',
                  opacity: isCurrent ? 1 : 0.55,
                }}
              >
                {img.url && (
                  <img
                    src={resolveApiUrl(img.url)}
                    alt={img.title}
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
