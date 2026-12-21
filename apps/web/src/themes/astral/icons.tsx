import type { Goal } from '@rumbo/core';
import type { IconComponent } from '../types';

function createIcon(markup: string): IconComponent {
  return function ThemedIcon({ className }: { readonly className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: markup }}
      />
    );
  };
}

const AstralBrandIconMarkup = `<circle cx="12" cy="12" r="9"/> <path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/> <circle cx="12" cy="12" r="1.4"/>`;
export const AstralBrandIcon = createIcon(AstralBrandIconMarkup);
const AstralSaludFuerzaIconMarkup = `<circle cx="12" cy="12" r="4.2"/> <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/> <path d="M12 6.4v1.4M12 16.2v1.4M6.4 12h1.4M16.2 12h1.4"/>`;
export const AstralSaludFuerzaIcon = createIcon(AstralSaludFuerzaIconMarkup);
const AstralSaludDescansoIconMarkup = `<path d="M20.5 14.8A8.6 8.6 0 1 1 9.2 3.5a7 7 0 0 0 11.3 11.3z"/> <path d="M17 3.5l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z"/>`;
export const AstralSaludDescansoIcon = createIcon(AstralSaludDescansoIconMarkup);
const AstralAlimentacionCocinaIconMarkup = `<path d="M5 10h14a7 7 0 0 1-14 0z"/> <path d="M12 17v3M9 20h6"/> <path d="M12 2.5l1 2.1 2.1 1-2.1 1-1 2.1-1-2.1-2.1-1 2.1-1z"/>`;
export const AstralAlimentacionCocinaIcon = createIcon(AstralAlimentacionCocinaIconMarkup);
const AstralAlimentacionHidratacionIconMarkup = `<path d="M12 3c3.2 4.4 5.5 7.1 5.5 10a5.5 5.5 0 0 1-11 0c0-2.9 2.3-5.6 5.5-10z"/> <path d="M12 12.5a2.6 2.6 0 1 0 1.9 4.4 2.1 2.1 0 0 1-1.9-4.4z"/>`;
export const AstralAlimentacionHidratacionIcon = createIcon(AstralAlimentacionHidratacionIconMarkup);
const AstralFinanzasPresupuestoIconMarkup = `<circle cx="12" cy="12" r="8.5"/> <circle cx="12" cy="12" r="5.5" stroke-dasharray="1.5 2"/> <path d="M9 9.5h6M9 14.5h6M12 7.5v9"/>`;
export const AstralFinanzasPresupuestoIcon = createIcon(AstralFinanzasPresupuestoIconMarkup);
const AstralFinanzasInversionIconMarkup = `<path d="M4 17l5-5 4 3 6-8"/> <circle cx="4" cy="17" r="1.4"/> <circle cx="9" cy="12" r="1.4"/> <circle cx="13" cy="15" r="1.4"/> <path d="M15.5 7H19v3.5"/>`;
export const AstralFinanzasInversionIcon = createIcon(AstralFinanzasInversionIconMarkup);
const AstralEstudioLibrosIconMarkup = `<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v13c-3-1-6-1-9 1-3-2-6-2-9-1z"/> <path d="M12 6v13"/> <path d="M12 9l.9 1.7 1.7.9-1.7.9-.9 1.7-.9-1.7-1.7-.9 1.7-.9z"/>`;
export const AstralEstudioLibrosIcon = createIcon(AstralEstudioLibrosIconMarkup);
const AstralEstudioIdiomasIconMarkup = `<path d="M4.5 17l10.5-9.5 3 3.2-10 9.3z"/> <path d="M3.5 19l2.4-1.5"/> <path d="M9.5 18.5L7 22M9.5 18.5L12.5 22"/> <path d="M19 3l.8 1.8 1.7.7-1.7.8L19 8l-.8-1.7-1.7-.8 1.7-.7z"/>`;
export const AstralEstudioIdiomasIcon = createIcon(AstralEstudioIdiomasIconMarkup);
const AstralTrabajoProyectoIconMarkup = `<path d="M4 20L20 4"/> <path d="M15 4h5v5"/> <path d="M4 15.5l4.5 4.5"/> <path d="M7 4c4.8 1.2 11.8 8.2 13 13"/>`;
export const AstralTrabajoProyectoIcon = createIcon(AstralTrabajoProyectoIconMarkup);
const AstralTrabajoLiderazgoIconMarkup = `<path d="M4 17l-1.2-9 5 3.6L12 5l4.2 6.6 5-3.6L20 17z"/> <path d="M5 20h14"/> <circle cx="12" cy="5" r="1.3"/>`;
export const AstralTrabajoLiderazgoIcon = createIcon(AstralTrabajoLiderazgoIconMarkup);
const AstralHabitosConstanciaIconMarkup = `<path d="M20 12a8 8 0 1 1-2.4-5.7"/> <path d="M20 4v4.5h-4.5"/> <path d="M12 9l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>`;
export const AstralHabitosConstanciaIcon = createIcon(AstralHabitosConstanciaIconMarkup);
const AstralHabitosEnfoqueIconMarkup = `<circle cx="12" cy="12" r="6.5"/> <path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/> <circle cx="12" cy="12" r="1.6"/>`;
export const AstralHabitosEnfoqueIcon = createIcon(AstralHabitosEnfoqueIconMarkup);
const AstralViajesExpedicionIconMarkup = `<path d="M15.5 3.5l1.7 3.6 3.6 1.7-3.6 1.7-1.7 3.6-1.7-3.6-3.6-1.7 3.6-1.7z"/> <path d="M2.5 21l5.2-5.2M4 15l4.5-4.5M10.5 21l3.2-3.2"/>`;
export const AstralViajesExpedicionIcon = createIcon(AstralViajesExpedicionIconMarkup);
const AstralViajesMapaIconMarkup = `<circle cx="12" cy="12" r="9"/> <ellipse cx="12" cy="12" rx="4.2" ry="9"/> <path d="M3 12h18M4.8 7.5h14.4M4.8 16.5h14.4"/>`;
export const AstralViajesMapaIcon = createIcon(AstralViajesMapaIconMarkup);
const AstralCreatividadEscrituraIconMarkup = `<path d="M20 4C13 4 8 8 6 14l-2 6 6-2c6-2 10-7 10-14z"/> <path d="M6 18L17 7"/> <path d="M10 14h4"/>`;
export const AstralCreatividadEscrituraIcon = createIcon(AstralCreatividadEscrituraIconMarkup);
const AstralCreatividadMusicaIconMarkup = `<path d="M7 3v8a5 5 0 0 0 10 0V3"/> <path d="M5 3h4M15 3h4"/> <path d="M12 16v5M8 21h8"/> <path d="M9.5 7v6M12 7v7M14.5 7v6"/>`;
export const AstralCreatividadMusicaIcon = createIcon(AstralCreatividadMusicaIconMarkup);
const AstralRelacionesVinculoIconMarkup = `<circle cx="8" cy="12" r="4.5"/> <circle cx="16" cy="12" r="4.5"/> <path d="M12 10.4v3.2"/>`;
export const AstralRelacionesVinculoIcon = createIcon(AstralRelacionesVinculoIconMarkup);
const AstralRelacionesComunidadIconMarkup = `<circle cx="12" cy="12" r="3"/> <circle cx="12" cy="3" r="1.4"/> <circle cx="21" cy="12" r="1.4"/> <circle cx="12" cy="21" r="1.4"/> <circle cx="3" cy="12" r="1.4"/>`;
export const AstralRelacionesComunidadIcon = createIcon(AstralRelacionesComunidadIconMarkup);
const AstralHogarEspacioIconMarkup = `<path d="M3 11l9-7 9 7"/> <path d="M5 10v10h14V10"/> <path d="M14.5 16.8a3 3 0 1 1-2.7-4.8 2.4 2.4 0 0 0 2.7 4.8z"/>`;
export const AstralHogarEspacioIcon = createIcon(AstralHogarEspacioIconMarkup);
const AstralHogarGestionIconMarkup = `<circle cx="12" cy="12" r="5.4"/> <ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-24 12 12)"/>`;
export const AstralHogarGestionIcon = createIcon(AstralHogarGestionIconMarkup);
const AstralMenteMeditacionIconMarkup = `<circle cx="12" cy="12" r="9" stroke-dasharray="2 5"/> <path d="M12 5.5l1.7 3.8 3.8 1.7-3.8 1.7L12 16.5l-1.7-3.8L6.5 11l3.8-1.7z"/> <circle cx="12" cy="11" r="1"/>`;
export const AstralMenteMeditacionIcon = createIcon(AstralMenteMeditacionIconMarkup);
const AstralMenteOcioIconMarkup = `<path d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.5a4.2 4.2 0 0 1 .5 8.4z"/> <path d="M17 3.5l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7z"/>`;
export const AstralMenteOcioIcon = createIcon(AstralMenteOcioIconMarkup);
const AstralMetaFinitaIconMarkup = `<path d="M12 2.5l2.3 7.2L21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3z"/> <circle cx="12" cy="12" r="1.3"/>`;
export const AstralMetaFinitaIcon = createIcon(AstralMetaFinitaIconMarkup);
const AstralMetaRecurrenteIconMarkup = `<path d="M20 12a8 8 0 1 1-2.3-5.6"/> <path d="M20 4v4.2h-4.2"/> <circle cx="12" cy="12" r="3"/> <path d="M12 2.6v1.6M21.4 12h-1.6M12 21.4v-1.6M2.6 12h1.6"/>`;
export const AstralMetaRecurrenteIcon = createIcon(AstralMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'deporte', 'fuerza', 'correr', 'gimnasio'], Icon: AstralSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion'], Icon: AstralSaludDescansoIcon },
  { keywords: ['cocinar', 'comer', 'dieta', 'nutricion'], Icon: AstralAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'piel'], Icon: AstralAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'gastos', 'monedero'], Icon: AstralFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'patrimonio', 'fondos', 'jubilacion'], Icon: AstralFinanzasInversionIcon },
  { keywords: ['leer', 'libro', 'curso', 'estudiar', 'teoria'], Icon: AstralEstudioLibrosIcon },
  { keywords: ['idioma', 'examen', 'certificacion', 'practica'], Icon: AstralEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'entregar'], Icon: AstralTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'ascenso', 'rol', 'equipo'], Icon: AstralTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: AstralHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: AstralHabitosEnfoqueIcon },
  { keywords: ['viaje', 'expedicion', 'destino', 'mochila'], Icon: AstralViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta'], Icon: AstralViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'novela'], Icon: AstralCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'artesania', 'crear'], Icon: AstralCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: AstralRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: AstralRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'orden', 'limpieza'], Icon: AstralHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion'], Icon: AstralHogarGestionIcon },
  { keywords: ['meditar', 'reflexionar', 'calma', 'diario'], Icon: AstralMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: AstralMenteOcioIcon },
  { keywords: ['evento', 'entrega'], Icon: AstralMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo'], Icon: AstralMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: AstralSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: AstralHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: AstralFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: AstralEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: AstralTrabajoProyectoIcon },
];

export function resolveAstralIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? AstralMetaFinitaIcon : AstralMetaRecurrenteIcon;
}

export const brandIcon = AstralBrandIcon;