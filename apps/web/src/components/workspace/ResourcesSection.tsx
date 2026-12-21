import { useRef, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  GoalResource,
  PlanBlock,
  UpdateGoalResourcePatch,
} from '@rumbo/core';
import { resolveApiUrl } from '../../api/rumbo-client';

function extractYouTubeEmbedUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '');
    let videoId: string | null = null;

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] ?? null;
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] ?? null;
      }
    }

    if (videoId && /^[a-zA-Z0-9_-]{6,}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}`;
    }
    return null;
  } catch {
    return null;
  }
}

interface ResourcesSectionProps {
  readonly blocks: readonly PlanBlock[];
  readonly resources: readonly GoalResource[];
  readonly busy: boolean;
  readonly onAddResource: (body: {
    readonly kind: 'note' | 'link';
    readonly title: string;
    readonly content?: string;
    readonly url?: string;
    readonly blockId?: string;
  }) => Promise<unknown>;
  readonly onUploadImage: (
    file: File,
    options?: { readonly title?: string; readonly blockId?: string },
  ) => Promise<unknown>;
  readonly onUpdateResource: (
    resourceId: string,
    patch: UpdateGoalResourcePatch,
  ) => Promise<unknown>;
  readonly onRemoveResource: (resourceId: string) => Promise<unknown>;
}

type AddMode = 'note' | 'link' | 'image';

export function ResourcesSection({
  blocks,
  resources,
  busy,
  onAddResource,
  onUploadImage,
  onUpdateResource,
  onRemoveResource,
}: ResourcesSectionProps) {
  const [addMode, setAddMode] = useState<AddMode>('note');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [selectedBlockId, setSelectedBlockId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [expandedEmbedId, setExpandedEmbedId] = useState<string | null>(null);
  const [lightboxResource, setLightboxResource] = useState<GoalResource | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const blockLabelById = new Map(
    blocks.map((b) => [b.id, `${b.time ? `${b.time} · ` : ''}${b.title}`]),
  );

  const handleImageFile = async (file: File) => {
    setUploading(true);
    try {
      await onUploadImage(file, {
        title: title.trim() || file.name || 'Imagen',
        blockId: selectedBlockId || undefined,
      });
      setTitle('');
    } finally {
      setUploading(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleImageFile(file);
          return;
        }
      }
    }
  };

  const handleSubmitTextResource = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || busy) return;

    if (addMode === 'link') {
      if (!url.trim()) return;
      await onAddResource({
        kind: 'link',
        title: trimmedTitle,
        url: url.trim(),
        content: content.trim() || undefined,
        blockId: selectedBlockId || undefined,
      });
      setTitle('');
      setUrl('');
      setContent('');
      return;
    }

    if (addMode === 'note') {
      await onAddResource({
        kind: 'note',
        title: trimmedTitle,
        content: content.trim() || undefined,
        blockId: selectedBlockId || undefined,
      });
      setTitle('');
      setContent('');
    }
  };

  return (
    <div className="space-y-4" onPaste={handlePaste}>
      {/* Add resource panel */}
      <div className="rumbo-panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex rounded-xl border p-0.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-default)',
            }}
          >
            <button
              type="button"
              onClick={() => setAddMode('note')}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors"
              style={{
                backgroundColor:
                  addMode === 'note' ? 'var(--primary)' : 'transparent',
                color:
                  addMode === 'note'
                    ? 'var(--primary-fg)'
                    : 'var(--text-secondary)',
              }}
            >
              <FileText className="h-3.5 w-3.5" />
              Nota
            </button>
            <button
              type="button"
              onClick={() => setAddMode('link')}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors"
              style={{
                backgroundColor:
                  addMode === 'link' ? 'var(--primary)' : 'transparent',
                color:
                  addMode === 'link'
                    ? 'var(--primary-fg)'
                    : 'var(--text-secondary)',
              }}
            >
              <Link2 className="h-3.5 w-3.5" />
              Link / YouTube
            </button>
            <button
              type="button"
              onClick={() => setAddMode('image')}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors"
              style={{
                backgroundColor:
                  addMode === 'image' ? 'var(--primary)' : 'transparent',
                color:
                  addMode === 'image'
                    ? 'var(--primary-fg)'
                    : 'var(--text-secondary)',
              }}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Imagen
            </button>
          </div>

          <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            Tip: puedes pegar una imagen directa con Ctrl+V en cualquier parte de esta pestaña
          </span>
        </div>

        <form onSubmit={(e) => void handleSubmitTextResource(e)} className="space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                addMode === 'image'
                  ? 'Título opcional para la imagen...'
                  : addMode === 'link'
                    ? 'Título del video o enlace...'
                    : 'Título de la nota...'
              }
              className="rumbo-input py-2 text-xs font-bold"
            />
            <select
              value={selectedBlockId}
              onChange={(e) => setSelectedBlockId(e.target.value)}
              aria-label="Asociar a bloque"
              className="rumbo-input py-2 text-xs font-semibold"
            >
              <option value="">Recurso general de esta meta</option>
              {blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  Bloque: {b.time ? `${b.time} · ` : ''}{b.title}
                </option>
              ))}
            </select>
          </div>

          {addMode === 'link' && (
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="rumbo-input py-2 text-xs"
            />
          )}

          {addMode !== 'image' ? (
            <>
              <textarea
                rows={2}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  addMode === 'link'
                    ? 'Notas opcionales sobre este video o enlace...'
                    : 'Escribe tu nota, receta o indicaciones...'
                }
                className="rumbo-input w-full resize-none py-2 text-xs"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={
                    busy ||
                    !title.trim() ||
                    (addMode === 'link' && !url.trim())
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--primary-fg)',
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Guardar recurso
                </button>
              </div>
            </>
          ) : (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleImageFile(file);
                }}
              />
              <button
                type="button"
                disabled={busy || uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--primary-fg)',
                }}
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Subiendo imagen...' : 'Elegir imagen (PNG, JPG, WebP, GIF)'}
              </button>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                O presiona Ctrl+V aquí mismo para pegar una captura del portapapeles (máx. 10 MB)
              </span>
            </div>
          )}
        </form>
      </div>

      {/* Resources grid */}
      {resources.length === 0 ? (
        <div className="rumbo-panel p-6 text-center">
          <p className="text-xs font-bold">Todavía no hay recursos guardados en esta meta</p>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Guarda imágenes de rutinas, videos de YouTube, recetas o notas técnicas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {resources.map((res) => {
            const embedUrl =
              res.kind === 'link' ? extractYouTubeEmbedUrl(res.url) : null;
            const blockLabel = res.blockId
              ? blockLabelById.get(res.blockId)
              : undefined;
            const isEmbedOpen = expandedEmbedId === res.id;

            return (
              <div key={res.id} className="rumbo-panel flex flex-col gap-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                      style={{
                        backgroundColor: 'var(--primary-soft)',
                        color: 'var(--primary)',
                      }}
                    >
                      {res.kind === 'image' ? (
                        <ImageIcon className="h-4 w-4" />
                      ) : res.kind === 'link' ? (
                        <Link2 className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-xs font-extrabold">{res.title}</h3>
                      {blockLabel && (
                        <span
                          className="text-[10px] font-bold"
                          style={{ color: 'var(--primary)' }}
                        >
                          Bloque: {blockLabel}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onRemoveResource(res.id)}
                    aria-label={`Eliminar ${res.title}`}
                    className="rounded-lg p-1 opacity-70 hover:opacity-100"
                    style={{ color: 'var(--status-conflict)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {res.kind === 'image' && res.url && (
                  <button
                    type="button"
                    onClick={() => setLightboxResource(res)}
                    className="overflow-hidden rounded-xl border"
                    style={{ borderColor: 'var(--border-default)' }}
                  >
                    <img
                      src={resolveApiUrl(res.url)}
                      alt={res.title}
                      className="max-h-52 w-full object-cover"
                    />
                  </button>
                )}

                {res.kind === 'link' && res.url && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-w-0 items-center gap-1 truncate text-xs font-bold underline"
                        style={{ color: 'var(--primary)' }}
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate">{res.url}</span>
                      </a>
                      {embedUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedEmbedId((prev) =>
                              prev === res.id ? null : res.id,
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent)',
                          }}
                        >
                          <Play className="h-3 w-3" />
                          {isEmbedOpen ? 'Ocultar video' : 'Ver video aquí'}
                        </button>
                      )}
                    </div>
                    {embedUrl && isEmbedOpen && (
                      <div className="aspect-video w-full overflow-hidden rounded-xl border" style={{ borderColor: 'var(--border-default)' }}>
                        <iframe
                          src={embedUrl}
                          title={res.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="h-full w-full"
                        />
                      </div>
                    )}
                  </div>
                )}

                {res.content && (
                  <p
                    className="whitespace-pre-wrap text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {res.content}
                  </p>
                )}

                {blocks.length > 0 && (
                  <div className="mt-auto pt-1">
                    <select
                      value={res.blockId ?? ''}
                      disabled={busy}
                      onChange={(e) =>
                        void onUpdateResource(res.id, {
                          blockId: e.target.value || null,
                        })
                      }
                      aria-label={`Cambiar bloque asociado de ${res.title}`}
                      className="rounded-lg border px-2 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-default)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <option value="">Recurso general de la meta</option>
                      {blocks.map((b) => (
                        <option key={b.id} value={b.id}>
                          Asociado a: {b.time ? `${b.time} · ` : ''}{b.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxResource && lightboxResource.url && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
          onClick={() => setLightboxResource(null)}
          role="dialog"
          aria-label={lightboxResource.title}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxResource(null)}
              aria-label="Cerrar imagen"
              className="absolute -top-3 -right-3 grid h-8 w-8 place-items-center rounded-full bg-white text-black shadow-lg"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={resolveApiUrl(lightboxResource.url)}
              alt={lightboxResource.title}
              className="max-h-[85vh] rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
