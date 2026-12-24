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

const TintaBrandIconMarkup = `<path d="M12 3c3.3 4.2 5.5 6.9 5.5 9.5a5.5 5.5 0 0 1-11 0C6.5 9.9 8.7 7.2 12 3z"/> <path d="M9.4 12.6a2.6 2.6 0 0 0 2.6 2.6"/> <path d="M12 8.6v1.8"/>`;
export const TintaBrandIcon = createIcon(TintaBrandIconMarkup);
const TintaSaludFuerzaIconMarkup = `<path d="M6.5 7v10M17.5 7v10M3.5 9v6M20.5 9v6M6.5 12h11"/>`;
export const TintaSaludFuerzaIcon = createIcon(TintaSaludFuerzaIconMarkup);
const TintaSaludDescansoIconMarkup = `<path d="M20 14.4A8 8 0 1 1 9.6 4a6.6 6.6 0 0 0 10.4 10.4z"/> <path d="M16.8 5v2.4M15.6 6.2H18M20 8.8v1.8M19.1 9.7h1.8"/>`;
export const TintaSaludDescansoIcon = createIcon(TintaSaludDescansoIconMarkup);
const TintaAlimentacionCocinaIconMarkup = `<path d="M4 11.5h16a8 8 0 0 1-16 0z"/> <path d="M8 8.4V6.8M12 7.4V5.4M16 8.4V6.8"/>`;
export const TintaAlimentacionCocinaIcon = createIcon(TintaAlimentacionCocinaIconMarkup);
const TintaAlimentacionHidratacionIconMarkup = `<path d="M5 5h11l-1.2 14.6a1.8 1.8 0 0 1-1.8 1.6H8a1.8 1.8 0 0 1-1.8-1.6z"/> <path d="M5.6 10c1.4.9 2.8.9 4.2 0s2.9-.9 4.4-.1"/> <path d="M20.5 2.6c1 1.4 1.6 2.2 1.6 3a1.6 1.6 0 0 1-3.2 0c0-.8.6-1.6 1.6-3z"/>`;
export const TintaAlimentacionHidratacionIcon = createIcon(TintaAlimentacionHidratacionIconMarkup);
const TintaFinanzasPresupuestoIconMarkup = `<ellipse cx="9" cy="7" rx="5.5" ry="2.2"/> <path d="M3.5 7v4c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2V7"/> <path d="M3.5 11v4c0 1.2 2.5 2.2 5.5 2.2s5.5-1 5.5-2.2v-4"/> <circle cx="18.2" cy="16" r="3.2"/> <path d="M18.2 14.5v3M17 15.6h2.4M17 17h2.4"/>`;
export const TintaFinanzasPresupuestoIcon = createIcon(TintaFinanzasPresupuestoIconMarkup);
const TintaFinanzasInversionIconMarkup = `<path d="M3.5 20.5h17"/> <path d="M4 16.5l4.5-4.5 3.5 3 6.5-7"/> <path d="M14.5 8h4.6v4.6"/>`;
export const TintaFinanzasInversionIcon = createIcon(TintaFinanzasInversionIconMarkup);
const TintaEstudioLibrosIconMarkup = `<path d="M12 6.5C10.3 5.2 8.2 4.6 5.5 4.6c-1 0-2 .1-2.5.3v13.3c.6-.2 1.5-.3 2.5-.3 2.7 0 4.8.6 6.5 1.9 1.7-1.3 3.8-1.9 6.5-1.9 1 0 2 .1 2.5.3V4.9c-.6-.2-1.5-.3-2.5-.3-2.7 0-4.8.6-6.5 1.9z"/> <path d="M12 6.5v13.3"/>`;
export const TintaEstudioLibrosIcon = createIcon(TintaEstudioLibrosIconMarkup);
const TintaEstudioIdiomasIconMarkup = `<path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 20 17h-8l-4.5 3.5V17H4a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 4 5.5z"/> <path d="M8.5 13.5L11 8l2.5 5.5M9.5 12h3"/> <path d="M15.5 9.5h3M15.5 12h3"/>`;
export const TintaEstudioIdiomasIcon = createIcon(TintaEstudioIdiomasIconMarkup);
const TintaTrabajoProyectoIconMarkup = `<rect x="3.5" y="7.5" width="17" height="12" rx="2"/> <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17M12 11.5v2"/>`;
export const TintaTrabajoProyectoIcon = createIcon(TintaTrabajoProyectoIconMarkup);
const TintaTrabajoLiderazgoIconMarkup = `<path d="M3 19.5l6-9 4 5.2 2.5-3 5.5 6.8z"/> <path d="M15.5 12.5V3.5"/> <path d="M15.5 4h5l-1.3 1.8 1.3 1.8h-5"/>`;
export const TintaTrabajoLiderazgoIcon = createIcon(TintaTrabajoLiderazgoIconMarkup);
const TintaHabitosConstanciaIconMarkup = `<rect x="3.5" y="5" width="17" height="15.5" rx="2"/> <path d="M3.5 9.5h17M8 3.2v3.6M16 3.2v3.6"/> <path d="M8.2 14.4l2.5 2.5 5-5"/>`;
export const TintaHabitosConstanciaIcon = createIcon(TintaHabitosConstanciaIconMarkup);
const TintaHabitosEnfoqueIconMarkup = `<circle cx="11" cy="13" r="8"/> <circle cx="11" cy="13" r="4.3"/> <circle cx="11" cy="13" r="1" fill="currentColor" stroke="none"/> <path d="M11 13l8.5-8.5M15.5 4.5h4v4"/>`;
export const TintaHabitosEnfoqueIcon = createIcon(TintaHabitosEnfoqueIconMarkup);
const TintaViajesExpedicionIconMarkup = `<path d="M2.5 6.5c4-1 15-1 19 0"/> <path d="M5 10.5h14"/> <path d="M6.5 6.5v14M17.5 6.5v14"/> <path d="M9.5 10.5v4h5v-4"/>`;
export const TintaViajesExpedicionIcon = createIcon(TintaViajesExpedicionIconMarkup);
const TintaViajesMapaIconMarkup = `<path d="M3.5 6.2l5.5-2 6 2 5.5-2v13.6l-5.5 2-6-2-5.5 2z"/> <path d="M9 4.2v13.6M15 6.2v13.6"/> <path d="M12 8.2a2.3 2.3 0 0 0-2.3 2.3c0 1.8 2.3 4 2.3 4s2.3-2.2 2.3-4A2.3 2.3 0 0 0 12 8.2z"/> <circle cx="12" cy="10.5" r=".7" fill="currentColor" stroke="none"/>`;
export const TintaViajesMapaIcon = createIcon(TintaViajesMapaIconMarkup);
const TintaCreatividadEscrituraIconMarkup = `<path d="M12 3l5.5 8.5-5.5 9.5-5.5-9.5z"/> <path d="M12 3v9.4M9.8 12.5h4.4"/> <circle cx="12" cy="14.2" r="1" fill="currentColor" stroke="none"/>`;
export const TintaCreatividadEscrituraIcon = createIcon(TintaCreatividadEscrituraIconMarkup);
const TintaCreatividadMusicaIconMarkup = `<path d="M4 14v-1.5a8 8 0 0 1 16 0V14"/> <rect x="3" y="13.5" width="4" height="6.5" rx="1.6"/> <rect x="17" y="13.5" width="4" height="6.5" rx="1.6"/>`;
export const TintaCreatividadMusicaIcon = createIcon(TintaCreatividadMusicaIconMarkup);
const TintaRelacionesVinculoIconMarkup = `<circle cx="7.2" cy="7" r="2.6"/> <path d="M2.8 19.5c0-3.1 2-5.3 4.4-5.3 1.3 0 2.5.6 3.3 1.6"/> <circle cx="16.8" cy="7" r="2.6"/> <path d="M21.2 19.5c0-3.1-2-5.3-4.4-5.3-1.3 0-2.5.6-3.3 1.6"/> <path d="M12 14.8l-2.4-2.3a1.9 1.9 0 0 1 0-2.8 1.9 1.9 0 0 1 2.4-.2 1.9 1.9 0 0 1 2.4.2 1.9 1.9 0 0 1 0 2.8z"/>`;
export const TintaRelacionesVinculoIcon = createIcon(TintaRelacionesVinculoIconMarkup);
const TintaRelacionesComunidadIconMarkup = `<circle cx="12" cy="7.5" r="2.8"/> <path d="M7.2 19.5c0-2.9 2.1-5.1 4.8-5.1s4.8 2.2 4.8 5.1"/> <circle cx="5.2" cy="10.2" r="2"/> <path d="M2.2 18.6c.2-2 1.4-3.5 3-4"/> <circle cx="18.8" cy="10.2" r="2"/> <path d="M21.8 18.6c-.2-2-1.4-3.5-3-4"/>`;
export const TintaRelacionesComunidadIcon = createIcon(TintaRelacionesComunidadIconMarkup);
const TintaHogarEspacioIconMarkup = `<path d="M3.5 11.2L12 4l8.5 7.2"/> <path d="M5.8 9.8v9.7h12.4V9.8"/> <path d="M10 19.5v-5h4v5"/>`;
export const TintaHogarEspacioIcon = createIcon(TintaHogarEspacioIconMarkup);
const TintaHogarGestionIconMarkup = `<rect x="5" y="4.5" width="14" height="16" rx="2"/> <rect x="9" y="2.2" width="6" height="3.6" rx="1.2"/> <path d="M8.5 10l1.4 1.4 2.6-2.6M14 10h2M8.5 15l1.4 1.4 2.6-2.6M14 15h2"/>`;
export const TintaHogarGestionIcon = createIcon(TintaHogarGestionIconMarkup);
const TintaMenteMeditacionIconMarkup = `<path d="M12 5.5c1.7 1.8 2.3 3.7 2.3 5.4S13.5 14 12 15c-1.5-1-2.3-2.4-2.3-4.1S10.3 7.3 12 5.5z"/> <path d="M6.2 9.4c2 .4 3.4 1.4 4.2 2.7.6 1 .8 2 .6 3.2-1.9-.2-3.2-1-4-2.2-.9-1.1-1.1-2.4-.8-3.7z"/> <path d="M17.8 9.4c-2 .4-3.4 1.4-4.2 2.7-.6 1-.8 2-.6 3.2 1.9-.2 3.2-1 4-2.2.9-1.1 1.1-2.4.8-3.7z"/> <path d="M3.5 16.5c2.3 1.7 5.3 2.5 8.5 2.5s6.2-.8 8.5-2.5"/>`;
export const TintaMenteMeditacionIcon = createIcon(TintaMenteMeditacionIconMarkup);
const TintaMenteOcioIconMarkup = `<path d="M7.2 7.5h9.6a4.4 4.4 0 0 1 4.3 5.3l-.8 3.7a2.5 2.5 0 0 1-4.4 1.1l-1.4-1.6H9.5l-1.4 1.6a2.5 2.5 0 0 1-4.4-1.1l-.8-3.7a4.4 4.4 0 0 1 4.3-5.3z"/> <path d="M7.5 10.5v3M6 12h3"/> <circle cx="15.8" cy="10.8" r=".9" fill="currentColor" stroke="none"/> <circle cx="17.8" cy="13" r=".9" fill="currentColor" stroke="none"/>`;
export const TintaMenteOcioIcon = createIcon(TintaMenteOcioIconMarkup);
const TintaMetaFinitaIconMarkup = `<path d="M6 21V3.8"/> <path d="M6 4.5h11.5l-1.8 2.7 1.8 2.7H6"/> <path d="M9 6.6l1.2 1.2 2.2-2.2"/>`;
export const TintaMetaFinitaIcon = createIcon(TintaMetaFinitaIconMarkup);
const TintaMetaRecurrenteIconMarkup = `<path d="M19.2 9.2A7.8 7.8 0 0 0 5.3 7.2"/> <path d="M4.8 3.8v3.6h3.6"/> <path d="M4.8 14.8a7.8 7.8 0 0 0 13.9 2"/> <path d="M18.7 20.2v-3.4h-3.5"/> <circle cx="12" cy="12" r="1.6"/>`;
export const TintaMetaRecurrenteIcon = createIcon(TintaMetaRecurrenteIconMarkup);

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const KEYWORD_RULES: readonly { readonly keywords: readonly string[]; readonly Icon: IconComponent }[] = [
  { keywords: ['entrenar', 'ejercicio', 'deporte', 'fuerza', 'correr', 'gimnasio'], Icon: TintaSaludFuerzaIcon },
  { keywords: ['dormir', 'descanso', 'sueno', 'recuperacion', 'descansar'], Icon: TintaSaludDescansoIcon },
  { keywords: ['cocinar', 'cocina', 'comer', 'comida', 'dieta', 'nutricion', 'receta'], Icon: TintaAlimentacionCocinaIcon },
  { keywords: ['agua', 'beber', 'hidratacion', 'piel', 'cuidado'], Icon: TintaAlimentacionHidratacionIcon },
  { keywords: ['presupuesto', 'ahorro', 'ahorrar', 'gastos', 'monedero'], Icon: TintaFinanzasPresupuestoIcon },
  { keywords: ['invertir', 'inversion', 'patrimonio', 'fondos', 'jubilacion'], Icon: TintaFinanzasInversionIcon },
  { keywords: ['leer', 'libro', 'curso', 'estudiar', 'estudio', 'teoria'], Icon: TintaEstudioLibrosIcon },
  { keywords: ['idioma', 'examen', 'certificacion', 'practica'], Icon: TintaEstudioIdiomasIcon },
  { keywords: ['proyecto', 'portafolio', 'oficio', 'entregar'], Icon: TintaTrabajoProyectoIcon },
  { keywords: ['liderazgo', 'liderar', 'ascenso', 'rol', 'equipo'], Icon: TintaTrabajoLiderazgoIcon },
  { keywords: ['rutina', 'racha', 'diario', 'constancia'], Icon: TintaHabitosConstanciaIcon },
  { keywords: ['enfoque', 'orden', 'precision', 'concentracion'], Icon: TintaHabitosEnfoqueIcon },
  { keywords: ['viaje', 'viajar', 'expedicion', 'destino', 'japon'], Icon: TintaViajesExpedicionIcon },
  { keywords: ['mapa', 'cultura', 'explorar', 'ruta'], Icon: TintaViajesMapaIcon },
  { keywords: ['escribir', 'dibujar', 'disenar', 'novela'], Icon: TintaCreatividadEscrituraIcon },
  { keywords: ['musica', 'instrumento', 'podcast', 'crear', 'guitarra'], Icon: TintaCreatividadMusicaIcon },
  { keywords: ['familia', 'amigos', 'pareja', 'vinculo'], Icon: TintaRelacionesVinculoIcon },
  { keywords: ['mentoria', 'ayudar', 'comunidad', 'voluntariado'], Icon: TintaRelacionesComunidadIcon },
  { keywords: ['casa', 'hogar', 'limpieza', 'espacio'], Icon: TintaHogarEspacioIcon },
  { keywords: ['tramites', 'mantenimiento', 'papeleo', 'gestion', 'pasaporte', 'renovar'], Icon: TintaHogarGestionIcon },
  { keywords: ['meditar', 'meditacion', 'reflexionar', 'calma'], Icon: TintaMenteMeditacionIcon },
  { keywords: ['ocio', 'lectura', 'libre', 'desconectar', 'juego'], Icon: TintaMenteOcioIcon },
  { keywords: ['evento', 'entrega', 'tesis', 'hito'], Icon: TintaMetaFinitaIcon },
  { keywords: ['recurrente', 'continuo', 'periodo', 'ciclo', 'semanal', 'mensual'], Icon: TintaMetaRecurrenteIcon },
];

const TAG_RULES: readonly { readonly tagId: string; readonly Icon: IconComponent }[] = [
  { tagId: 'tag-health', Icon: TintaSaludFuerzaIcon },
  { tagId: 'tag-personal', Icon: TintaHogarEspacioIcon },
  { tagId: 'tag-finance', Icon: TintaFinanzasPresupuestoIcon },
  { tagId: 'tag-study', Icon: TintaEstudioLibrosIcon },
  { tagId: 'tag-work', Icon: TintaTrabajoProyectoIcon },
];

export function resolveTintaYLluviaIcon(goal: Goal): IconComponent {
  const title = normalize(goal.title);
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.Icon;
  }
  for (const rule of TAG_RULES) {
    if (goal.tagIds.includes(rule.tagId)) return rule.Icon;
  }
  return goal.kind === 'finite' ? TintaMetaFinitaIcon : TintaMetaRecurrenteIcon;
}

export const brandIcon = TintaBrandIcon;
